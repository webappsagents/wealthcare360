/**
 * WealthCare 360 — Goal Detail Screen
 * Shows full goal info, animated progress ring, and update progress CTA.
 * Uses DB-backed goals via tRPC — no localStorage, no seed data.
 */
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation, useParams } from "wouter";
import {
  ChevronLeft, Trash2, Plus, Sparkles, Check, Pencil,
} from "lucide-react";
import { useGoals, DIMENSION_COLORS, DIMENSION_ICONS } from "@/contexts/GoalsContext";
import AppShell from "@/components/AppShell";
import { toast } from "sonner";

// ── Confetti ──────────────────────────────────────────────────────────────────
interface Particle {
  id: number; x: number; y: number; color: string; size: number;
  vx: number; vy: number; rotation: number; rotationSpeed: number;
  shape: "rect" | "circle" | "star"; opacity: number;
}

function ConfettiCanvas({ active, color }: { active: boolean; color: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animFrameRef = useRef<number>(0);
  const CONFETTI_COLORS = [color, "#FFD700", "#FF6B9D", "#00E5FF", "#B9FF66", "#FF9F43", "#A29BFE", "#FFFFFF"];

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    const particles: Particle[] = [];
    for (let i = 0; i < 120; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 4 + Math.random() * 10;
      particles.push({
        id: i,
        x: canvas.width / 2 + (Math.random() - 0.5) * 80,
        y: canvas.height * 0.35,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        size: 5 + Math.random() * 8,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 6,
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 12,
        shape: ["rect", "circle", "star"][Math.floor(Math.random() * 3)] as "rect" | "circle" | "star",
        opacity: 1,
      });
    }
    particlesRef.current = particles;
    function animate() {
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = 0;
      for (const p of particlesRef.current) {
        if (p.opacity <= 0) continue;
        alive++;
        p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.vx *= 0.99;
        p.rotation += p.rotationSpeed; p.opacity -= 0.008;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.opacity);
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        if (p.shape === "circle") {
          ctx.beginPath(); ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2); ctx.fill();
        } else if (p.shape === "star") {
          ctx.beginPath();
          for (let i = 0; i < 5; i++) {
            const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
            const b = (i * 4 * Math.PI) / 5 + (2 * Math.PI) / 5 - Math.PI / 2;
            ctx.lineTo(p.size * Math.cos(a), p.size * Math.sin(a));
            ctx.lineTo((p.size / 2) * Math.cos(b), (p.size / 2) * Math.sin(b));
          }
          ctx.closePath(); ctx.fill();
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        }
        ctx.restore();
      }
      if (alive > 0) animFrameRef.current = requestAnimationFrame(animate);
    }
    animFrameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [active]);

  if (!active) return null;
  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-50"
      style={{ width: "100%", height: "100%" }}
    />
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────
export default function GoalDetail() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { goals, updateGoal, deleteGoal, isLoading } = useGoals();

  const goalId = parseInt(params.id ?? "0", 10);
  const goal = goals.find((g) => g.id === goalId);

  const [showLogModal, setShowLogModal] = useState(false);
  const [newProgress, setNewProgress] = useState("");
  const [logNote, setLogNote] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [justLogged, setJustLogged] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [confettiActive, setConfettiActive] = useState(false);

  if (isLoading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center h-full">
          <div className="w-8 h-8 rounded-full border-2 border-white/20 border-t-white animate-spin" />
        </div>
      </AppShell>
    );
  }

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

  const color = DIMENSION_COLORS[goal.dimension];
  const icon = DIMENSION_ICONS[goal.dimension];
  const dimGradient = `linear-gradient(160deg, ${color}28 0%, #020818 50%)`;
  const progress = goal.progress;
  const daysLeft = goal.targetDate
    ? Math.max(0, Math.ceil((new Date(goal.targetDate as unknown as string).getTime() - Date.now()) / 86400000))
    : null;

  const RADIUS = 54;
  const CIRC = 2 * Math.PI * RADIUS;
  const strokeDash = (progress / 100) * CIRC;

  async function handleLog() {
    const pct = parseFloat(newProgress);
    if (isNaN(pct) || pct < 0 || pct > 100) {
      toast.error("Enter a progress value between 0 and 100");
      return;
    }
    const willComplete = pct >= 100 && goal!.status !== "completed";
    await updateGoal(goal!.id, {
      progress: Math.min(Math.round(pct), 100),
      status: pct >= 100 ? "completed" : "active",
    });
    setShowLogModal(false);
    setNewProgress("");
    setLogNote("");
    if (willComplete) {
      setTimeout(() => {
        setShowCelebration(true);
        setConfettiActive(true);
        setTimeout(() => {
          setShowCelebration(false);
          setConfettiActive(false);
          setTimeout(() => setLocation("/goals"), 400);
        }, 4000);
      }, 300);
    } else {
      setJustLogged(true);
      setTimeout(() => setJustLogged(false), 2000);
      toast.success("Progress updated!");
    }
  }

  async function handleDelete() {
    await deleteGoal(goal!.id);
    setLocation("/goals");
  }

  const dimLabel = goal.dimension.charAt(0).toUpperCase() + goal.dimension.slice(1);

  return (
    <AppShell hideNav gradientOverride={dimGradient}>
      <ConfettiCanvas active={confettiActive} color={color} />
      <div className="flex flex-col min-h-full pb-8">

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-2 pb-4">
          <button
            onClick={() => setLocation("/goals")}
            className="w-9 h-9 rounded-full flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.15)" }}
          >
            <ChevronLeft size={18} color="white" />
          </button>
          <div className="text-center">
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color, fontWeight: 600, letterSpacing: "0.08em" }}>
              {dimLabel.toUpperCase()} GOAL
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setLocation(`/goals/${goal.id}/edit`)}
              className="w-9 h-9 rounded-full flex items-center justify-center"
              style={{ background: `${color}20`, border: `1px solid ${color}40` }}
            >
              <Pencil size={14} color={color} />
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="w-9 h-9 rounded-full flex items-center justify-center"
              style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.2)" }}
            >
              <Trash2 size={14} color="#EF4444" />
            </button>
          </div>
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

        {/* Progress ring */}
        <div className="flex flex-col items-center px-5 mb-6">
          <div className="relative w-36 h-36">
            <svg width="144" height="144" viewBox="0 0 144 144" className="rotate-[-90deg]">
              <circle cx="72" cy="72" r={RADIUS} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
              <motion.circle
                cx="72" cy="72" r={RADIUS}
                fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
                strokeDasharray={CIRC}
                initial={{ strokeDashoffset: CIRC }}
                animate={{ strokeDashoffset: CIRC - strokeDash }}
                transition={{ duration: 1.2, ease: "easeOut" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 28, fontWeight: 800, color: "white" }}>
                {progress}%
              </span>
              <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: "rgba(255,255,255,0.5)" }}>
                progress
              </span>
            </div>
          </div>

          {/* Stats row */}
          <div className="flex gap-4 mt-4">
            {daysLeft !== null && (
              <div className="flex flex-col items-center">
                <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 700, color: "white" }}>
                  {daysLeft}
                </span>
                <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: "rgba(255,255,255,0.45)" }}>
                  days left
                </span>
              </div>
            )}
            <div className="flex flex-col items-center">
              <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 700, color: goal.status === "completed" ? "#10B981" : "white" }}>
                {goal.status === "completed" ? "Done" : goal.status === "paused" ? "Paused" : "Active"}
              </span>
              <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: "rgba(255,255,255,0.45)" }}>
                status
              </span>
            </div>
          </div>
        </div>

        {/* Milestones */}
        {goal.milestones && goal.milestones.length > 0 && (
          <div className="px-5 mb-6">
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, fontWeight: 600, color: "rgba(255,255,255,0.45)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
              Milestones
            </p>
            <div className="flex flex-col gap-2">
              {goal.milestones.map((m, i) => (
                <div key={i} className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}>
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ background: m.completed ? `${color}33` : "rgba(255,255,255,0.08)", border: `1.5px solid ${m.completed ? color : "rgba(255,255,255,0.15)"}` }}
                  >
                    {m.completed && <Check size={10} color={color} />}
                  </div>
                  <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: m.completed ? "rgba(255,255,255,0.5)" : "white", textDecoration: m.completed ? "line-through" : "none" }}>
                    {m.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Update Progress CTA */}
        {goal.status !== "completed" && (
          <div className="px-5 mt-auto">
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => setShowLogModal(true)}
              className="w-full py-4 rounded-2xl flex items-center justify-center gap-2"
              style={{ background: `linear-gradient(135deg, ${color} 0%, ${color}CC 100%)`, boxShadow: `0 8px 24px ${color}40` }}
            >
              <AnimatePresence mode="wait">
                {justLogged ? (
                  <motion.div key="check" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="flex items-center gap-2">
                    <Check size={18} color="white" />
                    <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 15, fontWeight: 700, color: "white" }}>Updated!</span>
                  </motion.div>
                ) : (
                  <motion.div key="log" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="flex items-center gap-2">
                    <Plus size={18} color="white" />
                    <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 15, fontWeight: 700, color: "white" }}>Update Progress</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        )}

        {/* Log Progress Modal */}
        <AnimatePresence>
          {showLogModal && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 flex items-end justify-center"
              style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(8px)" }}
              onClick={(e) => { if (e.target === e.currentTarget) setShowLogModal(false); }}
            >
              <motion.div
                initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}
                className="w-full max-w-md rounded-t-3xl p-6 pb-10"
                style={{ background: "linear-gradient(180deg, #1C2333 0%, #0F1624 100%)", border: "1px solid rgba(255,255,255,0.1)" }}
              >
                <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-5" />
                <h3 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 700, color: "white", marginBottom: 16 }}>
                  Update Progress
                </h3>
                <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.5)", marginBottom: 12 }}>
                  Enter your current progress percentage (0–100)
                </p>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={newProgress}
                  onChange={(e) => setNewProgress(e.target.value)}
                  placeholder={`Current: ${progress}%`}
                  className="w-full rounded-xl px-4 py-3 mb-3 text-white outline-none"
                  style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)", fontFamily: "'DM Sans', sans-serif", fontSize: 15 }}
                />
                <textarea
                  value={logNote}
                  onChange={(e) => setLogNote(e.target.value)}
                  placeholder="Add a note (optional)"
                  rows={2}
                  className="w-full rounded-xl px-4 py-3 mb-5 text-white outline-none resize-none"
                  style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)", fontFamily: "'DM Sans', sans-serif", fontSize: 14 }}
                />
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowLogModal(false)}
                    className="flex-1 py-3 rounded-xl"
                    style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: "rgba(255,255,255,0.6)" }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleLog}
                    className="flex-1 py-3 rounded-xl"
                    style={{ background: color, fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, fontWeight: 700, color: "white", boxShadow: `0 4px 16px ${color}40` }}
                  >
                    Save
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Delete Confirm Modal */}
        <AnimatePresence>
          {showDeleteConfirm && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 flex items-center justify-center px-6"
              style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                className="w-full max-w-sm rounded-3xl p-6"
                style={{ background: "#1C2333", border: "1px solid rgba(255,255,255,0.1)" }}
              >
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: "rgba(239,68,68,0.15)" }}>
                  <Trash2 size={22} color="#EF4444" />
                </div>
                <h3 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 700, color: "white", textAlign: "center", marginBottom: 8 }}>
                  Delete Goal?
                </h3>
                <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "rgba(255,255,255,0.5)", textAlign: "center", marginBottom: 20 }}>
                  This will permanently delete "{goal.title}" and all its progress. This cannot be undone.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    className="flex-1 py-3 rounded-xl"
                    style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: "rgba(255,255,255,0.6)" }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDelete}
                    className="flex-1 py-3 rounded-xl"
                    style={{ background: "#EF4444", fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, fontWeight: 700, color: "white" }}
                  >
                    Delete
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Celebration overlay */}
        <AnimatePresence>
          {showCelebration && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex flex-col items-center justify-center"
              style={{ background: "rgba(0,0,0,0.85)", backdropFilter: "blur(12px)" }}
            >
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 12 }}
                className="flex flex-col items-center gap-4"
              >
                <div className="w-24 h-24 rounded-3xl flex items-center justify-center text-5xl" style={{ background: `${color}33`, border: `2px solid ${color}66` }}>
                  🎉
                </div>
                <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 28, fontWeight: 800, color: "white", textAlign: "center" }}>
                  Goal Achieved!
                </h2>
                <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 15, color: "rgba(255,255,255,0.7)", textAlign: "center", maxWidth: 260 }}>
                  You've completed "{goal.title}". Amazing work!
                </p>
                <div className="flex items-center gap-2 px-5 py-2.5 rounded-full" style={{ background: `${color}22`, border: `1px solid ${color}44` }}>
                  <Sparkles size={14} color={color} />
                  <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, fontWeight: 600, color }}>
                    {dimLabel} Wellness Boosted
                  </span>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </AppShell>
  );
}
