/**
 * WealthCare 360 — New Goal Screen
 * Apple-quality goal creation flow with dimension selector, animated form steps,
 * and spring-in confirmation. Color adapts to the selected dimension.
 */
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import { ChevronLeft, Check, Target, Calendar, Hash, FileText, Sparkles } from "lucide-react";
import { useGoals, WellnessDimension, DIMENSION_COLORS, DIMENSION_ICONS } from "@/contexts/GoalsContext";
import { useTimeTheme } from "@/contexts/TimeThemeContext";
import AppShell from "@/components/AppShell";

const DIMENSIONS: { key: WellnessDimension; label: string; tagline: string }[] = [
  { key: "physical",      label: "Physical",      tagline: "Move, Strengthen, Thrive"     },
  { key: "financial",     label: "Financial",     tagline: "Build, Save, Invest"           },
  { key: "emotional",     label: "Emotional",     tagline: "Feel, Heal, Grow"              },
  { key: "social",        label: "Social",        tagline: "Connect, Belong, Flourish"     },
  { key: "intellectual",  label: "Intellectual",  tagline: "Learn, Discover, Evolve"       },
  { key: "occupational",  label: "Occupational",  tagline: "Purpose, Balance, Excellence"  },
  { key: "environmental", label: "Environmental", tagline: "Nurture Your World"            },
  { key: "spiritual",     label: "Spiritual",     tagline: "Reflect, Connect, Transcend"   },
];

const UNIT_SUGGESTIONS: Record<WellnessDimension, string[]> = {
  physical:      ["days", "workouts", "miles", "minutes", "lbs"],
  financial:     ["$", "months", "% saved", "accounts", "investments"],
  emotional:     ["days", "sessions", "entries", "minutes", "practices"],
  social:        ["connections", "events", "messages", "meetups", "calls"],
  intellectual:  ["books", "courses", "hours", "articles", "skills"],
  occupational:  ["projects", "skills", "hours", "reviews", "certifications"],
  environmental: ["habits", "days", "items", "hours", "actions"],
  spiritual:     ["days", "sessions", "practices", "minutes", "reflections"],
};

interface FormState {
  dimension: WellnessDimension;
  title: string;
  description: string;
  targetValue: string;
  unit: string;
  deadline: string;
}

