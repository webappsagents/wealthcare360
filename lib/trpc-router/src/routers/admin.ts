import { eq, like, desc, and } from "drizzle-orm";
import { db } from "@workspace/db";
import { users, userProfiles, transactions } from "@workspace/db";
import { router, adminProcedure } from "../trpc.js";
import { z } from "zod";
import { sql } from "drizzle-orm";

const DEMO_MERCHANTS = [
  { name: "Whole Foods", category: "food" as const },
  { name: "Amazon", category: "shopping" as const },
  { name: "Netflix", category: "subscriptions" as const },
  { name: "Shell Gas", category: "transport" as const },
  { name: "CVS Pharmacy", category: "health" as const },
  { name: "AT&T", category: "utilities" as const },
  { name: "Spotify", category: "subscriptions" as const },
  { name: "Uber", category: "transport" as const },
  { name: "Salary Deposit", category: "income" as const },
  { name: "Rent", category: "housing" as const },
];

function randomAmount(min: number, max: number) {
  return parseFloat((Math.random() * (max - min) + min).toFixed(2));
}

function randomDate(daysBack: number): string {
  const d = new Date(Date.now() - Math.random() * daysBack * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

export const adminRouter = router({
  getAllUsers: adminProcedure
    .input(z.object({ search: z.string().optional() }))
    .query(async ({ input }) => {
      const allUsers = await db
        .select({
          id: users.id,
          openId: users.openId,
          name: users.name,
          email: users.email,
          role: users.role,
          loginMethod: users.loginMethod,
          createdAt: users.createdAt,
          lastSignedIn: users.lastSignedIn,
        })
        .from(users)
        .orderBy(desc(users.createdAt));

      if (input.search) {
        const s = input.search.toLowerCase();
        return allUsers.filter(
          (u) =>
            u.name?.toLowerCase().includes(s) ||
            u.email?.toLowerCase().includes(s)
        );
      }
      return allUsers;
    }),

  getUserTransactionCount: adminProcedure
    .input(z.object({ userId: z.number() }))
    .query(async ({ input }) => {
      const rows = await db
        .select()
        .from(transactions)
        .where(eq(transactions.userId, input.userId));
      return { count: rows.length };
    }),

  assignDemoDataset: adminProcedure
    .input(z.object({ userId: z.number() }))
    .mutation(async ({ input }) => {
      await db
        .delete(transactions)
        .where(eq(transactions.userId, input.userId));

      const rows = Array.from({ length: 60 }, (_, i) => {
        const merchant = DEMO_MERCHANTS[i % DEMO_MERCHANTS.length];
        return {
          userId: input.userId,
          date: randomDate(120),
          description: merchant.name,
          merchantName: merchant.name,
          amount:
            merchant.category === "income"
              ? randomAmount(2000, 5000)
              : -randomAmount(10, 200),
          currency: "USD" as const,
          customCategory: merchant.category,
          pending: false,
        };
      });

      await db.insert(transactions).values(rows);

      return { success: true, inserted: rows.length };
    }),

  clearUserTransactions: adminProcedure
    .input(z.object({ userId: z.number() }))
    .mutation(async ({ input }) => {
      await db
        .delete(transactions)
        .where(eq(transactions.userId, input.userId));
      return { success: true };
    }),
});
