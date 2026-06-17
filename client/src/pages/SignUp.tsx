/**
 * WealthCare 360 — Sign Up Flow
 * Design: Obsidian Premium — Apple-quality multi-step signup
 * Step 1: Name + Email, Step 2: Password, Step 3: Profile setup, Step 4: Bank connect
 */
import { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, ChevronLeft, Check, Shield, Zap, Heart } from "lucide-react";
import { saveSignupDraft } from "@/const";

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
  const [incomeRange, setIncomeRange] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "",
    password: "", confirm: "",
    dob: "", phone: "",
  });

  const goNext = async () => {
    setSubmitError(null);
    if (step === 1) {
      // Step 1 — validate email
      if (!form.email.trim()) {
        setSubmitError("Please enter your email address.");
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        setSubmitError("Please enter a valid email address.");
        return;
      }
      setDirection(1);
      setStep((s) => (s + 1) as Step);
      return;
    }
    if (step === 2) {
      // Step 2 — validate password
      if (!form.password) {
        setSubmitError("Please choose a password.");
        return;
      }
      if (form.password.length < 8) {
        setSubmitError("Password must be at least 8 characters.");
        return;
      }
      if (form.confirm && form.password !== form.confirm) {
        setSubmitError("Passwords do not match.");
        return;
      }
      setDirection(1);
      setStep((s) => (s + 1) as Step);
      return;
    }
    if (step < 4) {
      setDirection(1);
      setStep((s) => (s + 1) as Step);
      return;
    }
    // Final step — call native register endpoint
    setSubmitting(true);
    setSubmitError(null);
    try {
      const name = [form.firstName, form.lastName].filter(Boolean).join(" ").trim();
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: form.email.trim().toLowerCase(),
          password: form.password,
          name: name || undefined,
          phone: form.phone || undefined,
          birthday: form.dob || undefined,
          incomeRange: incomeRange || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "Registration failed. Please try again.");
        return;
      }
      // Save draft for onboarding wizard to pick up
      saveSignupDraft({
        displayName: name || undefined,
        phone: form.phone || undefined,
        birthday: form.dob || undefined,
        primaryGoal: selectedGoals[0] || undefined,
        wantsBank: !!selectedBank,
        wantsFitness: selectedGoals.includes("health"),
        incomeRange: incomeRange || undefined,
      });
      window.location.href = "/onboarding-setup";
    } catch {
      setSubmitError("Network error. Please check your connection.");
    } finally {
      setSubmitting(false);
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
                {step === 3 && <StepProfile form={form} setForm={setForm} selectedGoals={selectedGoals} toggleGoal={toggleGoal} incomeRange={incomeRange} setIncomeRange={setIncomeRange} />}
                {step === 4 && <StepBank selectedBank={selectedBank} setSelectedBank={setSelectedBank} />}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* CTA */}
          <div className="px-8 pb-10 pt-4 flex-shrink-0">
            {submitError && (
              <div className="px-4 py-3 rounded-xl text-sm text-red-300 text-center mb-1" style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.2)" }}>
                {submitError}
              </div>
            )}
            <motion.button
              className="w-full py-4 rounded-2xl font-bold text-base text-white"
              style={{
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                background: submitting ? "rgba(91,95,239,0.5)" : "linear-gradient(135deg, #5B5FEF, #818CF8)",
                boxShadow: "0 8px 32px rgba(91,95,239,0.4)",
                fontSize: 16,
              }}
              onClick={goNext}
              whileTap={{ scale: 0.97 }}
              disabled={submitting}
            >
              {submitting ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  Creating account...
                </div>
              ) : step === 4 ? "Launch My Dashboard" : "Continue"}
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
        <SocialButton
          icon="G"
          label="Google"
          onClick={() => { window.location.href = "/api/auth/google?returnTo=/onboarding-setup"; }}
        />
        <SocialButton
          icon="A"
          label="Apple"
          onClick={() => { window.location.href = "/api/auth/apple?returnTo=/onboarding-setup"; }}
        />
      </div>

      <p className="text-white/25 text-xs text-center leading-relaxed mt-2" style={{ fontFamily: "'DM Sans', sans-serif" }}>
        By continuing, you agree to our{" "}
        <span className="text-indigo-400">Terms of Service</span> and{" "}
        <span className="text-indigo-400">Privacy Policy</span>
      </p>
    </div>
  );
}

function SocialButton({ icon, label, onClick }: { icon: string; label: string; onClick?: () => void }) {
  const isGoogle = icon === "G";
  return (
    <button
      onClick={onClick}
      className="flex items-center justify-center gap-2 py-3 rounded-2xl font-semibold text-white/70 text-sm hover:text-white transition-colors"
      style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)", fontFamily: "'DM Sans', sans-serif" }}
    >
      {isGoogle ? (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
        </svg>
      ) : (
        <svg width="13" height="15" viewBox="0 0 814 1000" fill="white">
          <path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76 0-103.7 40.8-165.9 40.8s-105-57.8-155.5-127.4C46 376.7 0 246.2 0 121.4c0-73.4 25.5-141.4 71.8-189.4C117.2 85.6 173.6 58.4 234 58.4c65.4 0 117.9 43.4 158.4 43.4 39 0 100.3-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z"/>
        </svg>
      )}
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
function StepProfile({ form, setForm, selectedGoals, toggleGoal, incomeRange, setIncomeRange }: any) {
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
        <select
          className="input-dark"
          style={{ appearance: "none" }}
          value={incomeRange}
          onChange={(e) => setIncomeRange(e.target.value)}
        >
          <option value="" style={{ background: "#111827" }}>Select range</option>
          <option value="under_30000" style={{ background: "#111827" }}>Under $30,000</option>
          <option value="30000_60000" style={{ background: "#111827" }}>$30,000 – $60,000</option>
          <option value="60000_100000" style={{ background: "#111827" }}>$60,000 – $100,000</option>
          <option value="100000_200000" style={{ background: "#111827" }}>$100,000 – $200,000</option>
          <option value="200000_plus" style={{ background: "#111827" }}>$200,000+</option>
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
