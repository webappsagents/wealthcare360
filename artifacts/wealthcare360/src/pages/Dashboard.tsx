/**
 * WealthCare 360 — Main Dashboard
 * Design: Obsidian Premium — composite view of financial + wellness
 * Staggered card entrance, count-up numbers, bottom nav
 */
import { useState, useMemo, useCallback, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartTooltip, ResponsiveContainer as RC } from "recharts";
import {
  Bell, Search, TrendingUp, TrendingDown, Zap, Heart,
  Target, Activity, Users, BookOpen, Briefcase,
  Leaf, ChevronRight, Plus, Home, PieChart, User, Sparkles, DollarSign, UserCheck, Video, CheckCircle2, BarChart2
} from "lucide-react";
import { AreaChart, Area, ResponsiveContainer, Tooltip } from "recharts";
import { useTimeTheme } from "@/contexts/TimeThemeContext";

// Static dimension metadata (icons, colors) — scores come from DB only, never defaulted
const DIM_META = [
  { id: "physical",      label: "Physical",      icon: Activity,    color: "#3B82F6", bg: "rgba(59,130,246,0.15)",  emoji: "💪", tip: "Move your body for a healthier mind.",     duration: "~20 min" },
  { id: "financial",     label: "Financial",     icon: DollarSign,  color: "#10B981", bg: "rgba(16,185,129,0.15)", emoji: "💰", tip: "Small steps lead to big savings.",          duration: "~10 min" },
  { id: "emotional",     label: "Emotional",     icon: Heart,       color: "#F59E0B", bg: "rgba(245,158,11,0.15)", emoji: "🧘", tip: "Check in with how you're feeling today.",   duration: "~10 min" },
  { id: "social",        label: "Social",        icon: Users,       color: "#EC4899", bg: "rgba(236,72,153,0.15)", emoji: "👥", tip: "Connection fuels happiness.",               duration: "~15 min" },
  { id: "intellectual",  label: "Intellectual",  icon: BookOpen,    color: "#8B5CF6", bg: "rgba(139,92,246,0.15)", emoji: "🧠", tip: "Feed your curiosity every day.",            duration: "~20 min" },
  { id: "occupational",  label: "Occupational",  icon: Briefcase,   color: "#F97316", bg: "rgba(249,115,22,0.15)", emoji: "💼", tip: "Purpose and work are deeply linked.",       duration: "~15 min" },
  { id: "environmental", label: "Environmental", icon: Leaf,        color: "#22C55E", bg: "rgba(34,197,94,0.15)",  emoji: "🌿", tip: "Your surroundings shape your wellbeing.",   duration: "~10 min" },
  { id: "spiritual",     label: "Spiritual",     icon: Sparkles,    color: "#A78BFA", bg: "rgba(167,139,250,0.15)", emoji: "✨", tip: "Reflect on what gives your life meaning.", duration: "~15 min" },
];

// No hardcoded data — all data comes from DB via tRPC

function getGreeting(hour: number) {
  if (hour < 5)  return "Good Night";
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  if (hour < 21) return "Good Evening";
  return "Good Night";
}

// ── localStorage helpers for "Mark as Done" ───────────────────────────────────
const todayKey = () => new Date().toISOString().split("T")[0]; // YYYY-MM-DD

function getDismissedToday(): Set<string> {
  try {
    const raw = localStorage.getItem(`wc360_dismissed_${todayKey()}`);
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
  } catch {
    return new Set();
  }
}

