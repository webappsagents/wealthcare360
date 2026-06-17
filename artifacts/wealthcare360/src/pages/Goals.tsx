/**
 * WealthCare 360 — Goals Hub
 * Shows all goals from GoalsContext (DB-backed via tRPC).
 * Each user sees only their own goals — no seed data.
 */
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import AppShell from "@/components/AppShell";
import { useTimeTheme } from "@/contexts/TimeThemeContext";
import { useGoals, DIMENSION_COLORS, DIMENSION_ICONS, WellnessDimension } from "@/contexts/GoalsContext";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Target, CheckCircle, Flame, Plus, ChevronRight } from "lucide-react";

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
  const { goals, isLoading } = useGoals();

  const isDark = theme.isDark;
  const card = isDark ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.7)";
  const border = isDark ? "rgba(255,255,255,0.1)" : "rgba(100,160,220,0.18)";
  const tp = theme.textPrimary;
  const ts = theme.textSecondary;

  // Real streak from DB
  const { isAuthenticated } = useAuth();
  const { data: wellnessStats } = trpc.wellness.getWellnessStats.useQuery(undefined, { enabled: isAuthenticated });
  const streak = wellnessStats?.streak ?? 0;

  const activeGoals = goals.filter((g) => g.status === "active");
  const completedGoals = goals.filter((g) => g.status === "completed");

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
            { label: "Active",    value: String(activeGoals.length),    icon: Target,      color: theme.accent },
            { label: "Completed", value: String(completedGoals.length), icon: CheckCircle, color: "#10B981" },
            { label: "Streak",    value: streak > 0 ? `${streak}d` : "0d", icon: Flame,   color: "#F59E0B" },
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

        {isLoading ? (
          <div className="flex flex-col gap-3 mb-6">
            {[1, 2].map((i) => (
              <div key={i} className="rounded-2xl p-4 animate-pulse" style={{ background: card, border: `1px solid ${border}`, height: 88 }} />
            ))}
          </div>
        ) : activeGoals.length === 0 ? (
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
                No active goals yet
              </p>
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts, marginTop: 2 }}>
                Tap to create your first goal across any wellness dimension
              </p>
            </div>
          </motion.button>
        ) : (
          <div className="flex flex-col gap-3 mb-6">
            {activeGoals.map((g) => {
              const color = DIMENSION_COLORS[g.dimension];
              const daysLeft = g.targetDate
                ? Math.max(0, Math.ceil((new Date(g.targetDate as unknown as string).getTime() - Date.now()) / 86400000))
                : null;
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
                          {DIMENSION_LABELS[g.dimension]}{daysLeft !== null ? ` · ${daysLeft}d left` : ""}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="text-right">
                        <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 700, color }}>
                          {g.progress}%
                        </div>
                      </div>
                      <ChevronRight size={14} color={ts} />
                    </div>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden" style={{ background: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,30,80,0.08)" }}>
                    <motion.div
                      className="h-full rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${g.progress}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                      style={{ background: `linear-gradient(90deg, ${color}99, ${color})` }}
                    />
                  </div>
                  {g.description && (
                    <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: ts, marginTop: 8 }}>
                      {g.description}
                    </p>
                  )}
                </motion.button>
              );
            })}
          </div>
        )}

        {/* Completed Goals */}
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

        {/* Empty state for Recent Activity when no goals yet */}
        {goals.length === 0 && !isLoading && (
          <div className="rounded-2xl p-5 flex flex-col items-center gap-2 mt-2" style={{ background: card, border: `1px solid ${border}` }}>
            <span style={{ fontSize: 28 }}>🎯</span>
            <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 13, fontWeight: 600, color: tp }}>
              Your journey starts here
            </p>
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts, textAlign: "center" }}>
              Create your first goal to start tracking progress and building momentum across your wellness dimensions.
            </p>
            <button
              onClick={() => setLocation("/goals/new")}
              className="mt-1 px-5 py-2 rounded-full text-white text-sm font-semibold"
              style={{ background: theme.accent, fontFamily: "'DM Sans', sans-serif" }}
            >
              Create First Goal
            </button>
          </div>
        )}
      </div>
    </AppShell>
  );
}
