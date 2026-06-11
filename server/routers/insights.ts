/**
 * WealthCare 360 — Insights Router
 * Provides AI-powered profile insights: streak, most-improved dimension,
 * total check-ins, days as member, and a wellness personality label.
 *
 * All data is scoped to the authenticated user — no cross-user leakage.
 */

import { TRPCError } from "@trpc/server";
import { desc, eq, gte, and } from "drizzle-orm";
import { getDb } from "../db";
import { checkIns, goals, userProfiles, users } from "../../drizzle/schema";
import { protectedProcedure, router } from "../_core/trpc";
import { invokeLLM } from "../_core/llm";

// ── Dimension metadata ────────────────────────────────────────────────────────
const DIMS = [
  "physical", "financial", "emotional", "social",
  "intellectual", "occupational", "environmental", "spiritual",
] as const;
type DimKey = typeof DIMS[number];

const DIM_LABELS: Record<DimKey, string> = {
  physical:      "Physical",
  financial:     "Financial",
  emotional:     "Emotional",
  social:        "Social",
  intellectual:  "Intellectual",
  occupational:  "Occupational",
  environmental: "Environmental",
  spiritual:     "Spiritual",
};

const DIM_COLORS: Record<DimKey, string> = {
  physical:      "#3B82F6",
  financial:     "#10B981",
  emotional:     "#F59E0B",
  social:        "#EC4899",
  intellectual:  "#8B5CF6",
  occupational:  "#F97316",
  environmental: "#22C55E",
  spiritual:     "#A78BFA",
};

