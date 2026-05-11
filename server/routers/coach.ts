import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import {
  users,
  coachProfiles,
  coachClientAccess,
  goals,
  checkIns,
  coachSessions,
  messages,
  coachNotes,
} from "../../drizzle/schema";
import { eq, and, or, desc, asc, ne } from "drizzle-orm";
import { nanoid } from "nanoid";

// ─── Helper: ensure caller is a coach ────────────────────────────────────────
const coachProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "coach" && ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Coach access required" });
  }
  return next({ ctx });
});

export const coachRouter = router({
  // ── Coach Profile ────────────────────────────────────────────────────────
  getMyProfile: coachProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    const profile = await db
      .select()
      .from(coachProfiles)
      .where(eq(coachProfiles.userId, ctx.user.id))
      .limit(1);
    return profile[0] ?? null;
  }),

  upsertProfile: coachProcedure
    .input(
      z.object({
        displayName: z.string().min(1).max(120),
        title: z.string().max(120).optional(),
        bio: z.string().optional(),
        specialties: z.array(z.string()).optional(),
        avatarUrl: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const existing = await db
        .select()
        .from(coachProfiles)
        .where(eq(coachProfiles.userId, ctx.user.id))
        .limit(1);
      if (existing.length > 0) {
        await db
          .update(coachProfiles)
          .set({ ...input })
          .where(eq(coachProfiles.userId, ctx.user.id));
      } else {
        await db.insert(coachProfiles).values({ userId: ctx.user.id, ...input });
      }
      return { success: true };
    }),

  // ── Client Roster ────────────────────────────────────────────────────────
  getClients: coachProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    const access = await db
      .select()
      .from(coachClientAccess)
      .where(
        and(
          eq(coachClientAccess.coachId, ctx.user.id),
          eq(coachClientAccess.status, "active")
        )
      );
    if (access.length === 0) return [];

    const clientIds = access.map((a) => a.clientId);
    const clientList = await Promise.all(
      clientIds.map(async (clientId) => {
        const userRows = await db
          .select()
          .from(users)
          .where(eq(users.id, clientId))
          .limit(1);
        const user = userRows[0];
        if (!user) return null;

        const latestCheckIn = await db
          .select()
          .from(checkIns)
          .where(eq(checkIns.clientId, clientId))
          .orderBy(desc(checkIns.createdAt))
          .limit(1);

        const activeGoals = await db
          .select()
          .from(goals)
          .where(and(eq(goals.clientId, clientId), eq(goals.status, "active")));

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          avatarUrl: user.avatarUrl,
          lastCheckIn: latestCheckIn[0] ?? null,
          activeGoalCount: activeGoals.length,
          overallScore: latestCheckIn[0]?.overallScore ?? null,
        };
      })
    );
    return clientList.filter(Boolean);
  }),

  getClientProfile: coachProcedure
    .input(z.object({ clientId: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // Verify access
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
      if (access.length === 0) throw new TRPCError({ code: "FORBIDDEN" });

      const userRows = await db
        .select()
        .from(users)
        .where(eq(users.id, input.clientId))
        .limit(1);
      const user = userRows[0];
      if (!user) throw new TRPCError({ code: "NOT_FOUND" });

      const clientGoals = await db
        .select()
        .from(goals)
        .where(eq(goals.clientId, input.clientId))
        .orderBy(desc(goals.createdAt));

      const recentCheckIns = await db
        .select()
        .from(checkIns)
        .where(eq(checkIns.clientId, input.clientId))
        .orderBy(desc(checkIns.createdAt))
        .limit(30);

      const notes = await db
        .select()
        .from(coachNotes)
        .where(
          and(
            eq(coachNotes.coachId, ctx.user.id),
            eq(coachNotes.clientId, input.clientId)
          )
        )
        .orderBy(desc(coachNotes.createdAt));

      return { user, goals: clientGoals, checkIns: recentCheckIns, notes };
    }),

  // ── Goals CRUD ───────────────────────────────────────────────────────────
  getClientGoals: coachProcedure
    .input(z.object({ clientId: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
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
      if (access.length === 0) throw new TRPCError({ code: "FORBIDDEN" });
      return db
        .select()
        .from(goals)
        .where(eq(goals.clientId, input.clientId))
        .orderBy(desc(goals.createdAt));
    }),

  addGoal: coachProcedure
    .input(
      z.object({
        clientId: z.number(),
        dimension: z.enum([
          "physical", "financial", "emotional", "social",
          "intellectual", "occupational", "environmental", "spiritual",
        ]),
        title: z.string().min(1).max(200),
        description: z.string().optional(),
        targetDate: z.string().optional(),
        milestones: z
          .array(z.object({ label: z.string(), completed: z.boolean() }))
          .optional(),
        coachNotes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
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
      if (access.length === 0) throw new TRPCError({ code: "FORBIDDEN" });
      await db.insert(goals).values({
        clientId: input.clientId,
        coachId: ctx.user.id,
        dimension: input.dimension,
        title: input.title,
        description: input.description,
        targetDate: input.targetDate ? new Date(input.targetDate) : undefined,
        milestones: input.milestones ?? [],
        coachNotes: input.coachNotes,
        progress: 0,
        status: "active",
      });
      return { success: true };
    }),

  updateGoal: coachProcedure
    .input(
      z.object({
        goalId: z.number(),
        title: z.string().min(1).max(200).optional(),
        description: z.string().optional(),
        progress: z.number().min(0).max(100).optional(),
        status: z.enum(["active", "completed", "paused", "cancelled"]).optional(),
        targetDate: z.string().optional(),
        milestones: z
          .array(z.object({ label: z.string(), completed: z.boolean() }))
          .optional(),
        coachNotes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const goal = await db
        .select()
        .from(goals)
        .where(eq(goals.id, input.goalId))
        .limit(1);
      if (!goal[0]) throw new TRPCError({ code: "NOT_FOUND" });
      const access = await db
        .select()
        .from(coachClientAccess)
        .where(
          and(
            eq(coachClientAccess.coachId, ctx.user.id),
            eq(coachClientAccess.clientId, goal[0].clientId),
            eq(coachClientAccess.status, "active")
          )
        )
        .limit(1);
      if (access.length === 0) throw new TRPCError({ code: "FORBIDDEN" });
      const { goalId, targetDate, ...rest } = input;
      await db
        .update(goals)
        .set({
          ...rest,
          targetDate: targetDate ? new Date(targetDate) : undefined,
        })
        .where(eq(goals.id, goalId));
      return { success: true };
    }),

  deleteGoal: coachProcedure
    .input(z.object({ goalId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const goal = await db
        .select()
        .from(goals)
        .where(eq(goals.id, input.goalId))
        .limit(1);
      if (!goal[0]) throw new TRPCError({ code: "NOT_FOUND" });
      const access = await db
        .select()
        .from(coachClientAccess)
        .where(
          and(
            eq(coachClientAccess.coachId, ctx.user.id),
            eq(coachClientAccess.clientId, goal[0].clientId),
            eq(coachClientAccess.status, "active")
          )
        )
        .limit(1);
      if (access.length === 0) throw new TRPCError({ code: "FORBIDDEN" });
      await db.delete(goals).where(eq(goals.id, input.goalId));
      return { success: true };
    }),

  // ── Sessions ─────────────────────────────────────────────────────────────
  getSessions: coachProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    const sessions = await db
      .select()
      .from(coachSessions)
      .where(eq(coachSessions.coachId, ctx.user.id))
      .orderBy(asc(coachSessions.scheduledAt));
    // Enrich with client names
    const enriched = await Promise.all(
      sessions.map(async (s) => {
        const clientRows = await db
          .select({ name: users.name, email: users.email, avatarUrl: users.avatarUrl })
          .from(users)
          .where(eq(users.id, s.clientId))
          .limit(1);
        return { ...s, client: clientRows[0] ?? null };
      })
    );
    return enriched;
  }),

  scheduleSession: coachProcedure
    .input(
      z.object({
        clientId: z.number(),
        scheduledAt: z.string(),
        durationMinutes: z.number().default(60),
        sessionType: z.enum(["video", "phone", "chat"]).default("video"),
        topic: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.insert(coachSessions).values({
        coachId: ctx.user.id,
        clientId: input.clientId,
        scheduledAt: new Date(input.scheduledAt),
        durationMinutes: input.durationMinutes,
        sessionType: input.sessionType,
        topic: input.topic,
        status: "scheduled",
      });
      return { success: true };
    }),

  updateSession: coachProcedure
    .input(
      z.object({
        sessionId: z.number(),
        status: z.enum(["scheduled", "completed", "cancelled", "no_show"]).optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const { sessionId, ...rest } = input;
      await db
        .update(coachSessions)
        .set(rest)
        .where(
          and(eq(coachSessions.id, sessionId), eq(coachSessions.coachId, ctx.user.id))
        );
      return { success: true };
    }),

  // ── Messages ─────────────────────────────────────────────────────────────
  getMessages: coachProcedure
    .input(z.object({ clientId: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      return db
        .select()
        .from(messages)
        .where(
          or(
            and(
              eq(messages.senderId, ctx.user.id),
              eq(messages.receiverId, input.clientId)
            ),
            and(
              eq(messages.senderId, input.clientId),
              eq(messages.receiverId, ctx.user.id)
            )
          )
        )
        .orderBy(asc(messages.createdAt));
    }),

  sendMessage: coachProcedure
    .input(z.object({ receiverId: z.number(), content: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.insert(messages).values({
        senderId: ctx.user.id,
        receiverId: input.receiverId,
        content: input.content,
        isRead: false,
      });
      return { success: true };
    }),

  // ── Coach Notes ──────────────────────────────────────────────────────────
  getNotes: coachProcedure
    .input(z.object({ clientId: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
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

  addNote: coachProcedure
    .input(z.object({ clientId: z.number(), content: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.insert(coachNotes).values({
        coachId: ctx.user.id,
        clientId: input.clientId,
        content: input.content,
        isPinned: false,
      });
      return { success: true };
    }),

  deleteNote: coachProcedure
    .input(z.object({ noteId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db
        .delete(coachNotes)
        .where(
          and(
            eq(coachNotes.id, input.noteId),
            eq(coachNotes.coachId, ctx.user.id)
          )
        );
      return { success: true };
    }),

  // ── Access Control ───────────────────────────────────────────────────────
  generateInviteLink: coachProcedure
    .input(z.object({ clientEmail: z.string().email().optional() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const token = nanoid(32);
      await db.insert(coachClientAccess).values({
        coachId: ctx.user.id,
        clientId: 0, // placeholder until client accepts
        status: "pending",
        inviteToken: token,
      });
      return { token, inviteUrl: `/coach-access/accept?token=${token}` };
    }),

  getPendingAccess: coachProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    return db
      .select()
      .from(coachClientAccess)
      .where(eq(coachClientAccess.coachId, ctx.user.id))
      .orderBy(desc(coachClientAccess.createdAt));
  }),

  revokeAccess: coachProcedure
    .input(z.object({ accessId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db
        .update(coachClientAccess)
        .set({ status: "revoked", revokedAt: new Date() })
        .where(
          and(
            eq(coachClientAccess.id, input.accessId),
            eq(coachClientAccess.coachId, ctx.user.id)
          )
        );
      return { success: true };
    }),

  // ── Client: grant access to a coach ─────────────────────────────────────
  acceptCoachAccess: protectedProcedure
    .input(z.object({ token: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const access = await db
        .select()
        .from(coachClientAccess)
        .where(
          and(
            eq(coachClientAccess.inviteToken, input.token),
            eq(coachClientAccess.status, "pending")
          )
        )
        .limit(1);
      if (!access[0]) throw new TRPCError({ code: "NOT_FOUND", message: "Invalid or expired invite link" });
      await db
        .update(coachClientAccess)
        .set({ clientId: ctx.user.id, status: "active", grantedAt: new Date() })
        .where(eq(coachClientAccess.id, access[0].id));
      return { success: true };
    }),

  revokeMyCoachAccess: protectedProcedure
    .input(z.object({ coachId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db
        .update(coachClientAccess)
        .set({ status: "revoked", revokedAt: new Date() })
        .where(
          and(
            eq(coachClientAccess.coachId, input.coachId),
            eq(coachClientAccess.clientId, ctx.user.id)
          )
        );
      return { success: true };
    }),

  getMyCoaches: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    const access = await db
      .select()
      .from(coachClientAccess)
      .where(eq(coachClientAccess.clientId, ctx.user.id));
    const enriched = await Promise.all(
      access.map(async (a) => {
        const coachUser = await db
          .select()
          .from(users)
          .where(eq(users.id, a.coachId))
          .limit(1);
        const profile = await db
          .select()
          .from(coachProfiles)
          .where(eq(coachProfiles.userId, a.coachId))
          .limit(1);
        return { access: a, coach: coachUser[0] ?? null, profile: profile[0] ?? null };
      })
    );
    return enriched;
  }),

  // ── Client: validate invite token (public) ────────────────────────────────
  validateInviteToken: protectedProcedure
    .input(z.object({ token: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const access = await db
        .select()
        .from(coachClientAccess)
        .where(
          and(
            eq(coachClientAccess.inviteToken, input.token),
            eq(coachClientAccess.status, "pending")
          )
        )
        .limit(1);
      if (!access[0]) throw new TRPCError({ code: "NOT_FOUND", message: "Invalid or expired invite" });
      const coachUser = await db
        .select()
        .from(users)
        .where(eq(users.id, access[0].coachId))
        .limit(1);
      return { valid: true, coachName: coachUser[0]?.name ?? null, coachId: access[0].coachId };
    }),

  // ── Client: deny coach access ─────────────────────────────────────────────
  denyCoachAccess: protectedProcedure
    .input(z.object({ token: z.string() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db
        .update(coachClientAccess)
        .set({ status: "revoked", revokedAt: new Date() })
        .where(
          and(
            eq(coachClientAccess.inviteToken, input.token),
            eq(coachClientAccess.status, "pending")
          )
        );
      return { success: true };
    }),

  // ── Client: get messages with a specific coach ─────────────────────────────
  getMessagesWithCoach: protectedProcedure
    .input(z.object({ coachId: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      // Verify the user actually has an active connection with this coach
      const access = await db
        .select()
        .from(coachClientAccess)
        .where(
          and(
            eq(coachClientAccess.clientId, ctx.user.id),
            eq(coachClientAccess.coachId, input.coachId),
            eq(coachClientAccess.status, "active")
          )
        )
        .limit(1);
      if (!access[0]) throw new TRPCError({ code: "FORBIDDEN", message: "No active connection with this coach" });
      return db
        .select()
        .from(messages)
        .where(
          or(
            and(
              eq(messages.senderId, ctx.user.id),
              eq(messages.receiverId, input.coachId)
            ),
            and(
              eq(messages.senderId, input.coachId),
              eq(messages.receiverId, ctx.user.id)
            )
          )
        )
        .orderBy(asc(messages.createdAt));
    }),

  // ── Client: send message to a coach ─────────────────────────────────────────────
  sendMessageToCoach: protectedProcedure
    .input(z.object({ coachId: z.number(), content: z.string().min(1).max(2000) }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      // Verify active connection
      const access = await db
        .select()
        .from(coachClientAccess)
        .where(
          and(
            eq(coachClientAccess.clientId, ctx.user.id),
            eq(coachClientAccess.coachId, input.coachId),
            eq(coachClientAccess.status, "active")
          )
        )
        .limit(1);
      if (!access[0]) throw new TRPCError({ code: "FORBIDDEN", message: "No active connection with this coach" });
      await db.insert(messages).values({
        senderId: ctx.user.id,
        receiverId: input.coachId,
        content: input.content,
        isRead: false,
      });
      return { success: true };
    }),

  // ── Client: get total unread message count from all coaches ────────────────
  getUnreadMessageCount: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return { count: 0 };
    // Get all active coach connections for this user
    const access = await db
      .select()
      .from(coachClientAccess)
      .where(
        and(
          eq(coachClientAccess.clientId, ctx.user.id),
          eq(coachClientAccess.status, "active")
        )
      );
    if (access.length === 0) return { count: 0 };
    const coachIds = access.map((a) => a.coachId);
    // Count unread messages sent FROM coaches TO this user
    let total = 0;
    for (const coachId of coachIds) {
      const rows = await db
        .select()
        .from(messages)
        .where(
          and(
            eq(messages.senderId, coachId),
            eq(messages.receiverId, ctx.user.id),
            eq(messages.isRead, false)
          )
        );
      total += rows.length;
    }
    return { count: total };
  }),

  // ── Client: mark all messages from a coach as read ────────────────────────
  markMessagesRead: protectedProcedure
    .input(z.object({ coachId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db
        .update(messages)
        .set({ isRead: true })
        .where(
          and(
            eq(messages.senderId, input.coachId),
            eq(messages.receiverId, ctx.user.id),
            eq(messages.isRead, false)
          )
        );
      return { success: true };
    }),

  // ── Admin: promote user to coach ─────────────────────────────────────────
  promoteToCoach: protectedProcedure
    .input(z.object({ userId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db
        .update(users)
        .set({ role: "coach" })
        .where(eq(users.id, input.userId));
      return { success: true };
    }),
});
