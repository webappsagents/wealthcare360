import { eq } from "drizzle-orm";
import { db } from "@workspace/db";
import { users, userProfiles } from "@workspace/db";
import { router, protectedProcedure } from "../trpc.js";
import { z } from "zod";
import { storagePut } from "../storage.js";

export const profileRouter = router({
  getProfile: protectedProcedure.query(async ({ ctx }) => {
    const profile = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, ctx.user.id))
      .limit(1);

    if (profile.length === 0) {
      await db.insert(userProfiles).values({
        userId: ctx.user.id,
        displayName: ctx.user.name ?? null,
        avatarUrl: ctx.user.avatarUrl ?? null,
      }).onConflictDoNothing();
    }

    const freshProfile = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, ctx.user.id))
      .limit(1);

    const p = freshProfile[0] ?? null;
    return {
      ...ctx.user,
      // Flattened profile fields for convenient access in the frontend
      displayName:          p?.displayName ?? ctx.user.name ?? null,
      bio:                  p?.bio ?? null,
      phone:                p?.phone ?? null,
      location:             p?.location ?? null,
      birthday:             p?.birthday ?? null,
      pronouns:             p?.pronouns ?? null,
      occupation:           p?.occupation ?? null,
      onboardingCompleted:  p?.onboardingCompleted ?? false,
      primaryGoal:          p?.primaryGoal ?? null,
      biggestChallenge:     p?.biggestChallenge ?? null,
      wantsBank:            p?.wantsBank ?? null,
      wantsFitness:         p?.wantsFitness ?? null,
      incomeRange:          p?.incomeRange ?? null,
      primaryDimension:     p?.primaryDimension ?? null,
      wellnessGoals:        p?.wellnessGoals ?? [],
      notificationsEnabled: p?.notificationsEnabled ?? true,
      reminderTime:         p?.reminderTime ?? null,
      preferredLanguage:    p?.preferredLanguage ?? null,
      timezone:             p?.timezone ?? null,
      // Also expose as nested `profile` for any code that uses profile.profile.*
      profile: p,
    };
  }),

  updateProfile: protectedProcedure
    .input(
      z.object({
        displayName: z.string().max(120).optional(),
        bio: z.string().max(500).optional(),
        phone: z.string().max(32).optional(),
        location: z.string().max(120).optional(),
        birthday: z.string().max(10).optional(),
        pronouns: z.string().max(32).optional(),
        occupation: z.string().max(120).optional(),
        wellnessGoals: z.array(z.string()).optional(),
        primaryDimension: z
          .enum([
            "physical",
            "financial",
            "emotional",
            "social",
            "intellectual",
            "occupational",
            "environmental",
            "spiritual",
          ])
          .optional(),
        notificationsEnabled: z.boolean().optional(),
        reminderTime: z.string().max(5).optional(),
        preferredLanguage: z.string().max(8).optional(),
        timezone: z.string().max(64).optional(),
        onboardingCompleted: z.boolean().optional(),
        primaryGoal: z.string().max(120).optional(),
        biggestChallenge: z.string().max(120).optional(),
        wantsBank: z.boolean().optional(),
        wantsFitness: z.boolean().optional(),
        incomeRange: z.string().max(32).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const updates: Record<string, unknown> = { updatedAt: new Date() };
      for (const [k, v] of Object.entries(input)) {
        if (v !== undefined) updates[k] = v;
      }

      await db
        .insert(userProfiles)
        .values({ userId: ctx.user.id, ...updates })
        .onConflictDoUpdate({
          target: userProfiles.userId,
          set: updates as never,
        });

      const [updated] = await db
        .select()
        .from(userProfiles)
        .where(eq(userProfiles.userId, ctx.user.id))
        .limit(1);
      return updated;
    }),

  uploadAvatar: protectedProcedure
    .input(
      z.object({
        fileBase64: z.string(),
        fileName: z.string().max(255),
        mimeType: z.string().max(128),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const fileBuffer = Buffer.from(input.fileBase64, "base64");
      const { fileUrl } = await storagePut(
        input.fileName,
        fileBuffer,
        input.mimeType
      );

      await db
        .update(users)
        .set({ avatarUrl: fileUrl, updatedAt: new Date() })
        .where(eq(users.id, ctx.user.id));

      await db
        .update(userProfiles)
        .set({ avatarUrl: fileUrl, updatedAt: new Date() })
        .where(eq(userProfiles.userId, ctx.user.id));

      return { avatarUrl: fileUrl };
    }),
});
