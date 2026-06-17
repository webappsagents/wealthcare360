/**
 * WealthCare 360 — Profile Settings
 * Design: Obsidian Premium — Apple-quality settings page
 *
 * Three editable sections:
 *  1. Personal Info   — phone number, date of birth
 *  2. Wellness Goals  — primary goal, biggest challenge
 *  3. Reminders       — daily check-in reminder time
 *
 * Each section saves independently with optimistic updates.
 * Tap any field to enter edit mode; confirm with the section's Save button.
 */
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft, Phone, Calendar, Target, Zap, Bell,
  Check, Pencil, Loader2,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useTimeTheme } from "@/contexts/TimeThemeContext";
import { toast } from "sonner";

// ── Goal options (mirrors OnboardingSetup) ─────────────────────────────────────
const PRIMARY_GOALS = [
  { value: "Build financial security", icon: "💰", desc: "Save, invest, and grow your wealth" },
  { value: "Improve physical health",  icon: "🏃", desc: "Move more, sleep better, feel great" },
  { value: "Reduce stress & anxiety",  icon: "🧘", desc: "Build emotional resilience" },
  { value: "Strengthen relationships", icon: "🤝", desc: "Invest in the people you love" },
  { value: "Advance my career",        icon: "🚀", desc: "Grow professionally and purposefully" },
  { value: "Live more sustainably",    icon: "🌱", desc: "Align lifestyle with your values" },
];

const BIGGEST_CHALLENGES = [
  { value: "Managing stress",      icon: "😤" },
  { value: "Staying consistent",   icon: "📅" },
  { value: "Overspending",         icon: "💸" },
  { value: "Poor sleep",           icon: "😴" },
  { value: "Lack of motivation",   icon: "🔋" },
  { value: "Work-life balance",    icon: "⚖️" },
];

const REMINDER_TIMES = [
  { value: "07:00", label: "7:00 AM",  desc: "Start the day with intention" },
  { value: "12:00", label: "12:00 PM", desc: "Midday wellness check" },
  { value: "18:00", label: "6:00 PM",  desc: "Evening wind-down" },
  { value: "20:00", label: "8:00 PM",  desc: "Night reflection" },
  { value: "22:00", label: "10:00 PM", desc: "Before sleep review" },
];

// ── Helpers ────────────────────────────────────────────────────────────────────
function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 10);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

