/**
 * WealthCare 360 — Wellness Dimension Detail Page
 * Each dimension has its own color identity, gradient, and content.
 * Demo data (hardcoded scores, stats, activities, insights) has been removed.
 * Real data comes from: 30-day trend chart (DB), Goals (DB via GoalsContext).
 */
import { useParams, useLocation } from "wouter";
import { motion } from "framer-motion";
import AppShell from "@/components/AppShell";
import { useGoals, WellnessDimension as WDType } from "@/contexts/GoalsContext";
import {
  ArrowLeft, Target,
  Plus, Activity, BookOpen, Heart,
  Users, Briefcase, Leaf, Sparkles, DollarSign, ChevronRight, Link2
} from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";

// ─── Dimension definitions (visual/identity only) ─────────────────────────────
const DIMENSIONS: Record<string, {
  label: string;
  gradient: string;
  color: string;
  icon: React.ComponentType<{ size?: number; color?: string }>;
  tagline: string;
}> = {
  physical: {
    label: "Physical",
    gradient: "linear-gradient(135deg, #1E40AF 0%, #2563EB 40%, #3B82F6 100%)",
    color: "#3B82F6",
    icon: Activity,
    tagline: "Move, Rest, Thrive",
  },
  financial: {
    label: "Financial",
    gradient: "linear-gradient(135deg, #065F46 0%, #059669 40%, #10B981 100%)",
    color: "#10B981",
    icon: DollarSign,
    tagline: "Build Wealth, Reduce Stress",
  },
  emotional: {
    label: "Emotional",
    gradient: "linear-gradient(135deg, #92400E 0%, #D97706 40%, #F59E0B 100%)",
    color: "#F59E0B",
    icon: Heart,
    tagline: "Feel, Reflect, Grow",
  },
  social: {
    label: "Social",
    gradient: "linear-gradient(135deg, #831843 0%, #BE185D 40%, #EC4899 100%)",
    color: "#EC4899",
    icon: Users,
    tagline: "Connect, Belong, Flourish",
  },
  intellectual: {
    label: "Intellectual",
    gradient: "linear-gradient(135deg, #4C1D95 0%, #6D28D9 40%, #8B5CF6 100%)",
    color: "#8B5CF6",
    icon: BookOpen,
    tagline: "Learn, Discover, Evolve",
  },
  occupational: {
    label: "Occupational",
    gradient: "linear-gradient(135deg, #7C2D12 0%, #C2410C 40%, #F97316 100%)",
    color: "#F97316",
    icon: Briefcase,
    tagline: "Purpose, Balance, Excellence",
  },
  environmental: {
    label: "Environmental",
    gradient: "linear-gradient(135deg, #14532D 0%, #15803D 40%, #22C55E 100%)",
    color: "#22C55E",
    icon: Leaf,
    tagline: "Nurture Your World",
  },
  spiritual: {
    label: "Spiritual",
    gradient: "linear-gradient(135deg, #3B0764 0%, #6D28D9 40%, #A78BFA 100%)",
    color: "#A78BFA",
    icon: Sparkles,
    tagline: "Purpose, Peace, Presence",
  },
};

