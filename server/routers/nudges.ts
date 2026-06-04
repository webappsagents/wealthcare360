/**
 * server/routers/nudges.ts
 * ──────────────────────────────────────────────────────────────────────────────
 * Smart Nudges router — exposes AI-generated proactive notifications to the
 * frontend. Nudges are written by the daily cron job (scheduler.ts) and the
 * Fitbit/Plaid webhook handlers.
 */

import { z } from "zod";
import { eq, and, isNull, desc } from "drizzle-orm";
import { getDb } from "../db";
import { smartNudges } from "../../drizzle/schema";
import { protectedProcedure, router } from "../_core/trpc";
import { TRPCError } from "@trpc/server";

export const nudgesRouter = router({
  // ── Get recent nudges for the current user ────────────────────────────────
  list: protectedProcedure
    .input(z.object({ limit: z.number().min(1).max(50).default(20) }).optional())
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return [];

      const rows = await db
        .select()
        .from(smartNudges)
        .where(eq(smartNudges.userId, ctx.user.id))
        .orderBy(desc(smartNudges.triggeredAt))
        .limit(input?.limit ?? 20);

      return rows;
    }),

  // ── Get unread count ──────────────────────────────────────────────────────
  unreadCount: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return { count: 0 };

    const rows = await db
      .select({ id: smartNudges.id })
      .from(smartNudges)
      .where(and(
        eq(smartNudges.userId, ctx.user.id),
        isNull(smartNudges.readAt)
      ));

    return { count: rows.length };
  }),

  // ── Mark a single nudge as read ───────────────────────────────────────────
  markRead: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db
        .update(smartNudges)
        .set({ readAt: new Date() })
        .where(and(
          eq(smartNudges.id, input.id),
          eq(smartNudges.userId, ctx.user.id) // ensure ownership
        ));

      return { ok: true };
    }),

  // ── Mark all nudges as read ───────────────────────────────────────────────
  markAllRead: protectedProcedure.mutation(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    await db
      .update(smartNudges)
      .set({ readAt: new Date() })
      .where(and(
        eq(smartNudges.userId, ctx.user.id),
        isNull(smartNudges.readAt)
      ));

    return { ok: true };
  }),
});
