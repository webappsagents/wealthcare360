import { eq, and, gte, like, desc, SQL } from "drizzle-orm";
import { db } from "@workspace/db";
import { transactions, coachClientAccess } from "@workspace/db";
import { router, protectedProcedure } from "../trpc.js";
import { z } from "zod";

const categoryEnum = z.enum([
  "housing",
  "food",
  "transport",
  "health",
  "entertainment",
  "shopping",
  "education",
  "savings",
  "income",
  "utilities",
  "insurance",
  "subscriptions",
  "travel",
  "personal_care",
  "other",
]);

export const transactionsRouter = router({
  getTransactions: protectedProcedure
    .input(
      z.object({
        clientId: z.number().optional(),
        category: categoryEnum.optional(),
        search: z.string().max(100).optional(),
        limit: z.number().min(1).max(500).default(120),
      })
    )
    .query(async ({ ctx, input }) => {
      let targetUserId = ctx.user.id;

      if (input.clientId && input.clientId !== ctx.user.id) {
        const access = await db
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

        if (!access.length) {
          throw new Error("Access denied");
        }
        targetUserId = input.clientId;
      }

      const cutoff = new Date(Date.now() - 120 * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);

      const conditions: SQL[] = [
        eq(transactions.userId, targetUserId),
        gte(transactions.date, cutoff),
      ];

      if (input.category) {
        conditions.push(eq(transactions.customCategory, input.category));
      }

      if (input.search) {
        conditions.push(
          like(transactions.description, `%${input.search}%`)
        );
      }

      return db
        .select()
        .from(transactions)
        .where(and(...conditions))
        .orderBy(desc(transactions.date))
        .limit(input.limit);
    }),

  getSpendingSummary: protectedProcedure.query(async ({ ctx }) => {
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const rows = await db
      .select()
      .from(transactions)
      .where(and(eq(transactions.userId, ctx.user.id), gte(transactions.date, cutoff)))
      .orderBy(desc(transactions.date));

    let totalIncome = 0;
    let totalSpend = 0;
    const categoryMap: Record<string, number> = {};
    for (const tx of rows) {
      if (tx.amount < 0) {
        totalIncome += Math.abs(tx.amount);
      } else {
        totalSpend += tx.amount;
        const cat = tx.customCategory ?? "other";
        categoryMap[cat] = (categoryMap[cat] ?? 0) + tx.amount;
      }
    }
    const categories = Object.entries(categoryMap)
      .map(([category, total]) => ({ category, total }))
      .sort((a, b) => b.total - a.total);

    return { totalIncome, totalSpend, netFlow: totalIncome - totalSpend, categories };
  }),

  seedDemoTransactions: protectedProcedure.mutation(async ({ ctx }) => {
    const existing = await db
      .select({ id: transactions.id })
      .from(transactions)
      .where(eq(transactions.userId, ctx.user.id))
      .limit(1);
    if (existing.length > 0) return { message: "You already have transactions. Seed skipped." };

    const categories = ["food", "transport", "entertainment", "shopping", "health", "utilities"] as const;
    const merchants = ["Whole Foods", "Uber", "Netflix", "Amazon", "CVS", "Comcast", "Starbucks", "Target", "Spotify", "Gym"];
    const rows = Array.from({ length: 20 }, (_, i) => {
      const daysAgo = Math.floor(Math.random() * 60);
      const date = new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10);
      const cat = categories[Math.floor(Math.random() * categories.length)];
      const merchant = merchants[Math.floor(Math.random() * merchants.length)];
      const amount = parseFloat((Math.random() * 150 + 5).toFixed(2));
      return { userId: ctx.user.id, date, description: merchant, merchantName: merchant, amount, customCategory: cat };
    });
    await db.insert(transactions).values(rows);
    return { message: `Seeded ${rows.length} demo transactions.` };
  }),

  categorizeTransaction: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        category: categoryEnum,
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [updated] = await db
        .update(transactions)
        .set({ customCategory: input.category, updatedAt: new Date() })
        .where(
          and(
            eq(transactions.id, input.id),
            eq(transactions.userId, ctx.user.id)
          )
        )
        .returning();
      return updated;
    }),
});
