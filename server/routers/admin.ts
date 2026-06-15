/**
 * Admin Router
 * Restricted to users with role="admin".
 * Provides user management, financial data assignment, and demo dataset tools.
 */
import { z } from "zod";
import { eq, desc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { users, userProfiles, transactions } from "../../drizzle/schema";

/** Guard: throws FORBIDDEN if caller is not an admin */
function requireAdmin(role: string) {
  if (role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required." });
  }
}

// ─── Demo dataset ─────────────────────────────────────────────────────────────
// A realistic 90-day transaction history used for the one-click demo assignment.
// Categories must match the customCategory enum in schema.ts
const DEMO_TRANSACTIONS = [
  // Housing
  { merchant: "Apartment Rent",           amount: -1850,   category: "housing",       note: "Monthly rent" },
  { merchant: "Electric Bill",            amount: -95,     category: "utilities",     note: "" },
  { merchant: "Internet Service",         amount: -65,     category: "utilities",     note: "" },
  // Groceries
  { merchant: "Whole Foods Market",       amount: -127.43, category: "food",          note: "" },
  { merchant: "Trader Joe's",             amount: -89.12,  category: "food",          note: "" },
  { merchant: "Kroger",                   amount: -64.78,  category: "food",          note: "" },
  { merchant: "Costco",                   amount: -213.55, category: "food",          note: "Bulk groceries" },
  { merchant: "Whole Foods Market",       amount: -98.22,  category: "food",          note: "" },
  // Dining
  { merchant: "Chipotle Mexican Grill",   amount: -14.75,  category: "food",          note: "" },
  { merchant: "Starbucks",                amount: -6.85,   category: "food",          note: "" },
  { merchant: "Panera Bread",             amount: -12.40,  category: "food",          note: "" },
  { merchant: "Uber Eats",                amount: -38.90,  category: "food",          note: "Delivery" },
  { merchant: "Domino's Pizza",           amount: -22.15,  category: "food",          note: "" },
  { merchant: "Starbucks",                amount: -5.95,   category: "food",          note: "" },
  // Transport
  { merchant: "Shell Gas Station",        amount: -58.40,  category: "transport",     note: "" },
  { merchant: "Uber",                     amount: -18.75,  category: "transport",     note: "" },
  { merchant: "Lyft",                     amount: -24.50,  category: "transport",     note: "" },
  { merchant: "Shell Gas Station",        amount: -52.10,  category: "transport",     note: "" },
  { merchant: "City Parking",             amount: -15.00,  category: "transport",     note: "" },
  // Health
  { merchant: "CVS Pharmacy",             amount: -42.30,  category: "health",        note: "" },
  { merchant: "Planet Fitness",           amount: -24.99,  category: "health",        note: "Monthly gym" },
  { merchant: "Walgreens",                amount: -18.65,  category: "health",        note: "" },
  // Entertainment
  { merchant: "Netflix",                  amount: -15.49,  category: "entertainment", note: "Streaming" },
  { merchant: "Spotify",                  amount: -9.99,   category: "subscriptions", note: "Music" },
  { merchant: "Amazon Prime",             amount: -14.99,  category: "subscriptions", note: "" },
  { merchant: "AMC Theaters",             amount: -32.00,  category: "entertainment", note: "" },
  { merchant: "Apple App Store",          amount: -7.99,   category: "entertainment", note: "" },
  // Shopping
  { merchant: "Amazon.com",               amount: -67.43,  category: "shopping",      note: "" },
  { merchant: "Target",                   amount: -84.21,  category: "shopping",      note: "" },
  { merchant: "Amazon.com",               amount: -34.99,  category: "shopping",      note: "" },
  { merchant: "Best Buy",                 amount: -129.00, category: "shopping",      note: "" },
  { merchant: "Walmart",                  amount: -56.78,  category: "shopping",      note: "" },
  // Income
  { merchant: "Direct Deposit - Employer", amount: 3200,   category: "income",        note: "Bi-weekly paycheck" },
  { merchant: "Direct Deposit - Employer", amount: 3200,   category: "income",        note: "Bi-weekly paycheck" },
  { merchant: "Direct Deposit - Employer", amount: 3200,   category: "income",        note: "Bi-weekly paycheck" },
  { merchant: "Direct Deposit - Employer", amount: 3200,   category: "income",        note: "Bi-weekly paycheck" },
  // Savings
  { merchant: "Transfer to Savings",      amount: -500,    category: "savings",       note: "Monthly savings" },
  { merchant: "Robinhood Investment",      amount: -200,    category: "savings",       note: "Stock purchase" },
  // Education
  { merchant: "Coursera",                 amount: -49.00,  category: "education",     note: "Online course" },
  { merchant: "Audible",                  amount: -14.95,  category: "education",     note: "Audiobooks" },
  // Personal care
  { merchant: "Great Clips",              amount: -25.00,  category: "personal_care", note: "Haircut" },
  { merchant: "Ulta Beauty",              amount: -43.20,  category: "personal_care", note: "" },
] as const;

type DemoCategory = typeof DEMO_TRANSACTIONS[number]["category"];

function buildDemoRows(userId: number) {
  const now = Date.now();
  const MS_PER_DAY = 86_400_000;
  return DEMO_TRANSACTIONS.map((t, i) => {
    // Spread transactions across the past 90 days
    const daysAgo = Math.floor((i / DEMO_TRANSACTIONS.length) * 88) + 1;
    const date = new Date(now - daysAgo * MS_PER_DAY);
    const dateStr = date.toISOString().split("T")[0];
    return {
      userId,
      date: dateStr,
      description: t.merchant,
      merchantName: t.merchant,
      amount: t.amount,
      customCategory: t.category as DemoCategory,
      notes: t.note || undefined,
      currency: "USD" as const,
      pending: false,
    };
  });
}

export const adminRouter = router({
  /**
   * Get all users with their profile summary.
   * Supports optional search by name or email.
   */
  getAllUsers: protectedProcedure
    .input(z.object({ search: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      requireAdmin(ctx.user.role);
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

      const rows = await db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          loginMethod: users.loginMethod,
          avatarUrl: users.avatarUrl,
          createdAt: users.createdAt,
          lastSignedIn: users.lastSignedIn,
          displayName: userProfiles.displayName,
          phone: userProfiles.phone,
          birthday: userProfiles.birthday,
          occupation: userProfiles.occupation,
          incomeRange: userProfiles.incomeRange,
          onboardingCompleted: userProfiles.onboardingCompleted,
          primaryGoal: userProfiles.primaryGoal,
          wantsBank: userProfiles.wantsBank,
          wantsFitness: userProfiles.wantsFitness,
        })
        .from(users)
        .leftJoin(userProfiles, eq(userProfiles.userId, users.id))
        .orderBy(desc(users.createdAt));

      const search = input.search?.toLowerCase().trim();
      if (!search) return rows;

      return rows.filter((u) => {
        const name = (u.displayName ?? u.name ?? "").toLowerCase();
        const email = (u.email ?? "").toLowerCase();
        return name.includes(search) || email.includes(search);
      });
    }),

  /**
   * Get transaction count for a specific user (to show in admin panel).
   */
  getUserTransactionCount: protectedProcedure
    .input(z.object({ userId: z.number() }))
    .query(async ({ ctx, input }) => {
      requireAdmin(ctx.user.role);
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

      const rows = await db
        .select({ id: transactions.id })
        .from(transactions)
        .where(eq(transactions.userId, input.userId));

      return { count: rows.length };
    }),

  /**
   * Assign demo financial dataset to a specific user.
   * Clears existing transactions for that user first, then inserts the demo set.
   */
  assignDemoDataset: protectedProcedure
    .input(z.object({ userId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      requireAdmin(ctx.user.role);
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

      // Verify target user exists
      const [targetUser] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, input.userId))
        .limit(1);
      if (!targetUser) throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });

      // Clear all existing transactions for this user before inserting demo data
      await db
        .delete(transactions)
        .where(eq(transactions.userId, input.userId));

      // Insert demo rows
      const rows = buildDemoRows(input.userId);
      await db.insert(transactions).values(rows);

      return { success: true, inserted: rows.length };
    }),

  /**
   * Clear all transactions for a user (admin reset).
   */
  clearUserTransactions: protectedProcedure
    .input(z.object({ userId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      requireAdmin(ctx.user.role);
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

      await db.delete(transactions).where(eq(transactions.userId, input.userId));
      return { success: true };
    }),
});
