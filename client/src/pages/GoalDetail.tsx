/**
 * WealthCare 360 — Goal Detail Screen
 * Shows full goal info, animated progress ring, activity log, and log-progress CTA.
 * Color-coded to the goal's dimension.
 */
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation, useParams } from "wouter";
import {
  ChevronLeft, Trash2, Plus, Sparkles, Check, TrendingUp, Calendar, Target,
} from "lucide-react";
import { useGoals, DIMENSION_COLORS, DIMENSION_ICONS } from "@/contexts/GoalsContext";
import AppShell from "@/components/AppShell";

export default function GoalDetail() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { goals, logActivity, deleteGoal } = useGoals();

  const goal = goals.find((g) => g.id === params.id);

  const [showLogModal, setShowLogModal] = useState(false);
  const [logNote, setLogNote] = useState("");
  const [logIncrement, setLogIncrement] = useState("1");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [justLogged, setJustLogged] = useState(false);

  if (!goal) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center h-full gap-4 px-8">
          <p style={{ color: "rgba(255,255,255,0.5)", fontFamily: "'DM Sans', sans-serif" }}>
            Goal not found.
          </p>
          <button onClick={() => setLocation("/goals")} style={{ color: "#818CF8", fontFamily: "'DM Sans', sans-serif" }}>
            ← Back to Goals
          </button>
        </div>
      </AppShell>
    );
  }

  // goal is guaranteed non-null from here
  const safeGoal = goal;
  const color = DIMENSION_COLORS[safeGoal.dimension];
  const icon = DIMENSION_ICONS[goal.dimension];
  const dimGradient = `linear-gradient(160deg, ${color}28 0%, #020818 50%)`;
  const progress = Math.min(Math.round((goal.currentValue / goal.targetValue) * 100), 100);
  const daysLeft = Math.max(0, Math.ceil((new Date(goal.deadline + "T00:00:00").getTime() - Date.now()) / 86400000));

  // SVG progress ring
  const RADIUS = 54;
  const CIRC = 2 * Math.PI * RADIUS;
  const strokeDash = (progress / 100) * CIRC;

  function handleLog() {
    const inc = parseFloat(logIncrement);
    if (isNaN(inc) || inc <= 0) return;
    logActivity(goal!.id, logNote.trim() || "Progress logged", 20, inc);
    setShowLogModal(false);
    setLogNote("");
    setLogIncrement("1");
    setJustLogged(true);
    setTimeout(() => setJustLogged(false), 2000);
  }

  function handleDelete() {
    deleteGoal(goal!.id);
    setLocation(`/wellness/${goal!.dimension}`);
  }

  const dimLabel = goal.dimension.charAt(0).toUpperCase() + goal.dimension.slice(1);

  return (
    <AppShell hideNav gradientOverride={dimGradient}>
      <div className="flex flex-col min-h-full pb-8">

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-2 pb-4">
          <button
            onClick={() => setLocation(`/wellness/${goal.dimension}`)}
            className="w-9 h-9 rounded-full flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.15)" }}
          >
            <ChevronLeft size={18} color="white" />
          </button>
          <div className="text-center">
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: color, fontWeight: 600, letterSpacing: "0.08em" }}>
              {dimLabel.toUpperCase()} GOAL
            </p>
          </div>
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="w-9 h-9 rounded-full flex items-center justify-center"
            style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.2)" }}
          >
            <Trash2 size={15} color="#EF4444" />
          </button>
        </div>

        {/* Goal title + icon */}
        <div className="flex flex-col items-center px-5 pb-6">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl mb-3"
            style={{ background: `${color}33`, border: `1.5px solid ${color}44` }}
          >
            {icon}
          </div>
          <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 22, fontWeight: 700, color: "white", textAlign: "center" }}>
            {goal.title}
          </h1>
          {goal.description && (
            <p className="mt-1 text-center" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "rgba(255,255,255,0.5)", maxWidth: 280 }}>
              {goal.description}
            </p>
          )}
        </div>

        {/* Progress ring + stats */}
        <div className="flex flex-col items-center px-5 mb-6">
          <div className="relative w-36 h-36">
            <svg width="144" height="144" viewBox="0 0 144 144" className="rotate-[-90deg]">
              <circle cx="72" cy="72" r={RADIUS} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
              <motion.circle
                cx="72" cy="72" r={RADIUS}
                fill="none"
                stroke={color}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={CIRC}
                initial={{ strokeDashoffset: CIRC }}
                animate={{ strokeDashoffset: CIRC - strokeDash }}
                transition={{ duration: 1.2, ease: "easeOut" }}
                style={{ filter: `drop-shadow(0 0 8px ${color}88)` }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 28, fontWeight: 700, color: "white" }}>
                {progress}%
              </span>
              <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "rgba(255,255,255,0.4)" }}>
                complete
              </span>
            </div>
          </div>

          {/* Stats row */}
          <div className="flex gap-3 mt-4 w-full">
            <div className="flex-1 rounded-2xl p-3 text-center" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)" }}>
              <p style={{ fontFamily: "'DM Mono', monospace", fontSize: 18, fontWeight: 700, color }}>
                {goal.currentValue.toLocaleString()}
              </p>
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: "rgba(255,255,255,0.4)" }}>
                current {goal.unit}
              </p>
            </div>
            <div className="flex-1 rounded-2xl p-3 text-center" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)" }}>
              <p style={{ fontFamily: "'DM Mono', monospace", fontSize: 18, fontWeight: 700, color: "white" }}>
                {goal.targetValue.toLocaleString()}
              </p>
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: "rgba(255,255,255,0.4)" }}>
                target {goal.unit}
              </p>
            </div>
            <div className="flex-1 rounded-2xl p-3 text-center" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)" }}>
              <p style={{ fontFamily: "'DM Mono', monospace", fontSize: 18, fontWeight: 700, color: daysLeft <= 7 ? "#EF4444" : "white" }}>
                {daysLeft}
              </p>
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: "rgba(255,255,255,0.4)" }}>
                days left
              </p>
            </div>
          </div>
        </div>

        {/* Log Progress CTA */}
        <div className="px-5 mb-5">
          <motion.button
            onClick={() => setShowLogModal(true)}
            whileTap={{ scale: 0.97 }}
            className="w-full py-4 rounded-2xl font-bold text-white flex items-center justify-center gap-2"
            style={{
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              fontSize: 16,
              background: goal.completed ? "rgba(255,255,255,0.08)" : `linear-gradient(135deg, ${color}, ${color}bb)`,
              boxShadow: goal.completed ? "none" : `0 8px 28px ${color}44`,
            }}
            disabled={goal.completed}
          >
            {goal.completed ? (
              <><Check size={18} /> Goal Completed!</>
            ) : (
              <><Plus size={18} /> Log Progress</>
            )}
          </motion.button>
          <AnimatePresence>
            {justLogged && (
              <motion.p
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-center mt-2"
                style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color }}
              >
                ✓ Progress saved!
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* AI Insight */}
        <div className="px-5 mb-5">
          <div
            className="flex gap-3 rounded-2xl p-4"
            style={{ background: "rgba(129,140,248,0.1)", border: "1px solid rgba(129,140,248,0.18)" }}
          >
            <Sparkles size={15} color="#818CF8" className="flex-shrink-0 mt-0.5" />
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "rgba(255,255,255,0.65)", lineHeight: 1.55 }}>
              <span style={{ color: "#818CF8", fontWeight: 600 }}>AI Insight: </span>
              {progress < 25
                ? `You're just getting started. Consistency in the first week is the strongest predictor of success.`
                : progress < 50
                ? `You're building momentum! At this pace, you'll reach your goal ${daysLeft > 14 ? "ahead of schedule" : "right on time"}.`
                : progress < 75
                ? `Over halfway there! You've proven you can do this — keep the streak going.`
                : progress < 100
                ? `Almost there! Just ${(goal.targetValue - goal.currentValue).toLocaleString()} ${goal.unit} to go. You've got this.`
                : `Goal achieved! Consider setting a new, more ambitious target to keep growing.`}
            </p>
          </div>
        </div>

        {/* Activity Log */}
        <div className="px-5">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp size={14} color={color} />
            <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 15, fontWeight: 700, color: "white" }}>
              Activity Log
            </h2>
            <span
              className="ml-auto px-2 py-0.5 rounded-full"
              style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, background: `${color}22`, color }}
            >
              {goal.activities.length} entries
            </span>
          </div>

          {goal.activities.length === 0 ? (
            <div
              className="rounded-2xl p-6 flex flex-col items-center gap-2"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px dashed rgba(255,255,255,0.1)" }}
            >
              <Calendar size={24} color="rgba(255,255,255,0.2)" />
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "rgba(255,255,255,0.3)", textAlign: "center" }}>
                No activity yet. Log your first progress update above!
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {goal.activities.map((act) => (
                <div
                  key={act.id}
                  className="flex items-center gap-3 rounded-2xl p-3"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}
                >
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: `${color}22` }}
                  >
                    <Check size={13} color={color} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "rgba(255,255,255,0.75)", fontWeight: 500 }}>
                      {act.note}
                    </p>
                    <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "rgba(255,255,255,0.3)" }}>
                      {new Date(act.date).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 12, fontWeight: 600, color }}>
                    +{act.pointsEarned}pts
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Log Progress Modal ── */}
      <AnimatePresence>
        {showLogModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLogModal(false)}
              className="absolute inset-0 z-20"
              style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
            />
            <motion.div
              initial={{ y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 80, opacity: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              className="absolute bottom-0 left-0 right-0 z-30 rounded-t-3xl p-6"
              style={{ background: "#0D1525", border: "1px solid rgba(255,255,255,0.1)" }}
            >
              <div className="w-10 h-1 rounded-full mx-auto mb-5" style={{ background: "rgba(255,255,255,0.15)" }} />
              <h3 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 700, color: "white", marginBottom: 16 }}>
                Log Progress
              </h3>

              <div className="mb-4">
                <label style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.45)", letterSpacing: "0.06em" }}>
                  HOW MUCH PROGRESS? ({goal.unit})
                </label>
                <input
                  type="number"
                  value={logIncrement}
                  onChange={(e) => setLogIncrement(e.target.value)}
                  min={0.1}
                  step={goal.unit === "$" ? 100 : 1}
                  className="w-full mt-2 rounded-2xl px-4 py-3.5 outline-none"
                  style={{
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 22,
                    fontWeight: 700,
                    color: "white",
                    background: "rgba(255,255,255,0.07)",
                    border: `1.5px solid ${color}66`,
                  }}
                  autoFocus
                />
              </div>

              <div className="mb-5">
                <label style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.45)", letterSpacing: "0.06em" }}>
                  NOTE (optional)
                </label>
                <input
                  type="text"
                  placeholder="What did you do?"
                  value={logNote}
                  onChange={(e) => setLogNote(e.target.value)}
                  maxLength={80}
                  className="w-full mt-2 rounded-2xl px-4 py-3 outline-none"
                  style={{
                    fontFamily: "'DM Sans', sans-serif",
                    fontSize: 14,
                    color: "rgba(255,255,255,0.8)",
                    background: "rgba(255,255,255,0.06)",
                    border: "1.5px solid rgba(255,255,255,0.1)",
                  }}
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowLogModal(false)}
                  className="flex-1 py-3.5 rounded-2xl"
                  style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 15, color: "rgba(255,255,255,0.45)", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleLog}
                  className="flex-2 py-3.5 px-8 rounded-2xl font-bold text-white"
                  style={{
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                    fontSize: 15,
                    background: `linear-gradient(135deg, ${color}, ${color}bb)`,
                    boxShadow: `0 6px 20px ${color}44`,
                    flex: 2,
                  }}
                >
                  Save +{logIncrement} {goal.unit}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── Delete Confirm Modal ── */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteConfirm(false)}
              className="absolute inset-0 z-20"
              style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(4px)" }}
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="absolute inset-x-6 top-1/2 -translate-y-1/2 z-30 rounded-3xl p-6"
              style={{ background: "#0D1525", border: "1px solid rgba(239,68,68,0.3)" }}
            >
              <div className="flex flex-col items-center gap-4 text-center">
                <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: "rgba(239,68,68,0.15)" }}>
                  <Trash2 size={24} color="#EF4444" />
                </div>
                <div>
                  <h3 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 700, color: "white" }}>
                    Delete Goal?
                  </h3>
                  <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "rgba(255,255,255,0.5)", marginTop: 6 }}>
                    "{goal.title}" will be permanently removed. This cannot be undone.
                  </p>
                </div>
                <div className="flex gap-3 w-full">
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    className="flex-1 py-3 rounded-2xl"
                    style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: "rgba(255,255,255,0.6)", background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)" }}
                  >
                    Keep It
                  </button>
                  <button
                    onClick={handleDelete}
                    className="flex-1 py-3 rounded-2xl font-bold"
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, color: "white", background: "rgba(239,68,68,0.8)" }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
