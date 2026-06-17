import { eq, and, gte, desc } from "drizzle-orm";
import { db } from "@workspace/db";
import { plaidItems, spendingAlerts, coachClientAccess, transactions } from "@workspace/db";
import { router, protectedProcedure, coachProcedure } from "../trpc.js";
import { z } from "zod";
import { ENV } from "../env.js";

async function getPlaidClient() {
  if (!ENV.plaidClientId || !ENV.plaidSecret) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore – plaid is an optional runtime dep; not installed as a workspace dep
    const { PlaidApi, PlaidEnvironments, Configuration } = await import("plaid");
    const config = new Configuration({
      basePath:
        ENV.plaidEnv === "production"
          ? PlaidEnvironments.production
          : ENV.plaidEnv === "development"
          ? PlaidEnvironments.development
          : PlaidEnvironments.sandbox,
      baseOptions: {
        headers: {
          "PLAID-CLIENT-ID": ENV.plaidClientId,
          "PLAID-SECRET": ENV.plaidSecret,
        },
      },
    });
    return new PlaidApi(config);
  } catch {
    return null;
  }
}

export const plaidRouter = router({
  createLinkToken: protectedProcedure.mutation(async ({ ctx }) => {
    const plaid = await getPlaidClient();
    if (!plaid) {
      throw new Error("Plaid is not configured. Add PLAID_CLIENT_ID and PLAID_SECRET env vars.");
    }

    const resp = await plaid.linkTokenCreate({
      user: { client_user_id: String(ctx.user.id) },
      client_name: "WealthCare360",
      products: ["transactions" as never],
      country_codes: ["US" as never],
      language: "en",
    });

    return { linkToken: resp.data.link_token };
  }),

  exchangePublicToken: protectedProcedure
    .input(z.object({ publicToken: z.string(), institutionName: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const plaid = await getPlaidClient();
      if (!plaid) throw new Error("Plaid is not configured.");

      const resp = await plaid.itemPublicTokenExchange({ public_token: input.publicToken });
      const { access_token, item_id } = resp.data;

      await db
        .insert(plaidItems)
        .values({
          userId: ctx.user.id,
          plaidItemId: item_id,
          plaidAccessToken: access_token,
          institutionName: input.institutionName ?? null,
          isActive: true,
        })
        .onConflictDoUpdate({
          target: plaidItems.plaidItemId,
          set: {
            plaidAccessToken: access_token,
            institutionName: input.institutionName ?? null,
            updatedAt: new Date(),
          },
        });

      return { success: true };
    }),

  getLinkedAccounts: protectedProcedure.query(async ({ ctx }) => {
    return db
      .select({
        id: plaidItems.id,
        institutionName: plaidItems.institutionName,
        institutionId: plaidItems.institutionId,
        lastSyncedAt: plaidItems.lastSyncedAt,
        isActive: plaidItems.isActive,
        connectedAt: plaidItems.createdAt,
      })
      .from(plaidItems)
      .where(and(eq(plaidItems.userId, ctx.user.id), eq(plaidItems.isActive, true)));
  }),

  unlinkAccount: protectedProcedure
    .input(z.object({ itemId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await db
        .update(plaidItems)
        .set({ isActive: false, updatedAt: new Date() })
        .where(
          and(eq(plaidItems.id, input.itemId), eq(plaidItems.userId, ctx.user.id))
        );
      return { success: true };
    }),

  getFinancialScore: protectedProcedure.query(async ({ ctx }) => {
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const txns = await db
      .select()
      .from(transactions)
      .where(and(eq(transactions.userId, ctx.user.id), gte(transactions.date, cutoff)));

    let score = 70;
    const income = txns.filter((t) => t.amount > 0).reduce((a, b) => a + b.amount, 0);
    const expenses = txns.filter((t) => t.amount < 0).reduce((a, b) => a + Math.abs(b.amount), 0);
    const savingsRate = income > 0 ? (income - expenses) / income : 0;

    if (savingsRate >= 0.2) score += 15;
    else if (savingsRate >= 0.1) score += 8;
    else if (savingsRate < 0) score -= 20;

    const luxuryCategories = ["entertainment", "shopping", "subscriptions", "travel"];
    const luxurySpend = txns
      .filter((t) => t.amount < 0 && luxuryCategories.includes(t.customCategory ?? ""))
      .reduce((a, b) => a + Math.abs(b.amount), 0);
    if (luxurySpend / (expenses || 1) > 0.4) score -= 10;

    return {
      score: Math.max(0, Math.min(100, score)),
      income,
      expenses,
      savingsRate: parseFloat(savingsRate.toFixed(3)),
      transactionCount: txns.length,
      source: txns.length > 0 ? "plaid" : null,
    };
  }),

  getTransactions: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(500).default(50),
        offset: z.number().min(0).default(0),
        category: z.string().optional(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      const q = db
        .select()
        .from(transactions)
        .where(eq(transactions.userId, ctx.user.id))
        .orderBy(desc(transactions.date))
        .limit(input?.limit ?? 50)
        .offset(input?.offset ?? 0);
      return q;
    }),

  syncTransactions: protectedProcedure.mutation(async ({ ctx }) => {
    const items = await db
      .select()
      .from(plaidItems)
      .where(and(eq(plaidItems.userId, ctx.user.id), eq(plaidItems.isActive, true)));

    if (items.length === 0) {
      return { synced: 0, message: "No linked accounts to sync." };
    }

    const client = await getPlaidClient();
    if (!client) {
      return { synced: 0, message: "Plaid not configured. Transactions not synced." };
    }

    let totalSynced = 0;
    for (const item of items) {
      try {
        const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
        const today = new Date().toISOString().slice(0, 10);
        const { data } = await client.transactionsGet({
          access_token: item.plaidAccessToken,
          start_date: cutoff,
          end_date: today,
        });
        for (const tx of data.transactions) {
          await db
            .insert(transactions)
            .values({
              userId: ctx.user.id,
              plaidTransactionId: tx.transaction_id,
              amount: tx.amount,
              date: tx.date,
              description: tx.name,
              merchantName: tx.merchant_name ?? null,
              plaidCategory: tx.category?.[0] ?? null,
            })
            .onConflictDoNothing();
          totalSynced++;
        }
      } catch {
        // skip failed items
      }
    }

    return { synced: totalSynced, message: `Synced ${totalSynced} transactions.` };
  }),

  createAlert: coachProcedure
    .input(
      z.object({
        clientId: z.number(),
        category: z.enum([
          "housing","food","transport","health","entertainment",
          "shopping","education","savings","income","utilities",
          "insurance","subscriptions","travel","personal_care","other",
        ]),
        thresholdAmount: z.number().positive(),
        period: z.enum(["weekly","monthly","rolling_30","rolling_120"]).default("monthly"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [alert] = await db
        .insert(spendingAlerts)
        .values({
          coachId: ctx.user.id,
          clientId: input.clientId,
          category: input.category,
          thresholdAmount: input.thresholdAmount,
          period: input.period,
          isActive: true,
        })
        .returning();
      return alert;
    }),

  getAlerts: coachProcedure.query(async ({ ctx }) => {
    return db
      .select()
      .from(spendingAlerts)
      .where(eq(spendingAlerts.coachId, ctx.user.id));
  }),

  listAlerts: coachProcedure
    .input(z.object({ clientId: z.number() }))
    .query(async ({ ctx, input }) => {
      return db
        .select()
        .from(spendingAlerts)
        .where(and(eq(spendingAlerts.coachId, ctx.user.id), eq(spendingAlerts.clientId, input.clientId)));
    }),

  updateAlert: coachProcedure
    .input(z.object({ alertId: z.number(), thresholdAmount: z.number().optional(), period: z.enum(["monthly", "weekly"]).optional(), isActive: z.boolean().optional() }))
    .mutation(async ({ ctx, input }) => {
      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (input.thresholdAmount !== undefined) updates.thresholdAmount = input.thresholdAmount;
      if (input.period !== undefined) updates.period = input.period;
      if (input.isActive !== undefined) updates.isActive = input.isActive;
      const [alert] = await db
        .update(spendingAlerts)
        .set(updates as never)
        .where(and(eq(spendingAlerts.id, input.alertId), eq(spendingAlerts.coachId, ctx.user.id)))
        .returning();
      return alert;
    }),

  deleteAlert: coachProcedure
    .input(z.object({ alertId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await db.delete(spendingAlerts).where(and(eq(spendingAlerts.id, input.alertId), eq(spendingAlerts.coachId, ctx.user.id)));
      return { success: true };
    }),
});