// ─── 30-day trend chart component ───────────────────────────────────────────
function DimensionTrendChart({ slug, color }: { slug: string; color: string }) {
  const { isAuthenticated } = useAuth();
  const trendQuery = trpc.wellness.getTrend.useQuery({ days: 30 }, { enabled: isAuthenticated });
  const rows = trendQuery.data ?? [];

  const fieldMap: Record<string, string> = {
    physical: "physical", financial: "financial", emotional: "emotional",
    social: "social", intellectual: "intellectual", occupational: "occupational",
    environmental: "environmental", spiritual: "spiritual",
  };
  const field = fieldMap[slug] ?? "physical";

  const chartData = rows.map((r) => ({
    date: new Date(r.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    score: Math.round(((r as unknown as Record<string, number | null>)[field] ?? 0) * 10),
  }));

  const tp = "#FFFFFF";
  const ts = "rgba(255,255,255,0.55)";
  const card = "rgba(255,255,255,0.12)";
  const border = "rgba(255,255,255,0.15)";

  if (trendQuery.isLoading) {
    return (
      <div className="rounded-3xl p-4 mb-5 animate-pulse" style={{ background: card, border: `1px solid ${border}`, height: 160 }} />
    );
  }

  if (chartData.length === 0) {
    return (
      <div className="rounded-3xl p-5 mb-5 flex flex-col items-center gap-2" style={{ background: card, border: `1px solid ${border}` }}>
        <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.1)" }}>
          <Activity size={18} color="rgba(255,255,255,0.4)" />
        </div>
        <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts, textAlign: "center" }}>
          Complete your first daily check-in to start tracking your 30-day trend.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl p-4 mb-5" style={{ background: card, border: `1px solid ${border}` }}>
      <div className="flex items-center justify-between mb-3">
        <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, fontWeight: 700, color: tp }}>
          30-Day Trend
        </h2>
        <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: ts }}>
          {chartData.length} check-ins
        </span>
      </div>
      <ResponsiveContainer width="100%" height={120}>
        <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
          <defs>
            <linearGradient id={`grad-${slug}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.4} />
              <stop offset="95%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 9 }}
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 9 }}
            tickLine={false}
            axisLine={false}
            tickCount={3}
          />
          <Tooltip
            contentStyle={{
              background: "rgba(15,15,30,0.95)",
              border: `1px solid ${color}55`,
              borderRadius: 10,
              fontSize: 11,
              color: "#fff",
            }}
            formatter={(val: number) => [`${val}/100`, "Score"]}
            labelStyle={{ color: "rgba(255,255,255,0.6)", fontSize: 10 }}
          />
          <Area
            type="monotone"
            dataKey="score"
            stroke={color}
            strokeWidth={2}
            fill={`url(#grad-${slug})`}
            dot={{ fill: color, r: 3, strokeWidth: 0 }}
            activeDot={{ r: 5, fill: color, stroke: "rgba(255,255,255,0.4)", strokeWidth: 1.5 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function WellnessDimension() {
  const params = useParams<{ dimension: string }>();
  const [, setLocation] = useLocation();
  const { getGoalsByDimension } = useGoals();

  const slug = params.dimension?.toLowerCase() ?? "physical";
  const dim = DIMENSIONS[slug] ?? DIMENSIONS.physical;
  const dimensionGoals = getGoalsByDimension(slug as WDType);

  const tp = "#FFFFFF";
  const ts = "rgba(255,255,255,0.65)";
  const card = "rgba(255,255,255,0.12)";
  const border = "rgba(255,255,255,0.15)";

  return (
    <AppShell gradientOverride={dim.gradient}>
      <div className="px-5 pb-4">
        {/* Back + header */}
        <div className="flex items-center gap-3 mb-5">
          <button
            onClick={() => setLocation("/wellness")}
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.15)" }}
          >
            <ArrowLeft size={18} color="#fff" />
          </button>
          <div>
            <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 20, fontWeight: 700, color: tp }}>
              {dim.label} Wellness
            </h1>
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts }}>
              {dim.tagline}
            </p>
          </div>
          {/* Dimension icon */}
          <div className="ml-auto w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: "rgba(255,255,255,0.2)" }}>
            <dim.icon size={24} color="#fff" />
          </div>
        </div>

        {/* 30-day trend chart (real DB data) */}
        <DimensionTrendChart slug={slug} color={dim.color} />

        {/* Connect Bank button — Financial only */}
        {slug === "financial" && (
          <button
            onClick={() => setLocation("/bank-connect")}
            className="w-full flex items-center gap-3 rounded-2xl p-4 mb-5 transition-all active:scale-98"
            style={{ background: "rgba(255,255,255,0.12)", border: "1.5px solid rgba(255,255,255,0.2)" }}
          >
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(16,185,129,0.25)" }}>
              <Link2 size={18} color="#10B981" />
            </div>
            <div className="flex-1 text-left">
              <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, fontWeight: 700, color: "white" }}>Connect Your Bank</p>
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.55)" }}>Securely link accounts via Plaid</p>
            </div>
            <ChevronRight size={16} color="rgba(255,255,255,0.4)" />
          </button>
        )}

        {/* Goals (real DB data via GoalsContext) */}
        <div className="flex items-center justify-between mb-3">
          <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, fontWeight: 700, color: tp }}>
            Goals
          </h2>
          <button
            onClick={() => setLocation(`/goals/new?dimension=${slug}`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all active:scale-95"
            style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, fontWeight: 600, color: "rgba(255,255,255,0.85)", background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.2)" }}
          >
            <Plus size={13} />
            New Goal
          </button>
        </div>

        {dimensionGoals.length === 0 ? (
          <button
            onClick={() => setLocation(`/goals/new?dimension=${slug}`)}
            className="w-full rounded-2xl p-6 flex flex-col items-center gap-3 transition-all active:scale-98"
            style={{ background: "rgba(255,255,255,0.06)", border: `1.5px dashed ${dim.color}55` }}
          >
            <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: `${dim.color}22` }}>
              <Target size={22} color={dim.color} />
            </div>
            <div className="text-center">
              <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, fontWeight: 600, color: tp }}>No goals yet</p>
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts, marginTop: 2 }}>Tap to create your first {dim.label.toLowerCase()} goal</p>
            </div>
          </button>
        ) : (
          <div className="flex flex-col gap-3">
            {dimensionGoals.map((g) => {
              const progress = Math.min(g.progress ?? 0, 100);
              return (
                <motion.button
                  key={g.id}
                  onClick={() => setLocation(`/goals/${g.id}`)}
                  whileTap={{ scale: 0.98 }}
                  className="rounded-2xl p-4 text-left w-full"
                  style={{ background: card, border: `1px solid ${border}` }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span style={{ fontSize: 16 }}>{g.icon}</span>
                      <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 13, fontWeight: 600, color: tp }}>
                        {g.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 13, fontWeight: 700, color: g.completed ? "#10B981" : "#fff" }}>
                        {progress}%
                      </span>
                      <ChevronRight size={14} color={ts} />
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden mb-1.5" style={{ background: "rgba(255,255,255,0.15)" }}>
                    <motion.div
                      className="h-full rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                      style={{ background: g.completed ? "#10B981" : "rgba(255,255,255,0.85)" }}
                    />
                  </div>
                  <div className="flex justify-between">
                    <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: ts }}>
                      {progress}% complete
                    </span>
                    {g.completed && (
                      <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "#10B981", fontWeight: 600 }}>✓ Complete</span>
                    )}
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
