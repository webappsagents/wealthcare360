/**
 * WealthCare 360 — Goals
 * Content from Figma Group12: Active Goals, Goal Adherence, Recent Activity
 */
import AppShell from "@/components/AppShell";
import { useTimeTheme } from "@/contexts/TimeThemeContext";
import { Target, TrendingUp, CheckCircle, Clock, Plus, ChevronRight, Flame } from "lucide-react";

const ACTIVE_GOALS = [
  { id: 1, name: "Emergency Fund", category: "Financial", progress: 80, target: "$10,000", current: "$8,000", color: "#10B981", due: "Dec 2024" },
  { id: 2, name: "Read 12 Books", category: "Intellectual", progress: 58, target: "12 books", current: "7 books", color: "#8B5CF6", due: "Dec 2024" },
  { id: 3, name: "Daily Meditation", category: "Spiritual", progress: 73, target: "30 days", current: "22 days", color: "#A78BFA", due: "Ongoing" },
  { id: 4, name: "5K Run", category: "Physical", progress: 45, target: "5 km", current: "2.25 km", color: "#3B82F6", due: "Mar 2025" },
  { id: 5, name: "Vacation Fund", category: "Financial", progress: 62, target: "$3,000", current: "$1,860", color: "#F59E0B", due: "Jun 2025" },
];

const GOAL_ADHERENCE = [
  { day: "Mon", pct: 85 },
  { day: "Tue", pct: 92 },
  { day: "Wed", pct: 78 },
  { day: "Thu", pct: 95 },
  { day: "Fri", pct: 88 },
  { day: "Sat", pct: 70 },
  { day: "Sun", pct: 82 },
];

const RECENT_ACTIVITY = [
  { text: "Completed daily meditation session", time: "Today, 7:30 AM", icon: "✨", color: "#A78BFA" },
  { text: "Added $500 to Emergency Fund", time: "Yesterday, 3:15 PM", icon: "💰", color: "#10B981" },
  { text: "Finished reading 'Atomic Habits'", time: "2 days ago", icon: "📚", color: "#8B5CF6" },
  { text: "Completed 3.2km morning run", time: "3 days ago", icon: "🏃", color: "#3B82F6" },
];

export default function Goals() {
  const theme = useTimeTheme();
  const isDark = theme.isDark;
  const card = isDark ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.7)";
  const border = isDark ? "rgba(255,255,255,0.1)" : "rgba(100,160,220,0.18)";
  const tp = theme.textPrimary;
  const ts = theme.textSecondary;

  const maxBar = Math.max(...GOAL_ADHERENCE.map(d => d.pct));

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
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: theme.accent, boxShadow: `0 4px 12px ${theme.accent}40` }}
          >
            <Plus size={18} color="#fff" />
          </button>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {[
            { label: "Active", value: "5", icon: Target, color: theme.accent },
            { label: "Completed", value: "12", icon: CheckCircle, color: "#10B981" },
            { label: "Streak", value: "18d", icon: Flame, color: "#F59E0B" },
          ].map(s => (
            <div key={s.label} className="rounded-2xl p-3 flex flex-col items-center gap-1"
              style={{ background: card, border: `1px solid ${border}` }}>
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: `${s.color}22` }}>
                <s.icon size={15} color={s.color} />
              </div>
              <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 20, fontWeight: 700, color: tp }}>{s.value}</span>
              <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: ts }}>{s.label}</span>
            </div>
          ))}
        </div>

        {/* Active Goals */}
        <div className="flex items-center justify-between mb-3">
          <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, fontWeight: 700, color: tp }}>Active Goals</h2>
          <button style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: theme.accent }}>View All</button>
        </div>

        <div className="flex flex-col gap-3 mb-6">
          {ACTIVE_GOALS.map(g => (
            <div key={g.id} className="rounded-2xl p-4" style={{ background: card, border: `1px solid ${border}` }}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, fontWeight: 600, color: tp }}>{g.name}</div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <div className="w-2 h-2 rounded-full" style={{ background: g.color }} />
                    <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: ts }}>{g.category} · Due {g.due}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 700, color: g.color }}>{g.progress}%</div>
                  <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: ts }}>{g.current} / {g.target}</div>
                </div>
              </div>
              {/* Progress bar */}
              <div className="h-2 rounded-full overflow-hidden" style={{ background: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,30,80,0.08)" }}>
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${g.progress}%`, background: `linear-gradient(90deg, ${g.color}99, ${g.color})` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Goal Adherence */}
        <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, fontWeight: 700, color: tp, marginBottom: 12 }}>
          Goal Adherence
        </h2>
        <div className="rounded-2xl p-4 mb-6" style={{ background: card, border: `1px solid ${border}` }}>
          <div className="flex items-end justify-between gap-2" style={{ height: 80 }}>
            {GOAL_ADHERENCE.map(d => (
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
          {RECENT_ACTIVITY.map((a, i) => (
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
