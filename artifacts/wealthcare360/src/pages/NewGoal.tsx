/**
 * WealthCare 360 — New Goal Screen
 * Apple-quality goal creation flow with dimension selector, animated form steps,
 * and spring-in confirmation. Uses DB-backed goals via tRPC.
 */
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import { ChevronLeft, Check, Target, Calendar, FileText, Sparkles, Plus, X } from "lucide-react";
import { useGoals, WellnessDimension, DIMENSION_COLORS, DIMENSION_ICONS } from "@/contexts/GoalsContext";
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

interface FormState {
  dimension: WellnessDimension;
  title: string;
  description: string;
  targetDate: string;
  milestones: string[];
}

export default function NewGoal() {
  const [, setLocation] = useLocation();
  const { addGoal } = useGoals();

  const urlParams = new URLSearchParams(window.location.search);
  const preselected = (urlParams.get("dimension") as WellnessDimension) || null;
  const isDimensionLocked = preselected !== null;

  const [step, setStep] = useState(isDimensionLocked ? 1 : 0);
  const [form, setForm] = useState<FormState>({
    dimension: (preselected ?? "physical") as WellnessDimension,
    title: "",
    description: "",
    targetDate: "",
    milestones: [],
  });
  const [newMilestone, setNewMilestone] = useState("");
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const selectedDim = DIMENSIONS.find((d) => d.key === form.dimension)!;
  const dimColor = DIMENSION_COLORS[form.dimension];
  const dimIcon = DIMENSION_ICONS[form.dimension];
  const dimGradient = `linear-gradient(160deg, ${dimColor}33 0%, #020818 55%)`;

  const canProceedStep1 = form.title.trim().length >= 2;

  function addMilestone() {
    const label = newMilestone.trim();
    if (!label) return;
    setForm((f) => ({ ...f, milestones: [...f.milestones, label] }));
    setNewMilestone("");
  }

  function removeMilestone(i: number) {
    setForm((f) => ({ ...f, milestones: f.milestones.filter((_, idx) => idx !== i) }));
  }

  async function handleSave() {
    if (isSaving) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      await addGoal({
        dimension: form.dimension,
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        targetDate: form.targetDate ? new Date(form.targetDate) : undefined,
        milestones: form.milestones.length > 0
          ? form.milestones.map((label) => ({ label, completed: false }))
          : undefined,
      });
      setSaved(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save goal. Please try again.";
      setSaveError(msg);
    } finally {
      setIsSaving(false);
    }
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
              if (isDimensionLocked && step === 1) setLocation(`/wellness/${form.dimension}`);
              else if (step > 0) setStep(step - 1);
              else setLocation("/goals");
            }}
            className="w-9 h-9 rounded-full flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.15)" }}
          >
            <ChevronLeft size={18} color="white" />
          </button>
          <div className="flex-1">
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.5)", letterSpacing: "0.08em" }}>
              NEW GOAL
            </p>
            <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 700, color: "white" }}>
              {step === 0 ? "Choose Dimension" : step === 1 ? "Set Your Goal" : "Review & Save"}
            </h1>
          </div>
          <div className="flex gap-1.5">
            {(isDimensionLocked ? [1, 2] : [0, 1, 2]).map((s) => (
              <div
                key={s}
                className="rounded-full transition-all"
                style={{ width: s === step ? 20 : 6, height: 6, background: s <= step ? dimColor : "rgba(255,255,255,0.2)" }}
              />
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">

          {/* ── STEP 0: Dimension Selector ── */}
          {step === 0 && (
            <motion.div key="step-0" variants={slideVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.28 }} className="flex flex-col gap-3">
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: "rgba(255,255,255,0.6)", marginBottom: 4 }}>
                Which area of your life does this goal belong to?
              </p>
              {DIMENSIONS.map((dim) => {
                const color = DIMENSION_COLORS[dim.key];
                const active = form.dimension === dim.key;
                return (
                  <button
                    key={dim.key}
                    onClick={() => setForm((f) => ({ ...f, dimension: dim.key }))}
                    className="flex items-center gap-4 rounded-2xl p-4 text-left"
                    style={{ background: active ? `${color}22` : "rgba(255,255,255,0.05)", border: `1.5px solid ${active ? color : "rgba(255,255,255,0.08)"}` }}
                  >
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center text-xl flex-shrink-0" style={{ background: active ? `${color}33` : "rgba(255,255,255,0.08)" }}>
                      {DIMENSION_ICONS[dim.key]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 15, fontWeight: 600, color: active ? "white" : "rgba(255,255,255,0.75)" }}>{dim.label}</p>
                      <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: active ? color : "rgba(255,255,255,0.35)" }}>{dim.tagline}</p>
                    </div>
                    {active && <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: color }}><Check size={11} color="white" strokeWidth={3} /></div>}
                  </button>
                );
              })}
              <button
                onClick={() => setStep(1)}
                className="mt-4 w-full py-4 rounded-2xl font-bold text-white"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, background: `linear-gradient(135deg, ${dimColor}, ${dimColor}bb)`, boxShadow: `0 8px 24px ${dimColor}44` }}
              >
                Continue with {selectedDim.label} →
              </button>
            </motion.div>
          )}

          {/* ── STEP 1: Goal Details ── */}
          {step === 1 && (
            <motion.div key="step-1" variants={slideVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.28 }} className="flex flex-col gap-4">
              <div className="flex items-center gap-2 self-start px-3 py-1.5 rounded-full" style={{ background: `${dimColor}22`, border: `1px solid ${dimColor}44` }}>
                <span style={{ fontSize: 14 }}>{dimIcon}</span>
                <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, fontWeight: 600, color: dimColor }}>{selectedDim.label} Wellness</span>
              </div>

              {/* Title */}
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
                  className="w-full rounded-2xl px-4 py-3.5 outline-none"
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, fontWeight: 600, color: "white", background: "rgba(255,255,255,0.07)", border: `1.5px solid ${form.title ? dimColor + "66" : "rgba(255,255,255,0.1)"}` }}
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
                  className="w-full rounded-2xl px-4 py-3.5 outline-none resize-none"
                  style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: "rgba(255,255,255,0.8)", background: "rgba(255,255,255,0.07)", border: `1.5px solid ${form.description ? dimColor + "44" : "rgba(255,255,255,0.08)"}` }}
                />
              </div>

              {/* Target date */}
              <div>
                <label className="flex items-center gap-2 mb-2" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.5)", letterSpacing: "0.06em" }}>
                  <Calendar size={12} color={dimColor} /> TARGET DATE (optional)
                </label>
                <input
                  type="date"
                  value={form.targetDate}
                  onChange={(e) => setForm((f) => ({ ...f, targetDate: e.target.value }))}
                  className="w-full rounded-2xl px-4 py-3.5 outline-none"
                  style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: "white", background: "rgba(255,255,255,0.07)", border: `1.5px solid ${form.targetDate ? dimColor + "44" : "rgba(255,255,255,0.08)"}`, colorScheme: "dark" }}
                />
              </div>

              {/* Milestones */}
              <div>
                <label className="flex items-center gap-2 mb-2" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.5)", letterSpacing: "0.06em" }}>
                  <Sparkles size={12} color={dimColor} /> MILESTONES (optional)
                </label>
                {form.milestones.map((m, i) => (
                  <div key={i} className="flex items-center gap-2 mb-2 rounded-xl px-3 py-2.5" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}>
                    <div className="w-4 h-4 rounded-full flex-shrink-0" style={{ background: `${dimColor}33`, border: `1.5px solid ${dimColor}` }} />
                    <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "white", flex: 1 }}>{m}</span>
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
                  <button onClick={addMilestone} className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${dimColor}33`, border: `1px solid ${dimColor}44` }}>
                    <Plus size={16} color={dimColor} />
                  </button>
                </div>
              </div>

              <button
                onClick={() => canProceedStep1 && setStep(2)}
                disabled={!canProceedStep1}
                className="mt-2 w-full py-4 rounded-2xl font-bold text-white"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, background: canProceedStep1 ? `linear-gradient(135deg, ${dimColor}, ${dimColor}bb)` : "rgba(255,255,255,0.1)", boxShadow: canProceedStep1 ? `0 8px 24px ${dimColor}44` : "none", opacity: canProceedStep1 ? 1 : 0.5 }}
              >
                Review Goal →
              </button>
            </motion.div>
          )}

          {/* ── STEP 2: Review & Save ── */}
          {step === 2 && !saved && (
            <motion.div key="step-2" variants={slideVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.28 }} className="flex flex-col gap-4">
              <div className="rounded-2xl p-5" style={{ background: `${dimColor}14`, border: `1.5px solid ${dimColor}33` }}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl" style={{ background: `${dimColor}33` }}>{dimIcon}</div>
                  <div>
                    <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, fontWeight: 600, color: dimColor, letterSpacing: "0.08em" }}>{selectedDim.label.toUpperCase()}</p>
                    <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 700, color: "white" }}>{form.title}</h2>
                  </div>
                </div>
                {form.description && <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "rgba(255,255,255,0.6)", marginBottom: 12 }}>{form.description}</p>}
                <div className="flex flex-wrap gap-2">
                  {form.targetDate && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)" }}>
                      <Calendar size={11} color="rgba(255,255,255,0.5)" />
                      <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "rgba(255,255,255,0.6)" }}>
                        Due {new Date(form.targetDate + "T00:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                      </span>
                    </div>
                  )}
                  {form.milestones.length > 0 && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)" }}>
                      <Sparkles size={11} color="rgba(255,255,255,0.5)" />
                      <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "rgba(255,255,255,0.6)" }}>{form.milestones.length} milestone{form.milestones.length > 1 ? "s" : ""}</span>
                    </div>
                  )}
                </div>
              </div>

              {saveError && (
                <p className="text-center text-sm mt-2" style={{ color: "#f87171", fontFamily: "'DM Sans', sans-serif" }}>
                  {saveError}
                </p>
              )}
              <div className="flex gap-3 mt-2">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 py-4 rounded-2xl"
                  style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: "rgba(255,255,255,0.6)" }}
                >
                  Edit
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="flex-2 flex-1 py-4 rounded-2xl font-bold text-white"
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, background: `linear-gradient(135deg, ${dimColor}, ${dimColor}bb)`, boxShadow: `0 8px 24px ${dimColor}44`, opacity: isSaving ? 0.7 : 1 }}
                >
                  {isSaving ? "Saving..." : "Save Goal 🎯"}
                </button>
              </div>
            </motion.div>
          )}

          {/* ── Saved Celebration ── */}
          {saved && (
            <motion.div key="saved" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 15 }} className="flex flex-col items-center justify-center flex-1 gap-6 py-16">
              <div className="w-24 h-24 rounded-3xl flex items-center justify-center text-5xl" style={{ background: `${dimColor}33`, border: `2px solid ${dimColor}66` }}>🎯</div>
              <div className="text-center">
                <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 26, fontWeight: 800, color: "white", marginBottom: 8 }}>Goal Created!</h2>
                <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 15, color: "rgba(255,255,255,0.6)" }}>"{form.title}" has been added to your goals.</p>
              </div>
              <div className="flex flex-col gap-3 w-full mt-2">
                <button
                  onClick={() => setLocation("/goals")}
                  className="w-full py-4 rounded-2xl font-bold text-white"
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, background: `linear-gradient(135deg, ${dimColor}, ${dimColor}bb)`, boxShadow: `0 8px 24px ${dimColor}44` }}
                >
                  View My Goals
                </button>
                <button
                  onClick={() => setLocation("/dashboard")}
                  className="w-full py-3.5 rounded-2xl"
                  style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: "rgba(255,255,255,0.6)" }}
                >
                  Back to Dashboard
                </button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </AppShell>
  );
}
