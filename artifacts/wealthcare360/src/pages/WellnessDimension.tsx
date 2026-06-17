/**
 * WealthCare 360 — Wellness Dimension Detail Page
 * Content from Figma Group14: Social, Financial, Intellectual, Emotional,
 * Occupational, Environmental, Spiritual (+ Physical)
 * Each dimension has its own color identity, gradient, and content.
 * Uses AppShell for the phone frame + sky background.
 */
import { useParams, useLocation } from "wouter";
import { motion } from "framer-motion";
import AppShell from "@/components/AppShell";
import { useGoals, WellnessDimension as WDType } from "@/contexts/GoalsContext";
import {
  ArrowLeft, TrendingUp, CheckCircle, Target,
  Plus, Activity, BookOpen, Heart,
  Users, Briefcase, Leaf, Sparkles, DollarSign, Zap, ChevronRight, Link2
} from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";

// ─── Dimension definitions ────────────────────────────────────────────────────
const DIMENSIONS: Record<string, {
  label: string;
  gradient: string;
  color: string;
  icon: React.ComponentType<{ size?: number; color?: string }>;
  tagline: string;
  score: number;
  change: number;
  stats: { label: string; value: string }[];
  activities: { name: string; done: boolean; points: number }[];
  insights: { title: string; body: string }[];
  goals: { name: string; progress: number; target: string }[];
}> = {
  physical: {
    label: "Physical",
    gradient: "linear-gradient(135deg, #1E40AF 0%, #2563EB 40%, #3B82F6 100%)",
    color: "#3B82F6",
    icon: Activity,
    tagline: "Move, Rest, Thrive",
    score: 78,
    change: 3,
    stats: [
      { label: "Steps Today", value: "8,432" },
      { label: "Sleep", value: "7.5h" },
      { label: "Active Min", value: "42" },
      { label: "Water", value: "6/8" },
    ],
    activities: [
      { name: "Morning Run (30 min)", done: true, points: 50 },
      { name: "Strength Training", done: false, points: 60 },
      { name: "Evening Stretch", done: true, points: 20 },
      { name: "Log Water Intake", done: true, points: 10 },
    ],
    insights: [
      { title: "Sleep Quality Improving", body: "Your average sleep duration increased by 45 minutes this week. Consistent bedtime is paying off." },
      { title: "Step Goal on Track", body: "You've hit your 8,000 step goal 5 out of 7 days this week. Keep it up!" },
    ],
    goals: [
      { name: "5K Run", progress: 45, target: "5 km" },
      { name: "Daily Steps 10K", progress: 84, target: "10,000 steps" },
    ],
  },
  financial: {
    label: "Financial",
    gradient: "linear-gradient(135deg, #065F46 0%, #059669 40%, #10B981 100%)",
    color: "#10B981",
    icon: DollarSign,
    tagline: "Build Wealth, Reduce Stress",
    score: 85,
    change: 5,
    stats: [
      { label: "Balance", value: "$24,850" },
      { label: "Income", value: "$5,200" },
      { label: "Savings", value: "28%" },
      { label: "Debt Ratio", value: "12%" },
    ],
    activities: [
      { name: "Review Monthly Budget", done: true, points: 30 },
      { name: "Add to Emergency Fund", done: true, points: 50 },
      { name: "Check Investment Portfolio", done: false, points: 20 },
      { name: "Pay Credit Card Bill", done: true, points: 40 },
    ],
    insights: [
      { title: "Savings Health: Excellent", body: "You're saving 28% of your income — well above the recommended 20%. Your emergency fund is 80% complete." },
      { title: "Spending Pattern Insight", body: "You're spending 20% less on dining out this month. Great job maintaining your budget!" },
    ],
    goals: [
      { name: "Emergency Fund", progress: 80, target: "$10,000" },
      { name: "Vacation Fund", progress: 62, target: "$3,000" },
    ],
  },
  emotional: {
    label: "Emotional",
    gradient: "linear-gradient(135deg, #92400E 0%, #D97706 40%, #F59E0B 100%)",
    color: "#F59E0B",
    icon: Heart,
    tagline: "Feel, Reflect, Grow",
    score: 72,
    change: -2,
    stats: [
      { label: "Mood Avg", value: "7.2/10" },
      { label: "Check-ins", value: "6/7" },
      { label: "Stress", value: "Low" },
      { label: "Gratitude", value: "5 days" },
    ],
    activities: [
      { name: "Morning Mood Check-In", done: true, points: 20 },
      { name: "Gratitude Journal Entry", done: true, points: 30 },
      { name: "Breathing Exercise (5 min)", done: false, points: 25 },
      { name: "Evening Reflection", done: false, points: 20 },
    ],
    insights: [
      { title: "Emotional Wellness Excellent", body: "Your emotional wellness score is excellent this week. Remember to practice self-care." },
      { title: "Stress Patterns", body: "Tuesday afternoons tend to be your highest stress period. Consider scheduling a short break then." },
    ],
    goals: [
      { name: "Daily Mood Logging", progress: 86, target: "30 days" },
      { name: "Reduce Stress Score", progress: 60, target: "Score < 3" },
    ],
  },
  social: {
    label: "Social",
    gradient: "linear-gradient(135deg, #831843 0%, #BE185D 40%, #EC4899 100%)",
    color: "#EC4899",
    icon: Users,
    tagline: "Connect, Belong, Flourish",
    score: 68,
    change: 4,
    stats: [
      { label: "Connections", value: "24" },
      { label: "Social Events", value: "3" },
      { label: "Messages", value: "47" },
      { label: "Community", value: "Active" },
    ],
    activities: [
      { name: "Call a Friend or Family", done: true, points: 40 },
      { name: "Community Forum Post", done: false, points: 20 },
      { name: "Schedule Social Event", done: false, points: 30 },
      { name: "Send Thank-You Message", done: true, points: 15 },
    ],
    insights: [
      { title: "Social Connections Growing", body: "You've expanded your network by 3 meaningful connections this month. Quality over quantity!" },
      { title: "Community Engagement", body: "Your participation in the WealthCare community has increased 40% this month." },
    ],
    goals: [
      { name: "Weekly Social Outreach", progress: 71, target: "4 contacts/week" },
      { name: "Community Contributions", progress: 50, target: "10 posts" },
    ],
  },
  intellectual: {
    label: "Intellectual",
    gradient: "linear-gradient(135deg, #4C1D95 0%, #6D28D9 40%, #8B5CF6 100%)",
    color: "#8B5CF6",
    icon: BookOpen,
    tagline: "Learn, Discover, Evolve",
    score: 90,
    change: 7,
    stats: [
      { label: "Books Read", value: "7/12" },
      { label: "Courses", value: "3 active" },
      { label: "Learn Min", value: "45/day" },
      { label: "Skill Score", value: "A+" },
    ],
    activities: [
      { name: "Read for 30 Minutes", done: true, points: 30 },
      { name: "Complete Course Module", done: true, points: 50 },
      { name: "Practice New Skill", done: false, points: 40 },
      { name: "Listen to Podcast", done: true, points: 20 },
    ],
    insights: [
      { title: "Reading Goal Ahead of Schedule", body: "You're ahead of schedule! 7 books completed out of 12. Keep up the great work." },
      { title: "Course Completed", body: 'Congratulations on completing "Financial Planning Basics". Your intellectual wellness score increased!' },
    ],
    goals: [
      { name: "Read 12 Books", progress: 58, target: "12 books" },
      { name: "Complete 3 Courses", progress: 67, target: "3 courses" },
    ],
  },
  occupational: {
    label: "Occupational",
    gradient: "linear-gradient(135deg, #7C2D12 0%, #C2410C 40%, #F97316 100%)",
    color: "#F97316",
    icon: Briefcase,
    tagline: "Purpose, Balance, Excellence",
    score: 75,
    change: 2,
    stats: [
      { label: "Work-Life", value: "7.5/10" },
      { label: "Productivity", value: "82%" },
      { label: "Focus Time", value: "4.2h" },
      { label: "Breaks", value: "5/day" },
    ],
    activities: [
      { name: "Set Daily Priorities", done: true, points: 20 },
      { name: "Deep Work Session (90 min)", done: true, points: 60 },
      { name: "Take Lunch Break Away", done: false, points: 25 },
      { name: "End-of-Day Review", done: false, points: 20 },
    ],
    insights: [
      { title: "Productivity Peak Hours", body: "Your most productive hours are 9–11 AM. Consider scheduling your most important tasks then." },
      { title: "Work-Life Balance Improving", body: "You've reduced after-hours work by 30% this month. Great boundary-setting!" },
    ],
    goals: [
      { name: "Improve Work-Life Score", progress: 75, target: "Score 9/10" },
      { name: "Daily Deep Work", progress: 80, target: "90 min/day" },
    ],
  },
  environmental: {
    label: "Environmental",
    gradient: "linear-gradient(135deg, #14532D 0%, #15803D 40%, #22C55E 100%)",
    color: "#22C55E",
    icon: Leaf,
    tagline: "Nurture Your World",
    score: 82,
    change: 6,
    stats: [
      { label: "Carbon Score", value: "B+" },
      { label: "Recycling", value: "85%" },
      { label: "Green Choices", value: "12" },
      { label: "Nature Time", value: "3h/wk" },
    ],
    activities: [
      { name: "Use Reusable Bag/Bottle", done: true, points: 15 },
      { name: "30 Min Outdoor Time", done: true, points: 25 },
      { name: "Reduce Screen Time 1h", done: false, points: 20 },
      { name: "Declutter One Space", done: false, points: 30 },
    ],
    insights: [
      { title: "Carbon Footprint Reducing", body: "Your estimated carbon footprint decreased by 8% this month through your green choices." },
      { title: "Outdoor Time Boosts Mood", body: "On days you spend 30+ minutes outdoors, your mood score averages 1.8 points higher." },
    ],
    goals: [
      { name: "Daily Outdoor Time", progress: 82, target: "30 min/day" },
      { name: "Reduce Plastic Use", progress: 65, target: "Zero single-use" },
    ],
  },
  spiritual: {
    label: "Spiritual",
    gradient: "linear-gradient(135deg, #3B0764 0%, #6D28D9 40%, #A78BFA 100%)",
    color: "#A78BFA",
    icon: Sparkles,
    tagline: "Purpose, Peace, Presence",
    score: 70,
    change: 3,
    stats: [
      { label: "Meditation", value: "22 days" },
      { label: "Mindfulness", value: "15 min" },
      { label: "Gratitude", value: "6/7 days" },
      { label: "Purpose Score", value: "8.1/10" },
    ],
    activities: [
      { name: "Morning Meditation (10 min)", done: true, points: 40 },
      { name: "Gratitude Journaling", done: true, points: 30 },
      { name: "Mindful Breathing", done: false, points: 20 },
      { name: "Evening Reflection", done: false, points: 25 },
    ],
    insights: [
      { title: "Meditation Streak: 22 Days", body: "Your consistent meditation practice is building resilience. Studies show 21+ days creates lasting habits." },
      { title: "Purpose Alignment", body: "Your daily activities are 78% aligned with your stated life values — up from 65% last month." },
    ],
    goals: [
      { name: "Daily Meditation", progress: 73, target: "30 days" },
      { name: "Mindfulness Minutes", progress: 50, target: "20 min/day" },
    ],
  },
};