function dismissActivity(dimId: string) {
  try {
    const key = `wc360_dismissed_${todayKey()}`;
    const current = getDismissedToday();
    current.add(dimId);
    localStorage.setItem(key, JSON.stringify(Array.from(current)));
  } catch {
    // ignore storage errors
  }
}

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("home");
  const theme = useTimeTheme();
  const { user, isAuthenticated } = useAuth();
  const isDark = theme.isDark;

  // "Mark as Done" dismissed set — initialised from localStorage
  const [dismissed, setDismissed] = useState<Set<string>>(() => getDismissedToday());

  const handleDismiss = useCallback((dimId: string) => {
    dismissActivity(dimId);
    setDismissed(prev => new Set(Array.from(prev).concat(dimId)));
  }, []);

  // ── Fetch profile to check onboarding status + personalization ─────────────
  const { data: profile } = trpc.profile.getProfile.useQuery(
    undefined,
    { enabled: isAuthenticated, staleTime: 1000 * 60 * 5, retry: false }
  );

  // Redirect first-time users to personalization wizard (must be in useEffect — no side-effects in render)
  useEffect(() => {
    if (isAuthenticated && profile && !profile.onboardingCompleted) {
      setLocation("/onboarding-setup");
    }
  }, [isAuthenticated, profile, setLocation]);

  // Live user display info
  const displayName = profile?.displayName || user?.name || "Welcome";
  const firstName = displayName.split(" ")[0];

    // ── Fetch all dimension scores from unified server procedure (no defaults) ──
  const { data: dimData } = trpc.wellness.getDimensionScores.useQuery(
    undefined,
    { enabled: isAuthenticated, staleTime: 1000 * 60 * 5, retry: false }
  );
  // ── Fetch Plaid financial summary for the financial cards ────────────────────
  const { data: plaidSummary } = trpc.plaid.getFinancialScore.useQuery(
    undefined,
    { enabled: isAuthenticated, staleTime: 1000 * 60 * 15, retry: false }
  );
  // Build WELLNESS_DIMS from real DB scores — null score = no data yet
  const WELLNESS_DIMS = useMemo(() => {
    return DIM_META.map(dim => {
      const scoreEntry = dimData?.scores?.[dim.id as keyof typeof dimData.scores];
      const score = scoreEntry?.score ?? null;
      return { ...dim, score };
    });
  }, [dimData]);
  const hasAnyData = (dimData?.hasCheckIn || dimData?.hasGoals || dimData?.hasDeviceData || dimData?.hasPlaidData) ?? false;
  const overallScore = dimData?.overallScore ?? null;
  // Dimensions below 70% with real data — used for AI suggestions
  const lowDims = useMemo(
    () => WELLNESS_DIMS.filter(d => d.score !== null && d.score < 70).map(d => ({ id: d.id, label: d.label, score: d.score! })),
    [WELLNESS_DIMS]
  );

  // ── Fetch real goals from DB ───────────────────────────────────────────────────
  const { data: goalsData } = trpc.goals.getGoals.useQuery(
    undefined,
    { enabled: isAuthenticated, staleTime: 1000 * 60 * 5, retry: false }
  );
  const activeGoals = (goalsData ?? []).filter((g: { status: string }) => g.status === "active").slice(0, 3);
  // ── Fetch real transactions from DB (Plaid-synced) ──────────────────────────────
  const { data: txData } = trpc.plaid.getTransactions.useQuery(
    { limit: 4 },
    { enabled: isAuthenticated, staleTime: 1000 * 60 * 10, retry: false }
  );
  const recentTransactions = txData ?? [];
  const { data: aiSuggestions, isLoading: aiLoading } = trpc.wellness.getActivitySuggestions.useQuery(
    { dimensions: (lowDims.length > 0 ? lowDims : [{ id: "social", label: "Social", score: 0 }]).map(d => d.id) as ("physical"|"financial"|"emotional"|"social"|"intellectual"|"occupational"|"environmental"|"spiritual")[] },
    {
      enabled: isAuthenticated && lowDims.length > 0,
      staleTime: 1000 * 60 * 60 * 24,
      retry: false,
    }
  );

  // Filter out dismissed cards, enrich with DIM_META so cards have color/emoji/tip/duration
  const visibleSuggestions = useMemo(() => {
    return (aiSuggestions?.suggestions ?? [])
      .map((s: { dimension: string; activity: string }) => {
        const meta = DIM_META.find(d => d.id === s.dimension) ?? DIM_META[0];
        return {
          ...s,
          id:          meta.id,
          color:       meta.color,
          emoji:       meta.emoji,
          tip:         meta.tip,
          duration:    meta.duration,
          description: s.activity,
        };
      })
      .filter(s => !dismissed.has(s.id));
  }, [aiSuggestions, dismissed]);

  const bgStyle = { background: theme.gradient, transition: "background 4s ease" };
  const cardBg = isDark ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.65)";
  const cardBorder = isDark ? "rgba(255,255,255,0.08)" : "rgba(100,160,220,0.18)";
  const textPrimary = theme.textPrimary;
  const textSecondary = theme.textSecondary;

  // AI personalized greeting — cached 6 hours
  const topDim = useMemo(() => [...WELLNESS_DIMS].filter(d => d.score !== null).sort((a, b) => (b.score ?? 0) - (a.score ?? 0))[0]?.label, [WELLNESS_DIMS]);
  const lowDim = useMemo(() => [...WELLNESS_DIMS].filter(d => d.score !== null).sort((a, b) => (a.score ?? 0) - (b.score ?? 0))[0]?.label, [WELLNESS_DIMS]);
  const { data: aiGreeting } = trpc.wellness.getPersonalizedGreeting.useQuery(
    {
      firstName,
      primaryGoal:      profile?.primaryGoal ?? null,
      biggestChallenge: profile?.biggestChallenge ?? null,
      overallScore: overallScore ?? undefined,
      topDimension: topDim,
      lowDimension: lowDim,
      streakDays: 0,
      hour: theme.hour,
    },
    { enabled: isAuthenticated && !!profile, staleTime: 1000 * 60 * 60 * 6, retry: false }
  );

  const showAiSection = isAuthenticated && lowDims.length > 0 && (aiLoading || (aiSuggestions?.suggestions && aiSuggestions.suggestions.length > 0));
  const allDone = !aiLoading && aiSuggestions?.suggestions && aiSuggestions.suggestions.length > 0 && visibleSuggestions.length === 0;

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: isDark ? "#020818" : "#C8E8FA" }}>
      <div className="absolute inset-0" style={{ background: isDark ? "radial-gradient(ellipse 100% 40% at 50% 0%, rgba(91,95,239,0.08) 0%, transparent 60%)" : "none" }} />

      <div className="phone-frame relative z-10">
        {/* Sky background */}
        <div className="absolute inset-0 rounded-[44px] overflow-hidden" style={bgStyle} />
        <div className="screen flex flex-col relative z-10" style={{ height: 844 }}>

          {/* Scrollable content */}
          <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "none", paddingBottom: 80 }}>

            {/* Header */}
            <div className="px-5 pt-14 pb-4 flex items-center justify-between animate-slide-up-1">
              <div>
                <p className="text-xs font-medium" style={{ fontFamily: "'DM Sans', sans-serif", color: textSecondary }}>{getGreeting(theme.hour)},</p>
                <h1 className="font-extrabold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 22, letterSpacing: "-0.02em", color: textPrimary }}>
                  {firstName} 👋
                </h1>
                {aiGreeting?.greeting && (
                  <p className="mt-0.5" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12.5, color: textSecondary, lineHeight: 1.45, maxWidth: 220 }}>
                    {aiGreeting.greeting}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
                  <Search size={16} color={textSecondary} />
                </button>
                <button className="w-9 h-9 rounded-full flex items-center justify-center relative" style={{ background: cardBg, border: `1px solid ${cardBorder}` }} onClick={() => setLocation("/notifications")}>
                  <Bell size={16} color={textSecondary} />
                  <div className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full" style={{ background: "#EF4444" }} />
                </button>
              </div>
            </div>

            {/* Overall Wellness Score Card */}
            <div className="px-5 animate-slide-up-2">
              <div className="rounded-3xl p-5 relative overflow-hidden" style={{ background: "linear-gradient(135deg, #1B1F4B 0%, #0F1535 100%)", border: "1px solid rgba(91,95,239,0.2)" }}>
                {/* Glow */}
                <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full" style={{ background: "radial-gradient(circle, rgba(91,95,239,0.3) 0%, transparent 70%)" }} />

                <div className="flex items-start justify-between relative z-10">
                  <div>
                    <p className="section-label mb-1">Overall Wellness Score</p>
                    <div className="flex items-end gap-2">
                      <span className="text-white font-extrabold display-number" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 48, letterSpacing: "-0.04em", lineHeight: 1 }}>
                        {overallScore !== null ? overallScore : "--"}
                      </span>
                      <span className="text-white/40 text-lg mb-1">/100</span>
                    </div>
                    <div className="flex items-center gap-1 mt-1">
                      {overallScore !== null ? (
                        <><TrendingUp size={12} color="#00C896" />
                        <span className="text-xs font-semibold" style={{ color: "#00C896", fontFamily: "'DM Sans', sans-serif" }}>Based on your check-ins &amp; goals</span></>
                      ) : (
                        <span className="text-xs font-semibold" style={{ color: "rgba(255,255,255,0.4)", fontFamily: "'DM Sans', sans-serif" }}>Set goals &amp; check in to see your score</span>
                      )}
                    </div>
                  </div>

                  {/* Mini radar */}
                  <div className="w-20 h-20 relative">
                    <svg viewBox="0 0 80 80" className="w-full h-full">
                      <polygon points="40,5 65,20 75,48 60,72 20,72 5,48 15,20" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                      <polygon points="40,5 65,20 75,48 60,72 20,72 5,48 15,20" fill="rgba(91,95,239,0.15)" stroke="rgba(91,95,239,0.5)" strokeWidth="1.5" transform="scale(0.75) translate(13,13)" />
                    </svg>
                  </div>
                </div>

                {/* Spending chart — only shown when Plaid is connected */}
                {plaidSummary?.source === "plaid" ? (
                  <div className="mt-4 relative z-10">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-white/50 text-xs font-semibold" style={{ fontFamily: "'DM Sans', sans-serif" }}>Financial Score</p>
                      <p className="text-white/80 text-xs font-bold display-number" style={{ fontFamily: "'DM Mono', monospace" }}>{plaidSummary.score}/100</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 rounded-full" style={{ background: "rgba(255,255,255,0.1)" }}>
                        <div className="h-2 rounded-full" style={{ width: `${plaidSummary.score}%`, background: "linear-gradient(90deg, #10B981, #34d399)" }} />
                      </div>
                      <span className="text-xs font-semibold" style={{ color: "#34d399", fontFamily: "'DM Mono', monospace" }}>via Plaid</span>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 relative z-10">
                    <button
                      onClick={() => setLocation("/financial")}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl"
                      style={{ background: "rgba(255,255,255,0.05)", border: "1px dashed rgba(255,255,255,0.15)" }}
                    >
                      <div className="flex items-center gap-2">
                        <DollarSign size={14} color="#10B981" />
                        <span className="text-xs" style={{ color: "rgba(255,255,255,0.5)", fontFamily: "'DM Sans', sans-serif" }}>Connect your bank to track spending</span>
                      </div>
                      <ChevronRight size={13} color="rgba(255,255,255,0.3)" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Financial quick stats — only shown when Plaid is connected, otherwise CTA */}
            {!plaidSummary?.source ? (
              <div className="px-5 mt-4 animate-slide-up-3">
                <button
                  onClick={() => setLocation("/financial")}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-2xl"
                  style={{ background: "rgba(16,185,129,0.08)", border: "1px dashed rgba(16,185,129,0.3)" }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "rgba(16,185,129,0.15)" }}>
                      <DollarSign size={15} color="#10B981" />
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-semibold" style={{ color: "#10B981", fontFamily: "'DM Sans', sans-serif" }}>Connect Your Bank</p>
                      <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)", fontFamily: "'DM Sans', sans-serif" }}>Link via Plaid to track your finances</p>
                    </div>
                  </div>
                  <ChevronRight size={14} color="rgba(16,185,129,0.6)" />
                </button>
              </div>
            ) : null}

            {/* Wellness Dimensions — empty state for new users, real scores after goals + check-in */}
            <div className="px-5 mt-5 animate-slide-up-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-white font-bold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16 }}>Wellness Dimensions</h2>
                  {hasAnyData && (
                    <p className="text-xs mt-0.5" style={{ fontFamily: "'DM Sans', sans-serif", color: "rgba(255,255,255,0.35)" }}>
                      Based on your goals &amp; check-ins
                    </p>
                  )}
                </div>
                <button className="text-xs font-semibold flex items-center gap-1" style={{ color: "#818CF8", fontFamily: "'DM Sans', sans-serif" }} onClick={() => setLocation("/wellness")}>
                  View All <ChevronRight size={12} />
                </button>
              </div>
              {/* Empty state — no goals or check-ins yet */}
              {!hasAnyData ? (
                <motion.button
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  onClick={() => setLocation("/goals/new")}
                  className="w-full flex flex-col items-center gap-3 py-6 px-4 rounded-2xl"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px dashed rgba(255,255,255,0.15)" }}
                >
                  <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: "rgba(91,95,239,0.15)", border: "1px solid rgba(91,95,239,0.3)" }}>
                    <Target size={22} color="#818CF8" />
                  </div>
                  <div className="text-center">
                    <p className="font-semibold text-sm" style={{ color: "rgba(255,255,255,0.85)", fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Begin Your Wellness Journey</p>
                    <p className="text-xs mt-1" style={{ color: "rgba(255,255,255,0.4)", fontFamily: "'DM Sans', sans-serif", lineHeight: 1.5 }}>Set your first goal to activate your personal wellness wheels. Your scores are private and built only from your own input.</p>
                  </div>
                  <div className="flex items-center gap-1.5 px-4 py-2 rounded-full" style={{ background: "rgba(91,95,239,0.25)", border: "1px solid rgba(91,95,239,0.4)" }}>
                    <Plus size={13} color="#818CF8" />
                    <span className="text-xs font-semibold" style={{ color: "#818CF8", fontFamily: "'DM Sans', sans-serif" }}>Set Your First Goal</span>
                  </div>
                </motion.button>
              ) : (
              <div className="grid grid-cols-4 gap-2">
                {WELLNESS_DIMS.map((dim) => {
                  const Icon = dim.icon;
                  const radius = 26;
                  const circumference = 2 * Math.PI * radius;
                  const hasScore = dim.score !== null;
                  const strokeDash = hasScore ? (dim.score! / 100) * circumference : 0;
                  const isLow = hasScore && dim.score! < 70;
                  const dimScoreEntry = dimData?.scores?.[dim.id as keyof typeof dimData.scores];
                  return (
                    <motion.button
                      key={dim.id}
                      whileTap={{ scale: 0.93 }}
                      onClick={() => setLocation(`/wellness/${dim.id}`)}
                      className="flex flex-col items-center gap-1 py-2.5 px-1 rounded-2xl relative"
                      style={{
                        background: hasScore ? dim.bg : "rgba(255,255,255,0.03)",
                        border: `1px solid ${isLow ? dim.color + "66" : hasScore ? dim.color + "33" : "rgba(255,255,255,0.08)"}`,
                      }}
                    >
                      {/* Low-score alert dot */}
                      {isLow && (
                        <div className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full" style={{ background: "#EF4444" }} />
                      )}
                      {/* Circular ring wheel */}
                      <div className="relative flex items-center justify-center" style={{ width: 60, height: 60 }}>
                        <svg width="60" height="60" viewBox="0 0 60 60" style={{ transform: "rotate(-90deg)" }}>
                          <circle cx="30" cy="30" r={radius} fill="none" stroke={hasScore ? `${dim.color}20` : "rgba(255,255,255,0.06)"} strokeWidth="5" />
                          {hasScore && (
                            <circle cx="30" cy="30" r={radius} fill="none" stroke={dim.color} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${strokeDash} ${circumference}`} />
                          )}
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Icon size={15} color={hasScore ? dim.color : "rgba(255,255,255,0.2)"} />
                        </div>
                      </div>
                      {/* Score or dash */}
                      <span className="font-bold" style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: hasScore ? dim.color : "rgba(255,255,255,0.2)" }}>
                        {hasScore ? `${dim.score}%` : "--"}
                      </span>
                      <span className="text-white/55 text-center leading-tight" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 8 }}>{dim.label}</span>
                      {/* Source badges */}
                      {dim.id === "financial" && dimScoreEntry?.source === "plaid" && (
                        <span className="text-center leading-none px-1 py-0.5 rounded-md" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 7, background: "rgba(16,185,129,0.2)", color: "#34d399" }}>via Plaid</span>
                      )}
                      {dim.id === "physical" && (dimScoreEntry?.source === "oura" || dimScoreEntry?.source === "fitbit") && (
                        <span className="text-center leading-none px-1 py-0.5 rounded-md" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 7, background: dimScoreEntry.source === "oura" ? "rgba(167,139,250,0.2)" : "rgba(20,184,166,0.2)", color: dimScoreEntry.source === "oura" ? "#c4b5fd" : "#2dd4bf" }}>via {dimScoreEntry.source === "oura" ? "Oura" : "Fitbit"}</span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
              )}
            </div>

            {/* AI Activity Prompt Cards — dimensions below 70% */}
            {showAiSection && (
              <div className="px-5 mt-5">
                {/* Section header */}
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-5 h-5 rounded-full flex items-center justify-center" style={{ background: "rgba(91,95,239,0.25)" }}>
                    <Sparkles size={11} color="#818CF8" />
                  </div>
                  <h2 className="text-white font-bold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16 }}>AI Activity Prompts</h2>
                  {!aiLoading && aiSuggestions?.suggestions && aiSuggestions.suggestions.length > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{
                      background: allDone ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)",
                      color: allDone ? "#4ADE80" : "#F87171",
                      fontFamily: "'DM Sans', sans-serif",
                      border: `1px solid ${allDone ? "rgba(34,197,94,0.25)" : "rgba(239,68,68,0.25)"}`,
                    }}>
                      {allDone ? "All done today 🎉" : `${visibleSuggestions.length} remaining`}
                    </span>
                  )}
                </div>

                {/* Loading skeletons */}
                {aiLoading ? (
                  <div className="flex flex-col gap-3">
                    {lowDims.map((d) => (
                      <div key={d.id} className="rounded-2xl p-4 animate-pulse" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)", height: 100 }} />
                    ))}
                  </div>
                ) : allDone ? (
                  /* All done state */
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="rounded-2xl p-5 flex flex-col items-center gap-2 text-center"
                    style={{ background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.2)" }}
                  >
                    <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: "rgba(34,197,94,0.15)" }}>
                      <CheckCircle2 size={24} color="#4ADE80" />
                    </div>
                    <p className="font-bold text-sm" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", color: "rgba(255,255,255,0.9)" }}>
                      You crushed it today!
                    </p>
                    <p className="text-xs" style={{ fontFamily: "'DM Sans', sans-serif", color: "rgba(255,255,255,0.45)" }}>
                      All activity prompts completed. Check back tomorrow for fresh suggestions.
                    </p>
                  </motion.div>
                ) : (
                  /* Suggestion cards */
                  <div className="flex flex-col gap-3">
                    <AnimatePresence>
                      {visibleSuggestions.map((s, i) => (
                        <motion.div
                          key={s.id}
                          initial={{ opacity: 0, y: 16 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: 40, scale: 0.95 }}
                          transition={{ duration: 0.35, delay: i * 0.08 }}
                          className="rounded-2xl p-4 relative overflow-hidden"
                          style={{
                            background: `linear-gradient(135deg, ${s.color}14 0%, ${s.color}06 100%)`,
                            border: `1px solid ${s.color}30`,
                          }}
                        >
                          {/* Subtle glow */}
                          <div className="absolute -top-4 -right-4 w-16 h-16 rounded-full" style={{ background: `radial-gradient(circle, ${s.color}20 0%, transparent 70%)` }} />

                          <div className="flex items-start gap-3 relative z-10">
                            {/* Emoji icon */}
                            <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 text-xl" style={{ background: `${s.color}18`, border: `1.5px solid ${s.color}35` }}>
                              {s.emoji}
                            </div>

                            <div className="flex-1 min-w-0">
                              {/* Dimension label + score badge */}
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: s.color, fontFamily: "'DM Sans', sans-serif", fontSize: 9 }}>{s.dimension}</span>
                                <span className="text-xs px-1.5 py-0.5 rounded-full font-semibold" style={{ background: `${s.color}20`, color: s.color, fontFamily: "'DM Mono', monospace", fontSize: 9 }}>
                                  {WELLNESS_DIMS.find(d => d.id === s.id)?.score ?? "--"}%
                                </span>
                              </div>

                              {/* Activity title */}
                              <p className="font-bold mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, color: "rgba(255,255,255,0.92)", lineHeight: 1.3 }}>
                                {s.activity}
                              </p>

                              {/* Description */}
                              <p className="text-xs leading-relaxed mb-2" style={{ fontFamily: "'DM Sans', sans-serif", color: "rgba(255,255,255,0.55)", lineHeight: 1.5 }}>
                                {s.description}
                              </p>

                              {/* Tip row */}
                              <div className="flex items-start gap-1.5">
                                <Zap size={10} color={s.color} className="mt-0.5 flex-shrink-0" />
                                <p className="text-xs font-medium" style={{ fontFamily: "'DM Sans', sans-serif", color: s.color, lineHeight: 1.4 }}>
                                  {s.tip}
                                </p>
                              </div>
                            </div>

                            {/* Right column: duration + mark done */}
                            <div className="flex-shrink-0 flex flex-col items-end gap-2">
                              <span className="text-xs px-2 py-1 rounded-xl font-semibold" style={{ background: `${s.color}15`, color: s.color, fontFamily: "'DM Mono', monospace", fontSize: 10, border: `1px solid ${s.color}25` }}>
                                {s.duration}
                              </span>
                              {/* Mark as Done button */}
                              <motion.button
                                whileTap={{ scale: 0.85 }}
                                onClick={() => handleDismiss(s.id)}
                                className="w-8 h-8 rounded-full flex items-center justify-center"
                                style={{ background: `${s.color}18`, border: `1.5px solid ${s.color}40` }}
                                title="Mark as done"
                              >
                                <CheckCircle2 size={15} color={s.color} />
                              </motion.button>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            )}

            {/* Wellness Score Over Time Chart */}
            <WellnessTrendCard isDark={isDark} cardBg={cardBg} cardBorder={cardBorder} />

            {/* Daily Check-In Card */}
            <div className="px-5 mt-5">
              <motion.button
                onClick={() => setLocation("/checkin")}
                whileTap={{ scale: 0.97 }}
                className="w-full rounded-2xl p-4 flex items-center gap-4"
                style={{
                  background: "linear-gradient(135deg, rgba(245,158,11,0.18) 0%, rgba(245,158,11,0.06) 100%)",
                  border: "1.5px solid rgba(245,158,11,0.3)",
                }}
              >
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0" style={{ background: "rgba(245,158,11,0.15)", border: "1px solid rgba(245,158,11,0.3)" }}>
                  ✨
                </div>
                <div className="flex-1 text-left">
                  <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, fontWeight: 700, color: "white", marginBottom: 2 }}>
                    Daily Check-In
                  </p>
                  <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.5)" }}>
                    Rate all 8 dimensions · 60 seconds
                  </p>
                </div>
                <div className="flex-shrink-0 px-3 py-1.5 rounded-xl" style={{ background: "rgba(245,158,11,0.2)", border: "1px solid rgba(245,158,11,0.3)" }}>
                  <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, fontWeight: 700, color: "#F59E0B" }}>Start</span>
                </div>
              </motion.button>
            </div>

            {/* Coach Hub Card */}
            <div className="px-5 mt-3">
              <motion.button
                onClick={() => setLocation("/coach")}
                whileTap={{ scale: 0.97 }}
                className="w-full rounded-2xl p-4 flex items-center gap-4"
                style={{
                  background: "linear-gradient(135deg, rgba(99,102,241,0.18) 0%, rgba(99,102,241,0.06) 100%)",
                  border: "1.5px solid rgba(99,102,241,0.3)",
                }}
              >
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(99,102,241,0.15)", border: "1px solid rgba(99,102,241,0.3)" }}>
                  <UserCheck size={22} color="#818CF8" />
                </div>
                <div className="flex-1 text-left">
                  <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, fontWeight: 700, color: "white", marginBottom: 2 }}>
                    Life Coach Hub
                  </p>
                  <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.5)" }}>
                    Dr. Amara Osei · <span style={{ color: "#34d399" }}>Online now</span>
                  </p>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0 px-3 py-1.5 rounded-xl" style={{ background: "rgba(99,102,241,0.2)", border: "1px solid rgba(99,102,241,0.3)" }}>
                  <Video size={12} color="#818CF8" />
                  <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, fontWeight: 700, color: "#818CF8" }}>Connect</span>
                </div>
              </motion.button>
            </div>

            {/* Active Goals — real DB data, empty state for new users */}
            <div className="px-5 mt-5 animate-slide-up-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-white font-bold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16 }}>Active Goals</h2>
                <button className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: "rgba(91,95,239,0.2)" }} onClick={() => setLocation("/goals/new")}>
                  <Plus size={14} color="#818CF8" />
                </button>
              </div>
              {activeGoals.length === 0 ? (
                <button
                  onClick={() => setLocation("/goals/new")}
                  className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px dashed rgba(255,255,255,0.12)" }}
                >
                  <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "rgba(91,95,239,0.15)" }}>
                    <Target size={15} color="#818CF8" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-semibold" style={{ color: "rgba(255,255,255,0.7)", fontFamily: "'DM Sans', sans-serif" }}>No active goals yet</p>
                    <p className="text-xs" style={{ color: "rgba(255,255,255,0.35)", fontFamily: "'DM Sans', sans-serif" }}>Tap to create your first goal</p>
                  </div>
                </button>
              ) : (
                <div className="flex flex-col gap-3">
                  {activeGoals.map((goal: { id: number; title: string; progress: number; dimension: string }) => {
                    const dimColor = DIM_META.find(d => d.id === goal.dimension)?.color ?? "#818CF8";
                    return (
                      <div key={goal.id} className="rounded-2xl p-4" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Target size={14} color={dimColor} />
                            <span className="text-sm font-semibold" style={{ fontFamily: "'DM Sans', sans-serif", color: textPrimary }}>{goal.title}</span>
                          </div>
                          <span className="text-white/40 text-xs" style={{ fontFamily: "'DM Mono', monospace" }}>{goal.progress}%</span>
                        </div>
                        <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.08)" }}>
                          <motion.div
                            className="h-full rounded-full"
                            style={{ background: `linear-gradient(90deg, ${dimColor}, ${dimColor}99)` }}
                            initial={{ width: 0 }}
                            animate={{ width: `${goal.progress}%` }}
                            transition={{ duration: 1, delay: 0.3, ease: "easeOut" }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Recent Transactions — only shown when Plaid is connected */}
            <div className="px-5 mt-5 animate-slide-up-6">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-white font-bold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16 }}>Recent Transactions</h2>
                <button className="text-xs font-semibold flex items-center gap-1" style={{ color: "#818CF8", fontFamily: "'DM Sans', sans-serif" }} onClick={() => setLocation("/financial")}>
                  See All <ChevronRight size={12} />
                </button>
              </div>
              {recentTransactions.length === 0 ? (
                <button
                  onClick={() => setLocation("/financial")}
                  className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px dashed rgba(255,255,255,0.12)" }}
                >
                  <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "rgba(16,185,129,0.12)" }}>
                    <DollarSign size={15} color="#10B981" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-semibold" style={{ color: "rgba(255,255,255,0.7)", fontFamily: "'DM Sans', sans-serif" }}>No transactions yet</p>
                    <p className="text-xs" style={{ color: "rgba(255,255,255,0.35)", fontFamily: "'DM Sans', sans-serif" }}>Connect your bank via Plaid to see spending</p>
                  </div>
                </button>
              ) : (
                <div className="flex flex-col gap-2">
                  {recentTransactions.map((tx) => (
                    <div key={tx.id} className="flex items-center gap-3 p-3 rounded-2xl" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.04)" }}>
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0" style={{ background: "rgba(255,255,255,0.06)" }}>
                        <DollarSign size={16} color={tx.amount < 0 ? "rgba(255,255,255,0.5)" : "#00C896"} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white/80 text-sm font-semibold truncate" style={{ fontFamily: "'DM Sans', sans-serif" }}>{tx.merchantName ?? tx.description}</p>
                        <p className="text-white/35 text-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>{tx.customCategory ?? "Transaction"} · {new Date(tx.date).toLocaleDateString()}</p>
                      </div>
                      <span className="font-bold display-number text-sm flex-shrink-0" style={{ fontFamily: "'DM Mono', monospace", color: tx.amount > 0 ? "#00C896" : "rgba(255,255,255,0.7)" }}>
                        {tx.amount > 0 ? "+" : ""}{Math.abs(tx.amount).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Today's Insights — only shown when user has data */}
            {hasAnyData && (
              <div className="px-5 mt-5 mb-4">
                <div className="rounded-3xl p-5 relative overflow-hidden" style={{ background: "linear-gradient(135deg, #0A2A1A 0%, #061A10 100%)", border: "1px solid rgba(0,200,150,0.2)" }}>
                  <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full" style={{ background: "radial-gradient(circle, rgba(0,200,150,0.2) 0%, transparent 70%)" }} />
                  <div className="flex items-start gap-3 relative z-10">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(0,200,150,0.2)" }}>
                      <Zap size={18} color="#00C896" />
                    </div>
                    <div>
                      <p className="section-label mb-1" style={{ color: "#00C896" }}>AI Insight of the Day</p>
                      <p className="text-white/80 text-sm leading-relaxed" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                        {aiGreeting?.greeting
                          ? aiGreeting.greeting
                          : activeGoals.length > 0
                          ? `You have ${activeGoals.length} active goal${activeGoals.length > 1 ? "s" : ""}. Keep up your daily check-ins to track your progress.`
                          : "Complete your first check-in to unlock personalized AI insights."}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Navigation */}
          <div className="bottom-nav absolute bottom-0 left-0 right-0 flex items-center justify-around px-4 py-3">
            {[
              { id: "home",      icon: Home,     label: "Home",    route: "/dashboard" },
              { id: "wellness",  icon: Activity, label: "Wellness", route: "/wellness" },
              { id: "add",       icon: Plus,     label: "",        route: null },
              { id: "trends",    icon: BarChart2, label: "Trends",  route: "/trends" },
              { id: "profile",   icon: User,     label: "Profile", route: "/profile" },
            ].map((tab) => {
              const Icon = tab.icon;
              const isAdd = tab.id === "add";
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    if (tab.route) setLocation(tab.route);
                  }}
                  className={`flex flex-col items-center gap-1 ${isAdd ? "" : "min-w-[48px]"}`}
                >
                  {isAdd ? (
                    <div className="w-12 h-12 rounded-full flex items-center justify-center -mt-6 shadow-lg" style={{ background: "linear-gradient(135deg, #5B5FEF, #818CF8)", boxShadow: "0 8px 24px rgba(91,95,239,0.5)" }}>
                      <Plus size={22} color="white" />
                    </div>
                  ) : (
                    <>
                      <div className={`w-6 h-6 flex items-center justify-center`}>
                        <Icon size={20} color={isActive ? "#818CF8" : "rgba(255,255,255,0.35)"} />
                      </div>
                      {tab.label && (
                        <span className="text-xs font-medium" style={{ color: isActive ? "#818CF8" : "rgba(255,255,255,0.35)", fontFamily: "'DM Sans', sans-serif", fontSize: 10 }}>
                          {tab.label}
                        </span>
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Wellness Score Over Time Chart ──────────────────────────────────────────
const DIM_LINES = [
  { key: "physical",      color: "#3B82F6", label: "Physical" },
  { key: "financial",     color: "#10B981", label: "Financial" },
  { key: "emotional",     color: "#F59E0B", label: "Emotional" },
  { key: "social",        color: "#EC4899", label: "Social" },
  { key: "intellectual",  color: "#8B5CF6", label: "Intellectual" },
  { key: "occupational",  color: "#F97316", label: "Occupational" },
  { key: "environmental", color: "#22C55E", label: "Environmental" },
  { key: "spiritual",     color: "#A78BFA", label: "Spiritual" },
];

function WellnessTrendCard({ isDark, cardBg, cardBorder }: { isDark: boolean; cardBg: string; cardBorder: string }) {
  const { isAuthenticated } = useAuth();
  const [activeDims, setActiveDims] = useState<string[]>(["physical", "financial", "emotional"]);

  const { data: checkInHistory, isLoading } = trpc.wellness.getMyCheckIns.useQuery(
    { days: 30 },
    { enabled: isAuthenticated, retry: false }
  );

  // Build chart data from check-in history (most recent last)
  const chartData = useMemo(() => {
    if (!checkInHistory || checkInHistory.length === 0) return [];
    return [...checkInHistory]
      .reverse()
      .slice(-14) // last 14 entries
      .map((c) => ({
        date: new Date(c.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        physical:      c.physical      ? Math.round((c.physical      / 10) * 100) : null,
        financial:     c.financial     ? Math.round((c.financial     / 10) * 100) : null,
        emotional:     c.emotional     ? Math.round((c.emotional     / 10) * 100) : null,
        social:        c.social        ? Math.round((c.social        / 10) * 100) : null,
        intellectual:  c.intellectual  ? Math.round((c.intellectual  / 10) * 100) : null,
        occupational:  c.occupational  ? Math.round((c.occupational  / 10) * 100) : null,
        environmental: c.environmental ? Math.round((c.environmental / 10) * 100) : null,
        spiritual:     c.spiritual     ? Math.round((c.spiritual     / 10) * 100) : null,
      }));
  }, [checkInHistory]);

  const toggleDim = (key: string) => {
    setActiveDims(prev =>
      prev.includes(key) ? (prev.length > 1 ? prev.filter(d => d !== key) : prev) : [...prev, key]
    );
  };

  const tp = isDark ? "rgba(255,255,255,0.9)" : "rgba(0,30,80,0.9)";
  const ts = isDark ? "rgba(255,255,255,0.45)" : "rgba(0,30,80,0.45)";

  return (
    <div className="px-5 mt-5">
      <div className="rounded-3xl p-4" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="font-bold text-sm" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", color: tp }}>
              Wellness Over Time
            </p>
            <p className="text-xs mt-0.5" style={{ fontFamily: "'DM Sans', sans-serif", color: ts }}>
              Last 30 days · tap to toggle
            </p>
          </div>
        </div>

        {/* Dimension filter pills */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          {DIM_LINES.map(({ key, color, label }) => {
            const active = activeDims.includes(key);
            return (
              <button
                key={key}
                onClick={() => toggleDim(key)}
                className="px-2 py-0.5 rounded-full text-xs font-semibold transition-all"
                style={{
                  background: active ? `${color}22` : "transparent",
                  border: `1px solid ${active ? color : isDark ? "rgba(255,255,255,0.12)" : "rgba(0,30,80,0.12)"}`,
                  color: active ? color : ts,
                  fontFamily: "'DM Sans', sans-serif",
                  fontSize: 10,
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Chart */}
        {isLoading ? (
          <div className="flex items-center justify-center" style={{ height: 120 }}>
            <p className="text-xs" style={{ color: ts, fontFamily: "'DM Sans', sans-serif" }}>Loading trend data…</p>
          </div>
        ) : chartData.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-6">
            <div className="text-2xl">📊</div>
            <p className="text-xs text-center" style={{ color: ts, fontFamily: "'DM Sans', sans-serif" }}>
              Complete your first Daily Check-In to see your wellness trend here.
            </p>
          </div>
        ) : (
          <div style={{ height: 130 }}>
            <RC width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -28 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(255,255,255,0.05)" : "rgba(0,30,80,0.06)"} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 9, fill: ts, fontFamily: "'DM Sans', sans-serif" }}
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 9, fill: ts, fontFamily: "'DM Sans', sans-serif" }}
                  tickLine={false}
                  axisLine={false}
                  tickCount={3}
                />
                <RechartTooltip
                  contentStyle={{
                    background: isDark ? "#1C2333" : "#fff",
                    border: "none",
                    borderRadius: 10,
                    fontSize: 11,
                    color: isDark ? "white" : "#0F1535",
                    boxShadow: "0 4px 20px rgba(0,0,0,0.2)",
                  }}
                  formatter={(v: number, name: string) => [`${v}/100`, name]}
                  labelStyle={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10 }}
                />
                {DIM_LINES.filter(d => activeDims.includes(d.key)).map(({ key, color }) => (
                  <Line
                    key={key}
                    type="monotone"
                    dataKey={key}
                    stroke={color}
                    strokeWidth={2}
                    dot={false}
                    connectNulls
                    activeDot={{ r: 4, strokeWidth: 0 }}
                  />
                ))}
              </LineChart>
            </RC>
          </div>
        )}
      </div>
    </div>
  );
}
