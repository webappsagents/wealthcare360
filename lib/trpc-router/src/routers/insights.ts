import { eq, desc } from "drizzle-orm";
import { db } from "@workspace/db";
import { checkIns, goals, userProfiles } from "@workspace/db";
import { router, protectedProcedure } from "../trpc.js";
import { ENV } from "../env.js";

const DIMENSIONS = [
  "physical",
  "financial",
  "emotional",
  "social",
  "intellectual",
  "occupational",
  "environmental",
  "spiritual",
] as const;

async function callLLM(prompt: string): Promise<string> {
  if (!ENV.openaiApiKey) return "";
  try {
    const { default: axios } = await import("axios");
    const resp = await axios.post(
      "https://api.openai.com/v1/chat/completions",
      {
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 256,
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

export const insightsRouter = router({
  getProfileInsights: protectedProcedure.query(async ({ ctx }) => {
    const allCheckIns = await db
      .select()
      .from(checkIns)
      .where(eq(checkIns.clientId, ctx.user.id))
      .orderBy(desc(checkIns.date));

    const activeGoals = await db
      .select()
      .from(goals)
      .where(eq(goals.clientId, ctx.user.id));

    const [profile] = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, ctx.user.id))
      .limit(1);

    // Calculate streak (consecutive days with check-ins)
    let streak = 0;
    const today = new Date().toISOString().slice(0, 10);
    const checkInDates = new Set(allCheckIns.map((c) => c.date));
    let cursor = new Date(today);
    while (checkInDates.has(cursor.toISOString().slice(0, 10))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }

    // Most improved dimension (compare last 7 days vs prior 7 days)
    const recent = allCheckIns.slice(0, 7);
    const prior = allCheckIns.slice(7, 14);
    let mostImproved: string | null = null;
    let bestDelta = -Infinity;
    for (const dim of DIMENSIONS) {
      const recentAvg =
        recent
          .map((c) => c[dim as keyof typeof c])
          .filter((v): v is number => typeof v === "number")
          .reduce((a, b) => a + b, 0) / (recent.length || 1);
      const priorAvg =
        prior
          .map((c) => c[dim as keyof typeof c])
          .filter((v): v is number => typeof v === "number")
          .reduce((a, b) => a + b, 0) / (prior.length || 1);
      if (recentAvg - priorAvg > bestDelta) {
        bestDelta = recentAvg - priorAvg;
        mostImproved = dim;
      }
    }

    // LLM-generated archetype
    let archetype: string | null = null;
    if (allCheckIns.length >= 3) {
      const dimensionSummary = DIMENSIONS.map((d) => {
        const avg =
          allCheckIns
            .slice(0, 14)
            .map((c) => c[d as keyof typeof c])
            .filter((v): v is number => typeof v === "number")
            .reduce((a, b) => a + b, 0) / allCheckIns.slice(0, 14).length;
        return `${d}: ${avg.toFixed(1)}/10`;
      }).join(", ");
      const prompt = `Based on these 8-dimension wellness scores, give a 2-word wellness archetype label (e.g. "Balanced Achiever", "Social Butterfly") and one motivating sentence. Format: {"archetype":"...","message":"..."}. Scores: ${dimensionSummary}`;
      const raw = await callLLM(prompt);
      try {
        const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim()) as {
          archetype: string;
          message: string;
        };
        archetype = `${parsed.archetype}: ${parsed.message}`;
      } catch {
        archetype = "Wellness Explorer";
      }
    }

    const DIM_COLORS: Record<string, string> = {
      physical: "#3B82F6", financial: "#10B981", emotional: "#F59E0B",
      social: "#EC4899", intellectual: "#8B5CF6", occupational: "#F97316",
      environmental: "#22C55E", spiritual: "#A78BFA",
    };

    const parts = archetype ? archetype.split(": ") : [];
    const personalityLabel = parts[0] ?? null;
    const personalityDesc = parts.slice(1).join(": ") || null;

    const profileCreatedAt = (profile as { createdAt?: Date } | null)?.createdAt;
    const daysAsMember = profileCreatedAt
      ? Math.max(1, Math.floor((Date.now() - new Date(profileCreatedAt).getTime()) / 86400000))
      : 1;

    return {
      streak,
      mostImproved,
      archetype,
      totalCheckIns: allCheckIns.length,
      activeGoals: activeGoals.filter((g) => g.status === "active").length,
      completedGoals: activeGoals.filter((g) => g.status === "completed").length,
      totalGoals: activeGoals.length,
      profile: profile ?? null,
      personalityLabel,
      personalityDesc,
      daysAsMember,
      mostImprovedDim: mostImproved,
      mostImprovedColor: mostImproved ? (DIM_COLORS[mostImproved] ?? "#818CF8") : null,
      mostImprovedDelta: bestDelta > 0 ? Math.round(bestDelta * 10) : 0,
    };
  }),
});
