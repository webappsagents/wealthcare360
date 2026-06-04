/**
 * WealthCare 360 — Sign Up Flow
 * Design: Obsidian Premium — Apple-quality multi-step signup
 * Step 1: Name + Email, Step 2: Password, Step 3: Profile setup, Step 4: Bank connect
 */
import { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, ChevronLeft, Check, Shield, Zap, Heart } from "lucide-react";
import { getLoginUrl, saveSignupDraft } from "@/const";

const LOGO_URL = "https://d2xsxph8kpxj0f.cloudfront.net/310519663371093544/kc2fNgVHt3C36CX4a6MXzp/WealthCare-Logoofficial_e83533c9.png";

type Step = 1 | 2 | 3 | 4;

const stepConfig = [
  { step: 1, label: "Account", title: "Create your account", subtitle: "Start your journey to complete life wellness" },
  { step: 2, label: "Security", title: "Secure your account", subtitle: "Choose a strong password to protect your data" },
  { step: 3, label: "Profile", title: "Tell us about you", subtitle: "Personalize your WealthCare 360 experience" },
  { step: 4, label: "Connect", title: "Connect your bank", subtitle: "Securely link accounts via Plaid to unlock financial insights" },
];

const GOALS = [
  { id: "save", label: "Save More Money", icon: "💰" },
  { id: "health", label: "Improve Health", icon: "💪" },
  { id: "stress", label: "Reduce Stress", icon: "🧘" },
  { id: "career", label: "Advance Career", icon: "🚀" },
  { id: "relationships", label: "Better Relationships", icon: "❤️" },
  { id: "mindfulness", label: "Daily Mindfulness", icon: "🌿" },
];

const BANKS = [
  { id: "chase", name: "Chase", color: "#003087" },
  { id: "bofa", name: "Bank of America", color: "#E31837" },
  { id: "wells", name: "Wells Fargo", color: "#D71E28" },
  { id: "citi", name: "Citibank", color: "#003B70" },
  { id: "usbank", name: "US Bank", color: "#0C2340" },
  { id: "other", name: "Other Bank", color: "#374151" },
];

const slideVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? "60%" : "-60%", opacity: 0 }),
  center: { x: 0, opacity: 1, transition: { type: "spring" as const, stiffness: 280, damping: 28 } },
  exit: (dir: number) => ({ x: dir < 0 ? "60%" : "-60%", opacity: 0, transition: { duration: 0.2 } }),
};