export default function NewGoal() {
  const [, setLocation] = useLocation();
  const { addGoal } = useGoals();
  const theme = useTimeTheme();

  // Pre-select dimension from URL query param if present
  const urlParams = new URLSearchParams(window.location.search);
  const preselected = (urlParams.get("dimension") as WellnessDimension) || null;
  const isDimensionLocked = preselected !== null; // true when coming from a dimension page

  // If dimension is pre-set, skip step 0 (dimension chooser) and start at step 1
  const [step, setStep] = useState(isDimensionLocked ? 1 : 0); // 0=dimension, 1=details, 2=confirm
  const [form, setForm] = useState<FormState>({
    dimension: (preselected ?? "physical") as WellnessDimension,
    title: "",
    description: "",
    targetValue: "",
    unit: UNIT_SUGGESTIONS[(preselected ?? "physical") as WellnessDimension][0],
    deadline: "",
  });
  const [saved, setSaved] = useState(false);

  const selectedDim = DIMENSIONS.find((d) => d.key === form.dimension)!;
  const dimColor = DIMENSION_COLORS[form.dimension];
  const dimIcon = DIMENSION_ICONS[form.dimension];

  // Gradient for the selected dimension
  const dimGradient = `linear-gradient(160deg, ${dimColor}33 0%, #020818 55%)`;

  const canProceedStep1 = form.title.trim().length >= 2;
  const canProceedStep2 =
    canProceedStep1 &&
    form.targetValue.trim() !== "" &&
    !isNaN(Number(form.targetValue)) &&
    Number(form.targetValue) > 0 &&
    form.unit.trim() !== "" &&
    form.deadline !== "";

  function handleSave() {
    addGoal({
      dimension: form.dimension,
      title: form.title.trim(),
      description: form.description.trim(),
      targetValue: Number(form.targetValue),
      currentValue: 0,
      unit: form.unit.trim(),
      deadline: form.deadline,
      color: dimColor,
      icon: dimIcon,
    });
    setSaved(true);
    setTimeout(() => {
      setLocation(`/wellness/${form.dimension}`);
    }, 1600);
  }

  const slideVariants = {
    enter: { x: 40, opacity: 0 },
    center: { x: 0, opacity: 1 },
    exit: { x: -40, opacity: 0 },
  };

  return (
    <AppShell hideNav gradientOverride={dimGradient}>
      <div className="flex flex-col min-h-full px-5 pb-8">

        {/* Header */}
        <div className="flex items-center gap-3 pt-2 pb-6">
          <button
            onClick={() => {
              if (saved) return;
              // If dimension is locked and we're at step 1, go back to the dimension page
              if (isDimensionLocked && step === 1) {
                setLocation(`/wellness/${form.dimension}`);
              } else if (step > 0) {
                setStep(step - 1);
              } else {
                setLocation(-1 as unknown as string);
              }
            }}
            className="w-9 h-9 rounded-full flex items-center justify-center transition-all active:scale-95"
            style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.15)" }}
          >
            <ChevronLeft size={18} color="white" />
          </button>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.5)", letterSpacing: "0.08em" }}>
                NEW GOAL
              </p>
              {isDimensionLocked && (
                <span
                  className="px-2 py-0.5 rounded-full text-xs font-semibold"
                  style={{ background: `${dimColor}30`, color: dimColor, border: `1px solid ${dimColor}50`, fontFamily: "'DM Sans', sans-serif" }}
                >
                  {dimIcon} {selectedDim.label}
                </span>
              )}
            </div>
            <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 700, color: "white" }}>
              {step === 0 ? "Choose Dimension" : step === 1 ? "Set Your Goal" : "Review & Save"}
            </h1>
          </div>
          {/* Step indicator — show 2 dots when dimension is locked (no step 0) */}
          <div className="flex gap-1.5">
            {(isDimensionLocked ? [1, 2] : [0, 1, 2]).map((s) => (
              <div
                key={s}
                className="rounded-full transition-all"
                style={{
                  width: s === step ? 20 : 6,
                  height: 6,
                  background: s <= step ? dimColor : "rgba(255,255,255,0.2)",
                }}
              />
            ))}
          </div>
        </div>

        {/* Step content */}
        <AnimatePresence mode="wait">
          {/* ── STEP 0: Dimension Selector ── */}
          {step === 0 && (
            <motion.div
              key="step-0"
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: "easeOut" }}
              className="flex flex-col gap-3"
            >
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: "rgba(255,255,255,0.6)", marginBottom: 4 }}>
                Which area of your life does this goal belong to?
              </p>
              {DIMENSIONS.map((dim) => {
                const color = DIMENSION_COLORS[dim.key];
                const active = form.dimension === dim.key;
                return (
                  <button
                    key={dim.key}
                    onClick={() => {
                      setForm((f) => ({ ...f, dimension: dim.key, unit: UNIT_SUGGESTIONS[dim.key][0] }));
                    }}
                    className="flex items-center gap-4 rounded-2xl p-4 transition-all active:scale-98 text-left"
                    style={{
                      background: active ? `${color}22` : "rgba(255,255,255,0.05)",
                      border: `1.5px solid ${active ? color : "rgba(255,255,255,0.08)"}`,
                      boxShadow: active ? `0 0 20px ${color}22` : "none",
                    }}
                  >
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
                      style={{ background: active ? `${color}33` : "rgba(255,255,255,0.08)" }}
                    >
                      {DIMENSION_ICONS[dim.key]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 15, fontWeight: 600, color: active ? "white" : "rgba(255,255,255,0.75)" }}>
                        {dim.label}
                      </p>
                      <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: active ? `${color}` : "rgba(255,255,255,0.35)" }}>
                        {dim.tagline}
                      </p>
                    </div>
                    {active && (
                      <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: color }}>
                        <Check size={11} color="white" strokeWidth={3} />
                      </div>
                    )}
                  </button>
                );
              })}

              <button
                onClick={() => setStep(1)}
                className="mt-4 w-full py-4 rounded-2xl font-bold text-white transition-all active:scale-98"
                style={{
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  fontSize: 16,
                  background: `linear-gradient(135deg, ${dimColor}, ${dimColor}bb)`,
                  boxShadow: `0 8px 24px ${dimColor}44`,
                }}
              >
                Continue with {selectedDim.label} →
              </button>
            </motion.div>
          )}

          {/* ── STEP 1: Goal Details ── */}
          {step === 1 && (
            <motion.div
              key="step-1"
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: "easeOut" }}
              className="flex flex-col gap-4"
            >
              {/* Dimension badge */}
              <div
                className="flex items-center gap-2 self-start px-3 py-1.5 rounded-full"
                style={{ background: `${dimColor}22`, border: `1px solid ${dimColor}44` }}
              >
                <span style={{ fontSize: 14 }}>{dimIcon}</span>
                <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, fontWeight: 600, color: dimColor }}>
                  {selectedDim.label} Wellness
                </span>
              </div>

              {/* Goal Title */}
              <div>
                <label className="flex items-center gap-2 mb-2" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.5)", letterSpacing: "0.06em" }}>
                  <Target size={12} color={dimColor} /> GOAL TITLE
                </label>
                <input
                  type="text"
                  placeholder={`e.g. "Build Emergency Fund"`}
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  maxLength={60}
                  className="w-full rounded-2xl px-4 py-3.5 outline-none transition-all"
                  style={{
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                    fontSize: 16,
                    fontWeight: 600,
                    color: "white",
                    background: "rgba(255,255,255,0.07)",
                    border: `1.5px solid ${form.title ? dimColor + "66" : "rgba(255,255,255,0.1)"}`,
                  }}
                />
              </div>

              {/* Description */}
              <div>
                <label className="flex items-center gap-2 mb-2" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.5)", letterSpacing: "0.06em" }}>
                  <FileText size={12} color={dimColor} /> DESCRIPTION (optional)
                </label>
                <textarea
                  placeholder="What does achieving this goal mean to you?"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  rows={3}
                  maxLength={200}
                  className="w-full rounded-2xl px-4 py-3.5 outline-none resize-none transition-all"
                  style={{
                    fontFamily: "'DM Sans', sans-serif",
                    fontSize: 14,
                    color: "rgba(255,255,255,0.8)",
                    background: "rgba(255,255,255,0.07)",
                    border: `1.5px solid ${form.description ? dimColor + "44" : "rgba(255,255,255,0.08)"}`,
                  }}
                />
              </div>

              {/* Target + Unit row */}
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="flex items-center gap-2 mb-2" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.5)", letterSpacing: "0.06em" }}>
                    <Hash size={12} color={dimColor} /> TARGET
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 10000"
                    value={form.targetValue}
                    onChange={(e) => setForm((f) => ({ ...f, targetValue: e.target.value }))}
                    min={1}
                    className="w-full rounded-2xl px-4 py-3.5 outline-none transition-all"
                    style={{
                      fontFamily: "'DM Mono', monospace",
                      fontSize: 18,
                      fontWeight: 700,
                      color: "white",
                      background: "rgba(255,255,255,0.07)",
                      border: `1.5px solid ${form.targetValue ? dimColor + "66" : "rgba(255,255,255,0.1)"}`,
                    }}
                  />
                </div>
                <div className="w-28">
                  <label className="flex items-center gap-2 mb-2" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.5)", letterSpacing: "0.06em" }}>
                    UNIT
                  </label>
                  <input
                    type="text"
                    placeholder="days"
                    value={form.unit}
                    onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                    className="w-full rounded-2xl px-4 py-3.5 outline-none transition-all"
                    style={{
                      fontFamily: "'DM Sans', sans-serif",
                      fontSize: 14,
                      color: "white",
                      background: "rgba(255,255,255,0.07)",
                      border: `1.5px solid ${form.unit ? dimColor + "44" : "rgba(255,255,255,0.08)"}`,
                    }}
                  />
                </div>
              </div>

              {/* Unit suggestions */}
              <div className="flex flex-wrap gap-2 -mt-1">
                {UNIT_SUGGESTIONS[form.dimension].map((u) => (
                  <button
                    key={u}
                    onClick={() => setForm((f) => ({ ...f, unit: u }))}
                    className="px-3 py-1 rounded-full text-xs transition-all"
                    style={{
                      fontFamily: "'DM Sans', sans-serif",
                      fontWeight: 500,
                      background: form.unit === u ? `${dimColor}33` : "rgba(255,255,255,0.06)",
                      border: `1px solid ${form.unit === u ? dimColor : "rgba(255,255,255,0.1)"}`,
                      color: form.unit === u ? dimColor : "rgba(255,255,255,0.45)",
                    }}
                  >
                    {u}
                  </button>
                ))}
              </div>

              {/* Deadline */}
              <div>
                <label className="flex items-center gap-2 mb-2" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.5)", letterSpacing: "0.06em" }}>
                  <Calendar size={12} color={dimColor} /> TARGET DATE
                </label>
                <input
                  type="date"
                  value={form.deadline}
                  onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
                  min={new Date().toISOString().split("T")[0]}
                  className="w-full rounded-2xl px-4 py-3.5 outline-none transition-all"
                  style={{
                    fontFamily: "'DM Sans', sans-serif",
                    fontSize: 15,
                    color: form.deadline ? "white" : "rgba(255,255,255,0.3)",
                    background: "rgba(255,255,255,0.07)",
                    border: `1.5px solid ${form.deadline ? dimColor + "66" : "rgba(255,255,255,0.1)"}`,
                    colorScheme: "dark",
                  }}
                />
              </div>

              <button
                onClick={() => canProceedStep2 && setStep(2)}
                disabled={!canProceedStep2}
                className="mt-2 w-full py-4 rounded-2xl font-bold text-white transition-all active:scale-98 disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  fontSize: 16,
                  background: canProceedStep2 ? `linear-gradient(135deg, ${dimColor}, ${dimColor}bb)` : "rgba(255,255,255,0.1)",
                  boxShadow: canProceedStep2 ? `0 8px 24px ${dimColor}44` : "none",
                }}
              >
                Review Goal →
              </button>
            </motion.div>
          )}

          {/* ── STEP 2: Review & Confirm ── */}
          {step === 2 && !saved && (
            <motion.div
              key="step-2"
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: "easeOut" }}
              className="flex flex-col gap-5"
            >
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: "rgba(255,255,255,0.55)" }}>
                Review your goal before saving it to your {selectedDim.label} dimension.
              </p>

              {/* Goal preview card */}
              <div
                className="rounded-3xl p-5"
                style={{
                  background: `linear-gradient(135deg, ${dimColor}22 0%, rgba(255,255,255,0.04) 100%)`,
                  border: `1.5px solid ${dimColor}44`,
                  boxShadow: `0 12px 40px ${dimColor}22`,
                }}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl"
                    style={{ background: `${dimColor}33` }}
                  >
                    {dimIcon}
                  </div>
                  <div>
                    <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: dimColor, fontWeight: 600, letterSpacing: "0.08em" }}>
                      {selectedDim.label.toUpperCase()} WELLNESS
                    </p>
                    <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 20, fontWeight: 700, color: "white" }}>
                      {form.title}
                    </h2>
                  </div>
                </div>

                {form.description && (
                  <p className="mb-4" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "rgba(255,255,255,0.6)", lineHeight: 1.5 }}>
                    {form.description}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl p-3" style={{ background: "rgba(255,255,255,0.06)" }}>
                    <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: "rgba(255,255,255,0.4)", letterSpacing: "0.06em" }}>TARGET</p>
                    <p style={{ fontFamily: "'DM Mono', monospace", fontSize: 22, fontWeight: 700, color: dimColor }}>
                      {Number(form.targetValue).toLocaleString()}
                    </p>
                    <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "rgba(255,255,255,0.5)" }}>{form.unit}</p>
                  </div>
                  <div className="rounded-2xl p-3" style={{ background: "rgba(255,255,255,0.06)" }}>
                    <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: "rgba(255,255,255,0.4)", letterSpacing: "0.06em" }}>DEADLINE</p>
                    <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 15, fontWeight: 600, color: "white" }}>
                      {new Date(form.deadline + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </p>
                    <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "rgba(255,255,255,0.5)" }}>
                      {Math.ceil((new Date(form.deadline + "T00:00:00").getTime() - Date.now()) / 86400000)} days away
                    </p>
                  </div>
                </div>

                {/* Progress bar starting at 0 */}
                <div className="mt-4">
                  <div className="flex justify-between mb-1.5">
                    <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "rgba(255,255,255,0.4)" }}>Progress</span>
                    <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: dimColor }}>0%</span>
                  </div>
                  <div className="h-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.1)" }}>
                    <div className="h-full rounded-full w-0" style={{ background: dimColor }} />
                  </div>
                </div>
              </div>

              {/* AI suggestion */}
              <div
                className="flex gap-3 rounded-2xl p-4"
                style={{ background: "rgba(129,140,248,0.1)", border: "1px solid rgba(129,140,248,0.2)" }}
              >
                <Sparkles size={16} color="#818CF8" className="flex-shrink-0 mt-0.5" />
                <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "rgba(255,255,255,0.65)", lineHeight: 1.5 }}>
                  <span style={{ color: "#818CF8", fontWeight: 600 }}>AI Insight: </span>
                  Breaking this goal into weekly milestones increases completion rates by 3×. We'll help you track progress every step of the way.
                </p>
              </div>

              <button
                onClick={handleSave}
                className="w-full py-4 rounded-2xl font-bold text-white transition-all active:scale-98"
                style={{
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  fontSize: 16,
                  background: `linear-gradient(135deg, ${dimColor}, ${dimColor}bb)`,
                  boxShadow: `0 8px 32px ${dimColor}55`,
                }}
              >
                Save Goal ✓
              </button>
              <button
                onClick={() => setStep(1)}
                className="w-full py-3 rounded-2xl transition-all"
                style={{
                  fontFamily: "'DM Sans', sans-serif",
                  fontSize: 14,
                  color: "rgba(255,255,255,0.5)",
                  background: "transparent",
                  border: "1px solid rgba(255,255,255,0.1)",
                }}
              >
                Edit Details
              </button>
            </motion.div>
          )}

          {/* ── SUCCESS STATE ── */}
          {saved && (
            <motion.div
              key="saved"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 22 }}
              className="flex flex-col items-center justify-center flex-1 gap-6 py-16"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 400, damping: 18, delay: 0.1 }}
                className="w-24 h-24 rounded-full flex items-center justify-center"
                style={{ background: `${dimColor}33`, border: `3px solid ${dimColor}` }}
              >
                <Check size={44} color={dimColor} strokeWidth={2.5} />
              </motion.div>
              <div className="text-center">
                <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 24, fontWeight: 700, color: "white" }}>
                  Goal Created!
                </h2>
                <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 15, color: "rgba(255,255,255,0.55)", marginTop: 6 }}>
                  "{form.title}" has been added to your {selectedDim.label} dimension.
                </p>
              </div>
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "rgba(255,255,255,0.35)" }}
              >
                Redirecting to {selectedDim.label} Wellness…
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AppShell>
  );
}
