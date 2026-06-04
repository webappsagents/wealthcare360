/**
 * Goals Router
 * Full CRUD for user wellness goals — persisted to the goals table.
 * All queries are scoped to ctx.user.id (clientId) so users only see their own goals.
 */
import { z } from "zod";
import { eq, and, desc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { goals } from "../../drizzle/schema";

const DIMENSION_VALUES = [
  "physical", "financial", "emotional", "social",
  "intellectual", "occupational", "environmental", "spiritual",
] as const;

const STATUS_VALUES = ["active", "completed", "paused", "cancelled"] as const;

export const goalsRouter = router({
  /**
   * Get all goals for the current user, ordered by most recently created.
   */
  getGoals: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

    const rows = await db
      .select()
      .from(goals)
      .where(eq(goals.clientId, ctx.user.id))
      .orderBy(desc(goals.createdAt));

    return rows.map((g) => ({
      id: g.id,
      dimension: g.dimension,
      title: g.title,
      description: g.description ?? "",
      targetDate: g.targetDate ? g.targetDate.getTime() : null,
      progress: g.progress,
      status: g.status,
      milestones: (g.milestones ?? []) as { label: string; completed: boolean }[],
      coachNotes: g.coachNotes ?? "",
      createdAt: g.createdAt.getTime(),
      updatedAt: g.updatedAt.getTime(),
    }));
  }),

  /**
   * Get a single goal by ID — only accessible by the goal's owner.
   */
  getGoal: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

      const [goal] = await db
        .select()
        .from(goals)
        .where(and(eq(goals.id, input.id), eq(goals.clientId, ctx.user.id)))
        .limit(1);

      if (!goal) throw new TRPCError({ code: "NOT_FOUND", message: "Goal not found" });

      return {
        id: goal.id,
        dimension: goal.dimension,
        title: goal.title,
        description: goal.description ?? "",
        targetDate: goal.targetDate ? goal.targetDate.getTime() : null,
        progress: goal.progress,
        status: goal.status,
        milestones: (goal.milestones ?? []) as { label: string; completed: boolean }[],
        coachNotes: goal.coachNotes ?? "",
        createdAt: goal.createdAt.getTime(),
        updatedAt: goal.updatedAt.getTime(),
      };
    }),

  /**
   * Create a new goal for the current user.
   */
  createGoal: protectedProcedure
    .input(z.object({
      dimension: z.enum(DIMENSION_VALUES),
      title: z.string().min(1).max(200),
      description: z.string().max(1000).optional(),
      targetDate: z.number().optional().nullable(),
      milestones: z.array(z.object({
        label: z.string().max(200),
        completed: z.boolean(),
      })).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

      await db.insert(goals).values({
        clientId: ctx.user.id,
        dimension: input.dimension,
        title: input.title,
        description: input.description ?? null,
        targetDate: input.targetDate ? new Date(input.targetDate) : null,
        milestones: input.milestones ?? [],
        progress: 0,
        status: "active",
      });

      return { success: true };
    }),

  /**
   * Update a goal — only the owner can update.
   */
  updateGoal: protectedProcedure
    .input(z.object({
      id: z.number(),
      title: z.string().min(1).max(200).optional(),
      description: z.string().max(1000).optional().nullable(),
      targetDate: z.number().optional().nullable(),
      progress: z.number().min(0).max(100).optional(),
      status: z.enum(STATUS_VALUES).optional(),
      milestones: z.array(z.object({
        label: z.string().max(200),
        completed: z.boolean(),
      })).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

      // Verify ownership
      const [existing] = await db
        .select({ id: goals.id })
        .from(goals)
        .where(and(eq(goals.id, input.id), eq(goals.clientId, ctx.user.id)))
        .limit(1);

      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Goal not found" });

      const updateSet: Record<string, unknown> = {};
      if (input.title !== undefined) updateSet.title = input.title;
      if (input.description !== undefined) updateSet.description = input.description;
      if (input.targetDate !== undefined) updateSet.targetDate = input.targetDate ? new Date(input.targetDate) : null;
      if (input.progress !== undefined) updateSet.progress = input.progress;
      if (input.status !== undefined) updateSet.status = input.status;
      if (input.milestones !== undefined) updateSet.milestones = input.milestones;

      await db.update(goals).set(updateSet).where(eq(goals.id, input.id));

      return { success: true };
    }),

  /**
   * Delete a goal — only the owner can delete.
   */
  deleteGoal: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

      const [existing] = await db
        .select({ id: goals.id })
        .from(goals)
        .where(and(eq(goals.id, input.id), eq(goals.clientId, ctx.user.id)))
        .limit(1);

      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Goal not found" });

      await db.delete(goals).where(eq(goals.id, input.id));

      return { success: true };
    }),

  /**
   * Get wellness stats for the profile page:
   * - streak (consecutive days with a check-in)
   * - totalCheckIns
   * - goalsMetPercent (completed / total goals * 100)
   */
  getWellnessStats: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

    // Goals stats
    const allGoals = await db
      .select({ status: goals.status })
      .from(goals)
      .where(eq(goals.clientId, ctx.user.id));

    const totalGoals = allGoals.length;
    const completedGoals = allGoals.filter((g) => g.status === "completed").length;
    const goalsMetPercent = totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;

    return {
      totalGoals,
      completedGoals,
      goalsMetPercent,
    };
  }),
});
