/**
 * WealthCare 360 — Wellness Router
 * Handles client-side check-in persistence, history retrieval,
 * and AI-powered activity suggestions for low-scoring dimensions.
 */
import { TRPCError } from "@trpc/server";
import { desc, eq, gte, and } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "../db";
import { checkIns } from "../../drizzle/schema";
import { protectedProcedure, router } from "../_core/trpc";
import { invokeLLM } from "../_core/llm";

// ── Types ─────────────────────────────────────────────────────────────────────
interface ActivitySuggestion {
  dimension: string;
  color: string;
  activity: string;
  description: string;
  tip: string;
  duration: string;
}

const DIMENSION_META: Record<string, { color: string; emoji: string }> = {
  physical:      { color: "#3B82F6", emoji: "🏃" },
  financial:     { color: "#10B981", emoji: "💰" },
  emotional:     { color: "#F59E0B", emoji: "🧠" },
  social:        { color: "#EC4899", emoji: "👥" },
  intellectual:  { color: "#8B5CF6", emoji: "📚" },
  occupational:  { color: "#F97316", emoji: "💼" },
  environmental: { color: "#22C55E", emoji: "🌿" },
  spiritual:     { color: "#A78BFA", emoji: "✨" },
};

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

  // ── AI Activity Suggestions for low-scoring dimensions ────────────────────
  // Returns AI-generated, actionable activity suggestions for any dimension
  // scoring below 70%. Suggestions are culturally relevant and wellness-focused.
  getActivitySuggestions: protectedProcedure
    .input(
      z.object({
        dimensions: z.array(
          z.object({
            id:    z.string(),
            label: z.string(),
            score: z.number().min(0).max(100),
          })
        ).min(1).max(8),
      })
    )
    .query(async ({ input }) => {
      // Filter to only dimensions below 70%
      const lowDims = input.dimensions.filter(d => d.score < 70);
      if (lowDims.length === 0) return [];

      const dimList = lowDims
        .map(d => `- ${d.label} (score: ${d.score}/100)`)
        .join("\n");

      const systemPrompt = `You are a compassionate wellness coach specializing in holistic health for Black individuals and communities. You provide warm, empowering, culturally relevant, and actionable wellness guidance. Your suggestions celebrate Black culture, community, and resilience while being practical and immediately actionable.`;

      const userPrompt = `The following wellness dimensions are scoring below 70% and need improvement:

${dimList}

For each dimension, provide ONE specific, actionable activity suggestion that can be started today. Make suggestions culturally resonant, empowering, and community-oriented where appropriate. Keep each suggestion brief but motivating.

Return a JSON array with exactly ${lowDims.length} objects, one per dimension listed above, in the same order.`;

      const response = await invokeLLM({
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user",   content: userPrompt },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "activity_suggestions",
            strict: true,
            schema: {
              type: "object",
              properties: {
                suggestions: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      dimension: {
                        type: "string",
                        description: "The wellness dimension name (e.g. 'Social', 'Spiritual')",
                      },
                      activity: {
                        type: "string",
                        description: "Short activity title (3-6 words, action-oriented)",
                      },
                      description: {
                        type: "string",
                        description: "1-2 sentence description of the activity and its benefit (max 100 chars)",
                      },
                      tip: {
                        type: "string",
                        description: "One quick actionable tip to start right now (max 80 chars)",
                      },
                      duration: {
                        type: "string",
                        description: "Estimated time commitment (e.g. '10 min', '30 min', '1 hour')",
                      },
                    },
                    required: ["dimension", "activity", "description", "tip", "duration"],
                    additionalProperties: false,
                  },
                },
              },
              required: ["suggestions"],
              additionalProperties: false,
            },
          },
        },
      });

      const rawContent = response.choices?.[0]?.message?.content;
      if (!rawContent) return [];
      // content can be string or array of content parts
      const content = typeof rawContent === "string"
        ? rawContent
        : rawContent.map(p => (p.type === "text" ? p.text : "")).join("");

      let parsed: { suggestions: ActivitySuggestion[] };
      try {
        parsed = JSON.parse(content);
      } catch {
        return [];
      }

      // Enrich with color metadata from our dimension map
      return parsed.suggestions.map((s) => {
        const dimId = lowDims.find(
          d => d.label.toLowerCase() === s.dimension.toLowerCase()
        )?.id ?? s.dimension.toLowerCase();
        const meta = DIMENSION_META[dimId] ?? { color: "#818CF8", emoji: "⭐" };
        return {
          ...s,
          id:    dimId,
          color: meta.color,
          emoji: meta.emoji,
        };
      });
    }),

  // Get 30-day wellness trend (one row per check-in date)
  getTrend: protectedProcedure
    .input(z.object({ days: z.number().min(7).max(90).default(30) }).optional())
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return [];

      const since = new Date();
      since.setDate(since.getDate() - (input?.days ?? 30));

      const rows = await db
        .select({
          date:          checkIns.date,
          physical:      checkIns.physical,
          financial:     checkIns.financial,
          emotional:     checkIns.emotional,
          social:        checkIns.social,
          intellectual:  checkIns.intellectual,
          occupational:  checkIns.occupational,
          environmental: checkIns.environmental,
          spiritual:     checkIns.spiritual,
          overallScore:  checkIns.overallScore,
        })
        .from(checkIns)
        .where(and(
          eq(checkIns.clientId, ctx.user.id),
          gte(checkIns.createdAt, since),
        ))
        .orderBy(checkIns.date)
        .limit(90);

      // Scale 1-10 → 0-100 for frontend display
      return rows.map(r => ({
        date:          r.date,
        physical:      r.physical      != null ? Math.round(r.physical      * 10) : null,
        financial:     r.financial     != null ? Math.round(r.financial     * 10) : null,
        emotional:     r.emotional     != null ? Math.round(r.emotional     * 10) : null,
        social:        r.social        != null ? Math.round(r.social        * 10) : null,
        intellectual:  r.intellectual  != null ? Math.round(r.intellectual  * 10) : null,
        occupational:  r.occupational  != null ? Math.round(r.occupational  * 10) : null,
        environmental: r.environmental != null ? Math.round(r.environmental * 10) : null,
        spiritual:     r.spiritual     != null ? Math.round(r.spiritual     * 10) : null,
        overallScore:  r.overallScore  != null ? Math.round(r.overallScore  * 10) : null,
      }));
    }),

  // ── AI-powered personalized dashboard greeting ─────────────────────────────────────────────
  // Generates a short, warm, context-aware greeting based on the user's profile + wellness data.
  // Cached for 6 hours per user via staleTime on the client.
  getPersonalizedGreeting: protectedProcedure
    .input(z.object({
      firstName:        z.string().max(60),
      primaryGoal:      z.string().max(120).optional().nullable(),
      biggestChallenge: z.string().max(120).optional().nullable(),
      overallScore:     z.number().min(0).max(100).optional(),
      topDimension:     z.string().max(60).optional(),
      lowDimension:     z.string().max(60).optional(),
      streakDays:       z.number().min(0).optional(),
      hour:             z.number().min(0).max(23),
    }))
    .query(async ({ input }) => {
      const timeOfDay =
        input.hour < 5  ? "night" :
        input.hour < 12 ? "morning" :
        input.hour < 17 ? "afternoon" : "evening";

      const contextLines = [
        input.primaryGoal      ? `Their primary goal is: ${input.primaryGoal}.`      : "",
        input.biggestChallenge ? `Their biggest challenge is: ${input.biggestChallenge}.` : "",
        input.overallScore     ? `Their overall wellness score is ${input.overallScore}/100.` : "",
        input.topDimension     ? `Their strongest dimension is ${input.topDimension}.`   : "",
        input.lowDimension     ? `Their lowest dimension is ${input.lowDimension}.`     : "",
        input.streakDays       ? `They are on a ${input.streakDays}-day check-in streak.` : "",
      ].filter(Boolean).join(" ");

      try {
        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content:
                "You are a warm, encouraging life coach for a wellness app called WealthCare 360. " +
                "Write a single short greeting sentence (max 18 words) that feels personal, specific, and motivating. " +
                "Do NOT start with 'Good morning/afternoon/evening' — the app already shows that. " +
                "Do NOT use generic phrases like 'How are you?' or 'Welcome back!'. " +
                "Reference something specific from their context. Be warm but concise. Return plain text only.",
            },
            {
              role: "user",
              content:
                `Write a personalized greeting for ${input.firstName} this ${timeOfDay}. ` +
                contextLines,
            },
          ],
        });

        const raw = response.choices?.[0]?.message?.content;
        const text = typeof raw === "string"
          ? raw
          : Array.isArray(raw)
            ? raw.map((p: { type: string; text?: string }) => p.type === "text" ? p.text ?? "" : "").join("")
            : "";

        return { greeting: text.trim().replace(/^"|"$/g, "") };
      } catch {
        return { greeting: `Keep pushing toward your goals, ${input.firstName}.` };
      }
    }),

  // ── Streak + total check-in count for Profile stats ─────────────────────────────────────
  getWellnessStats: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return { streak: 0, totalCheckIns: 0 };

    const rows = await db
      .select({ date: checkIns.date })
      .from(checkIns)
      .where(eq(checkIns.clientId, ctx.user.id))
      .orderBy(desc(checkIns.date));

    const totalCheckIns = rows.length;

    // Calculate consecutive-day streak from today backwards
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dateSet = new Set(rows.map((r) => r.date));

    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().split("T")[0];
      if (dateSet.has(key)) {
        streak++;
      } else {
        break;
      }
    }

    return { streak, totalCheckIns };
  }),

  // ── Check if user has completed today's check-in ──────────────────────────────────────────
  getTodayStatus: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return { hasCheckedIn: false };

    const todayStr = new Date().toISOString().split("T")[0];
    const rows = await db
      .select({ id: checkIns.id })
      .from(checkIns)
      .where(and(
        eq(checkIns.clientId, ctx.user.id),
        eq(checkIns.date, todayStr),
      ))
      .limit(1);

    return { hasCheckedIn: rows.length > 0 };
  }),
});