function formatDOB(iso: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${months[parseInt(m, 10) - 1]} ${parseInt(d, 10)}, ${y}`;
}

// ── Component ──────────────────────────────────────────────────────────────────
export default function ProfileSettings() {
  const theme = useTimeTheme();
  const [, setLocation] = useLocation();

  const isDark  = theme.isDark;
  const accent  = theme.accent;
  const tp      = theme.textPrimary;
  const ts      = theme.textSecondary;
  const cardBg  = isDark ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.82)";
  const cardBdr = isDark ? "rgba(255,255,255,0.12)" : "rgba(100,160,220,0.22)";
  const inputBg = isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)";
  const inputBdr = isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.12)";

  // ── Remote data ──────────────────────────────────────────────────────────────
  const { isAuthenticated } = useAuth();
  const { data: profile, isLoading } = trpc.profile.getProfile.useQuery(undefined, { enabled: isAuthenticated });
  const updateProfile = trpc.profile.updateProfile.useMutation();
  const utils = trpc.useUtils();

  // ── Local edit state — Personal Info ────────────────────────────────────────
  const [phone, setPhone]       = useState("");
  const [birthday, setBirthday] = useState("");
  const [editingPersonal, setEditingPersonal] = useState(false);
  const [savingPersonal, setSavingPersonal]   = useState(false);

  // ── Local edit state — Goals ─────────────────────────────────────────────────
  const [primaryGoal,      setPrimaryGoal]      = useState("");
  const [biggestChallenge, setBiggestChallenge] = useState("");
  const [editingGoals, setEditingGoals]         = useState(false);
  const [savingGoals, setSavingGoals]           = useState(false);

  // ── Local edit state — Reminders ─────────────────────────────────────────────
  const [reminderTime, setReminderTime]     = useState("20:00");
  const [editingReminder, setEditingReminder] = useState(false);
  const [savingReminder, setSavingReminder]   = useState(false);

  // Seed local state once profile loads
  useEffect(() => {
    if (!profile) return;
    setPhone(profile.phone ?? "");
    setBirthday(profile.birthday ?? "");
    setPrimaryGoal(profile.primaryGoal ?? "");
    setBiggestChallenge(profile.biggestChallenge ?? "");
    setReminderTime(profile.reminderTime ?? "20:00");
  }, [profile]);

  // ── Save handlers ─────────────────────────────────────────────────────────────
  async function savePersonal() {
    setSavingPersonal(true);
    try {
      await updateProfile.mutateAsync({
        phone: phone || undefined,
        birthday: birthday || undefined,
      });
      await utils.profile.getProfile.invalidate();
      setEditingPersonal(false);
      toast.success("Personal info updated");
    } catch {
      toast.error("Failed to save — please try again");
    } finally {
      setSavingPersonal(false);
    }
  }

  async function saveGoals() {
    setSavingGoals(true);
    try {
      await updateProfile.mutateAsync({
        primaryGoal:      primaryGoal      || undefined,
        biggestChallenge: biggestChallenge || undefined,
      });
      await utils.profile.getProfile.invalidate();
      setEditingGoals(false);
      toast.success("Goals updated");
    } catch {
      toast.error("Failed to save — please try again");
    } finally {
      setSavingGoals(false);
    }
  }

  async function saveReminder() {
    setSavingReminder(true);
    try {
      await updateProfile.mutateAsync({ reminderTime });
      await utils.profile.getProfile.invalidate();
      setEditingReminder(false);
      toast.success("Reminder time updated");
    } catch {
      toast.error("Failed to save — please try again");
    } finally {
      setSavingReminder(false);
    }
  }

  // ── Shared style helpers ──────────────────────────────────────────────────────
  const sectionCard = (children: React.ReactNode) => (
    <div
      className="rounded-3xl p-5 mb-4"
      style={{
        background: cardBg,
        border: `1.5px solid ${cardBdr}`,
        backdropFilter: "blur(20px)",
      }}
    >
      {children}
    </div>
  );

  const sectionHeader = (
    icon: React.ReactNode,
    title: string,
    editing: boolean,
    onEdit: () => void,
    onCancel: () => void,
    onSave: () => void,
    saving: boolean,
  ) => (
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-2">
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center"
          style={{ background: `${accent}22`, border: `1px solid ${accent}44` }}
        >
          {icon}
        </div>
        <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 700, fontSize: 15, color: tp }}>
          {title}
        </span>
      </div>
      <div className="flex items-center gap-2">
        {editing ? (
          <>
            <button
              onClick={onCancel}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold"
              style={{ background: inputBg, color: ts, border: `1px solid ${inputBdr}` }}
            >
              Cancel
            </button>
            <button
              onClick={onSave}
              disabled={saving}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1"
              style={{ background: accent, color: "#fff" }}
            >
              {saving ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
              Save
            </button>
          </>
        ) : (
          <button
            onClick={onEdit}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1"
            style={{ background: `${accent}18`, color: accent, border: `1px solid ${accent}35` }}
          >
            <Pencil size={11} />
            Edit
          </button>
        )}
      </div>
    </div>
  );

  const fieldRow = (label: string, value: string) => (
    <div className="flex items-center justify-between py-3" style={{ borderBottom: `1px solid ${cardBdr}` }}>
      <span style={{ fontSize: 13, color: ts, fontFamily: "'DM Sans', sans-serif" }}>{label}</span>
      <span style={{ fontSize: 14, color: value ? tp : ts, fontFamily: "'DM Sans', sans-serif", fontWeight: 500 }}>
        {value || "Not set"}
      </span>
    </div>
  );

  // ── Loading skeleton ──────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: theme.gradient }}>
        <Loader2 size={32} className="animate-spin" style={{ color: accent }} />
      </div>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen" style={{ background: theme.gradient }}>
      {/* Header */}
      <div
        className="sticky top-0 z-20 flex items-center gap-3 px-5 pt-14 pb-4"
        style={{ background: isDark ? "rgba(5,8,16,0.85)" : "rgba(240,248,255,0.85)", backdropFilter: "blur(20px)" }}
      >
        <button
          onClick={() => setLocation("/profile")}
          className="w-9 h-9 rounded-full flex items-center justify-center"
          style={{ background: inputBg, border: `1px solid ${inputBdr}` }}
        >
          <ChevronLeft size={18} style={{ color: tp }} />
        </button>
        <div>
          <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 800, fontSize: 20, color: tp }}>
            Profile Settings
          </h1>
          <p style={{ fontSize: 12, color: ts, fontFamily: "'DM Sans', sans-serif" }}>
            Manage your personal info and wellness goals
          </p>
        </div>
      </div>

      <div className="px-5 pb-24 pt-4">

        {/* ── Section 1: Personal Info ─────────────────────────────────────── */}
        {sectionCard(
          <>
            {sectionHeader(
              <Phone size={15} style={{ color: accent }} />,
              "Personal Info",
              editingPersonal,
              () => setEditingPersonal(true),
              () => { setEditingPersonal(false); setPhone(profile?.phone ?? ""); setBirthday(profile?.birthday ?? ""); },
              savePersonal,
              savingPersonal,
            )}

            <AnimatePresence mode="wait">
              {editingPersonal ? (
                <motion.div
                  key="edit-personal"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="space-y-4"
                >
                  {/* Phone */}
                  <div>
                    <label style={{ fontSize: 12, color: ts, fontFamily: "'DM Sans', sans-serif", display: "block", marginBottom: 6 }}>
                      Phone Number
                    </label>
                    <div
                      className="flex items-center rounded-2xl overflow-hidden"
                      style={{ background: inputBg, border: `1.5px solid ${accent}55` }}
                    >
                      <span
                        className="px-3 py-3 text-sm font-semibold flex-shrink-0"
                        style={{ color: ts, borderRight: `1px solid ${inputBdr}`, fontFamily: "'DM Sans', sans-serif" }}
                      >
                        +1
                      </span>
                      <input
                        type="tel"
                        value={formatPhone(phone)}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                        placeholder="(555) 000-0000"
                        className="flex-1 px-3 py-3 bg-transparent outline-none text-sm"
                        style={{ color: tp, fontFamily: "'DM Sans', sans-serif" }}
                      />
                    </div>
                  </div>

                  {/* Date of Birth */}
                  <div>
                    <label style={{ fontSize: 12, color: ts, fontFamily: "'DM Sans', sans-serif", display: "block", marginBottom: 6 }}>
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={birthday}
                      onChange={(e) => setBirthday(e.target.value)}
                      max={new Date().toISOString().split("T")[0]}
                      className="w-full px-4 py-3 rounded-2xl outline-none text-sm"
                      style={{
                        background: inputBg,
                        border: `1.5px solid ${accent}55`,
                        color: tp,
                        fontFamily: "'DM Sans', sans-serif",
                        colorScheme: isDark ? "dark" : "light",
                      }}
                    />
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="view-personal"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  {fieldRow("Phone", phone ? `+1 ${formatPhone(phone)}` : "")}
                  <div className="flex items-center justify-between pt-3">
                    <span style={{ fontSize: 13, color: ts, fontFamily: "'DM Sans', sans-serif" }}>Date of Birth</span>
                    <span style={{ fontSize: 14, color: birthday ? tp : ts, fontFamily: "'DM Sans', sans-serif", fontWeight: 500 }}>
                      {birthday ? formatDOB(birthday) : "Not set"}
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}

        {/* ── Section 2: Wellness Goals ────────────────────────────────────── */}
        {sectionCard(
          <>
            {sectionHeader(
              <Target size={15} style={{ color: accent }} />,
              "Wellness Goals",
              editingGoals,
              () => setEditingGoals(true),
              () => { setEditingGoals(false); setPrimaryGoal(profile?.primaryGoal ?? ""); setBiggestChallenge(profile?.biggestChallenge ?? ""); },
              saveGoals,
              savingGoals,
            )}

            <AnimatePresence mode="wait">
              {editingGoals ? (
                <motion.div
                  key="edit-goals"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="space-y-5"
                >
                  {/* Primary Goal */}
                  <div>
                    <p style={{ fontSize: 13, color: ts, fontFamily: "'DM Sans', sans-serif", marginBottom: 10, fontWeight: 600 }}>
                      What is your primary wellness goal?
                    </p>
                    <div className="space-y-2">
                      {PRIMARY_GOALS.map((g) => {
                        const selected = primaryGoal === g.value;
                        return (
                          <button
                            key={g.value}
                            onClick={() => setPrimaryGoal(g.value)}
                            className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-left transition-all"
                            style={{
                              background: selected ? `${accent}18` : inputBg,
                              border: `1.5px solid ${selected ? accent : inputBdr}`,
                            }}
                          >
                            <span className="text-xl flex-shrink-0">{g.icon}</span>
                            <div className="flex-1 min-w-0">
                              <p style={{ fontSize: 14, fontWeight: 600, color: tp, fontFamily: "'DM Sans', sans-serif" }}>{g.value}</p>
                              <p style={{ fontSize: 12, color: ts, fontFamily: "'DM Sans', sans-serif" }}>{g.desc}</p>
                            </div>
                            {selected && (
                              <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: accent }}>
                                <Check size={11} color="#fff" />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Biggest Challenge */}
                  <div>
                    <p style={{ fontSize: 13, color: ts, fontFamily: "'DM Sans', sans-serif", marginBottom: 10, fontWeight: 600 }}>
                      What is your biggest challenge right now?
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {BIGGEST_CHALLENGES.map((c) => {
                        const selected = biggestChallenge === c.value;
                        return (
                          <button
                            key={c.value}
                            onClick={() => setBiggestChallenge(c.value)}
                            className="flex items-center gap-2 px-3 py-3 rounded-2xl transition-all"
                            style={{
                              background: selected ? `${accent}18` : inputBg,
                              border: `1.5px solid ${selected ? accent : inputBdr}`,
                            }}
                          >
                            <span className="text-lg">{c.icon}</span>
                            <span style={{ fontSize: 12, fontWeight: 600, color: tp, fontFamily: "'DM Sans', sans-serif" }}>{c.value}</span>
                            {selected && (
                              <div className="w-4 h-4 rounded-full flex items-center justify-center ml-auto flex-shrink-0" style={{ background: accent }}>
                                <Check size={9} color="#fff" />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="view-goals"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  {/* Primary Goal display */}
                  {primaryGoal ? (
                    <div
                      className="flex items-center gap-3 p-3 rounded-2xl mb-3"
                      style={{ background: `${accent}12`, border: `1px solid ${accent}30` }}
                    >
                      <span className="text-2xl">
                        {PRIMARY_GOALS.find(g => g.value === primaryGoal)?.icon ?? "🎯"}
                      </span>
                      <div>
                        <p style={{ fontSize: 13, color: ts, fontFamily: "'DM Sans', sans-serif" }}>Primary Goal</p>
                        <p style={{ fontSize: 15, fontWeight: 700, color: tp, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{primaryGoal}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-2xl mb-3" style={{ background: inputBg, border: `1px solid ${inputBdr}` }}>
                      <p style={{ fontSize: 13, color: ts, fontFamily: "'DM Sans', sans-serif" }}>No primary goal set yet</p>
                    </div>
                  )}

                  {/* Biggest Challenge display */}
                  {biggestChallenge ? (
                    <div className="flex items-center gap-3">
                      <span className="text-xl">
                        {BIGGEST_CHALLENGES.find(c => c.value === biggestChallenge)?.icon ?? "⚡"}
                      </span>
                      <div>
                        <p style={{ fontSize: 12, color: ts, fontFamily: "'DM Sans', sans-serif" }}>Biggest Challenge</p>
                        <p style={{ fontSize: 14, fontWeight: 600, color: tp, fontFamily: "'DM Sans', sans-serif" }}>{biggestChallenge}</p>
                      </div>
                    </div>
                  ) : (
                    <p style={{ fontSize: 13, color: ts, fontFamily: "'DM Sans', sans-serif" }}>No challenge set yet</p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}

        {/* ── Section 3: Reminder Time ─────────────────────────────────────── */}
        {sectionCard(
          <>
            {sectionHeader(
              <Bell size={15} style={{ color: accent }} />,
              "Daily Reminder",
              editingReminder,
              () => setEditingReminder(true),
              () => { setEditingReminder(false); setReminderTime(profile?.reminderTime ?? "20:00"); },
              saveReminder,
              savingReminder,
            )}

            <AnimatePresence mode="wait">
              {editingReminder ? (
                <motion.div
                  key="edit-reminder"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="space-y-2"
                >
                  {REMINDER_TIMES.map((t) => {
                    const selected = reminderTime === t.value;
                    return (
                      <button
                        key={t.value}
                        onClick={() => setReminderTime(t.value)}
                        className="w-full flex items-center justify-between px-4 py-3 rounded-2xl transition-all"
                        style={{
                          background: selected ? `${accent}18` : inputBg,
                          border: `1.5px solid ${selected ? accent : inputBdr}`,
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <span style={{ fontSize: 15, fontWeight: 700, color: tp, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{t.label}</span>
                          <span style={{ fontSize: 12, color: ts, fontFamily: "'DM Sans', sans-serif" }}>{t.desc}</span>
                        </div>
                        {selected && (
                          <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: accent }}>
                            <Check size={11} color="#fff" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </motion.div>
              ) : (
                <motion.div
                  key="view-reminder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-3"
                >
                  <div
                    className="w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0"
                    style={{ background: `${accent}18`, border: `1px solid ${accent}35` }}
                  >
                    <Bell size={18} style={{ color: accent }} />
                  </div>
                  <div>
                    <p style={{ fontSize: 15, fontWeight: 700, color: tp, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                      {REMINDER_TIMES.find(t => t.value === reminderTime)?.label ?? reminderTime}
                    </p>
                    <p style={{ fontSize: 12, color: ts, fontFamily: "'DM Sans', sans-serif" }}>
                      {REMINDER_TIMES.find(t => t.value === reminderTime)?.desc ?? "Daily check-in reminder"}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}

        {/* ── Privacy note ─────────────────────────────────────────────────── */}
        <div
          className="rounded-2xl px-4 py-3 flex items-start gap-3"
          style={{ background: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)", border: `1px solid ${cardBdr}` }}
        >
          <Zap size={14} style={{ color: ts, marginTop: 2, flexShrink: 0 }} />
          <p style={{ fontSize: 12, color: ts, fontFamily: "'DM Sans', sans-serif", lineHeight: 1.55 }}>
            Your personal information is encrypted and never shared with third parties.
            It is used only to personalize your WealthCare 360 experience.
          </p>
        </div>
      </div>
    </div>
  );
}
