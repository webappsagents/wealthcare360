/**
 * WealthCare 360 — Wellness Router
 * Handles client-side check-in persistence and history retrieval.
 */
import { TRPCError } from "@trpc/server";
import { desc, eq, gte } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "../db";
import { checkIns } from "../../drizzle/schema";
import { protectedProcedure, router } from "../_core/trpc";

export const wellnessRouter = router({
  // ── Save a daily check-in ─────────────────────────────────────────────────
  saveCheckIn: protectedProcedure
    .input(
      z.object({
        physical:      z.number().min(1).max(10).optional(),
        financial:     z.number().min(1).max(10).optional(),
        emotional:     z.number().min(1).max(10).optional(),
        social:        z.number().min(1).max(10).optional(),
        intellectual:  z.number().min(1).max(10).optional(),
        occupational:  z.number().min(1).max(10).optional(),
        environmental: z.number().min(1).max(10).optional(),
        spiritual:     z.number().min(1).max(10).optional(),
        notes:         z.string().max(1000).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Calculate overall score as average of provided scores (scale 1-10 → 0-100)
      const scores = [
        input.physical, input.financial, input.emotional, input.social,
        input.intellectual, input.occupational, input.environmental, input.spiritual,
      ].filter((s): s is number => s != null);

      const overallScore = scores.length > 0
        ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
        : null;

      await db.insert(checkIns).values({
        clientId: ctx.user.id,
        date: new Date().toISOString().split("T")[0], // YYYY-MM-DD
        physical:      input.physical      ?? null,
        financial:     input.financial     ?? null,
        emotional:     input.emotional     ?? null,
        social:        input.social        ?? null,
        intellectual:  input.intellectual  ?? null,
        occupational:  input.occupational  ?? null,
        environmental: input.environmental ?? null,
        spiritual:     input.spiritual     ?? null,
        overallScore,
        notes:         input.notes         ?? null,
      });

      return { success: true, overallScore };
    }),

  // ── Get my check-in history (last 90 days) ────────────────────────────────
  getMyCheckIns: protectedProcedure
    .input(
      z.object({
        days: z.number().min(7).max(365).default(90),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return [];

      const since = new Date();
      since.setDate(since.getDate() - (input?.days ?? 90));

      return db
        .select()
        .from(checkIns)
        .where(
          eq(checkIns.clientId, ctx.user.id)
        )
        .orderBy(desc(checkIns.createdAt))
        .limit(90);
    }),

  // ── Get latest check-in ───────────────────────────────────────────────────
  getLatestCheckIn: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return null;

    const rows = await db
      .select()
      .from(checkIns)
      .where(eq(checkIns.clientId, ctx.user.id))
      .orderBy(desc(checkIns.createdAt))
      .limit(1);

    return rows[0] ?? null;
  }),
});
