import { eq, and, desc } from "drizzle-orm";
import { db } from "@workspace/db";
import {
  users,
  userProfiles,
  coachProfiles,
  coachClientAccess,
  goals,
  checkIns,
  coachSessions,
  messages,
  coachNotes,
} from "@workspace/db";
import { router, protectedProcedure, coachProcedure, publicProcedure } from "../trpc.js";
import { z } from "zod";
import { nanoid } from "nanoid";
import { ENV } from "../env.js";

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

export const coachRouter = router({
  // ─── Coach profile management ────────────────────────────────────────────────
  getCoachProfile: protectedProcedure.query(async ({ ctx }) => {
    const [profile] = await db
      .select()
      .from(coachProfiles)
      .where(eq(coachProfiles.userId, ctx.user.id))
      .limit(1);
    return profile ?? null;
  }),

  upsertCoachProfile: coachProcedure
    .input(
      z.object({
        displayName: z.string().max(120),
        title: z.string().max(120).optional(),
        bio: z.string().optional(),
        specialties: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await db
        .insert(coachProfiles)
        .values({
          userId: ctx.user.id,
          displayName: input.displayName,
          title: input.title ?? null,
          bio: input.bio ?? null,
          specialties: input.specialties ?? [],
        })
        .onConflictDoUpdate({
          target: coachProfiles.userId,
          set: {
            displayName: input.displayName,
            title: input.title ?? null,
            bio: input.bio ?? null,
            specialties: input.specialties ?? [],
            updatedAt: new Date(),
          },
        });

      const [updated] = await db
        .select()
        .from(coachProfiles)
        .where(eq(coachProfiles.userId, ctx.user.id))
        .limit(1);
      return updated;
    }),

  // ─── Client roster ───────────────────────────────────────────────────────────
  getClients: coachProcedure.query(async ({ ctx }) => {
    const accesses = await db
      .select()
      .from(coachClientAccess)
      .where(
        and(
          eq(coachClientAccess.coachId, ctx.user.id),
          eq(coachClientAccess.status, "active")
        )
      );

    const clients = await Promise.all(
      accesses.map(async (access) => {
        const [user] = await db
          .select()
          .from(users)
          .where(eq(users.id, access.clientId))
          .limit(1);
        const [profile] = await db
          .select()
          .from(userProfiles)
          .where(eq(userProfiles.userId, access.clientId))
          .limit(1);
        const activeGoals = await db
          .select()
          .from(goals)
          .where(
            and(
              eq(goals.clientId, access.clientId),
              eq(goals.status, "active")
            )
          );
        const lastCheckIn = await db
          .select()
          .from(checkIns)
          .where(eq(checkIns.clientId, access.clientId))
          .orderBy(desc(checkIns.date))
          .limit(1);
        const lc = lastCheckIn[0] ?? null;
        return {
          access,
          user,
          profile: profile ?? null,
          activeGoalCount: activeGoals.length,
          lastCheckIn: lc,
          // Flat convenience fields consumed by many coach frontend pages
          id: user.id,
          name: user.name,
          email: user.email,
          overallScore: (lc as any)?.overallScore ?? null,
        };
      })
    );

    return clients.filter((c) => c.user !== undefined);
  }),

  getPendingAccess: coachProcedure.query(async ({ ctx }) => {
    return db
      .select()
      .from(coachClientAccess)
      .where(eq(coachClientAccess.coachId, ctx.user.id))
      .orderBy(desc(coachClientAccess.createdAt));
  }),

  generateInviteLink: coachProcedure.mutation(async ({ ctx }) => {
    const token = nanoid(32);
    const inviteUrl = `${ENV.appBaseUrl}/coach/accept?token=${token}`;

    await db.insert(coachClientAccess).values({
      coachId: ctx.user.id,
      clientId: 0,
      status: "pending",
      inviteToken: token,
    });

    return { token, inviteUrl };
  }),

  acceptCoachAccess: protectedProcedure
    .input(z.object({ token: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const [record] = await db
        .select()
        .from(coachClientAccess)
        .where(
          and(
            eq(coachClientAccess.inviteToken, input.token),
            eq(coachClientAccess.status, "pending")
          )
        )
        .limit(1);

      if (!record) throw new Error("Invalid or expired invite token");

      await db
        .update(coachClientAccess)
        .set({
          clientId: ctx.user.id,
          status: "active",
          grantedAt: new Date(),
          inviteToken: null,
          updatedAt: new Date(),
        })
        .where(eq(coachClientAccess.id, record.id));

      return { success: true };
    }),

  revokeAccess: coachProcedure
    .input(z.object({ clientId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await db
        .update(coachClientAccess)
        .set({ status: "revoked", revokedAt: new Date(), updatedAt: new Date() })
        .where(
          and(
            eq(coachClientAccess.coachId, ctx.user.id),
            eq(coachClientAccess.clientId, input.clientId)
          )
        );
      return { success: true };
    }),

  // ─── Goals management ─────────────────────────────────────────────────────────
  addGoal: coachProcedure
    .input(
      z.object({
        clientId: z.number(),
        dimension: dimensionEnum,
        title: z.string().min(1).max(200),
        description: z.string().optional(),
        targetDate: z.string().optional(),
        milestones: z.array(z.object({ label: z.string(), completed: z.boolean() })).optional(),
        coachNotes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [goal] = await db
        .insert(goals)
        .values({
          clientId: input.clientId,
          coachId: ctx.user.id,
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

  updateGoalNotes: coachProcedure
    .input(z.object({ goalId: z.number(), notes: z.string() }))
    .mutation(async ({ input }) => {
      const [goal] = await db
        .update(goals)
        .set({ coachNotes: input.notes, updatedAt: new Date() })
        .where(eq(goals.id, input.goalId))
        .returning();
      return goal;
    }),

  // ─── Sessions ─────────────────────────────────────────────────────────────────
  getSessions: coachProcedure.query(async ({ ctx }) => {
    return db
      .select()
      .from(coachSessions)
      .where(eq(coachSessions.coachId, ctx.user.id))
      .orderBy(desc(coachSessions.scheduledAt));
  }),

  scheduleSession: coachProcedure
    .input(
      z.object({
        clientId: z.number(),
        scheduledAt: z.string(),
        durationMinutes: z.number().min(15).max(240).default(60),
        sessionType: z.enum(["video", "phone", "chat"]).default("video"),
        topic: z.string().max(300).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [session] = await db
        .insert(coachSessions)
        .values({
          coachId: ctx.user.id,
          clientId: input.clientId,
          scheduledAt: new Date(input.scheduledAt),
          durationMinutes: input.durationMinutes,
          sessionType: input.sessionType,
          topic: input.topic ?? null,
          status: "scheduled",
        })
        .returning();
      return session;
    }),

  updateSession: coachProcedure
    .input(
      z.object({
        sessionId: z.number(),
        status: z.enum(["scheduled", "completed", "cancelled", "no_show"]).optional(),
        notes: z.string().optional(),
        scheduledAt: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (input.status) updates.status = input.status;
      if (input.notes !== undefined) updates.notes = input.notes;
      if (input.scheduledAt) updates.scheduledAt = new Date(input.scheduledAt);
      const [session] = await db
        .update(coachSessions)
        .set(updates as never)
        .where(and(eq(coachSessions.id, input.sessionId), eq(coachSessions.coachId, ctx.user.id)))
        .returning();
      return session;
    }),

  updateSessionStatus: coachProcedure
    .input(
      z.object({
        sessionId: z.number(),
        status: z.enum(["scheduled", "completed", "cancelled", "no_show"]),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [session] = await db
        .update(coachSessions)
        .set({
          status: input.status,
          notes: input.notes ?? null,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(coachSessions.id, input.sessionId),
            eq(coachSessions.coachId, ctx.user.id)
          )
        )
        .returning();
      return session;
    }),

  // ─── Messages ────────────────────────────────────────────────────────────────
  getMessages: protectedProcedure
    .input(z.object({ withUserId: z.number() }))
    .query(async ({ ctx, input }) => {
      return db
        .select()
        .from(messages)
        .where(
          and(
            eq(messages.senderId, ctx.user.id),
            eq(messages.receiverId, input.withUserId)
          )
        )
        .orderBy(desc(messages.createdAt))
        .limit(100);
    }),

  sendMessage: protectedProcedure
    .input(
      z.object({
        receiverId: z.number(),
        content: z.string().min(1).max(5000),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [msg] = await db
        .insert(messages)
        .values({
          senderId: ctx.user.id,
          receiverId: input.receiverId,
          content: input.content,
        })
        .returning();
      return msg;
    }),

  // ─── Notes ───────────────────────────────────────────────────────────────────
  getNotes: coachProcedure
    .input(z.object({ clientId: z.number() }))
    .query(async ({ ctx, input }) => {
      return db
        .select()
        .from(coachNotes)
        .where(
          and(
            eq(coachNotes.coachId, ctx.user.id),
            eq(coachNotes.clientId, input.clientId)
          )
        )
        .orderBy(desc(coachNotes.createdAt));
    }),

  getClientProfile: coachProcedure
    .input(z.object({ clientId: z.number() }))
    .query(async ({ ctx, input }) => {
      const [user] = await db.select().from(users).where(eq(users.id, input.clientId)).limit(1);
      if (!user) throw new Error("Client not found");
      const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, input.clientId)).limit(1);
      const activeGoals = await db.select().from(goals).where(and(eq(goals.clientId, input.clientId), eq(goals.status, "active")));
      const allGoals = await db.select().from(goals).where(eq(goals.clientId, input.clientId));
      const recentCheckIns = await db.select().from(checkIns).where(eq(checkIns.clientId, input.clientId)).orderBy(desc(checkIns.date)).limit(30);
      const notes = await db.select().from(coachNotes).where(and(eq(coachNotes.coachId, ctx.user.id), eq(coachNotes.clientId, input.clientId))).orderBy(desc(coachNotes.createdAt));
      return { user, profile: profile ?? null, activeGoals, allGoals, recentCheckIns, notes };
    }),

  deleteNote: coachProcedure
    .input(z.object({ noteId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await db.delete(coachNotes).where(and(eq(coachNotes.id, input.noteId), eq(coachNotes.coachId, ctx.user.id)));
      return { success: true };
    }),

  updateGoal: coachProcedure
    .input(z.object({ goalId: z.number(), progress: z.number().min(0).max(100).optional(), status: z.enum(["active", "completed", "paused", "cancelled"]).optional() }))
    .mutation(async ({ input }) => {
      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (input.progress !== undefined) updates.progress = input.progress;
      if (input.status !== undefined) updates.status = input.status;
      const [goal] = await db.update(goals).set(updates as never).where(eq(goals.id, input.goalId)).returning();
      return goal;
    }),

  deleteGoal: coachProcedure
    .input(z.object({ goalId: z.number() }))
    .mutation(async ({ input }) => {
      await db.delete(goals).where(eq(goals.id, input.goalId));
      return { success: true };
    }),

  addNote: coachProcedure
    .input(
      z.object({
        clientId: z.number(),
        content: z.string().min(1),
        isPinned: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [note] = await db
        .insert(coachNotes)
        .values({
          coachId: ctx.user.id,
          clientId: input.clientId,
          content: input.content,
          isPinned: input.isPinned ?? false,
        })
        .returning();
      return note;
    }),

  validateInviteToken: publicProcedure
    .input(z.object({ token: z.string() }))
    .query(async ({ input }) => {
      const [record] = await db
        .select()
        .from(coachClientAccess)
        .where(
          and(
            eq(coachClientAccess.inviteToken, input.token),
            eq(coachClientAccess.status, "pending")
          )
        )
        .limit(1);
      if (!record) throw new Error("Invalid or expired invite token");
      const [coach] = await db
        .select({ id: users.id, name: users.name, email: users.email, avatarUrl: users.avatarUrl })
        .from(users)
        .where(eq(users.id, record.coachId))
        .limit(1);
      if (!coach) throw new Error("Coach not found");
      return { coachId: coach.id, coachName: coach.name ?? "Coach", coachEmail: coach.email ?? "", coachAvatarUrl: coach.avatarUrl };
    }),

  denyCoachAccess: protectedProcedure
    .input(z.object({ token: z.string() }))
    .mutation(async ({ input }) => {
      await db
        .delete(coachClientAccess)
        .where(
          and(
            eq(coachClientAccess.inviteToken, input.token),
            eq(coachClientAccess.status, "pending")
          )
        );
      return { success: true };
    }),

  getUnreadMessageCount: protectedProcedure.query(async ({ ctx }) => {
    const unread = await db
      .select()
      .from(messages)
      .where(
        and(
          eq(messages.receiverId, ctx.user.id),
          eq(messages.isRead, false)
        )
      );
    return { count: unread.length };
  }),

  /** Returns all coach connections for the current user (as a client) */
  getMyCoaches: protectedProcedure.query(async ({ ctx }) => {
    const accesses = await db
      .select()
      .from(coachClientAccess)
      .where(eq(coachClientAccess.clientId, ctx.user.id));

    return Promise.all(
      accesses.map(async (a) => {
        const [coach] = await db
          .select({ id: users.id, name: users.name, email: users.email, avatarUrl: users.avatarUrl })
          .from(users)
          .where(eq(users.id, a.coachId))
          .limit(1);
        return {
          access: { id: a.id, coachId: a.coachId, status: a.status, grantedAt: a.grantedAt },
          coach: coach ?? null,
          profile: null as null,
        };
      })
    );
  }),

  /** Messages between client and a specific coach */
  getMessagesWithCoach: protectedProcedure
    .input(z.object({ coachId: z.number() }))
    .query(async ({ ctx, input }) => {
      return db
        .select()
        .from(messages)
        .where(
          and(
            eq(messages.senderId, ctx.user.id),
            eq(messages.receiverId, input.coachId)
          )
        )
        .orderBy(desc(messages.createdAt))
        .limit(200);
    }),

  sendMessageToCoach: protectedProcedure
    .input(z.object({ coachId: z.number(), content: z.string().min(1).max(5000) }))
    .mutation(async ({ ctx, input }) => {
      const [msg] = await db
        .insert(messages)
        .values({ senderId: ctx.user.id, receiverId: input.coachId, content: input.content })
        .returning();
      return msg;
    }),

  revokeMyCoachAccess: protectedProcedure
    .input(z.object({ coachId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await db
        .update(coachClientAccess)
        .set({ status: "revoked", revokedAt: new Date(), updatedAt: new Date() })
        .where(and(eq(coachClientAccess.clientId, ctx.user.id), eq(coachClientAccess.coachId, input.coachId)));
      return { success: true };
    }),

  markMessagesRead: protectedProcedure
    .input(z.object({ coachId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await db
        .update(messages)
        .set({ isRead: true })
        .where(and(eq(messages.receiverId, ctx.user.id), eq(messages.senderId, input.coachId)));
      return { success: true };
    }),
});
