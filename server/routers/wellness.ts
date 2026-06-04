/**
 * WealthCare 360 — Wellness Router
 * Handles client-side check-in persistence, history retrieval,
 * and AI-powered activity suggestions for low-scoring dimensions.
 */
import { TRPCError } from "@trpc/server";
import { desc, eq, gte, and } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "../db";
import { checkIns, goals, deviceData, plaidItems, transactions } from "../../drizzle/schema";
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

  // ── Unified dimension scores from all real data sources ─────────────────────────────────
  // Returns null scores when user has no data — NO defaults, NO fake values.
  // Score sources: check-in (base), device data (Physical), Plaid (Financial), goals bonus.
  getDimensionScores: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return null;
    const userId = ctx.user.id;

    // 1. Latest check-in
    const ciRows = await db.select().from(checkIns)
      .where(eq(checkIns.clientId, userId))
      .orderBy(desc(checkIns.createdAt)).limit(1);
    const ci = ciRows[0] ?? null;
    const ciScore = (v: number | null | undefined): number | null =>
      v != null && v > 0 ? Math.round((v / 10) * 100) : null;

    // 2. Device data (Physical override)
    let physicalDevice: number | null = null;
    let physicalSource = "none";
    const devRows = await db.select().from(deviceData)
      .where(eq(deviceData.userId, userId))
      .orderBy(desc(deviceData.date)).limit(10);
    if (devRows.length > 0) {
      const oura = devRows.find(r => r.provider === "oura" && r.readinessScore != null);
      if (oura?.readinessScore != null) {
        physicalDevice = oura.readinessScore; physicalSource = "oura";
      } else {
        const fb = devRows.find(r => r.provider === "fitbit");
        if (fb) {
          const parts: number[] = [];
          if (fb.steps != null) parts.push(Math.min(100, Math.round((fb.steps / 10000) * 100)));
          if (fb.sleepDurationMin != null) parts.push(Math.min(100, Math.max(0, Math.round(((fb.sleepDurationMin - 300) / 240) * 100))));
          if (fb.restingHeartRate != null) parts.push(Math.min(100, Math.max(0, Math.round(((80 - fb.restingHeartRate) / 30) * 100))));
          if (parts.length > 0) { physicalDevice = Math.round(parts.reduce((a, b) => a + b, 0) / parts.length); physicalSource = "fitbit"; }
        }
      }
    }

    // 3. Plaid financial score
    let financialPlaid: number | null = null;
    const linked = await db.select({ id: plaidItems.id }).from(plaidItems)
      .where(and(eq(plaidItems.userId, userId), eq(plaidItems.isActive, true))).limit(1);
    if (linked.length > 0) {
      const since = new Date(); since.setDate(since.getDate() - 30);
      const txRows = await db.select({ amount: transactions.amount, customCategory: transactions.customCategory })
        .from(transactions)
        .where(and(eq(transactions.userId, userId), gte(transactions.date, since.toISOString().slice(0, 10)), eq(transactions.pending, false)));
      if (txRows.length > 0) {
        const income = txRows.filter(t => t.customCategory === "income" && t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
        const savings = txRows.filter(t => t.customCategory === "savings" && t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
        const expenses = txRows.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
        const savingsScore = Math.min(40, Math.round(((income > 0 ? savings / income : 0) / 0.20) * 40));
        const spendScore = Math.max(0, Math.round((1 - Math.min(income > 0 ? expenses / income : 1, 1)) * 40));
        const cats = new Set(txRows.map(t => t.customCategory).filter(Boolean));
        financialPlaid = Math.max(0, Math.min(100, savingsScore + spendScore + Math.min(20, Math.round((cats.size / 8) * 20))));
      }
    }

    // 4. Goals bonus per dimension (+5 per active goal with progress > 50%, max +10)
    const userGoals = await db.select({ dimension: goals.dimension, progress: goals.progress, status: goals.status })
      .from(goals).where(eq(goals.clientId, userId));
    const goalBonus = (dim: string) =>
      Math.min(10, userGoals.filter(g => g.dimension === dim && g.status === "active" && (g.progress ?? 0) > 50).length * 5);

    // 5. Build per-dimension scores — null means no data yet
    const DIMS = ["physical", "financial", "emotional", "social", "intellectual", "occupational", "environmental", "spiritual"] as const;
    type DimKey = typeof DIMS[number];
    const scores = {} as Record<DimKey, { score: number | null; source: string }>;
    for (const dim of DIMS) {
      let score: number | null = null;
      let source = "none";
      if (dim === "physical" && physicalDevice !== null) { score = physicalDevice; source = physicalSource; }
      else if (dim === "financial" && financialPlaid !== null) { score = financialPlaid; source = "plaid"; }
      else if (ci) { const raw = ci[dim as keyof typeof ci]; const s = ciScore(typeof raw === "number" ? raw : null); if (s !== null) { score = s; source = "check-in"; } }
      if (score !== null) score = Math.min(100, score + goalBonus(dim));
      scores[dim] = { score, source };
    }
    const withData = Object.values(scores).filter(s => s.score !== null);
    const overallScore = withData.length > 0 ? Math.round(withData.reduce((s, d) => s + (d.score ?? 0), 0) / withData.length) : null;
    const hasGoals = userGoals.length > 0;
    const hasCheckIn = ci !== null;
    return { scores, overallScore, hasGoals, hasCheckIn, hasDeviceData: physicalDevice !== null, hasPlaidData: financialPlaid !== null };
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