export default function SignUp() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<Step>(1);
  const [direction, setDirection] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);
  const [selectedBank, setSelectedBank] = useState<string | null>(null);

  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "",
    password: "", confirm: "",
    dob: "", phone: "",
  });

  const goNext = () => {
    if (step < 4) {
      setDirection(1);
      setStep((s) => (s + 1) as Step);
    } else {
      // Save the signup draft to sessionStorage so it survives the OAuth redirect
      saveSignupDraft({
        displayName: [form.firstName, form.lastName].filter(Boolean).join(" ").trim() || undefined,
        phone: form.phone || undefined,
        birthday: form.dob || undefined,
        primaryGoal: selectedGoals[0] || undefined,
        wantsBank: !!selectedBank,
        wantsFitness: selectedGoals.includes("health"),
      });
      // Redirect to real Manus OAuth — returnPath sends user to onboarding-setup after auth
      window.location.href = getLoginUrl("/onboarding-setup");
    }
  };

  const goBack = () => {
    if (step > 1) {
      setDirection(-1);
      setStep((s) => (s - 1) as Step);
    } else {
      setLocation("/onboarding");
    }
  };

  const toggleGoal = (id: string) => {
    setSelectedGoals((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    );
  };

  const passwordStrength = () => {
    const p = form.password;
    if (!p) return 0;
    let score = 0;
    if (p.length >= 8) score++;
    if (/[A-Z]/.test(p)) score++;
    if (/[0-9]/.test(p)) score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;
    return score;
  };

  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"][passwordStrength()];
  const strengthColor = ["", "#FF6B6B", "#F5A623", "#00C896", "#00C896"][passwordStrength()];

  const cfg = stepConfig[step - 1];

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "#050810" }}>
      <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 80% 50% at 50% 0%, rgba(91,95,239,0.12) 0%, transparent 60%)" }} />

      <div className="phone-frame relative z-10" style={{ background: "#0A0E1A" }}>
        <div className="screen flex flex-col" style={{ height: 844 }}>

          {/* Status bar */}
          <div className="flex items-center justify-between px-8 pt-14 pb-2 flex-shrink-0">
            <button onClick={goBack} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.06)" }}>
              <ChevronLeft size={18} color="white" />
            </button>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4].map((s) => (
                <div
                  key={s}
                  className="h-1 rounded-full transition-all duration-500"
                  style={{
                    width: s === step ? 24 : 8,
                    background: s <= step ? "#5B5FEF" : "rgba(255,255,255,0.15)",
                  }}
                />
              ))}
            </div>
            <div className="w-9" />
          </div>

          {/* Step header */}
          <div className="px-8 pt-4 pb-6 flex-shrink-0">
            <p className="section-label mb-2" style={{ color: "#5B5FEF" }}>Step {step} of 4 — {cfg.label}</p>
            <h1 className="text-white font-extrabold leading-tight mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 26, letterSpacing: "-0.03em" }}>
              {cfg.title}
            </h1>
            <p className="text-white/45 text-sm leading-relaxed" style={{ fontFamily: "'DM Sans', sans-serif" }}>
              {cfg.subtitle}
            </p>
          </div>

          {/* Step content */}
          <div className="flex-1 overflow-hidden relative">
            <AnimatePresence custom={direction} mode="popLayout">
              <motion.div
                key={step}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="absolute inset-0 overflow-y-auto px-8 pb-4"
                style={{ scrollbarWidth: "none" }}
              >
                {step === 1 && <StepAccount form={form} setForm={setForm} />}
                {step === 2 && (
                  <StepPassword
                    form={form} setForm={setForm}
                    showPassword={showPassword} setShowPassword={setShowPassword}
                    showConfirm={showConfirm} setShowConfirm={setShowConfirm}
                    strength={passwordStrength()} strengthLabel={strengthLabel} strengthColor={strengthColor}
                  />
                )}
                {step === 3 && <StepProfile form={form} setForm={setForm} selectedGoals={selectedGoals} toggleGoal={toggleGoal} />}
                {step === 4 && <StepBank selectedBank={selectedBank} setSelectedBank={setSelectedBank} />}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* CTA */}
          <div className="px-8 pb-10 pt-4 flex-shrink-0">
            <motion.button
              className="w-full py-4 rounded-2xl font-bold text-base text-white"
              style={{
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                background: "linear-gradient(135deg, #5B5FEF, #818CF8)",
                boxShadow: "0 8px 32px rgba(91,95,239,0.4)",
                fontSize: 16,
              }}
              onClick={goNext}
              whileTap={{ scale: 0.97 }}
            >
              {step === 4 ? "Launch My Dashboard" : "Continue"}
            </motion.button>
            {step === 1 && (
              <p className="text-center text-white/35 text-xs mt-4" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                Already have an account?{" "}
                <button className="text-indigo-400 font-semibold" onClick={() => setLocation("/signin")}>Sign In</button>
              </p>
            )}
            {step === 4 && (
              <button
                className="w-full text-center text-white/40 text-sm mt-3 py-2"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
                onClick={() => setLocation("/dashboard")}
              >
                Skip for now
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Step 1: Account ─────────────────────────────────────────────────── */
function StepAccount({ form, setForm }: any) {
  return (
    <div className="flex flex-col gap-4 pt-2">
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label className="text-white/50 text-xs font-semibold uppercase tracking-wider" style={{ fontFamily: "'DM Sans', sans-serif" }}>First Name</label>
          <input className="input-dark" placeholder="Alex" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-white/50 text-xs font-semibold uppercase tracking-wider" style={{ fontFamily: "'DM Sans', sans-serif" }}>Last Name</label>
          <input className="input-dark" placeholder="Morgan" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-white/50 text-xs font-semibold uppercase tracking-wider" style={{ fontFamily: "'DM Sans', sans-serif" }}>Email Address</label>
        <input className="input-dark" type="email" placeholder="alex@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-white/50 text-xs font-semibold uppercase tracking-wider" style={{ fontFamily: "'DM Sans', sans-serif" }}>Phone (optional)</label>
        <input className="input-dark" type="tel" placeholder="+1 (555) 000-0000" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
      </div>

      {/* Social sign up options */}
      <div className="flex items-center gap-3 my-2">
        <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.08)" }} />
        <span className="text-white/30 text-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>or continue with</span>
        <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.08)" }} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <SocialButton icon="G" label="Google" />
        <SocialButton icon="A" label="Apple" />
      </div>

      <p className="text-white/25 text-xs text-center leading-relaxed mt-2" style={{ fontFamily: "'DM Sans', sans-serif" }}>
        By continuing, you agree to our{" "}
        <span className="text-indigo-400">Terms of Service</span> and{" "}
        <span className="text-indigo-400">Privacy Policy</span>
      </p>
    </div>
  );
}

