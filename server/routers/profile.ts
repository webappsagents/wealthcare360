/**
 * Profile Router
 * Handles all user profile CRUD operations — persisted to user_profiles table.
 * Separate from the core users table (which is managed by OAuth) so users can
 * freely edit their display name, bio, goals, preferences, and avatar without
 * touching authentication state.
 */
import { z } from "zod";
import { eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { userProfiles, users } from "../../drizzle/schema";
import { storagePut } from "../storage";

const DIMENSION_VALUES = [
  "physical", "financial", "emotional", "social",
  "intellectual", "occupational", "environmental", "spiritual",
] as const;

const updateProfileInput = z.object({
  displayName: z.string().min(1).max(120).optional(),
  bio: z.string().max(500).optional(),
  phone: z.string().max(32).optional(),
  location: z.string().max(120).optional(),
  birthday: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  pronouns: z.string().max(32).optional(),
  occupation: z.string().max(120).optional(),
  wellnessGoals: z.array(z.string().max(100)).max(8).optional(),
  primaryDimension: z.enum(DIMENSION_VALUES).optional().nullable(),
  notificationsEnabled: z.boolean().optional(),
  reminderTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  preferredLanguage: z.string().max(8).optional(),
  timezone: z.string().max(64).optional(),
  onboardingCompleted: z.boolean().optional(),
  primaryGoal: z.string().max(120).optional().nullable(),
  biggestChallenge: z.string().max(120).optional().nullable(),
  wantsBank: z.boolean().optional(),
  wantsFitness: z.boolean().optional(),
  incomeRange: z.string().max(32).optional().nullable(),
});

export const profileRouter = router({
  /**
   * Get the current user's full profile.
   * Returns a merged object of auth user data + user_profiles row.
   * Creates an empty profile row on first access (upsert pattern).
   */
  getProfile: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
    const userId = ctx.user.id;

    // Fetch the extended profile row (create if missing)
    let [profile] = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId))
      .limit(1);

    if (!profile) {
      // Auto-create on first access so the UI always has a row to update
      await db.insert(userProfiles).values({
        userId,
        displayName: ctx.user.name ?? null,
        avatarUrl: ctx.user.avatarUrl ?? null,
      });
      [profile] = await db
        .select()
        .from(userProfiles)
        .where(eq(userProfiles.userId, userId))
        .limit(1);
    }

    return {
      // Auth-layer fields (read-only from OAuth)
      id: ctx.user.id,
      openId: ctx.user.openId,
      email: ctx.user.email,
      role: ctx.user.role,
      loginMethod: ctx.user.loginMethod,
      // Extended profile fields (editable)
      displayName: profile.displayName ?? ctx.user.name ?? "",
      bio: profile.bio ?? "",
      phone: profile.phone ?? "",
      location: profile.location ?? "",
      birthday: profile.birthday ?? "",
      pronouns: profile.pronouns ?? "",
      occupation: profile.occupation ?? "",
      avatarUrl: profile.avatarUrl ?? ctx.user.avatarUrl ?? "",
      wellnessGoals: profile.wellnessGoals ?? [],
      primaryDimension: profile.primaryDimension ?? null,
      notificationsEnabled: profile.notificationsEnabled,
      reminderTime: profile.reminderTime ?? "20:00",
      preferredLanguage: profile.preferredLanguage ?? "en",
      timezone: profile.timezone ?? "America/New_York",
      onboardingCompleted: profile.onboardingCompleted,
      primaryGoal: profile.primaryGoal ?? null,
      biggestChallenge: profile.biggestChallenge ?? null,
      wantsBank: profile.wantsBank ?? false,
      wantsFitness: profile.wantsFitness ?? false,
      incomeRange: profile.incomeRange ?? null,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    };
  }),

  /**
   * Update the current user's profile fields.
   * Only updates provided fields (partial update).
   * Also syncs displayName back to the users table for consistency.
   */
  updateProfile: protectedProcedure
    .input(updateProfileInput)
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      const userId = ctx.user.id;

      // Ensure profile row exists
      const [existing] = await db
        .select({ id: userProfiles.id })
        .from(userProfiles)
        .where(eq(userProfiles.userId, userId))
        .limit(1);

      if (existing) {
        await db
          .update(userProfiles)
          .set({ ...input })
          .where(eq(userProfiles.userId, userId));
      } else {
        await db.insert(userProfiles).values({ userId, ...input });
      }

      // Keep users.name in sync with displayName for auth.me consistency
      if (input.displayName !== undefined) {
        await db
          .update(users)
          .set({ name: input.displayName })
          .where(eq(users.id, userId));
      }

      // Return the updated profile
      const [updated] = await db
        .select()
        .from(userProfiles)
        .where(eq(userProfiles.userId, userId))
        .limit(1);

      return {
        success: true,
        displayName: updated.displayName ?? ctx.user.name ?? "",
        bio: updated.bio ?? "",
        phone: updated.phone ?? "",
        location: updated.location ?? "",
        birthday: updated.birthday ?? "",
        pronouns: updated.pronouns ?? "",
        occupation: updated.occupation ?? "",
        avatarUrl: updated.avatarUrl ?? ctx.user.avatarUrl ?? "",
        wellnessGoals: updated.wellnessGoals ?? [],
        primaryDimension: updated.primaryDimension ?? null,
        notificationsEnabled: updated.notificationsEnabled,
        reminderTime: updated.reminderTime ?? "20:00",
        preferredLanguage: updated.preferredLanguage ?? "en",
        timezone: updated.timezone ?? "America/New_York",
        onboardingCompleted: updated.onboardingCompleted,
        primaryGoal: updated.primaryGoal ?? null,
        biggestChallenge: updated.biggestChallenge ?? null,
        wantsBank: updated.wantsBank ?? false,
        wantsFitness: updated.wantsFitness ?? false,
        incomeRange: updated.incomeRange ?? null,
        updatedAt: updated.updatedAt,
      };
    }),

  /**
   * Upload a new avatar image.
   * Accepts a base64-encoded image string, uploads to S3, and updates the profile.
   */
  uploadAvatar: protectedProcedure
    .input(z.object({
      base64: z.string().max(5_000_000), // ~3.75 MB raw image
      mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      const userId = ctx.user.id;

      // Decode base64 and upload to S3
      const buffer = Buffer.from(input.base64, "base64");
      const ext = input.mimeType.split("/")[1];
      const key = `avatars/${userId}-${Date.now()}.${ext}`;
      const { url } = await storagePut(key, buffer, input.mimeType);

      // Update profile row
      const [existing] = await db
        .select({ id: userProfiles.id })
        .from(userProfiles)
        .where(eq(userProfiles.userId, userId))
        .limit(1);

      if (existing) {
        await db
          .update(userProfiles)
          .set({ avatarUrl: url })
          .where(eq(userProfiles.userId, userId));
      } else {
        await db.insert(userProfiles).values({ userId, avatarUrl: url });
      }

      // Also update users table for auth.me consistency
      await db
        .update(users)
        .set({ avatarUrl: url })
        .where(eq(users.id, userId));

      return { success: true, avatarUrl: url };
    }),
});