// ── Helper: average of an array ───────────────────────────────────────────────
function avg(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

// ── Helper: YYYY-MM-DD N days ago ─────────────────────────────────────────────
function daysAgoStr(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split("T")[0];
}

export const insightsRouter = router({
  /**
   * getProfileInsights
   * Returns rich profile stats + an AI-generated wellness personality label.
   *
   * Returned shape:
   *   streak            — consecutive check-in days (int)
   *   totalCheckIns     — lifetime check-in count (int)
   *   daysAsMember      — days since account creation (int)
   *   mostImprovedDim   — dimension with biggest positive delta (last 7 vs prior 7 days)
   *   mostImprovedDelta — score improvement in percentage points (0-100 scale)
   *   topDimension      — dimension with highest average score from latest check-in
   *   personalityLabel  — AI-generated 2-4 word archetype (e.g. "Consistent Achiever")
   *   personalityDesc   — 1-sentence explanation of the label
   *   totalGoals        — total goals created by user
   *   completedGoals    — goals with status = "completed"
   */
  getProfileInsights: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

    const userId = ctx.user.id;

    // ── 1. Fetch all check-ins ordered by date ────────────────────────────────
    const allCheckIns = await db
      .select()
      .from(checkIns)
      .where(eq(checkIns.clientId, userId))
      .orderBy(desc(checkIns.date));

    const totalCheckIns = allCheckIns.length;

    // ── 2. Streak calculation ─────────────────────────────────────────────────
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dateSet = new Set(allCheckIns.map(c => c.date));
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

    // ── 3. Days as member ─────────────────────────────────────────────────────
    const [userRow] = await db
      .select({ createdAt: users.createdAt })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    const daysAsMember = userRow
      ? Math.floor((Date.now() - new Date(userRow.createdAt).getTime()) / (1000 * 60 * 60 * 24))
      : 0;

    // ── 4. Most-improved dimension (last 7 days vs prior 7 days) ──────────────
    const sevenDaysAgo  = daysAgoStr(7);
    const fourteenDaysAgo = daysAgoStr(14);

    const recentCheckIns = await db
      .select()
      .from(checkIns)
      .where(and(eq(checkIns.clientId, userId), gte(checkIns.date, sevenDaysAgo)));

    const priorCheckIns = await db
      .select()
      .from(checkIns)
      .where(and(
        eq(checkIns.clientId, userId),
        gte(checkIns.date, fourteenDaysAgo),
      ));

    let mostImprovedDim: DimKey | null = null;
    let mostImprovedDelta = 0;

    if (recentCheckIns.length > 0 && priorCheckIns.length > 0) {
      for (const dim of DIMS) {
        const recentScores = recentCheckIns
          .map(c => c[dim as keyof typeof c] as number | null)
          .filter((v): v is number => v != null);
        const priorScores = priorCheckIns
          .map(c => c[dim as keyof typeof c] as number | null)
          .filter((v): v is number => v != null);

        if (recentScores.length > 0 && priorScores.length > 0) {
          // Scale 1-10 → 0-100
          const recentAvg = avg(recentScores) * 10;
          const priorAvg  = avg(priorScores)  * 10;
          const delta = recentAvg - priorAvg;
          if (delta > mostImprovedDelta) {
            mostImprovedDelta = delta;
            mostImprovedDim = dim;
          }
        }
      }
    }

    // ── 5. Top dimension from latest check-in ─────────────────────────────────
    const latestCheckIn = allCheckIns[0] ?? null;
    let topDimension: DimKey | null = null;
    if (latestCheckIn) {
      let topScore = -1;
      for (const dim of DIMS) {
        const score = latestCheckIn[dim as keyof typeof latestCheckIn] as number | null;
        if (score != null && score > topScore) {
          topScore = score;
          topDimension = dim;
        }
      }
    }

    // ── 6. Goals stats ────────────────────────────────────────────────────────
    const userGoals = await db
      .select({ status: goals.status, dimension: goals.dimension, progress: goals.progress })
      .from(goals)
      .where(eq(goals.clientId, userId));

    const totalGoals = userGoals.length;
    const completedGoals = userGoals.filter(g => g.status === "completed").length;

    // ── 7. Profile for personalization context ────────────────────────────────
    const [profile] = await db
      .select({ primaryGoal: userProfiles.primaryGoal, biggestChallenge: userProfiles.biggestChallenge, displayName: userProfiles.displayName })
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId))
      .limit(1);

    // ── 8. AI personality label ───────────────────────────────────────────────
    let personalityLabel = "Wellness Explorer";
    let personalityDesc  = "You're on a journey to discover your best self across all dimensions of life.";

    try {
      const contextParts = [
        topDimension    ? `Strongest dimension: ${DIM_LABELS[topDimension]}.`                     : "",
        mostImprovedDim ? `Most improved recently: ${DIM_LABELS[mostImprovedDim]}.`               : "",
        profile?.primaryGoal      ? `Primary goal: ${profile.primaryGoal}.`                       : "",
        profile?.biggestChallenge ? `Biggest challenge: ${profile.biggestChallenge}.`             : "",
        totalCheckIns > 0         ? `Has completed ${totalCheckIns} wellness check-in(s).`        : "",
        streak > 0                ? `Currently on a ${streak}-day check-in streak.`               : "",
        completedGoals > 0        ? `Has completed ${completedGoals} goal(s).`                    : "",
      ].filter(Boolean).join(" ");

      const response = await invokeLLM({
        messages: [
          {
            role: "system",
            content:
              "You are a wellness personality analyst for WealthCare 360. " +
              "Based on the user's wellness data, generate a short, inspiring wellness archetype label (2-4 words, title case) " +
              "and a one-sentence description. Examples: 'Consistent Achiever', 'Financial Optimizer', 'Mind-Body Balancer', " +
              "'Resilient Grower', 'Holistic Trailblazer'. Be warm, specific, and empowering. " +
              "Return JSON only: { \"label\": \"...\", \"desc\": \"...\" }",
          },
          {
            role: "user",
            content: contextParts || "New user with no data yet.",
          },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "personality",
            strict: true,
            schema: {
              type: "object",
              properties: {
                label: { type: "string", description: "2-4 word wellness archetype" },
                desc:  { type: "string", description: "One-sentence description (max 100 chars)" },
              },
              required: ["label", "desc"],
              additionalProperties: false,
            },
          },
        },
      });

      const raw = response.choices?.[0]?.message?.content;
      const content = typeof raw === "string"
        ? raw
        : Array.isArray(raw)
          ? raw.map((p: { type: string; text?: string }) => p.type === "text" ? p.text ?? "" : "").join("")
          : "";

      if (content) {
        const parsed = JSON.parse(content) as { label: string; desc: string };
        if (parsed.label) personalityLabel = parsed.label;
        if (parsed.desc)  personalityDesc  = parsed.desc;
      }
    } catch {
      // Fall back to defaults — non-critical
    }

    return {
      streak,
      totalCheckIns,
      daysAsMember,
      mostImprovedDim:   mostImprovedDim   ? DIM_LABELS[mostImprovedDim]   : null,
      mostImprovedColor: mostImprovedDim   ? DIM_COLORS[mostImprovedDim]   : null,
      mostImprovedDelta: Math.round(mostImprovedDelta),
      topDimension:      topDimension      ? DIM_LABELS[topDimension]      : null,
      topDimensionColor: topDimension      ? DIM_COLORS[topDimension]      : null,
      personalityLabel,
      personalityDesc,
      totalGoals,
      completedGoals,
    };
  }),
});
