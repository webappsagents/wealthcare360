/**
 * server/plaid.ts
 * ──────────────────────────────────────────────────────────────────────────────
 * Plaid integration: webhook handler + transaction sync helpers.
 *
 * Supported Plaid webhook types:
 *   TRANSACTIONS / SYNC_UPDATES_AVAILABLE  → trigger incremental sync
 *   TRANSACTIONS / DEFAULT_UPDATE          → trigger incremental sync
 *   TRANSACTIONS / HISTORICAL_UPDATE       → trigger full 120-day sync
 *   ITEM / ERROR                           → mark item inactive
 *
 * Plaid API docs: https://plaid.com/docs/api/
 */

import type { Express, Request, Response } from "express";
import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { getDb } from "./db";
import { plaidItems, transactions, spendingAlerts, users } from "../drizzle/schema";
import { notifyOwner } from "./_core/notification";

// ─── Types ────────────────────────────────────────────────────────────────────

interface PlaidTransaction {
  transaction_id: string;
  account_id: string;
  date: string;
  name: string;
  merchant_name?: string | null;
  amount: number; // Plaid: positive = debit, negative = credit (same as our schema)
  iso_currency_code?: string | null;
  personal_finance_category?: { primary: string; detailed: string } | null;
  category?: string[] | null;
  pending: boolean;
}

interface PlaidSyncResponse {
  added: PlaidTransaction[];
  modified: PlaidTransaction[];
  removed: { transaction_id: string }[];
  next_cursor: string;
  has_more: boolean;
}

// ─── Plaid API helper ─────────────────────────────────────────────────────────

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
    throw new Error(`Plaid API error ${res.status}: ${err}`);
  }

  return res.json() as Promise<T>;
}

// ─── Map Plaid category → our customCategory enum ────────────────────────────

function mapPlaidCategory(
  pfcPrimary?: string | null,
  legacyCategory?: string[] | null
): string {
  const primary = (pfcPrimary ?? legacyCategory?.[0] ?? "").toLowerCase();

  if (primary.includes("food") || primary.includes("restaurant") || primary.includes("groceries"))
    return "food";
  if (primary.includes("transport") || primary.includes("travel") || primary.includes("taxi") || primary.includes("gas"))
    return "transport";
  if (primary.includes("health") || primary.includes("medical") || primary.includes("pharmacy"))
    return "health";
  if (primary.includes("entertainment") || primary.includes("recreation"))
    return "entertainment";
  if (primary.includes("shopping") || primary.includes("retail") || primary.includes("merchandise"))
    return "shopping";
  if (primary.includes("education"))
    return "education";
  if (primary.includes("housing") || primary.includes("rent") || primary.includes("mortgage"))
    return "housing";
  if (primary.includes("utilities") || primary.includes("utility"))
    return "utilities";
  if (primary.includes("insurance"))
    return "insurance";
  if (primary.includes("subscription") || primary.includes("service"))
    return "subscriptions";
  if (primary.includes("personal") || primary.includes("beauty") || primary.includes("spa"))
    return "personal_care";
  if (primary.includes("income") || primary.includes("payroll") || primary.includes("deposit"))
    return "income";
  if (primary.includes("savings") || primary.includes("transfer"))
    return "savings";

  return "other";
}

// ─── Core sync function ───────────────────────────────────────────────────────

export async function syncTransactionsForItem(
  itemId: number,
  accessToken: string,
  userId: number,
  cursor?: string | null
): Promise<{ added: number; modified: number; removed: number; newCursor: string }> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  let currentCursor = cursor ?? "";
  let totalAdded = 0;
  let totalModified = 0;
  let totalRemoved = 0;
  let hasMore = true;

  while (hasMore) {
    const syncRes = await plaidRequest<PlaidSyncResponse>("/transactions/sync", {
      access_token: accessToken,
      cursor: currentCursor || undefined,
      count: 500,
    });

    // Process added transactions
    for (const txn of syncRes.added) {
      const category = mapPlaidCategory(
        txn.personal_finance_category?.primary,
        txn.category
      );

      await db
        .insert(transactions)
        .values({
          userId,
          plaidTransactionId: txn.transaction_id,
          accountId: txn.account_id,
          date: txn.date,
          description: txn.name,
          merchantName: txn.merchant_name ?? undefined,
          amount: txn.amount,
          currency: txn.iso_currency_code ?? "USD",
          plaidCategory: txn.personal_finance_category?.primary ?? txn.category?.[0],
          customCategory: category as any,
          pending: txn.pending,
        })
        .onDuplicateKeyUpdate({
          set: {
            pending: txn.pending,
            amount: txn.amount,
            merchantName: txn.merchant_name ?? undefined,
          },
        });

      totalAdded++;
    }

    // Process modified transactions
    for (const txn of syncRes.modified) {
      await db
        .update(transactions)
        .set({
          amount: txn.amount,
          pending: txn.pending,
          merchantName: txn.merchant_name ?? undefined,
        })
        .where(eq(transactions.plaidTransactionId, txn.transaction_id));

      totalModified++;
    }

    // Process removed transactions
    if (syncRes.removed.length > 0) {
      const ids = syncRes.removed.map((r) => r.transaction_id);
      await db
        .delete(transactions)
        .where(inArray(transactions.plaidTransactionId, ids));

      totalRemoved += syncRes.removed.length;
    }

    currentCursor = syncRes.next_cursor;
    hasMore = syncRes.has_more;
  }

  // Update the item's cursor and lastSyncedAt
  await db
    .update(plaidItems)
    .set({ syncCursor: currentCursor, lastSyncedAt: new Date() })
    .where(eq(plaidItems.id, itemId));

  return {
    added: totalAdded,
    modified: totalModified,
    removed: totalRemoved,
    newCursor: currentCursor,
  };
}

