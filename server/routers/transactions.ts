/**
 * WealthCare 360 — Transactions Router
 * Provides 120-day transaction viewing and categorization for clients and coaches.
 * Access rules:
 *   - Clients can view/categorize their own transactions.
 *   - Coaches can view (read-only) and categorize transactions for clients they have active access to.
 *   - Seed endpoint available for demo data generation.
 */
import { TRPCError } from "@trpc/server";
import { and, desc, eq, gte, like, or, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "../db";
import { coachClientAccess, transactions } from "../../drizzle/schema";
import { protectedProcedure, router } from "../_core/trpc";

const CUSTOM_CATEGORIES = [
  "housing", "food", "transport", "health", "entertainment",
  "shopping", "education", "savings", "income", "utilities",
  "insurance", "subscriptions", "travel", "personal_care", "other",
] as const;

// Helper: get date 120 days ago as YYYY-MM-DD string
function get120DaysAgo(): string {
  const d = new Date();
  d.setDate(d.getDate() - 120);
  return d.toISOString().slice(0, 10);
}

// Helper: verify coach has active access to client
async function assertCoachAccess(db: Awaited<ReturnType<typeof getDb>>, coachId: number, clientId: number) {
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
  const access = await db
    .select()
    .from(coachClientAccess)
    .where(
      and(
        eq(coachClientAccess.coachId, coachId),
        eq(coachClientAccess.clientId, clientId),
        eq(coachClientAccess.status, "active")
      )
    )
    .limit(1);
  if (!access[0]) throw new TRPCError({ code: "FORBIDDEN", message: "No active coach access to this client" });
}

export const transactionsRouter = router({

  // ── Get transactions (120-day window) ─────────────────────────────────────
  getTransactions: protectedProcedure
    .input(z.object({
      clientId: z.number().optional(),      // coach passes to view client's transactions
      category: z.enum(CUSTOM_CATEGORIES).optional(),
      search: z.string().max(100).optional(),
      limit: z.number().min(1).max(500).default(200),
      offset: z.number().min(0).default(0),
    }).optional())
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const isCoach = ctx.user.role === "coach" || ctx.user.role === "admin";
      const targetUserId = (isCoach && input?.clientId) ? input.clientId : ctx.user.id;

      // Coach must have active access to view client transactions
      if (isCoach && input?.clientId && input.clientId !== ctx.user.id) {
        await assertCoachAccess(db, ctx.user.id, input.clientId);
      }

      const cutoff = get120DaysAgo();
      const limit = input?.limit ?? 200;
      const offset = input?.offset ?? 0;

      let rows = await db
        .select()
        .from(transactions)
        .where(
          and(
            eq(transactions.userId, targetUserId),
            gte(transactions.date, cutoff)
          )
        )
        .orderBy(desc(transactions.date))
        .limit(limit + 1)
        .offset(offset);

      // Apply category filter in-memory (simpler than complex SQL)
      if (input?.category) {
        rows = rows.filter(r => r.customCategory === input.category);
      }

      // Apply search filter in-memory
      if (input?.search) {
        const q = input.search.toLowerCase();
        rows = rows.filter(r =>
          r.description.toLowerCase().includes(q) ||
          (r.merchantName?.toLowerCase().includes(q) ?? false)
        );
      }

      const hasMore = rows.length > limit;
      return {
        transactions: rows.slice(0, limit),
        hasMore,
        cutoffDate: cutoff,
      };
    }),

  // ── Categorize a transaction ──────────────────────────────────────────────
  categorizeTransaction: protectedProcedure
    .input(z.object({
      transactionId: z.number(),
      category: z.enum(CUSTOM_CATEGORIES),
      notes: z.string().max(500).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [txn] = await db
        .select()
        .from(transactions)
        .where(eq(transactions.id, input.transactionId))
        .limit(1);

      if (!txn) throw new TRPCError({ code: "NOT_FOUND" });

      // Coaches can categorize for their clients; clients can only categorize their own
      const isCoach = ctx.user.role === "coach" || ctx.user.role === "admin";
      if (txn.userId !== ctx.user.id) {
        if (!isCoach) throw new TRPCError({ code: "FORBIDDEN" });
        await assertCoachAccess(db, ctx.user.id, txn.userId);
      }

      await db
        .update(transactions)
        .set({
          customCategory: input.category,
          notes: input.notes ?? txn.notes,
        })
        .where(eq(transactions.id, input.transactionId));

      return { success: true };
    }),

  // ── Get spending summary by category ─────────────────────────────────────
  getSpendingSummary: protectedProcedure
    .input(z.object({
      clientId: z.number().optional(),
    }).optional())
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const isCoach = ctx.user.role === "coach" || ctx.user.role === "admin";
      const targetUserId = (isCoach && input?.clientId) ? input.clientId : ctx.user.id;

      if (isCoach && input?.clientId && input.clientId !== ctx.user.id) {
        await assertCoachAccess(db, ctx.user.id, input.clientId);
      }

      const cutoff = get120DaysAgo();

      const rows = await db
        .select()
        .from(transactions)
        .where(
          and(
            eq(transactions.userId, targetUserId),
            gte(transactions.date, cutoff)
          )
        );

      // Aggregate by category
      const summary: Record<string, { total: number; count: number }> = {};
      let totalSpend = 0;
      let totalIncome = 0;

      for (const row of rows) {
        const cat = row.customCategory ?? row.plaidCategory ?? "other";
        if (!summary[cat]) summary[cat] = { total: 0, count: 0 };
        summary[cat].total += row.amount;
        summary[cat].count += 1;
        if (row.amount > 0) totalSpend += row.amount;
        else totalIncome += Math.abs(row.amount);
      }

      const categories = Object.entries(summary)
        .map(([category, { total, count }]) => ({ category, total: Math.round(total * 100) / 100, count }))
        .sort((a, b) => b.total - a.total);

      return {
        categories,
        totalSpend: Math.round(totalSpend * 100) / 100,
        totalIncome: Math.round(totalIncome * 100) / 100,
        netFlow: Math.round((totalIncome - totalSpend) * 100) / 100,
        transactionCount: rows.length,
        cutoffDate: cutoff,
      };
    }),

  // ── Seed demo transactions (for testing/demo purposes) ───────────────────
  seedDemoTransactions: protectedProcedure
    .mutation(async ({ ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Check if user already has transactions
      const existing = await db
        .select()
        .from(transactions)
        .where(eq(transactions.userId, ctx.user.id))
        .limit(1);

      if (existing.length > 0) {
        return { success: true, message: "Demo data already exists", seeded: 0 };
      }

      const merchants = [
        { name: "Whole Foods Market", category: "food", amount: 87.43 },
        { name: "Netflix", category: "subscriptions", amount: 15.99 },
        { name: "Shell Gas Station", category: "transport", amount: 62.10 },
        { name: "Amazon", category: "shopping", amount: 134.99 },
        { name: "CVS Pharmacy", category: "health", amount: 28.50 },
        { name: "Spotify", category: "subscriptions", amount: 9.99 },
        { name: "Starbucks", category: "food", amount: 6.75 },
        { name: "Rent Payment", category: "housing", amount: 1850.00 },
        { name: "Electric Bill", category: "utilities", amount: 94.20 },
        { name: "Planet Fitness", category: "health", amount: 24.99 },
        { name: "Uber", category: "transport", amount: 18.40 },
        { name: "Target", category: "shopping", amount: 76.32 },
        { name: "Chipotle", category: "food", amount: 12.85 },
        { name: "Apple iCloud", category: "subscriptions", amount: 2.99 },
        { name: "State Farm Insurance", category: "insurance", amount: 142.00 },
        { name: "Salary Deposit", category: "income", amount: -3200.00 },
        { name: "Freelance Payment", category: "income", amount: -850.00 },
        { name: "Trader Joe's", category: "food", amount: 54.67 },
        { name: "Southwest Airlines", category: "travel", amount: 312.00 },
        { name: "Haircut - Great Clips", category: "personal_care", amount: 22.00 },
        { name: "Coursera Subscription", category: "education", amount: 49.00 },
        { name: "Savings Transfer", category: "savings", amount: 500.00 },
        { name: "Water Bill", category: "utilities", amount: 38.50 },
        { name: "Walgreens", category: "health", amount: 19.87 },
        { name: "McDonald's", category: "food", amount: 8.43 },
      ];

      const today = new Date();
      const records = [];

      for (let i = 0; i < 120; i++) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().slice(0, 10);

        // 1-3 transactions per day
        const count = Math.floor(Math.random() * 3) + 1;
        for (let j = 0; j < count; j++) {
          const m = merchants[Math.floor(Math.random() * merchants.length)];
          const variance = (Math.random() - 0.5) * 0.2 * m.amount;
          records.push({
            userId: ctx.user.id,
            date: dateStr,
            description: m.name,
            merchantName: m.name,
            amount: Math.round((m.amount + variance) * 100) / 100,
            currency: "USD",
            customCategory: m.category as any,
            pending: false,
            accountName: "Chase Checking ••4521",
          });
        }
      }

      // Insert in batches of 50
      for (let i = 0; i < records.length; i += 50) {
        await db.insert(transactions).values(records.slice(i, i + 50));
      }

      return { success: true, message: `Seeded ${records.length} demo transactions`, seeded: records.length };
    }),
});
