/**
 * WealthCare 360 — Personalization Setup Wizard
 * Runs once after a user's first login (onboardingCompleted = false).
 * Apple-style: one question per screen, spring card-swipe transitions,
 * morphing progress dots, no clutter.
 */
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronRight, ArrowLeft, Check,
  Bell, CreditCard, Activity, Target, Zap,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useTimeTheme } from "@/contexts/TimeThemeContext";
import { loadSignupDraft, clearSignupDraft } from "@/const";

const LOGO_URL =
  "https://d2xsxph8kpxj0f.cloudfront.net/310519663371093544/kc2fNgVHt3C36CX4a6MXzp/WealthCare-Logoofficial_e83533c9.png";

// ── Option data ────────────────────────────────────────────────────────────────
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

// ── Slide animation ────────────────────────────────────────────────────────────
const slide = {
  enter: (d: number) => ({ x: d > 0 ? "100%" : "-100%", opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit:  (d: number) => ({ x: d > 0 ? "-100%" : "100%", opacity: 0 }),
};
const SPRING = { type: "spring" as const, stiffness: 340, damping: 34 };

export default function OnboardingSetup() {
  const theme = useTimeTheme();
  const [, setLocation] = useLocation();
  const [step, setStep] = useState(0);
  const [dir,  setDir]  = useState(1);

  const [primaryGoal,      setPrimaryGoal]      = useState("");
  const [biggestChallenge, setBiggestChallenge] = useState("");
  const [reminderTime,     setReminderTime]     = useState("20:00");
  const [wantsBank,        setWantsBank]        = useState<boolean | null>(null);
  const [wantsFitness,     setWantsFitness]     = useState<boolean | null>(null);

  const updateProfile = trpc.profile.updateProfile.useMutation();
  const utils = trpc.useUtils();

  // On mount: load any signup draft saved before OAuth redirect and pre-fill answers
  useEffect(() => {
    const draft = loadSignupDraft();
    if (!draft) return;
    if (draft.primaryGoal)   setPrimaryGoal(draft.primaryGoal);
    if (draft.wantsBank !== undefined)   setWantsBank(draft.wantsBank);
    if (draft.wantsFitness !== undefined) setWantsFitness(draft.wantsFitness);
    // Clear draft so it doesn't re-apply on future visits
    clearSignupDraft();
    // Also immediately persist the display name, phone, birthday, and income range from the signup form
    if (draft.displayName || draft.phone || draft.birthday || draft.incomeRange) {
      updateProfile.mutate({
        displayName: draft.displayName || undefined,
        phone: draft.phone || undefined,
        birthday: draft.birthday || undefined,
        incomeRange: draft.incomeRange || undefined,
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isDark   = theme.isDark;
  const accent   = theme.accent;
  const tp       = theme.textPrimary;
  const ts       = theme.textSecondary;
  const cardBg   = isDark ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.82)";
  const cardBdr  = isDark ? "rgba(255,255,255,0.12)" : "rgba(100,160,220,0.22)";
  const selBg    = isDark ? `${accent}22` : `${accent}14`;
  const selBdr   = `${accent}55`;

  const TOTAL = 5;

  function goNext() { setDir(1);  setStep(s => s + 1); }
  function goBack() { setDir(-1); setStep(s => s - 1); }

  async function finish() {
    await updateProfile.mutateAsync({
      primaryGoal:      primaryGoal      || undefined,
      biggestChallenge: biggestChallenge || undefined,
      reminderTime,
      wantsBank:        wantsBank        ?? false,
      wantsFitness:     wantsFitness     ?? false,
      onboardingCompleted: true,
    });
    // Invalidate profile so Dashboard greeting picks up new data immediately
    await utils.profile.getProfile.invalidate();
    // Route to bank connect if they want it, otherwise dashboard
    setLocation(wantsBank ? "/bank-connect" : "/dashboard");
  }

  async function skip() {
    await updateProfile.mutateAsync({ onboardingCompleted: true });
    setLocation("/dashboard");
  }

  const canAdvance = [
    primaryGoal !== "",
    biggestChallenge !== "",
    true, // reminder has a default
    wantsBank !== null,
    wantsFitness !== null,
  ];

  // ── Shared style helpers ───────────────────────────────────────────────────
  const sectionIcon = (color: string, Icon: React.FC<{ size: number; color: string }>) => (
    <div
      className="w-14 h-14 rounded-3xl flex items-center justify-center mb-4"
      style={{ background: `${color}20`, border: `1.5px solid ${color}40` }}
    >
      <Icon size={26} color={color} />
    </div>
  );

  const heading = (text: string) => (
    <h2 style={{
      fontFamily: "'Plus Jakarta Sans', sans-serif",
      fontSize: 24, fontWeight: 800, color: tp, lineHeight: 1.2,
    }}>{text}</h2>
  );

  const subtext = (text: string) => (
    <p style={{
      fontFamily: "'DM Sans', sans-serif",
      fontSize: 14, color: ts, marginTop: 8, lineHeight: 1.55,
    }}>{text}</p>
  );

  const checkBadge = () => (
    <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
      style={{ background: accent }}>
      <Check size={11} color="#fff" />
    </div>
  );

  const optionCard = (
    selected: boolean,
    onClick: () => void,
    children: React.ReactNode,
    extraClass = "",
  ) => (
    <button
      onClick={onClick}
      className={`transition-all text-left ${extraClass}`}
      style={{
        background:   selected ? selBg  : cardBg,
        border:       `1.5px solid ${selected ? selBdr : cardBdr}`,
        backdropFilter: "blur(10px)",
        borderRadius: 16,
        padding: "14px 16px",
      }}
    >
      {children}
    </button>
  );

  // ── Steps ──────────────────────────────────────────────────────────────────
  const steps = [
    /* 0 — Primary Goal */
    <div key="goal" className="flex flex-col gap-4">
      <div className="mb-1">
        {sectionIcon(accent, Target)}
        {heading("What's your primary goal?")}
        {subtext("We'll personalize your dashboard and insights around what matters most to you.")}
      </div>
      <div className="flex flex-col gap-2.5">
        {PRIMARY_GOALS.map(g => optionCard(
          primaryGoal === g.value,
          () => setPrimaryGoal(g.value),
          <div className="flex items-center gap-3">
            <span style={{ fontSize: 22 }}>{g.icon}</span>
            <div className="flex-1">
              <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 13.5, fontWeight: 700, color: tp }}>{g.value}</p>
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11.5, color: ts, marginTop: 1 }}>{g.desc}</p>
            </div>
            {primaryGoal === g.value && checkBadge()}
          </div>,
        ))}
      </div>
    </div>,

    /* 1 — Biggest Challenge */
    <div key="challenge" className="flex flex-col gap-4">
      <div className="mb-1">
        {sectionIcon(accent, Zap)}
        {heading("What's your biggest challenge?")}
        {subtext("Knowing your challenge helps us send smarter nudges and suggestions.")}
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {BIGGEST_CHALLENGES.map(c => optionCard(
          biggestChallenge === c.value,
          () => setBiggestChallenge(c.value),
          <div className="flex flex-col items-center gap-2 py-1">
            <span style={{ fontSize: 28 }}>{c.icon}</span>
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12.5, fontWeight: 600, color: tp, textAlign: "center" }}>{c.value}</p>
            {biggestChallenge === c.value && checkBadge()}
          </div>,
          "flex flex-col items-center",
        ))}
      </div>
    </div>,

    /* 2 — Reminder Time */
    <div key="reminder" className="flex flex-col gap-4">
      <div className="mb-1">
        {sectionIcon(accent, Bell)}
        {heading("When should we check in?")}
        {subtext("We'll send your daily wellness reminder at this time. You can change it anytime.")}
      </div>
      <div className="flex flex-col gap-2.5">
        {REMINDER_TIMES.map(t => optionCard(
          reminderTime === t.value,
          () => setReminderTime(t.value),
          <div className="flex items-center justify-between">
            <div>
              <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 15, fontWeight: 700, color: tp }}>{t.label}</p>
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts, marginTop: 1 }}>{t.desc}</p>
            </div>
            {reminderTime === t.value && checkBadge()}
          </div>,
        ))}
      </div>
    </div>,

    /* 3 — Bank Account */
    <div key="bank" className="flex flex-col gap-4">
      <div className="mb-1">
        {sectionIcon("#10B981", CreditCard)}
        {heading("Connect your bank account?")}
        {subtext("Securely link accounts via Plaid to track spending, savings, and net worth in real time. Read-only — we never touch your money.")}
      </div>
      <div className="flex flex-col gap-3 mt-1">
        {[
          { val: true,  title: "Yes, connect my bank",  desc: "Unlock financial insights and spending analysis", icon: "✅" },
          { val: false, title: "Not right now",          desc: "You can always connect later in Settings",        icon: "⏭️" },
        ].map(opt => optionCard(
          wantsBank === opt.val,
          () => setWantsBank(opt.val),
          <div className="flex items-center gap-4">
            <span style={{ fontSize: 24 }}>{opt.icon}</span>
            <div className="flex-1">
              <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, fontWeight: 700, color: tp }}>{opt.title}</p>
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts, marginTop: 2 }}>{opt.desc}</p>
            </div>
            {wantsBank === opt.val && checkBadge()}
          </div>,
        ))}
      </div>
      <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: ts, textAlign: "center", opacity: 0.55 }}>
        🔒 256-bit encryption · Read-only · Powered by Plaid
      </p>
    </div>,

    /* 4 — Fitness Device */
    <div key="fitness" className="flex flex-col gap-4">
      <div className="mb-1">
        {sectionIcon("#3B82F6", Activity)}
        {heading("Connect a fitness device?")}
        {subtext("Sync your Fitbit or Oura Ring to auto-track steps, sleep, heart rate, and readiness — no manual logging needed.")}
      </div>
      <div className="flex flex-col gap-3 mt-1">
        {[
          { val: true,  title: "Yes, sync my device",  desc: "Auto-track physical wellness metrics daily",   icon: "⌚" },
          { val: false, title: "Not right now",          desc: "You can connect a device anytime in Devices", icon: "⏭️" },
        ].map(opt => optionCard(
          wantsFitness === opt.val,
          () => setWantsFitness(opt.val),
          <div className="flex items-center gap-4">
            <span style={{ fontSize: 24 }}>{opt.icon}</span>
            <div className="flex-1">
              <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, fontWeight: 700, color: tp }}>{opt.title}</p>
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts, marginTop: 2 }}>{opt.desc}</p>
            </div>
            {wantsFitness === opt.val && checkBadge()}
          </div>,
        ))}
      </div>
      <div
        className="rounded-2xl p-4 mt-1"
        style={{ background: `${accent}12`, border: `1px solid ${accent}25` }}
      >
        <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12.5, color: ts, lineHeight: 1.55 }}>
          <strong style={{ color: tp }}>Supported:</strong> Fitbit Sense, Versa, Charge · Oura Ring Gen 3 & 4
        </p>
      </div>
    </div>,
  ];

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        background: isDark
          ? "linear-gradient(160deg, #0D1117 0%, #1A1F2E 50%, #0D1117 100%)"
          : "linear-gradient(160deg, #EEF4FF 0%, #F8FAFF 50%, #E8F0FF 100%)",
      }}
    >
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-6 pt-14 pb-4">
        <button
          onClick={step > 0 ? goBack : undefined}
          className="w-9 h-9 rounded-full flex items-center justify-center"
          style={{
            background: step > 0 ? cardBg : "transparent",
            border: step > 0 ? `1px solid ${cardBdr}` : "none",
            opacity: step > 0 ? 1 : 0,
            pointerEvents: step > 0 ? "auto" : "none",
          }}
        >
          <ArrowLeft size={16} color={ts} />
        </button>

        <img src={LOGO_URL} alt="WealthCare 360" className="h-7 object-contain" />

        <button
          onClick={skip}
          style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, fontWeight: 600, color: ts }}
        >
          Skip
        </button>
      </div>

      {/* ── Progress dots ───────────────────────────────────────────────────── */}
      <div className="flex items-center justify-center gap-2 pb-5">
        {Array.from({ length: TOTAL }).map((_, i) => (
          <div
            key={i}
            className="rounded-full transition-all duration-300"
            style={{
              width: i === step ? 20 : 6,
              height: 6,
              background: i === step
                ? accent
                : isDark ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.14)",
            }}
          />
        ))}
      </div>

      {/* ── Scrollable step content ─────────────────────────────────────────── */}
      <div className="flex-1 overflow-hidden relative px-6">
        <AnimatePresence custom={dir} mode="wait">
          <motion.div
            key={step}
            custom={dir}
            variants={slide}
            initial="enter"
            animate="center"
            exit="exit"
            transition={SPRING}
            className="w-full overflow-y-auto pb-6"
            style={{ maxHeight: "calc(100vh - 260px)" }}
          >
            {steps[step]}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ── CTA button ──────────────────────────────────────────────────────── */}
      <div className="px-6 pb-12 pt-4">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={step === TOTAL - 1 ? finish : goNext}
          disabled={!canAdvance[step] || updateProfile.isPending}
          className="w-full py-4 rounded-2xl flex items-center justify-center gap-2"
          style={{
            background: canAdvance[step]
              ? `linear-gradient(135deg, ${accent} 0%, ${accent}CC 100%)`
              : isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.07)",
            color: canAdvance[step] ? "#fff" : ts,
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontSize: 15,
            fontWeight: 700,
            boxShadow: canAdvance[step] ? `0 8px 24px ${accent}40` : "none",
            transition: "all 0.2s ease",
          }}
        >
          {updateProfile.isPending ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : step === TOTAL - 1 ? (
            <><Check size={17} /> Let's Begin</>
          ) : (
            <>Continue <ChevronRight size={17} /></>
          )}
        </motion.button>

        <p
          className="text-center mt-3"
          style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11.5, color: ts, opacity: 0.45 }}
        >
          Step {step + 1} of {TOTAL}
        </p>
      </div>
    </div>
  );
}
