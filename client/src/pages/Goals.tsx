/**
 * WealthCare 360 — Goals Hub
 * Shows all goals from GoalsContext, grouped by dimension.
 * Wires up "+ New Goal" and goal card taps to the correct screens.
 */
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import AppShell from "@/components/AppShell";
import { useTimeTheme } from "@/contexts/TimeThemeContext";
import { useGoals, DIMENSION_COLORS, DIMENSION_ICONS, WellnessDimension } from "@/contexts/GoalsContext";
import { Target, CheckCircle, Flame, Plus, ChevronRight, TrendingUp } from "lucide-react";

const GOAL_ADHERENCE = [
  { day: "Mon", pct: 85 },
  { day: "Tue", pct: 92 },
  { day: "Wed", pct: 78 },
  { day: "Thu", pct: 95 },
  { day: "Fri", pct: 88 },
  { day: "Sat", pct: 70 },
  { day: "Sun", pct: 82 },
];

const RECENT_ACTIVITY_STATIC = [
  { text: "Completed daily meditation session", time: "Today, 7:30 AM", icon: "✨", color: "#A78BFA" },
  { text: "Added $500 to Emergency Fund", time: "Yesterday, 3:15 PM", icon: "💰", color: "#10B981" },
  { text: "Finished reading 'Atomic Habits'", time: "2 days ago", icon: "📚", color: "#8B5CF6" },
  { text: "Completed 3.2km morning run", time: "3 days ago", icon: "🏃", color: "#3B82F6" },
];

const DIMENSION_LABELS: Record<WellnessDimension, string> = {
  physical: "Physical",
  financial: "Financial",
  emotional: "Emotional",
  social: "Social",
  intellectual: "Intellectual",
  occupational: "Occupational",
  environmental: "Environmental",
  spiritual: "Spiritual",
};