function SocialButton({ icon, label }: { icon: string; label: string }) {
  return (
    <button
      className="flex items-center justify-center gap-2 py-3 rounded-2xl font-semibold text-white/70 text-sm hover:text-white transition-colors"
      style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)", fontFamily: "'DM Sans', sans-serif" }}
    >
      <span className="font-bold text-base">{icon}</span>
      {label}
    </button>
  );
}

/* ── Step 2: Password ────────────────────────────────────────────────── */
function StepPassword({ form, setForm, showPassword, setShowPassword, showConfirm, setShowConfirm, strength, strengthLabel, strengthColor }: any) {
  return (
    <div className="flex flex-col gap-5 pt-2">
      <div className="flex flex-col gap-1.5">
        <label className="text-white/50 text-xs font-semibold uppercase tracking-wider" style={{ fontFamily: "'DM Sans', sans-serif" }}>Password</label>
        <div className="relative">
          <input
            className="input-dark pr-12"
            type={showPassword ? "text" : "password"}
            placeholder="Min. 8 characters"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <button
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        {/* Strength meter */}
        {form.password && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-2 mt-1">
            <div className="flex gap-1">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="flex-1 h-1 rounded-full transition-all duration-300"
                  style={{ background: i <= strength ? strengthColor : "rgba(255,255,255,0.1)" }}
                />
              ))}
            </div>
            <p className="text-xs font-semibold" style={{ color: strengthColor, fontFamily: "'DM Sans', sans-serif" }}>
              {strengthLabel} password
            </p>
          </motion.div>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-white/50 text-xs font-semibold uppercase tracking-wider" style={{ fontFamily: "'DM Sans', sans-serif" }}>Confirm Password</label>
        <div className="relative">
          <input
            className="input-dark pr-12"
            type={showConfirm ? "text" : "password"}
            placeholder="Repeat your password"
            value={form.confirm}
            onChange={(e) => setForm({ ...form, confirm: e.target.value })}
          />
          <button
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors"
            onClick={() => setShowConfirm(!showConfirm)}
          >
            {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
          {form.confirm && form.password === form.confirm && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2">
              <Check size={18} color="#00C896" />
            </div>
          )}
        </div>
      </div>

      {/* Security features */}
      <div className="flex flex-col gap-3 mt-2">
        <p className="section-label">Your data is protected by</p>
        {[
          { icon: Shield, label: "256-bit AES encryption", sub: "Military-grade data protection" },
          { icon: Zap, label: "Zero-knowledge architecture", sub: "We never see your passwords" },
          { icon: Heart, label: "GDPR & CCPA compliant", sub: "Your privacy is our priority" },
        ].map(({ icon: Icon, label, sub }) => (
          <div key={label} className="flex items-center gap-3 p-3 rounded-2xl" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(91,95,239,0.15)" }}>
              <Icon size={16} color="#818CF8" />
            </div>
            <div>
              <p className="text-white/80 text-sm font-semibold" style={{ fontFamily: "'DM Sans', sans-serif" }}>{label}</p>
              <p className="text-white/35 text-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>{sub}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Step 3: Profile ─────────────────────────────────────────────────── */
function StepProfile({ form, setForm, selectedGoals, toggleGoal }: any) {
  return (
    <div className="flex flex-col gap-5 pt-2">
      <div className="flex flex-col gap-1.5">
        <label className="text-white/50 text-xs font-semibold uppercase tracking-wider" style={{ fontFamily: "'DM Sans', sans-serif" }}>Date of Birth</label>
        <input className="input-dark" type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} />
      </div>

      <div className="flex flex-col gap-3">
        <label className="text-white/50 text-xs font-semibold uppercase tracking-wider" style={{ fontFamily: "'DM Sans', sans-serif" }}>
          What are your main goals? <span className="text-white/25 normal-case">(select all that apply)</span>
        </label>
        <div className="grid grid-cols-2 gap-2">
          {GOALS.map((goal) => {
            const selected = selectedGoals.includes(goal.id);
            return (
              <motion.button
                key={goal.id}
                onClick={() => toggleGoal(goal.id)}
                whileTap={{ scale: 0.95 }}
                className="flex items-center gap-2 p-3 rounded-2xl text-left transition-all"
                style={{
                  background: selected ? "rgba(91,95,239,0.2)" : "rgba(255,255,255,0.04)",
                  border: `1px solid ${selected ? "rgba(91,95,239,0.5)" : "rgba(255,255,255,0.06)"}`,
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                <span className="text-lg">{goal.icon}</span>
                <span className="text-xs font-semibold" style={{ color: selected ? "#818CF8" : "rgba(255,255,255,0.6)" }}>
                  {goal.label}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-white/50 text-xs font-semibold uppercase tracking-wider" style={{ fontFamily: "'DM Sans', sans-serif" }}>
          Annual Income Range <span className="text-white/25 normal-case">(optional)</span>
        </label>
        <select className="input-dark" style={{ appearance: "none" }}>
          <option value="" style={{ background: "#111827" }}>Select range</option>
          <option style={{ background: "#111827" }}>Under $30,000</option>
          <option style={{ background: "#111827" }}>$30,000 – $60,000</option>
          <option style={{ background: "#111827" }}>$60,000 – $100,000</option>
          <option style={{ background: "#111827" }}>$100,000 – $200,000</option>
          <option style={{ background: "#111827" }}>$200,000+</option>
        </select>
      </div>
    </div>
  );
}

/* ── Step 4: Bank Connect ────────────────────────────────────────────── */
function StepBank({ selectedBank, setSelectedBank }: any) {
  return (
    <div className="flex flex-col gap-5 pt-2">
      {/* Plaid badge */}
      <div className="flex items-center gap-3 p-4 rounded-2xl" style={{ background: "rgba(0,200,150,0.1)", border: "1px solid rgba(0,200,150,0.2)" }}>
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "rgba(0,200,150,0.2)" }}>
          <Shield size={18} color="#00C896" />
        </div>
        <div>
          <p className="text-white/90 text-sm font-bold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Secured by Plaid</p>
          <p className="text-white/40 text-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>Bank-level 256-bit encryption. We never store your login credentials.</p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <p className="section-label">Select your bank</p>
        <div className="grid grid-cols-2 gap-2">
          {BANKS.map((bank) => {
            const selected = selectedBank === bank.id;
            return (
              <motion.button
                key={bank.id}
                onClick={() => setSelectedBank(bank.id)}
                whileTap={{ scale: 0.95 }}
                className="flex items-center gap-3 p-3 rounded-2xl text-left"
                style={{
                  background: selected ? "rgba(91,95,239,0.2)" : "rgba(255,255,255,0.04)",
                  border: `1px solid ${selected ? "rgba(91,95,239,0.5)" : "rgba(255,255,255,0.06)"}`,
                }}
              >
                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: bank.color }}>
                  <span className="text-white text-xs font-bold">{bank.name[0]}</span>
                </div>
                <span className="text-xs font-semibold" style={{ color: selected ? "#818CF8" : "rgba(255,255,255,0.6)", fontFamily: "'DM Sans', sans-serif" }}>
                  {bank.name}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* What you unlock */}
      <div className="flex flex-col gap-2">
        <p className="section-label">What you unlock</p>
        {[
          "Real-time balance tracking",
          "Automatic transaction categorization",
          "Financial wellness score",
          "Personalized savings insights",
        ].map((item) => (
          <div key={item} className="flex items-center gap-3">
            <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "rgba(0,200,150,0.2)" }}>
              <Check size={11} color="#00C896" />
            </div>
            <span className="text-white/60 text-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>{item}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
