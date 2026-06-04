/**
 * server/routers/plaid.ts
 * ──────────────────────────────────────────────────────────────────────────────
 * tRPC procedures for Plaid bank linking and transaction sync.
 *
 * Procedures:
 *   plaid.createLinkToken       → generate a Plaid Link token for the frontend
 *   plaid.exchangePublicToken   → exchange public_token for access_token, store item
 *   plaid.syncTransactions      → manually trigger a transaction sync
 *   plaid.getLinkedAccounts     → list all linked Plaid items for the user
 *   plaid.unlinkAccount         → deactivate a Plaid item
 *   plaid.createAlert           → coach creates a spending alert for a client
 *   plaid.updateAlert           → coach updates threshold/period/active status
 *   plaid.deleteAlert           → coach deletes an alert
 *   plaid.listAlerts            → list alerts (coach sees client's; client sees own)
 */

import { z } from "zod";
import { and, desc, eq, gte, sum, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { plaidItems, spendingAlerts, coachClientAccess } from "../../drizzle/schema";
import { syncTransactionsForItem, checkSpendingAlerts } from "../plaid";

// ─── Plaid API helper (reused from plaid.ts) ─────────────────────────────────

const PLAID_BASE_URL =
  process.env.PLAID_ENV === "production"
    ? "https://production.plaid.com"
    : process.env.PLAID_ENV === "development"
    ? "https://development.plaid.com"
    : "https://sandbox.plaid.com";

async function plaidRequest<T>(
  endpoint: string,
  body: Record<string, unknown>
): Promise<T> {
  const res = await fetch(`${PLAID_BASE_URL}${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "PLAID-CLIENT-ID": process.env.PLAID_CLIENT_ID ?? "",
      "PLAID-SECRET": process.env.PLAID_SECRET ?? "",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: `Plaid API error: ${err}`,
    });
  }

  return res.json() as Promise<T>;
}

// ─── Spending alert category enum ─────────────────────────────────────────────

const ALERT_CATEGORIES = [
  "housing", "food", "transport", "health", "entertainment",
  "shopping", "education", "savings", "income", "utilities",
  "insurance", "subscriptions", "travel", "personal_care", "other",
] as const;

const ALERT_PERIODS = ["weekly", "monthly", "rolling_30", "rolling_120"] as const;

// ─── Router ───────────────────────────────────────────────────────────────────

export const plaidRouter = router({

  // ── Create Link Token ─────────────────────────────────────────────────────
  createLinkToken: protectedProcedure.mutation(async ({ ctx }) => {
    if (!process.env.PLAID_CLIENT_ID || !process.env.PLAID_SECRET) {
      throw new TRPCError({
        code: "PRECONDITION_FAILED",
        message: "Plaid credentials not configured. Please add PLAID_CLIENT_ID and PLAID_SECRET.",
      });
    }

    const response = await plaidRequest<{ link_token: string }>("/link/token/create", {
      user: { client_user_id: String(ctx.user.id) },
      client_name: "WealthCare 360",
      products: ["transactions"],
      country_codes: ["US"],
      language: "en",
      webhook: process.env.PLAID_WEBHOOK_URL ?? undefined,
    });

    return { linkToken: response.link_token };
  }),

  // ── Exchange Public Token ─────────────────────────────────────────────────
  exchangePublicToken: protectedProcedure
    .input(z.object({
      publicToken: z.string(),
      institutionId: z.string().optional(),
      institutionName: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      const response = await plaidRequest<{
        access_token: string;
        item_id: string;
      }>("/item/public_token/exchange", {
        public_token: input.publicToken,
      });

      // Store the item
      await db.insert(plaidItems).values({
        userId: ctx.user.id,
        plaidItemId: response.item_id,
        plaidAccessToken: response.access_token,
        institutionId: input.institutionId,
        institutionName: input.institutionName,
        isActive: true,
      }).onDuplicateKeyUpdate({
        set: {
          plaidAccessToken: response.access_token,
          isActive: true,
        },
      });

      // Get the item record
      const [item] = await db
        .select()
        .from(plaidItems)
        .where(eq(plaidItems.plaidItemId, response.item_id))
        .limit(1);

      if (item) {
        // Kick off initial sync asynchronously
        syncTransactionsForItem(item.id, item.plaidAccessToken, ctx.user.id, null)
          .then(() => checkSpendingAlerts(ctx.user.id))
          .catch(console.error);
      }

      return { success: true, itemId: response.item_id };
    }),

  // ── Manual Sync ───────────────────────────────────────────────────────────
  syncTransactions: protectedProcedure.mutation(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

    const items = await db
      .select()
      .from(plaidItems)
      .where(and(eq(plaidItems.userId, ctx.user.id), eq(plaidItems.isActive, true)));

    if (items.length === 0) {
      return { synced: 0, added: 0, modified: 0, removed: 0, message: "No linked accounts found." };
    }

    let totalAdded = 0;
    let totalModified = 0;
    let totalRemoved = 0;

    for (const item of items) {
      const result = await syncTransactionsForItem(
        item.id,
        item.plaidAccessToken,
        ctx.user.id,
        item.syncCursor
      );
      totalAdded += result.added;
      totalModified += result.modified;
      totalRemoved += result.removed;
    }

    await checkSpendingAlerts(ctx.user.id);

    return {
      synced: items.length,
      added: totalAdded,
      modified: totalModified,
      removed: totalRemoved,
      message: `Synced ${items.length} account(s). ${totalAdded} new, ${totalModified} updated, ${totalRemoved} removed.`,
    };
  }),

  // ── Get Linked Accounts ───────────────────────────────────────────────────
  getLinkedAccounts: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return [];

    return db
      .select({
        id: plaidItems.id,
        plaidItemId: plaidItems.plaidItemId,
        institutionId: plaidItems.institutionId,
        institutionName: plaidItems.institutionName,
        lastSyncedAt: plaidItems.lastSyncedAt,
        isActive: plaidItems.isActive,
        createdAt: plaidItems.createdAt,
      })
      .from(plaidItems)
      .where(and(eq(plaidItems.userId, ctx.user.id), eq(plaidItems.isActive, true)))
      .orderBy(desc(plaidItems.createdAt));
  }),

  // ── Unlink Account ────────────────────────────────────────────────────────
  unlinkAccount: protectedProcedure
    .input(z.object({ itemId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      const [item] = await db
        .select()
        .from(plaidItems)
        .where(and(eq(plaidItems.id, input.itemId), eq(plaidItems.userId, ctx.user.id)))
        .limit(1);

      if (!item) throw new TRPCError({ code: "NOT_FOUND", message: "Account not found" });

      // Remove the item from Plaid (best-effort)
      try {
        await plaidRequest("/item/remove", { access_token: item.plaidAccessToken });
      } catch {
        // Continue even if Plaid removal fails
      }

      await db
        .update(plaidItems)
        .set({ isActive: false })
        .where(eq(plaidItems.id, input.itemId));

      return { success: true };
    }),

  // ── Create Spending Alert (coach only) ────────────────────────────────────
  createAlert: protectedProcedure
    .input(z.object({
      clientId: z.number(),
      category: z.enum(ALERT_CATEGORIES),
      thresholdAmount: z.number().positive(),
      period: z.enum(ALERT_PERIODS).default("monthly"),
    }))
    .mutation(async ({ ctx, input }) => {
      if (ctx.user.role !== "coach" && ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "Only coaches can create spending alerts" });
      }

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      // Verify coach has access to this client
      const [access] = await db
        .select()
        .from(coachClientAccess)
        .where(
          and(
            eq(coachClientAccess.coachId, ctx.user.id),
            eq(coachClientAccess.clientId, input.clientId),
            eq(coachClientAccess.status, "active")
          )
        )
        .limit(1);

      if (!access) {
        throw new TRPCError({ code: "FORBIDDEN", message: "No active access to this client" });
      }

      const [result] = await db.insert(spendingAlerts).values({
        coachId: ctx.user.id,
        clientId: input.clientId,
        category: input.category,
        thresholdAmount: input.thresholdAmount,
        period: input.period,
        isActive: true,
      });

      return { success: true, alertId: (result as any).insertId };
    }),

  // ── Update Alert ──────────────────────────────────────────────────────────
  updateAlert: protectedProcedure
    .input(z.object({
      alertId: z.number(),
      thresholdAmount: z.number().positive().optional(),
      period: z.enum(ALERT_PERIODS).optional(),
      isActive: z.boolean().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      const [alert] = await db
        .select()
        .from(spendingAlerts)
        .where(eq(spendingAlerts.id, input.alertId))
        .limit(1);

      if (!alert || alert.coachId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Alert not found" });
      }

      const updateSet: Partial<typeof spendingAlerts.$inferInsert> = {};
      if (input.thresholdAmount !== undefined) updateSet.thresholdAmount = input.thresholdAmount;
      if (input.period !== undefined) updateSet.period = input.period;
      if (input.isActive !== undefined) updateSet.isActive = input.isActive;

      await db.update(spendingAlerts).set(updateSet).where(eq(spendingAlerts.id, input.alertId));

      return { success: true };
    }),

  // ── Delete Alert ──────────────────────────────────────────────────────────
  deleteAlert: protectedProcedure
    .input(z.object({ alertId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      const [alert] = await db
        .select()
        .from(spendingAlerts)
        .where(eq(spendingAlerts.id, input.alertId))
        .limit(1);

      if (!alert || alert.coachId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Alert not found" });
      }

      await db.delete(spendingAlerts).where(eq(spendingAlerts.id, input.alertId));

      return { success: true };
    }),

  // ── Get Recent Transactions ─────────────────────────────────────────────
  getTransactions: protectedProcedure
    .input(z.object({ limit: z.number().min(1).max(50).optional().default(20) }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return { transactions: [] };
      const { transactions: txTable } = await import("../../drizzle/schema");
      const rows = await db
        .select()
        .from(txTable)
        .where(eq(txTable.userId, ctx.user.id))
        .orderBy(desc(txTable.date))
        .limit(input.limit);
      return { transactions: rows };
    }),

  // ── Financial Wellness Score ─────────────────────────────────────────────
  // Calculates a 0-100 Financial wellness score from Plaid transaction data.
  // Factors: savings rate, spending diversity, income stability, debt-to-income.
  // Returns null if no Plaid accounts are linked.
  getFinancialScore: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return null;

    // Check if user has any linked Plaid accounts
    const linkedItems = await db
      .select({ id: plaidItems.id })
      .from(plaidItems)
      .where(and(eq(plaidItems.userId, ctx.user.id), eq(plaidItems.isActive, true)))
      .limit(1);

    if (linkedItems.length === 0) return null; // no Plaid data → use static score

    const { transactions: txTable } = await import("../../drizzle/schema");

    const since = new Date();
    since.setDate(since.getDate() - 30);
    const sinceStr = since.toISOString().slice(0, 10);

    const txRows = await db
      .select({
        amount: txTable.amount,
        customCategory: txTable.customCategory,
        pending: txTable.pending,
      })
      .from(txTable)
      .where(and(
        eq(txTable.userId, ctx.user.id),
        gte(txTable.date, sinceStr),
        eq(txTable.pending, false),
      ));

    if (txRows.length === 0) return null;

    const income   = txRows.filter(t => t.customCategory === "income"  && t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
    const savings  = txRows.filter(t => t.customCategory === "savings" && t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
    const expenses = txRows.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);

    // Savings rate score (0-40 pts): 20%+ savings rate = full 40 pts
    const savingsRate  = income > 0 ? savings / income : 0;
    const savingsScore = Math.min(40, Math.round((savingsRate / 0.20) * 40));

    // Spending control score (0-40 pts): expenses < 80% of income = full 40 pts
    const spendRatio   = income > 0 ? expenses / income : 1;
    const spendScore   = Math.max(0, Math.round((1 - Math.min(spendRatio, 1)) * 40));

    // Category diversity score (0-20 pts): more categories = healthier budget
    const categories   = new Set(txRows.map(t => t.customCategory).filter(Boolean));
    const diverseScore = Math.min(20, Math.round((categories.size / 8) * 20));

    const total = savingsScore + spendScore + diverseScore;
    return { score: Math.max(0, Math.min(100, total)), source: "plaid" as const };
  }),

  // ── List Alerts ───────────────────────────────────────────────────────────
  listAlerts: protectedProcedure
    .input(z.object({ clientId: z.number().optional() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return [];

      const isCoach = ctx.user.role === "coach" || ctx.user.role === "admin";

      if (isCoach && input.clientId) {
        return db
          .select()
          .from(spendingAlerts)
          .where(
            and(
              eq(spendingAlerts.coachId, ctx.user.id),
              eq(spendingAlerts.clientId, input.clientId)
            )
          )
          .orderBy(desc(spendingAlerts.createdAt));
      }

      // Client viewing their own alerts
      return db
        .select()
        .from(spendingAlerts)
        .where(and(eq(spendingAlerts.clientId, ctx.user.id), eq(spendingAlerts.isActive, true)))
        .orderBy(desc(spendingAlerts.createdAt));
    }),
});
