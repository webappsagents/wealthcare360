/**
 * WealthCare 360 — Edit Goal Screen
 * Pre-filled form to update title, description, target value, unit, and deadline.
 * Accessible via the pencil icon on Goal Detail.
 */
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation, useParams } from "wouter";
import { ChevronLeft, Check, Target, Calendar, Hash, FileText, Save } from "lucide-react";
import { useGoals, DIMENSION_COLORS, DIMENSION_ICONS } from "@/contexts/GoalsContext";
import AppShell from "@/components/AppShell";

const UNIT_SUGGESTIONS: Record<string, string[]> = {
  physical:      ["days", "workouts", "miles", "minutes", "lbs"],
  financial:     ["$", "months", "% saved", "accounts", "investments"],
  emotional:     ["days", "sessions", "entries", "minutes", "practices"],
  social:        ["connections", "events", "messages", "meetups", "calls"],
  intellectual:  ["books", "courses", "hours", "articles", "skills"],
  occupational:  ["projects", "skills", "hours", "reviews", "certifications"],
  environmental: ["habits", "days", "items", "hours", "actions"],
  spiritual:     ["days", "sessions", "practices", "minutes", "reflections"],
};

export default function EditGoal() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { goals, updateGoal } = useGoals();

  const goal = goals.find((g) => g.id === params.id);

  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    title: goal?.title ?? "",
    description: goal?.description ?? "",
    targetValue: goal?.targetValue?.toString() ?? "",
    unit: goal?.unit ?? "",
    deadline: goal?.deadline ?? "",
  });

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
  const unitSuggestions = UNIT_SUGGESTIONS[goal.dimension] ?? [];

  const canSave =
    form.title.trim().length >= 2 &&
    form.targetValue.trim() !== "" &&
    !isNaN(Number(form.targetValue)) &&
    Number(form.targetValue) > 0 &&
    form.unit.trim() !== "" &&
    form.deadline !== "";

  function handleSave() {
    if (!canSave) return;
    updateGoal(goal!.id, {
      title: form.title.trim(),
      description: form.description.trim(),
      targetValue: Number(form.targetValue),
      unit: form.unit.trim(),
      deadline: form.deadline,
    });
    setSaved(true);
    setTimeout(() => {
      setLocation(`/goals/${goal!.id}`);
    }, 1200);
  }

  const inputStyle = {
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

  const focusBorderStyle = `1.5px solid ${color}66`;

  return (
    <AppShell hideNav gradientOverride={dimGradient}>
      <div className="flex flex-col min-h-full px-5 pb-8">

        {/* Header */}
        <div className="flex items-center gap-3 pt-2 pb-6">
          <button
            onClick={() => setLocation(`/goals/${goal.id}`)}
            className="w-9 h-9 rounded-full flex items-center justify-center transition-all active:scale-95"
            style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.15)" }}
          >
            <ChevronLeft size={18} color="white" />
          </button>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.5)", letterSpacing: "0.08em" }}>
                EDIT GOAL
              </p>
              <span
                className="px-2 py-0.5 rounded-full text-xs font-semibold"
                style={{ background: `${color}30`, color, border: `1px solid ${color}50`, fontFamily: "'DM Sans', sans-serif" }}
              >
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
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
            style={{ background: `${color}33`, border: `1.5px solid ${color}44` }}
          >
            {icon}
          </div>
          <div>
            <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, fontWeight: 600, color: "white" }}>
              {form.title || goal.title}
            </p>
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.4)" }}>
              {dimLabel} Wellness Goal
            </p>
          </div>
        </div>

        {/* Form fields */}
        <div className="flex flex-col gap-5">

          {/* Title */}
          <div>
            <label className="flex items-center gap-1.5 mb-2" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.45)", letterSpacing: "0.06em" }}>
              <FileText size={11} />
              GOAL TITLE
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Build Emergency Fund"
              maxLength={60}
              style={{ ...inputStyle }}
              onFocus={(e) => (e.target.style.border = focusBorderStyle)}
              onBlur={(e) => (e.target.style.border = "1.5px solid rgba(255,255,255,0.1)")}
            />
          </div>

          {/* Description */}
          <div>
            <label className="flex items-center gap-1.5 mb-2" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.45)", letterSpacing: "0.06em" }}>
              <FileText size={11} />
              DESCRIPTION (optional)
            </label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="What does achieving this goal mean to you?"
              maxLength={200}
              rows={3}
              style={{ ...inputStyle, resize: "none" }}
              onFocus={(e) => (e.target.style.border = focusBorderStyle)}
              onBlur={(e) => (e.target.style.border = "1.5px solid rgba(255,255,255,0.1)")}
            />
          </div>

          {/* Target + Unit */}
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="flex items-center gap-1.5 mb-2" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.45)", letterSpacing: "0.06em" }}>
                <Hash size={11} />
                TARGET
              </label>
              <input
                type="number"
                value={form.targetValue}
                onChange={(e) => setForm({ ...form, targetValue: e.target.value })}
                placeholder="e.g. 10000"
                min={1}
                style={{ ...inputStyle }}
                onFocus={(e) => (e.target.style.border = focusBorderStyle)}
                onBlur={(e) => (e.target.style.border = "1.5px solid rgba(255,255,255,0.1)")}
              />
            </div>
            <div className="flex-1">
              <label className="flex items-center gap-1.5 mb-2" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.45)", letterSpacing: "0.06em" }}>
                <Target size={11} />
                UNIT
              </label>
              <input
                type="text"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                placeholder="days"
                maxLength={20}
                style={{ ...inputStyle }}
                onFocus={(e) => (e.target.style.border = focusBorderStyle)}
                onBlur={(e) => (e.target.style.border = "1.5px solid rgba(255,255,255,0.1)")}
              />
            </div>
          </div>

          {/* Unit suggestions */}
          <div className="flex flex-wrap gap-2 -mt-2">
            {unitSuggestions.map((u) => (
              <button
                key={u}
                onClick={() => setForm({ ...form, unit: u })}
                className="px-3 py-1 rounded-full text-xs transition-all active:scale-95"
                style={{
                  fontFamily: "'DM Sans', sans-serif",
                  background: form.unit === u ? `${color}30` : "rgba(255,255,255,0.06)",
                  color: form.unit === u ? color : "rgba(255,255,255,0.45)",
                  border: form.unit === u ? `1px solid ${color}55` : "1px solid rgba(255,255,255,0.1)",
                }}
              >
                {u}
              </button>
            ))}
          </div>

          {/* Deadline */}
          <div>
            <label className="flex items-center gap-1.5 mb-2" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.45)", letterSpacing: "0.06em" }}>
              <Calendar size={11} />
              TARGET DATE
            </label>
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              min={new Date().toISOString().split("T")[0]}
              style={{ ...inputStyle, colorScheme: "dark" }}
              onFocus={(e) => (e.target.style.border = focusBorderStyle)}
              onBlur={(e) => (e.target.style.border = "1.5px solid rgba(255,255,255,0.1)")}
            />
          </div>

          {/* Warning if target is lower than current progress */}
          {Number(form.targetValue) > 0 && Number(form.targetValue) < goal.currentValue && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-2 rounded-2xl p-3"
              style={{ background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.25)" }}
            >
              <span style={{ fontSize: 14 }}>⚠️</span>
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(245,158,11,0.9)" }}>
                New target is lower than your current progress ({goal.currentValue} {goal.unit}). This will mark the goal as complete.
              </p>
            </motion.div>
          )}
        </div>

        {/* Save button */}
        <div className="mt-8">
          <motion.button
            onClick={handleSave}
            disabled={!canSave || saved}
            whileTap={{ scale: 0.97 }}
            className="w-full py-4 rounded-2xl font-bold text-white flex items-center justify-center gap-2 transition-all"
            style={{
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              fontSize: 16,
              background: canSave && !saved
                ? `linear-gradient(135deg, ${color}, ${color}bb)`
                : "rgba(255,255,255,0.08)",
              boxShadow: canSave && !saved ? `0 8px 28px ${color}44` : "none",
              opacity: canSave ? 1 : 0.5,
            }}
          >
            <AnimatePresence mode="wait">
              {saved ? (
                <motion.span
                  key="saved"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="flex items-center gap-2"
                >
                  <Check size={18} /> Saved!
                </motion.span>
              ) : (
                <motion.span key="save" className="flex items-center gap-2">
                  <Save size={18} /> Save Changes
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>
    </AppShell>
  );
}