// ─── Spending alert checker ───────────────────────────────────────────────────

export async function checkSpendingAlerts(userId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;

  // Get all active alerts for this user (as a client)
  const alerts = await db
    .select()
    .from(spendingAlerts)
    .where(and(eq(spendingAlerts.clientId, userId), eq(spendingAlerts.isActive, true)));

  if (alerts.length === 0) return;

  const now = new Date();

  for (const alert of alerts) {
    // Calculate the start date for the period
    let startDate: Date;
    if (alert.period === "weekly") {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (alert.period === "monthly") {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (alert.period === "rolling_30") {
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else {
      startDate = new Date(now.getTime() - 120 * 24 * 60 * 60 * 1000);
    }

    const startDateStr = startDate.toISOString().split("T")[0];

    // Sum spending in this category for the period
    const result = await db
      .select({ total: sql<number>`COALESCE(SUM(amount), 0)` })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          eq(transactions.customCategory, alert.category as any),
          gte(transactions.date, startDateStr),
          eq(transactions.pending, false)
        )
      );

    const totalSpent = Number(result[0]?.total ?? 0);

    if (totalSpent >= alert.thresholdAmount) {
      // Check if we already fired this alert recently (within 24h)
      const lastFired = alert.lastFiredAt;
      const hoursSinceFired = lastFired
        ? (now.getTime() - lastFired.getTime()) / (1000 * 60 * 60)
        : Infinity;

      if (hoursSinceFired < 24) continue;

      // Get client and coach names
      const [client] = await db
        .select({ name: users.name })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      const [coach] = await db
        .select({ name: users.name })
        .from(users)
        .where(eq(users.id, alert.coachId))
        .limit(1);

      const categoryLabel =
        alert.category.charAt(0).toUpperCase() + alert.category.slice(1).replace("_", " ");

      // Fire notification to coach
      await notifyOwner({
        title: `💰 Spending Alert: ${client?.name ?? "Client"} — ${categoryLabel}`,
        content: `${client?.name ?? "Your client"} has spent $${totalSpent.toFixed(2)} on ${categoryLabel} this ${alert.period.replace("_", " ")}, exceeding the $${alert.thresholdAmount.toFixed(2)} threshold you set.\n\nReview their transactions in the Coach Portal to discuss this with them.`,
      });

      // Update lastFiredAt
      await db
        .update(spendingAlerts)
        .set({ lastFiredAt: now })
        .where(eq(spendingAlerts.id, alert.id));
    }
  }
}

// ─── Express webhook route registration ──────────────────────────────────────

export function registerPlaidWebhook(app: Express): void {
  // POST /api/plaid/webhook — receives Plaid webhook events
  app.post("/api/plaid/webhook", async (req: Request, res: Response) => {
    try {
      const { webhook_type, webhook_code, item_id } = req.body ?? {};

      console.log(`[Plaid Webhook] ${webhook_type}/${webhook_code} for item ${item_id}`);

      const db = await getDb();
      if (!db) {
        res.status(200).json({ ok: true });
        return;
      }

      if (webhook_type === "TRANSACTIONS") {
        if (
          webhook_code === "SYNC_UPDATES_AVAILABLE" ||
          webhook_code === "DEFAULT_UPDATE" ||
          webhook_code === "HISTORICAL_UPDATE"
        ) {
          // Find the plaid item in our DB
          const [item] = await db
            .select()
            .from(plaidItems)
            .where(and(eq(plaidItems.plaidItemId, item_id), eq(plaidItems.isActive, true)))
            .limit(1);

          if (item) {
            // Run sync asynchronously (don't block the webhook response)
            syncTransactionsForItem(
              item.id,
              item.plaidAccessToken,
              item.userId,
              item.syncCursor
            )
              .then((result) => {
                console.log(
                  `[Plaid Sync] Item ${item_id}: +${result.added} ~${result.modified} -${result.removed}`
                );
                // Check spending alerts after sync
                return checkSpendingAlerts(item.userId);
              })
              .catch((err) => {
                console.error(`[Plaid Sync Error]`, err);
              });
          }
        }
      } else if (webhook_type === "ITEM" && webhook_code === "ERROR") {
        // Mark item as inactive
        await db
          .update(plaidItems)
          .set({ isActive: false })
          .where(eq(plaidItems.plaidItemId, item_id));

        console.log(`[Plaid] Item ${item_id} marked inactive due to error`);
      }

      res.status(200).json({ ok: true });
    } catch (err) {
      console.error("[Plaid Webhook Error]", err);
      res.status(200).json({ ok: true }); // Always 200 to Plaid
    }
  });

  console.log("[Plaid] Webhook route registered at POST /api/plaid/webhook");
}