// ─── 30-day trend chart component ───────────────────────────────────────────
function DimensionTrendChart({ slug, color }: { slug: string; color: string }) {
  const { isAuthenticated } = useAuth();
  const trendQuery = trpc.wellness.getTrend.useQuery({ days: 30 }, { enabled: isAuthenticated });
  const rows = trendQuery.data ?? [];

  // Map the slug to the field name in the check-in row
  const fieldMap: Record<string, string> = {
    physical: "physical", financial: "financial", emotional: "emotional",
    social: "social", intellectual: "intellectual", occupational: "occupational",
    environmental: "environmental", spiritual: "spiritual",
  };
  const field = fieldMap[slug] ?? "physical";

  const chartData = rows.map((r) => ({
    date: new Date(r.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    score: Math.round(((r as unknown as Record<string, number | null>)[field] ?? 0) * 10), // 1-10 → 0-100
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
        <TrendingUp size={22} color="rgba(255,255,255,0.3)" />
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
        </div>

        {/* Score card */}
        <div
          className="rounded-3xl p-5 mb-5 relative overflow-hidden"
          style={{ background: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.2)" }}
        >
          {/* Decorative circles */}
          <div className="absolute right-[-32px] top-[-32px] w-32 h-32 rounded-full" style={{ background: "rgba(255,255,255,0.08)" }} />
          <div className="absolute right-[-16px] bottom-[-24px] w-20 h-20 rounded-full" style={{ background: "rgba(255,255,255,0.06)" }} />

          <div className="flex items-start justify-between mb-4 relative z-10">
            <div>
              <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: ts }}>Overall Score</div>
              <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 48, fontWeight: 800, color: "#fff", lineHeight: 1.1 }}>
                {dim.score}
                <span style={{ fontSize: 18, fontWeight: 400, color: ts }}> /100</span>
              </div>
              <div className="flex items-center gap-1.5 mt-1">
                <div className="px-2.5 py-1 rounded-full flex items-center gap-1" style={{ background: dim.change >= 0 ? "rgba(16,185,129,0.25)" : "rgba(239,68,68,0.25)" }}>
                  <TrendingUp size={11} color={dim.change >= 0 ? "#10B981" : "#EF4444"} />
                  <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, fontWeight: 600, color: dim.change >= 0 ? "#10B981" : "#EF4444" }}>
                    {dim.change >= 0 ? "+" : ""}{dim.change}
                  </span>
                </div>
                <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts }}>vs last month</span>
              </div>
            </div>
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: "rgba(255,255,255,0.2)" }}>
              <dim.icon size={26} color="#fff" />
            </div>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-4 gap-2 relative z-10">
            {dim.stats.map(s => (
              <div key={s.label} className="rounded-xl p-2.5 text-center" style={{ background: "rgba(255,255,255,0.1)" }}>
                <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, fontWeight: 700, color: "#fff" }}>{s.value}</div>
                <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 9, color: ts, lineHeight: 1.3 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* 30-day trend chart */}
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

        {/* Today's Activities */}
        <div className="flex items-center justify-between mb-3">
          <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, fontWeight: 700, color: tp }}>
            Today's Activities
          </h2>
          <button style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.7)" }}>
            + Add
          </button>
        </div>
        <div className="flex flex-col gap-2.5 mb-5">
          {dim.activities.map((a, i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-2xl p-3.5"
              style={{ background: card, border: `1px solid ${border}` }}
            >
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: a.done ? "rgba(16,185,129,0.25)" : "rgba(255,255,255,0.1)" }}
              >
                <CheckCircle size={16} color={a.done ? "#10B981" : "rgba(255,255,255,0.4)"} />
              </div>
              <span style={{
                fontFamily: "'DM Sans', sans-serif",
                fontSize: 13,
                color: a.done ? "rgba(255,255,255,0.5)" : "#fff",
                textDecoration: a.done ? "line-through" : "none",
                flex: 1,
              }}>
                {a.name}
              </span>
              <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 12, fontWeight: 700, color: a.done ? "#10B981" : ts }}>
                +{a.points}
              </span>
            </div>
          ))}
        </div>

        {/* Insights */}
        <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, fontWeight: 700, color: tp, marginBottom: 12 }}>
          AI Insights
        </h2>
        <div className="flex flex-col gap-3 mb-5">
          {dim.insights.map((ins, i) => (
            <div key={i} className="rounded-2xl p-4" style={{ background: card, border: `1px solid ${border}` }}>
              <div className="flex items-start gap-2 mb-2">
                <Zap size={14} color="rgba(255,255,255,0.7)" className="flex-shrink-0 mt-0.5" />
                <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 13, fontWeight: 600, color: tp }}>
                  {ins.title}
                </span>
              </div>
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts, lineHeight: 1.6 }}>
                {ins.body}
              </p>
            </div>
          ))}
        </div>

        {/* Goals */}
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
