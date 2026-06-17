/**
 * WealthCare 360 — Trends Page
 * 30-day wellness dimension trend chart with dimension filter toggles.
 */
import { useState, useMemo } from "react";
import AppShell from "@/components/AppShell";
import { useTimeTheme } from "@/contexts/TimeThemeContext";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Legend,
} from "recharts";
import { TrendingUp, TrendingDown, Minus, Calendar } from "lucide-react";
import { motion } from "framer-motion";

// ─── Dimension metadata ───────────────────────────────────────────────────────
const DIMS = [
  { id: "physical",      label: "Physical",      color: "#3B82F6", emoji: "🏃" },
  { id: "financial",     label: "Financial",     color: "#10B981", emoji: "💰" },
  { id: "emotional",     label: "Emotional",     color: "#F59E0B", emoji: "🧠" },
  { id: "social",        label: "Social",        color: "#EC4899", emoji: "👥" },
  { id: "intellectual",  label: "Intellectual",  color: "#8B5CF6", emoji: "📚" },
  { id: "occupational",  label: "Occupational",  color: "#F97316", emoji: "💼" },
  { id: "environmental", label: "Environmental", color: "#22C55E", emoji: "🌿" },
  { id: "spiritual",     label: "Spiritual",     color: "#A78BFA", emoji: "✨" },
] as const;

type DimId = typeof DIMS[number]["id"];