export default function Goals() {
  const theme = useTimeTheme();
  const [, setLocation] = useLocation();
  const { goals } = useGoals();

  const isDark = theme.isDark;
  const card = isDark ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.7)";
  const border = isDark ? "rgba(255,255,255,0.1)" : "rgba(100,160,220,0.18)";
  const tp = theme.textPrimary;
  const ts = theme.textSecondary;

  const activeGoals = goals.filter((g) => !g.completed);
  const completedGoals = goals.filter((g) => g.completed);
  const maxBar = Math.max(...GOAL_ADHERENCE.map((d) => d.pct));

  // Collect all activities from all goals, sorted by date desc
  const allActivities = goals
    .flatMap((g) => g.activities.map((a) => ({ ...a, goalTitle: g.title, goalDimension: g.dimension, goalColor: DIMENSION_COLORS[g.dimension] })))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  return (
    <AppShell>
      <div className="px-5 pb-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 22, fontWeight: 700, color: tp }}>
              My Goals
            </h1>
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts }}>
              Track your progress across all dimensions
            </p>
          </div>
          <button
            onClick={() => setLocation("/goals/new")}
            className="w-9 h-9 rounded-xl flex items-center justify-center transition-all active:scale-95"
            style={{ background: theme.accent, boxShadow: `0 4px 12px ${theme.accent}40` }}
          >
            <Plus size={18} color="#fff" />
          </button>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {[
            { label: "Active", value: String(activeGoals.length), icon: Target, color: theme.accent },
            { label: "Completed", value: String(completedGoals.length), icon: CheckCircle, color: "#10B981" },
            { label: "Streak", value: "18d", icon: Flame, color: "#F59E0B" },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-2xl p-3 flex flex-col items-center gap-1"
              style={{ background: card, border: `1px solid ${border}` }}
            >
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: `${s.color}22` }}>
                <s.icon size={15} color={s.color} />
              </div>
              <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 20, fontWeight: 700, color: tp }}>
                {s.value}
              </span>
              <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: ts }}>{s.label}</span>
            </div>
          ))}
        </div>

        {/* Active Goals */}
        <div className="flex items-center justify-between mb-3">
          <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, fontWeight: 700, color: tp }}>
            Active Goals
          </h2>
          <button
            onClick={() => setLocation("/goals/new")}
            className="flex items-center gap-1 px-2.5 py-1 rounded-full"
            style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: theme.accent, background: `${theme.accent}15`, border: `1px solid ${theme.accent}30` }}
          >
            <Plus size={11} /> New
          </button>
        </div>

        {activeGoals.length === 0 ? (
          <motion.button
            onClick={() => setLocation("/goals/new")}
            whileTap={{ scale: 0.98 }}
            className="w-full rounded-2xl p-6 flex flex-col items-center gap-3 mb-6"
            style={{ background: card, border: `1.5px dashed ${border}` }}
          >
            <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: `${theme.accent}22` }}>
              <Target size={22} color={theme.accent} />
            </div>
            <div className="text-center">
              <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, fontWeight: 600, color: tp }}>
                No active goals
              </p>
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts, marginTop: 2 }}>
                Tap to create your first goal across any wellness dimension
              </p>
            </div>
          </motion.button>
        ) : (
          <div className="flex flex-col gap-3 mb-6">
            {activeGoals.map((g) => {
              const progress = Math.min(Math.round((g.currentValue / g.targetValue) * 100), 100);
              const color = DIMENSION_COLORS[g.dimension];
              const daysLeft = Math.max(0, Math.ceil((new Date(g.deadline + "T00:00:00").getTime() - Date.now()) / 86400000));
              return (
                <motion.button
                  key={g.id}
                  onClick={() => setLocation(`/goals/${g.id}`)}
                  whileTap={{ scale: 0.98 }}
                  className="rounded-2xl p-4 text-left w-full"
                  style={{ background: card, border: `1px solid ${border}` }}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span style={{ fontSize: 16 }}>{DIMENSION_ICONS[g.dimension]}</span>
                        <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, fontWeight: 600, color: tp }}>
                          {g.title}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5 ml-7">
                        <div className="w-2 h-2 rounded-full" style={{ background: color }} />
                        <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: ts }}>
                          {DIMENSION_LABELS[g.dimension]} · {daysLeft}d left
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="text-right">
                        <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 700, color }}>
                          {progress}%
                        </div>
                        <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: ts }}>
                          {g.currentValue.toLocaleString()} / {g.targetValue.toLocaleString()} {g.unit}
                        </div>
                      </div>
                      <ChevronRight size={14} color={ts} />
                    </div>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden" style={{ background: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,30,80,0.08)" }}>
                    <motion.div
                      className="h-full rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                      style={{ background: `linear-gradient(90deg, ${color}99, ${color})` }}
                    />
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}

        {/* Completed Goals (if any) */}
        {completedGoals.length > 0 && (
          <>
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle size={14} color="#10B981" />
              <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, fontWeight: 700, color: tp }}>
                Completed
              </h2>
            </div>
            <div className="flex flex-col gap-2 mb-6">
              {completedGoals.map((g) => (
                <motion.button
                  key={g.id}
                  onClick={() => setLocation(`/goals/${g.id}`)}
                  whileTap={{ scale: 0.98 }}
                  className="flex items-center gap-3 rounded-2xl p-3.5 text-left w-full"
                  style={{ background: card, border: `1px solid ${border}` }}
                >
                  <span style={{ fontSize: 18 }}>{DIMENSION_ICONS[g.dimension]}</span>
                  <div className="flex-1">
                    <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 13, fontWeight: 600, color: tp }}>
                      {g.title}
                    </p>
                    <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "#10B981" }}>
                      ✓ Completed · {DIMENSION_LABELS[g.dimension]}
                    </p>
                  </div>
                  <ChevronRight size={14} color={ts} />
                </motion.button>
              ))}
            </div>
          </>
        )}

        {/* Goal Adherence */}
        <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, fontWeight: 700, color: tp, marginBottom: 12 }}>
          Goal Adherence
        </h2>
        <div className="rounded-2xl p-4 mb-6" style={{ background: card, border: `1px solid ${border}` }}>
          <div className="flex items-end justify-between gap-2" style={{ height: 80 }}>
            {GOAL_ADHERENCE.map((d) => (
              <div key={d.day} className="flex flex-col items-center gap-1 flex-1">
                <div
                  className="w-full rounded-t-lg transition-all duration-700"
                  style={{
                    height: `${(d.pct / maxBar) * 64}px`,
                    background: `linear-gradient(180deg, ${theme.accent} 0%, ${theme.accent}80 100%)`,
                    minHeight: 4,
                  }}
                />
                <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 9, color: ts }}>{d.day}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts }}>Weekly average</span>
            <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, fontWeight: 700, color: theme.accent }}>
              {Math.round(GOAL_ADHERENCE.reduce((a, b) => a + b.pct, 0) / GOAL_ADHERENCE.length)}%
            </span>
          </div>
        </div>

        {/* Recent Activity */}
        <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, fontWeight: 700, color: tp, marginBottom: 12 }}>
          Recent Activity
        </h2>
        <div className="flex flex-col gap-3">
          {allActivities.length > 0
            ? allActivities.map((a) => (
                <motion.button
                  key={a.id}
                  onClick={() => setLocation(`/goals/${goals.find((g) => g.activities.some((act) => act.id === a.id))?.id ?? ""}`)}
                  whileTap={{ scale: 0.98 }}
                  className="flex items-center gap-3 rounded-2xl p-3.5 text-left w-full"
                  style={{ background: card, border: `1px solid ${border}` }}
                >
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-base flex-shrink-0"
                    style={{ background: `${a.goalColor}18` }}
                  >
                    {DIMENSION_ICONS[a.goalDimension]}
                  </div>
                  <div className="flex-1">
                    <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: tp }}>{a.note}</div>
                    <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: ts }}>
                      {a.goalTitle} · {new Date(a.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </div>
                  </div>
                  <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, fontWeight: 600, color: a.goalColor }}>
                    +{a.pointsEarned}pts
                  </span>
                </motion.button>
              ))
            : RECENT_ACTIVITY_STATIC.map((a, i) => (
                <div key={i} className="flex items-center gap-3 rounded-2xl p-3.5" style={{ background: card, border: `1px solid ${border}` }}>
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center text-lg flex-shrink-0" style={{ background: `${a.color}18` }}>
                    {a.icon}
                  </div>
                  <div className="flex-1">
                    <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: tp }}>{a.text}</div>
                    <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: ts }}>{a.time}</div>
                  </div>
                  <ChevronRight size={14} color={ts} />
                </div>
              ))}
        </div>
      </div>
    </AppShell>
  );
}
