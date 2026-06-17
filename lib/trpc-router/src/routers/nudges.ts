import { eq, and, isNull, desc } from "drizzle-orm";
import { db } from "@workspace/db";
import { smartNudges } from "@workspace/db";
import { router, protectedProcedure } from "../trpc.js";
import { z } from "zod";

export const nudgesRouter = router({
  list: protectedProcedure
    .input(z.object({ limit: z.number().min(1).max(50).default(20) }))
    .query(async ({ ctx, input }) => {
      return db
        .select()
        .from(smartNudges)
        .where(eq(smartNudges.userId, ctx.user.id))
        .orderBy(desc(smartNudges.triggeredAt))
        .limit(input.limit);
    }),

  unreadCount: protectedProcedure.query(async ({ ctx }) => {
    const rows = await db
      .select()
      .from(smartNudges)
      .where(
        and(eq(smartNudges.userId, ctx.user.id), isNull(smartNudges.readAt))
      );
    return { count: rows.length };
  }),

  markRead: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await db
        .update(smartNudges)
        .set({ readAt: new Date() })
        .where(
          and(
            eq(smartNudges.id, input.id),
            eq(smartNudges.userId, ctx.user.id)
          )
        );
      return { success: true };
    }),

  markAllRead: protectedProcedure.mutation(async ({ ctx }) => {
    await db
      .update(smartNudges)
      .set({ readAt: new Date() })
      .where(
        and(eq(smartNudges.userId, ctx.user.id), isNull(smartNudges.readAt))
      );
    return { success: true };
  }),
});