// ─── Custom tooltip ───────────────────────────────────────────────────────────
function CustomTooltip({ active, payload, label, isDark }: {
  active?: boolean;
  payload?: Array<{ color: string; name: string; value: number }>;
  label?: string;
  isDark: boolean;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="rounded-xl p-3 shadow-xl"
      style={{
        background: isDark ? "#1C2333" : "#fff",
        border: `1px solid ${isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"}`,
        minWidth: 140,
      }}
    >
      <p style={{ fontSize: 10, color: isDark ? "rgba(255,255,255,0.5)" : "#888", marginBottom: 6, fontFamily: "'DM Mono', monospace" }}>{label}</p>
      {payload.map(p => (
        <div key={p.name} className="flex items-center justify-between gap-4 mb-1">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
            <span style={{ fontSize: 11, color: isDark ? "rgba(255,255,255,0.7)" : "#555", fontFamily: "'DM Sans', sans-serif" }}>{p.name}</span>
          </div>
          <span style={{ fontSize: 12, fontWeight: 700, color: p.color, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{p.value}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Trend indicator ──────────────────────────────────────────────────────────
function TrendBadge({ first, last, color }: { first: number | null; last: number | null; color: string }) {
  if (first == null || last == null) return <span style={{ fontSize: 10, color: "rgba(255,255,255,0.3)" }}>—</span>;
  const delta = last - first;
  if (Math.abs(delta) < 2) return <span style={{ fontSize: 10, color: "rgba(255,255,255,0.4)" }}><Minus size={10} className="inline" /> Stable</span>;
  if (delta > 0) return <span style={{ fontSize: 10, color: "#00C896" }}><TrendingUp size={10} className="inline mr-0.5" />+{delta}</span>;
  return <span style={{ fontSize: 10, color: "#EF4444" }}><TrendingDown size={10} className="inline mr-0.5" />{delta}</span>;
}

export default function Trends() {
  const theme = useTimeTheme();
  const isDark = theme.isDark;
  const [activeDims, setActiveDims] = useState<Set<DimId>>(new Set(DIMS.map(d => d.id)));
  const [days, setDays] = useState(30);

  const { isAuthenticated } = useAuth();
  const trendQuery = trpc.wellness.getTrend.useQuery({ days }, { enabled: isAuthenticated });
  const data = trendQuery.data ?? [];

  // Format date labels as "May 15"
  const chartData = useMemo(() =>
    data.map(row => ({
      ...row,
      dateLabel: new Date(row.date + "T12:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" }),
    })),
    [data]
  );

  function toggleDim(id: DimId) {
    setActiveDims(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        if (next.size === 1) return prev; // keep at least one
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  const card = isDark ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.7)";
  const border = isDark ? "rgba(255,255,255,0.1)" : "rgba(100,160,220,0.18)";
  const tp = theme.textPrimary;
  const ts = theme.textSecondary;

  const hasData = chartData.length > 0;

  return (
    <AppShell>
      <div className="px-5 pb-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 22, fontWeight: 700, color: tp }}>
              Wellness Trends
            </h1>
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts, marginTop: 2 }}>
              Your dimension scores over time
            </p>
          </div>
          {/* Day range selector */}
          <div className="flex gap-1.5">
            {[7, 14, 30].map(d => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold transition-all"
                style={{
                  background: days === d ? theme.accent : card,
                  color: days === d ? "#fff" : ts,
                  border: `1px solid ${days === d ? theme.accent : border}`,
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                {d}d
              </button>
            ))}
          </div>
        </div>

        {/* Dimension toggle pills */}
        <div className="flex flex-wrap gap-2 mb-4">
          {DIMS.map(dim => {
            const active = activeDims.has(dim.id);
            return (
              <button
                key={dim.id}
                onClick={() => toggleDim(dim.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                style={{
                  background: active ? `${dim.color}22` : card,
                  color: active ? dim.color : ts,
                  border: `1.5px solid ${active ? dim.color + "66" : border}`,
                  fontFamily: "'DM Sans', sans-serif",
                  opacity: active ? 1 : 0.5,
                }}
              >
                <span>{dim.emoji}</span>
                <span>{dim.label}</span>
              </button>
            );
          })}
        </div>

        {/* Main chart */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl p-4 mb-5"
          style={{ background: card, border: `1px solid ${border}` }}
        >
          {trendQuery.isLoading ? (
            <div className="flex items-center justify-center h-52">
              <div className="w-6 h-6 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: theme.accent, borderTopColor: "transparent" }} />
            </div>
          ) : !hasData ? (
            <div className="flex flex-col items-center justify-center h-52 gap-3">
              <Calendar size={32} color={ts} opacity={0.4} />
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: ts, textAlign: "center" }}>
                No check-in data yet.<br />Complete your first daily check-in to see trends.
              </p>
            </div>
          ) : (
            <div style={{ height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fontSize: 9, fill: ts, fontFamily: "'DM Mono', monospace" }}
                    tickLine={false}
                    axisLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 9, fill: ts, fontFamily: "'DM Mono', monospace" }}
                    tickLine={false}
                    axisLine={false}
                    ticks={[0, 25, 50, 70, 100]}
                  />
                  <ReferenceLine
                    y={70}
                    stroke="rgba(239,68,68,0.35)"
                    strokeDasharray="4 4"
                    label={{ value: "70%", position: "right", fontSize: 8, fill: "rgba(239,68,68,0.6)" }}
                  />
                  <Tooltip content={<CustomTooltip isDark={isDark} />} />
                  {DIMS.filter(d => activeDims.has(d.id)).map(dim => (
                    <Line
                      key={dim.id}
                      type="monotone"
                      dataKey={dim.id}
                      name={dim.label}
                      stroke={dim.color}
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4, strokeWidth: 0 }}
                      connectNulls
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
          <p style={{ fontSize: 10, color: ts, marginTop: 8, fontFamily: "'DM Sans', sans-serif" }}>
            Red dashed line = 70% threshold. Dimensions below this trigger AI activity prompts.
          </p>
        </motion.div>

        {/* Per-dimension summary cards */}
        {hasData && (
          <div className="grid grid-cols-2 gap-3">
            {DIMS.map((dim, i) => {
              const vals = chartData.map(r => r[dim.id as DimId] as number | null).filter((v): v is number => v != null);
              const latest = vals[vals.length - 1] ?? null;
              const first  = vals[0] ?? null;
              const avg    = vals.length > 0 ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;

              return (
                <motion.div
                  key={dim.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="rounded-2xl p-3"
                  style={{
                    background: card,
                    border: `1px solid ${activeDims.has(dim.id) ? dim.color + "44" : border}`,
                    opacity: activeDims.has(dim.id) ? 1 : 0.5,
                  }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1.5">
                      <span style={{ fontSize: 14 }}>{dim.emoji}</span>
                      <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, fontWeight: 600, color: tp }}>{dim.label}</span>
                    </div>
                    <TrendBadge first={first} last={latest} color={dim.color} />
                  </div>
                  <div className="flex items-end gap-1">
                    <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 24, fontWeight: 800, color: dim.color, lineHeight: 1 }}>
                      {latest ?? "—"}
                    </span>
                    {latest != null && <span style={{ fontSize: 11, color: ts, marginBottom: 2 }}>/100</span>}
                  </div>
                  {avg != null && (
                    <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: ts, marginTop: 2 }}>
                      {days}d avg: <span style={{ color: dim.color, fontWeight: 600 }}>{avg}</span>
                    </p>
                  )}
                  {/* Mini progress bar */}
                  {latest != null && (
                    <div className="mt-2 h-1 rounded-full overflow-hidden" style={{ background: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)" }}>
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${latest}%`, background: dim.color }}
                      />
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
