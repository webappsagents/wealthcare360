import { eq, and } from "drizzle-orm";
import { db } from "@workspace/db";
import { goals } from "@workspace/db";
import { router, protectedProcedure } from "../trpc.js";
import { z } from "zod";

const dimensionEnum = z.enum([
  "physical",
  "financial",
  "emotional",
  "social",
  "intellectual",
  "occupational",
  "environmental",
  "spiritual",
]);

const milestoneSchema = z.object({
  label: z.string(),
  completed: z.boolean(),
});

export const goalsRouter = router({
  getGoals: protectedProcedure.query(async ({ ctx }) => {
    return db
      .select()
      .from(goals)
      .where(eq(goals.clientId, ctx.user.id));
  }),

  createGoal: protectedProcedure
    .input(
      z.object({
        dimension: dimensionEnum,
        title: z.string().min(1).max(200),
        description: z.string().optional(),
        targetDate: z.string().optional(),
        milestones: z.array(milestoneSchema).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [goal] = await db
        .insert(goals)
        .values({
          clientId: ctx.user.id,
          dimension: input.dimension,
          title: input.title,
          description: input.description ?? null,
          targetDate: input.targetDate ? new Date(input.targetDate) : null,
          milestones: input.milestones ?? [],
          status: "active",
          progress: 0,
        })
        .returning();
      return goal;
    }),

  updateGoal: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        title: z.string().min(1).max(200).optional(),
        description: z.string().optional(),
        progress: z.number().min(0).max(100).optional(),
        status: z
          .enum(["active", "completed", "paused", "cancelled"])
          .optional(),
        milestones: z.array(milestoneSchema).optional(),
        targetDate: z.string().nullable().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...rest } = input;
      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (rest.title !== undefined) updates.title = rest.title;
      if (rest.description !== undefined) updates.description = rest.description;
      if (rest.progress !== undefined) updates.progress = rest.progress;
      if (rest.status !== undefined) updates.status = rest.status;
      if (rest.milestones !== undefined) updates.milestones = rest.milestones;
      if (rest.targetDate !== undefined)
        updates.targetDate = rest.targetDate ? new Date(rest.targetDate) : null;

      const [goal] = await db
        .update(goals)
        .set(updates as never)
        .where(and(eq(goals.id, id), eq(goals.clientId, ctx.user.id)))
        .returning();
      return goal;
    }),

  deleteGoal: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await db
        .delete(goals)
        .where(and(eq(goals.id, input.id), eq(goals.clientId, ctx.user.id)));
      return { success: true };
    }),

  getWellnessStats: protectedProcedure.query(async ({ ctx }) => {
    const allGoals = await db
      .select()
      .from(goals)
      .where(eq(goals.clientId, ctx.user.id));
    const completed = allGoals.filter(g => g.status === "completed").length;
    const total = allGoals.length;
    return { goalsMetPercent: total > 0 ? Math.round((completed / total) * 100) : 0, completedGoals: completed, totalGoals: total };
  }),
});
