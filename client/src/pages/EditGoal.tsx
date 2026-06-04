/**
 * WealthCare 360 — Edit Goal Screen
 * Pre-filled form to update title, description, target date, and milestones.
 * Uses DB-backed goals via tRPC — no localStorage, no legacy fields.
 */
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation, useParams } from "wouter";
import { ChevronLeft, Check, Calendar, FileText, Save, Sparkles, Plus, X } from "lucide-react";
import { useGoals, DIMENSION_COLORS, DIMENSION_ICONS } from "@/contexts/GoalsContext";
import AppShell from "@/components/AppShell";

export default function EditGoal() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { goals, updateGoal, isLoading } = useGoals();

  const goalId = parseInt(params.id ?? "0", 10);
  const goal = goals.find((g) => g.id === goalId);

  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [newMilestone, setNewMilestone] = useState("");

  const [form, setForm] = useState({
    title: goal?.title ?? "",
    description: goal?.description ?? "",
    targetDate: goal?.targetDate
      ? new Date(goal.targetDate).toISOString().split("T")[0]
      : "",
    milestones: goal?.milestones ?? ([] as Array<{ label: string; completed: boolean }>),
  });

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
  const dimLabel = goal.dimension.charAt(0).toUpperCase() + goal.dimension.slice(1);

  const canSave = form.title.trim().length >= 2;

  function addMilestone() {
    const label = newMilestone.trim();
    if (!label) return;
    setForm((f) => ({ ...f, milestones: [...f.milestones, { label, completed: false }] }));
    setNewMilestone("");
  }

  function removeMilestone(i: number) {
    setForm((f) => ({ ...f, milestones: f.milestones.filter((_, idx) => idx !== i) }));
  }

  function toggleMilestone(i: number) {
    setForm((f) => ({
      ...f,
      milestones: f.milestones.map((m, idx) =>
        idx === i ? { ...m, completed: !m.completed } : m
      ),
    }));
  }

  async function handleSave() {
    if (!canSave || isSaving) return;
    setIsSaving(true);
    try {
      await updateGoal(goal!.id, {
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        targetDate: form.targetDate ? new Date(form.targetDate + "T00:00:00").getTime() : undefined,
        milestones: form.milestones,
      });
      setSaved(true);
      setTimeout(() => setLocation(`/goals/${goal!.id}`), 1200);
    } finally {
      setIsSaving(false);
    }
  }

  const inputStyle: React.CSSProperties = {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: 15,
    color: "white",
    background: "rgba(255,255,255,0.06)",
    border: "1.5px solid rgba(255,255,255,0.1)",
    outline: "none",
    borderRadius: 14,
    padding: "12px 16px",
    width: "100%",
  };

  return (
    <AppShell hideNav gradientOverride={dimGradient}>
      <div className="flex flex-col min-h-full px-5 pb-8">

        {/* Header */}
        <div className="flex items-center gap-3 pt-2 pb-6">
          <button
            onClick={() => setLocation(`/goals/${goal.id}`)}
            className="w-9 h-9 rounded-full flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.15)" }}
          >
            <ChevronLeft size={18} color="white" />
          </button>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.5)", letterSpacing: "0.08em" }}>
                EDIT GOAL
              </p>
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: `${color}30`, color, border: `1px solid ${color}50`, fontFamily: "'DM Sans', sans-serif" }}>
                {icon} {dimLabel}
              </span>
            </div>
            <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 700, color: "white" }}>
              Update Goal
            </h1>
          </div>
        </div>

        {/* Goal icon preview */}
        <div className="flex items-center gap-4 mb-6 p-4 rounded-2xl" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
          <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0" style={{ background: `${color}33`, border: `1.5px solid ${color}44` }}>
            {icon}
          </div>
          <div>
            <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, fontWeight: 600, color: "white" }}>
              {form.title || goal.title}
            </p>
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.4)" }}>
              {dimLabel} Wellness Goal · {goal.progress}% complete
            </p>
          </div>
        </div>

        {/* Form fields */}
        <div className="flex flex-col gap-5">

          {/* Title */}
          <div>
            <label className="flex items-center gap-1.5 mb-2" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.45)", letterSpacing: "0.06em" }}>
              <FileText size={11} /> GOAL TITLE
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Build Emergency Fund"
              maxLength={60}
              style={inputStyle}
              onFocus={(e) => (e.target.style.border = `1.5px solid ${color}66`)}
              onBlur={(e) => (e.target.style.border = "1.5px solid rgba(255,255,255,0.1)")}
            />
          </div>

          {/* Description */}
          <div>
            <label className="flex items-center gap-1.5 mb-2" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.45)", letterSpacing: "0.06em" }}>
              <FileText size={11} /> DESCRIPTION (optional)
            </label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="What does achieving this goal mean to you?"
              maxLength={200}
              rows={3}
              style={{ ...inputStyle, resize: "none" }}
              onFocus={(e) => (e.target.style.border = `1.5px solid ${color}66`)}
              onBlur={(e) => (e.target.style.border = "1.5px solid rgba(255,255,255,0.1)")}
            />
          </div>

          {/* Target date */}
          <div>
            <label className="flex items-center gap-1.5 mb-2" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.45)", letterSpacing: "0.06em" }}>
              <Calendar size={11} /> TARGET DATE (optional)
            </label>
            <input
              type="date"
              value={form.targetDate}
              onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
              min={new Date().toISOString().split("T")[0]}
              style={{ ...inputStyle, colorScheme: "dark" }}
              onFocus={(e) => (e.target.style.border = `1.5px solid ${color}66`)}
              onBlur={(e) => (e.target.style.border = "1.5px solid rgba(255,255,255,0.1)")}
            />
          </div>

          {/* Milestones */}
          <div>
            <label className="flex items-center gap-1.5 mb-2" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.45)", letterSpacing: "0.06em" }}>
              <Sparkles size={11} /> MILESTONES
            </label>
            {form.milestones.map((m, i) => (
              <div key={i} className="flex items-center gap-2 mb-2 rounded-xl px-3 py-2.5" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}>
                <button
                  onClick={() => toggleMilestone(i)}
                  className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: m.completed ? `${color}33` : "rgba(255,255,255,0.08)", border: `1.5px solid ${m.completed ? color : "rgba(255,255,255,0.2)"}` }}
                >
                  {m.completed && <Check size={10} color={color} strokeWidth={3} />}
                </button>
                <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: m.completed ? "rgba(255,255,255,0.4)" : "white", flex: 1, textDecoration: m.completed ? "line-through" : "none" }}>
                  {m.label}
                </span>
                <button onClick={() => removeMilestone(i)}><X size={14} color="rgba(255,255,255,0.4)" /></button>
              </div>
            ))}
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add a milestone..."
                value={newMilestone}
                onChange={(e) => setNewMilestone(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addMilestone(); } }}
                className="flex-1 rounded-xl px-3 py-2.5 outline-none"
                style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "white", background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)" }}
              />
              <button onClick={addMilestone} className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${color}33`, border: `1px solid ${color}44` }}>
                <Plus size={16} color={color} />
              </button>
            </div>
          </div>
        </div>

        {/* Save button */}
        <div className="mt-8">
          <motion.button
            onClick={handleSave}
            disabled={!canSave || saved || isSaving}
            whileTap={{ scale: 0.97 }}
            className="w-full py-4 rounded-2xl font-bold text-white flex items-center justify-center gap-2"
            style={{
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              fontSize: 16,
              background: canSave && !saved ? `linear-gradient(135deg, ${color}, ${color}bb)` : "rgba(255,255,255,0.08)",
              boxShadow: canSave && !saved ? `0 8px 28px ${color}44` : "none",
              opacity: canSave ? 1 : 0.5,
            }}
          >
            <AnimatePresence mode="wait">
              {saved ? (
                <motion.span key="saved" initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex items-center gap-2">
                  <Check size={18} /> Saved!
                </motion.span>
              ) : (
                <motion.span key="save" className="flex items-center gap-2">
                  <Save size={18} /> {isSaving ? "Saving..." : "Save Changes"}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>
    </AppShell>
  );
}
