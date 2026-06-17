import { eq, and, gte, desc } from "drizzle-orm";
import { db } from "@workspace/db";
import { checkIns, goals, deviceData, plaidItems, transactions } from "@workspace/db";
import { router, protectedProcedure } from "../trpc.js";
import { z } from "zod";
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

async function callLLM(prompt: string): Promise<string> {
  if (!ENV.openaiApiKey) return "";
  try {
    const { default: axios } = await import("axios");
    const resp = await axios.post(
      "https://api.openai.com/v1/chat/completions",
      {
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 512,
      },
      {
        headers: { Authorization: `Bearer ${ENV.openaiApiKey}` },
        timeout: 15000,
      }
    );
    return (resp.data as { choices: { message: { content: string } }[] })
      .choices[0]?.message?.content ?? "";
  } catch {
    return "";
  }
}

export const wellnessRouter = router({
  saveCheckIn: protectedProcedure
    .input(
      z.object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        physical: z.number().min(1).max(10).optional(),
        financial: z.number().min(1).max(10).optional(),
        emotional: z.number().min(1).max(10).optional(),
        social: z.number().min(1).max(10).optional(),
        intellectual: z.number().min(1).max(10).optional(),
        occupational: z.number().min(1).max(10).optional(),
        environmental: z.number().min(1).max(10).optional(),
        spiritual: z.number().min(1).max(10).optional(),
        notes: z.string().max(1000).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const scores = [
        input.physical,
        input.financial,
        input.emotional,
        input.social,
        input.intellectual,
        input.occupational,
        input.environmental,
        input.spiritual,
      ].filter((s): s is number => s !== undefined);

      const overallScore =
        scores.length > 0
          ? scores.reduce((a, b) => a + b, 0) / scores.length
          : null;

      const existing = await db
        .select()
        .from(checkIns)
        .where(
          and(eq(checkIns.clientId, ctx.user.id), eq(checkIns.date, input.date))
        )
        .limit(1);

      if (existing.length > 0) {
        const [updated] = await db
          .update(checkIns)
          .set({
            physical: input.physical ?? null,
            financial: input.financial ?? null,
            emotional: input.emotional ?? null,
            social: input.social ?? null,
            intellectual: input.intellectual ?? null,
            occupational: input.occupational ?? null,
            environmental: input.environmental ?? null,
            spiritual: input.spiritual ?? null,
            overallScore,
            notes: input.notes ?? null,
          })
          .where(eq(checkIns.id, existing[0].id))
          .returning();
        return updated;
      }

      const [created] = await db
        .insert(checkIns)
        .values({
          clientId: ctx.user.id,
          date: input.date,
          physical: input.physical ?? null,
          financial: input.financial ?? null,
          emotional: input.emotional ?? null,
          social: input.social ?? null,
          intellectual: input.intellectual ?? null,
          occupational: input.occupational ?? null,
          environmental: input.environmental ?? null,
          spiritual: input.spiritual ?? null,
          overallScore,
          notes: input.notes ?? null,
        })
        .returning();
      return created;
    }),

  getRecentCheckIns: protectedProcedure
    .input(z.object({ limit: z.number().min(1).max(90).default(30) }))
    .query(async ({ ctx, input }) => {
      return db
        .select()
        .from(checkIns)
        .where(eq(checkIns.clientId, ctx.user.id))
        .orderBy(desc(checkIns.date))
        .limit(input.limit);
    }),

  getDimensionScores: protectedProcedure.query(async ({ ctx }) => {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const recentCheckIns = await db
      .select()
      .from(checkIns)
      .where(
        and(
          eq(checkIns.clientId, ctx.user.id),
          gte(checkIns.date, thirtyDaysAgo)
        )
      )
      .orderBy(desc(checkIns.date));

    const dimensions = [
      "physical",
      "financial",
      "emotional",
      "social",
      "intellectual",
      "occupational",
      "environmental",
      "spiritual",
    ] as const;

    const scores = Object.fromEntries(
      dimensions.map((dim) => {
        const dimScores = recentCheckIns
          .map((c) => c[dim as keyof typeof c])
          .filter((s): s is number => typeof s === "number");
        const avg =
          dimScores.length > 0
            ? dimScores.reduce((a, b) => a + b, 0) / dimScores.length
            : null;
        // source = "checkin" when data comes from user check-ins
        return [dim, { score: avg, source: avg !== null ? "checkin" : null }];
      })
    );

    // Aggregate flags for Dashboard "data completeness" indicators
    const hasCheckIn   = recentCheckIns.length > 0;
    const hasGoals     = (await db.select().from(goals).where(
      and(eq(goals.clientId, ctx.user.id), eq(goals.status, "active"))
    )).length > 0;
    const hasDeviceData = (await db.select().from(deviceData)
      .where(eq(deviceData.userId, ctx.user.id)).limit(1)).length > 0;
    const hasPlaidData  = (await db.select().from(plaidItems)
      .where(and(eq(plaidItems.userId, ctx.user.id), eq(plaidItems.isActive, true))).limit(1)).length > 0;

    const filledScores = Object.values(scores).map(v => v.score).filter((s): s is number => s !== null);
    const overallScore = filledScores.length > 0
      ? Math.round(filledScores.reduce((a, b) => a + b, 0) / filledScores.length * 10)
      : null;

    return { scores, recentCheckIns, hasCheckIn, hasGoals, hasDeviceData, hasPlaidData, overallScore };
  }),

  getPersonalizedGreeting: protectedProcedure
    .input(
      z.object({
        firstName: z.string().optional(),
        primaryGoal: z.string().nullable().optional(),
        biggestChallenge: z.string().nullable().optional(),
        overallScore: z.number().optional(),
        topDimension: z.string().optional(),
        lowDimension: z.string().optional(),
        streakDays: z.number().optional(),
        hour: z.number().optional(),
      })
    )
    .query(async ({ input }) => {
      if (!ENV.openaiApiKey) {
        const hour = input.hour ?? new Date().getHours();
        const timeOfDay = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
        const name = input.firstName ? `, ${input.firstName}` : "";
        return { greeting: `Good ${timeOfDay}${name}! Ready to continue your wellness journey?` };
      }
      const prompt = `You are a warm wellness coach. Write a single personalized greeting (2-3 sentences, max 60 words) for a user with these details:
- Name: ${input.firstName ?? "there"}
- Primary goal: ${input.primaryGoal ?? "general wellness"}
- Biggest challenge: ${input.biggestChallenge ?? "staying consistent"}
- Overall wellness score: ${input.overallScore != null ? `${input.overallScore}/100` : "not yet assessed"}
- Strongest area: ${input.topDimension ?? "unknown"}
- Area to improve: ${input.lowDimension ?? "unknown"}
- Time of day (hour): ${input.hour ?? new Date().getHours()}
Be encouraging, specific, and concise. Return only the greeting text.`;
      const text = await callLLM(prompt);
      return { greeting: text || `Welcome back${input.firstName ? `, ${input.firstName}` : ""}! Keep up the great work.` };
    }),

  getMyCheckIns: protectedProcedure
    .input(
      z.object({
        days: z.number().min(1).max(365).default(30),
        limit: z.number().min(1).max(365).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const cutoff = new Date(Date.now() - (input.days) * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      const q = db
        .select()
        .from(checkIns)
        .where(and(eq(checkIns.clientId, ctx.user.id), gte(checkIns.date, cutoff)))
        .orderBy(desc(checkIns.date));
      if (input.limit) q.limit(input.limit);
      return q;
    }),

  getWellnessStats: protectedProcedure.query(async ({ ctx }) => {
    const allCheckIns = await db
      .select()
      .from(checkIns)
      .where(eq(checkIns.clientId, ctx.user.id))
      .orderBy(desc(checkIns.date));

    let streak = 0;
    const today = new Date().toISOString().slice(0, 10);
    const checkInDates = new Set(allCheckIns.map((c) => c.date));
    let cursor = new Date(today);
    while (checkInDates.has(cursor.toISOString().slice(0, 10))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return { streak, totalCheckIns: allCheckIns.length };
  }),

  getLatestCheckIn: protectedProcedure.query(async ({ ctx }) => {
    const [latest] = await db
      .select()
      .from(checkIns)
      .where(eq(checkIns.clientId, ctx.user.id))
      .orderBy(desc(checkIns.date))
      .limit(1);
    return latest ?? null;
  }),

  getTrend: protectedProcedure
    .input(z.object({ days: z.number().min(1).max(365).default(30) }))
    .query(async ({ ctx, input }) => {
      const cutoff = new Date(Date.now() - input.days * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      return db
        .select()
        .from(checkIns)
        .where(and(eq(checkIns.clientId, ctx.user.id), gte(checkIns.date, cutoff)))
        .orderBy(checkIns.date);
    }),

  getActivitySuggestions: protectedProcedure
    .input(z.object({ dimensions: z.array(dimensionEnum).max(8) }))
    .query(async ({ input }) => {
      if (!ENV.openaiApiKey) {
        return {
          suggestions: input.dimensions.map((d) => ({
            dimension: d,
            activity: `Improve your ${d} wellness today.`,
          })),
        };
      }

      const prompt = `You are a wellness coach. Give one specific, actionable suggestion for each of these wellness dimensions: ${input.dimensions.join(", ")}. Keep each under 100 words. Return JSON: [{"dimension":"...", "activity":"..."}]`;
      const raw = await callLLM(prompt);
      try {
        const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim()) as {
          dimension: string;
          activity: string;
        }[];
        return { suggestions: parsed };
      } catch {
        return {
          suggestions: input.dimensions.map((d) => ({
            dimension: d,
            activity: `Focus on improving your ${d} wellness.`,
          })),
        };
      }
    }),
});
