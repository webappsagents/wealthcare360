/**
 * WealthCare 360 — Home / Splash Screen
 * Design: Obsidian Premium
 *
 * 8 Orbital Rings — each ring symbolizes one of the 8 wellness dimensions.
 * Interactive legend: tap any dimension to open an explanatory modal.
 */
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { BiometricLoginButton } from "@/components/BiometricLoginButton";

const LOGO_URL =
  "https://d2xsxph8kpxj0f.cloudfront.net/310519663371093544/kc2fNgVHt3C36CX4a6MXzp/WealthCare-Logoofficial_e83533c9.png";

interface Dimension {
  name: string;
  color: string;
  rx: number;
  ry: number;
  tilt: number;
  duration: number;
  dir: number;
  pulseDelay: string;
  icon: string;
  tagline: string;
  description: string;
  features: string[];
}

const DIMENSIONS: Dimension[] = [
  {
    name: "Physical",
    color: "#3B82F6",
    rx: 68, ry: 22, tilt: 0, duration: 13, dir: 1, pulseDelay: "0s",
    icon: "🏃",
    tagline: "Move. Rest. Thrive.",
    description:
      "Your body is the foundation of everything. WealthCare 360 tracks your activity, sleep quality, nutrition habits, and vital metrics — giving you a clear picture of your physical health and actionable steps to improve it.",
    features: ["Activity & step tracking", "Sleep quality insights", "Nutrition logging", "Vital metrics dashboard"],
  },
  {
    name: "Financial",
    color: "#10B981",
    rx: 90, ry: 30, tilt: 25, duration: 18, dir: -1, pulseDelay: "0.6s",
    icon: "💰",
    tagline: "Grow. Protect. Prosper.",
    description:
      "Connect your bank accounts securely via Plaid and get a real-time view of your spending, savings, investments, and net worth. AI-powered insights help you spot opportunities and avoid financial blind spots.",
    features: ["Bank account linking (Plaid)", "Spending & budget analysis", "Investment portfolio view", "Net worth tracking"],
  },
  {
    name: "Emotional",
    color: "#F59E0B",
    rx: 112, ry: 38, tilt: -40, duration: 23, dir: 1, pulseDelay: "1.2s",
    icon: "🧠",
    tagline: "Feel. Process. Grow.",
    description:
      "Emotional wellness is the ability to understand, manage, and express your feelings in healthy ways. Daily mood check-ins, stress pattern analysis, and guided reflection exercises help you build emotional resilience.",
    features: ["Daily mood check-ins", "Stress pattern tracking", "Guided journaling prompts", "Emotional trend reports"],
  },
  {
    name: "Social",
    color: "#EC4899",
    rx: 134, ry: 46, tilt: 55, duration: 29, dir: -1, pulseDelay: "1.8s",
    icon: "🤝",
    tagline: "Connect. Belong. Contribute.",
    description:
      "Healthy relationships and a sense of community are core to a fulfilling life. Track your social interactions, set relationship goals, and get nudges to nurture the connections that matter most.",
    features: ["Relationship goal setting", "Social activity logging", "Community challenges", "Connection reminders"],
  },
  {
    name: "Intellectual",
    color: "#8B5CF6",
    rx: 156, ry: 53, tilt: -68, duration: 36, dir: 1, pulseDelay: "2.4s",
    icon: "📚",
    tagline: "Learn. Explore. Evolve.",
    description:
      "A curious, growing mind is a healthy one. WealthCare 360 helps you set learning goals, track books and courses, and build habits that keep your intellect sharp and your curiosity alive.",
    features: ["Learning goal tracker", "Book & course log", "Skill-building challenges", "Daily knowledge nudges"],
  },
  {
    name: "Occupational",
    color: "#F97316",
    rx: 178, ry: 60, tilt: 80, duration: 44, dir: -1, pulseDelay: "3.0s",
    icon: "💼",
    tagline: "Work. Lead. Fulfill.",
    description:
      "Your career is a major dimension of your wellbeing. Set professional goals, track work-life balance, monitor career milestones, and ensure your occupation aligns with your values and long-term vision.",
    features: ["Career goal tracking", "Work-life balance score", "Professional milestone log", "Values alignment check"],
  },
  {
    name: "Environmental",
    color: "#22C55E",
    rx: 200, ry: 67, tilt: -92, duration: 53, dir: 1, pulseDelay: "3.6s",
    icon: "🌿",
    tagline: "Inhabit. Sustain. Flourish.",
    description:
      "The spaces you inhabit — your home, workplace, and community — profoundly affect your wellbeing. Track your environmental habits, reduce your footprint, and create spaces that support your best self.",
    features: ["Home & workspace audit", "Sustainability habits", "Environmental impact score", "Space optimization tips"],
  },
  {
    name: "Spiritual",
    color: "#A78BFA",
    rx: 222, ry: 74, tilt: 108, duration: 63, dir: -1, pulseDelay: "4.2s",
    icon: "✨",
    tagline: "Seek. Reflect. Transcend.",
    description:
      "Spiritual wellness is about finding meaning, purpose, and inner peace — regardless of religious belief. Guided meditation, gratitude practices, and purpose-mapping tools help you connect to what matters most.",
    features: ["Guided meditation library", "Gratitude journaling", "Purpose & values mapping", "Mindfulness streaks"],
  },
];

export default function Home() {
  // The userAuth hooks provides authentication state
  // To implement login/logout functionality, simply call logout() or redirect to getLoginUrl()
  let { user, loading, error, isAuthenticated, logout } = useAuth();

  const [, setLocation] = useLocation();
  const [phase, setPhase] = useState<"loading" | "logo" | "ready">("loading");
  const [activeDimension, setActiveDimension] = useState<Dimension | null>(null);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase("logo"), 400);
    const t2 = setTimeout(() => setPhase("ready"), 2400);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  return (
    <div
      className="min-h-screen flex items-center justify-center"
      style={{ background: "#05071A" }}
    >
      {/* Page ambient glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(91,95,239,0.16) 0%, rgba(91,95,239,0.05) 45%, transparent 70%)",
        }}
      />

      {/* Phone frame */}
      <div className="phone-frame relative z-10" style={{ background: "#05071A" }}>
        <div
          className="screen flex flex-col items-center justify-center relative overflow-hidden"
          style={{ minHeight: 844 }}
        >
          {/* 8-Ring Orbital System */}
          <OrbitalSystem cx={195} cy={400} />

          {/* Logo + tagline */}
          <div
            className="relative z-10 flex flex-col items-center gap-4"
            style={{
              opacity: phase === "loading" ? 0 : 1,
              transform: phase === "loading" ? "scale(0.88) translateY(10px)" : "scale(1) translateY(0)",
              transition: "opacity 1s cubic-bezier(0.16,1,0.3,1), transform 1s cubic-bezier(0.16,1,0.3,1)",
            }}
          >
            <img
              src={LOGO_URL}
              alt="WealthCare 360"
              style={{
                width: 200,
                objectFit: "contain",
                filter: "brightness(0) invert(1) drop-shadow(0 2px 16px rgba(91,95,239,0.6))",
              } as React.CSSProperties}
            />
            <p
              className="text-white/40 text-xs tracking-widest uppercase"
              style={{ fontFamily: "'DM Sans', sans-serif", letterSpacing: "0.22em" }}
            >
              Life Management Platform
            </p>
          </div>

          {/* Interactive dimension legend */}
          <div
            className="relative z-10 mt-7 px-8"
            style={{
              opacity: phase === "loading" ? 0 : 1,
              transition: "opacity 1.2s ease 0.5s",
              width: "100%",
            }}
          >
            {/* Hint label */}
            <p
              className="text-center text-white/25 mb-3"
              style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, letterSpacing: "0.06em" }}
            >
              TAP A DIMENSION TO LEARN MORE
            </p>

            {/* Legend grid — 4 per row */}
            <div className="grid grid-cols-4 gap-2">
              {DIMENSIONS.map((d) => (
                <button
                  key={d.name}
                  onClick={() => setActiveDimension(d)}
                  className="flex flex-col items-center gap-1.5 py-2.5 px-1 rounded-xl transition-all duration-200 active:scale-95"
                  style={{
                    background: "rgba(255,255,255,0.04)",
                    border: `1px solid rgba(255,255,255,0.06)`,
                    cursor: "pointer",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.background = `${d.color}18`;
                    (e.currentTarget as HTMLButtonElement).style.borderColor = `${d.color}50`;
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.04)";
                    (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(255,255,255,0.06)";
                  }}
                >
                  <div
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: d.color,
                      boxShadow: `0 0 8px ${d.color}`,
                      flexShrink: 0,
                    }}
                  />
                  <span
                    className="text-white/55 text-center leading-tight"
                    style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 9.5 }}
                  >
                    {d.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Loading spinner */}
          <div
            className="relative z-10 mt-6"
            style={{
              opacity: phase === "logo" ? 1 : 0,
              transition: "opacity 0.4s ease",
            }}
          >
            <div
              style={{
                width: 26,
                height: 26,
                borderRadius: "50%",
                border: "2px solid rgba(91,95,239,0.2)",
                borderTopColor: "#818CF8",
                animation: "wc-spin 0.9s linear infinite",
              }}
            />
          </div>

          {/* CTA buttons */}
          <div
            className="absolute bottom-10 left-0 right-0 px-8 flex flex-col gap-3 z-10"
            style={{
              opacity: phase === "ready" ? 1 : 0,
              transform: phase === "ready" ? "translateY(0)" : "translateY(24px)",
              transition: "opacity 0.7s cubic-bezier(0.16,1,0.3,1) 0.1s, transform 0.7s cubic-bezier(0.16,1,0.3,1) 0.1s",
            }}
          >
            <button
              className="btn-glow w-full py-4 text-base font-bold rounded-2xl"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              onClick={() => setLocation("/onboarding")}
            >
              Get Started
            </button>
            <button
              className="w-full py-3 text-sm font-semibold text-white/45 hover:text-white/75 transition-colors"
              style={{ fontFamily: "'DM Sans', sans-serif" }}
              onClick={() => setLocation("/signin")}
            >
              I already have an account
            </button>

            {/* Biometric quick-access — only shows when device has enrolled biometrics and user opted in */}
            <BiometricLoginButton
              onSuccess={() => setLocation("/dashboard")}
              variant="icon"
              className="mx-auto"
            />
          </div>

          {/* Dimension Modal — rendered inside the phone frame */}
          <AnimatePresence>
            {activeDimension && (
              <DimensionModal
                dimension={activeDimension}
                onClose={() => setActiveDimension(null)}
                onGetStarted={() => setLocation("/onboarding")}
              />
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Keyframes */}
      <style>{`
        @keyframes wc-spin {
          to { transform: rotate(360deg); }
        }
        @keyframes wc-orbit-cw {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
        @keyframes wc-orbit-ccw {
          from { transform: rotate(0deg); }
          to   { transform: rotate(-360deg); }
        }
        @keyframes wc-pulse-stroke {
          0%, 100% { stroke-opacity: 0.3; }
          50%       { stroke-opacity: 0.9; }
        }
        @keyframes wc-particle-pulse {
          0%, 100% { opacity: 0.7; }
          50%       { opacity: 1;  }
        }
        @keyframes wc-halo-breathe {
          0%, 100% { opacity: 0.07; }
          50%       { opacity: 0.2;  }
        }
        @keyframes wc-core-breathe {
          0%, 100% { opacity: 0.5;  transform: scale(1);    }
          50%       { opacity: 1;   transform: scale(1.12); }
        }
      `}</style>
    </div>
  );
}

/* ─── Dimension Explanation Modal ───────────────────────────────────── */
function DimensionModal({
  dimension: d,
  onClose,
  onGetStarted,
}: {
  dimension: Dimension;
  onClose: () => void;
  onGetStarted: () => void;
}) {
  return (
    <>
      {/* Backdrop */}
      <motion.div
        className="absolute inset-0 z-20"
        style={{ background: "rgba(5,7,26,0.82)", backdropFilter: "blur(8px)" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        onClick={onClose}
      />

      {/* Modal card — slides up from bottom */}
      <motion.div
        className="absolute bottom-0 left-0 right-0 z-30 rounded-t-3xl overflow-hidden"
        style={{
          background: "linear-gradient(160deg, #0D1130 0%, #080C22 100%)",
          border: `1px solid ${d.color}30`,
          borderBottom: "none",
          boxShadow: `0 -20px 60px ${d.color}20, 0 -4px 20px rgba(0,0,0,0.5)`,
        }}
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 320, damping: 32 }}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full" style={{ background: "rgba(255,255,255,0.15)" }} />
        </div>

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-5 w-8 h-8 rounded-full flex items-center justify-center transition-colors"
          style={{ background: "rgba(255,255,255,0.08)" }}
        >
          <X size={15} className="text-white/60" />
        </button>

        <div className="px-7 pt-3 pb-8">
          {/* Icon + color ring */}
          <div className="flex items-center gap-4 mb-5">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl flex-shrink-0"
              style={{
                background: `${d.color}18`,
                border: `1.5px solid ${d.color}45`,
                boxShadow: `0 0 24px ${d.color}25`,
              }}
            >
              {d.icon}
            </div>
            <div>
              {/* Dimension color dot + name */}
              <div className="flex items-center gap-2 mb-0.5">
                <div
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: "50%",
                    background: d.color,
                    boxShadow: `0 0 6px ${d.color}`,
                  }}
                />
                <span
                  className="text-white/50 text-xs uppercase tracking-widest"
                  style={{ fontFamily: "'DM Sans', sans-serif", letterSpacing: "0.14em" }}
                >
                  {d.name} Wellness
                </span>
              </div>
              <h2
                className="text-white text-xl font-bold leading-tight"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                {d.tagline}
              </h2>
            </div>
          </div>

          {/* Description */}
          <p
            className="text-white/60 text-sm leading-relaxed mb-5"
            style={{ fontFamily: "'DM Sans', sans-serif" }}
          >
            {d.description}
          </p>

          {/* Feature list */}
          <div className="flex flex-col gap-2 mb-7">
            {d.features.map((f) => (
              <div key={f} className="flex items-center gap-3">
                <div
                  className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: `${d.color}22`, border: `1px solid ${d.color}50` }}
                >
                  <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
                    <path d="M1.5 4.5L3.5 6.5L7.5 2.5" stroke={d.color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <span
                  className="text-white/65 text-sm"
                  style={{ fontFamily: "'DM Sans', sans-serif" }}
                >
                  {f}
                </span>
              </div>
            ))}
          </div>

          {/* CTA */}
          <button
            className="w-full py-4 rounded-2xl text-sm font-bold transition-all active:scale-98"
            style={{
              background: `linear-gradient(135deg, ${d.color} 0%, ${d.color}CC 100%)`,
              color: "#fff",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              boxShadow: `0 8px 24px ${d.color}40`,
            }}
            onClick={onGetStarted}
          >
            Start My {d.name} Journey →
          </button>

          {/* Dismiss link */}
          <button
            onClick={onClose}
            className="w-full mt-3 py-2 text-sm text-white/35 hover:text-white/55 transition-colors"
            style={{ fontFamily: "'DM Sans', sans-serif" }}
          >
            Explore other dimensions
          </button>
        </div>
      </motion.div>
    </>
  );
}

/* ─── 8-Ring Orbital System ─────────────────────────────────────────── */
function OrbitalSystem({ cx, cy }: { cx: number; cy: number }) {
  return (
    <svg
      viewBox="0 0 390 844"
      xmlns="http://www.w3.org/2000/svg"
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ overflow: "visible" }}
    >
      <defs>
        {DIMENSIONS.map((d) => (
          <filter key={`f-${d.name}`} id={`glow-${d.name}`} x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
            <feFlood floodColor={d.color} floodOpacity="0.85" result="color" />
            <feComposite in="color" in2="blur" operator="in" result="colorBlur" />
            <feMerge>
              <feMergeNode in="colorBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        ))}
        <filter id="ring-blur" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="core-glow" x="-150%" y="-150%" width="400%" height="400%">
          <feGaussianBlur stdDeviation="12" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        {DIMENSIONS.map((d) => (
          <linearGradient
            key={`lg-${d.name}`}
            id={`grad-${d.name}`}
            gradientUnits="userSpaceOnUse"
            x1={cx - d.rx} y1={cy}
            x2={cx + d.rx} y2={cy}
          >
            <stop offset="0%"   stopColor={d.color} stopOpacity="0.03" />
            <stop offset="25%"  stopColor={d.color} stopOpacity="0.45" />
            <stop offset="55%"  stopColor={d.color} stopOpacity="1"    />
            <stop offset="80%"  stopColor={d.color} stopOpacity="0.4"  />
            <stop offset="100%" stopColor={d.color} stopOpacity="0.05" />
          </linearGradient>
        ))}
      </defs>

      {/* Ambient halo */}
      <circle
        cx={cx} cy={cy} r={240}
        fill="none"
        stroke="rgba(91,95,239,0.04)"
        strokeWidth="100"
        style={{ animation: "wc-halo-breathe 7s ease-in-out infinite" }}
      />

      {/* 8 rings */}
      {DIMENSIONS.map((d, i) => {
        const animName = d.dir === 1 ? "wc-orbit-cw" : "wc-orbit-ccw";
        const circumference = Math.PI * (d.rx + d.ry);
        const dashLen = Math.round(circumference * 0.68);
        const gapLen  = Math.round(circumference * 0.32);
        return (
          <g
            key={d.name}
            style={{
              transformOrigin: `${cx}px ${cy}px`,
              animation: `${animName} ${d.duration}s linear infinite`,
            }}
          >
            <ellipse
              cx={cx} cy={cy}
              rx={d.rx} ry={d.ry}
              fill="none"
              stroke={`url(#grad-${d.name})`}
              strokeWidth="1.6"
              strokeDasharray={`${dashLen} ${gapLen}`}
              transform={`rotate(${d.tilt}, ${cx}, ${cy})`}
              style={{
                filter: "url(#ring-blur)",
                animation: `wc-pulse-stroke ${3.2 + i * 0.35}s ease-in-out infinite ${d.pulseDelay}`,
              }}
            />
            <circle
              cx={cx + d.rx} cy={cy}
              r={4}
              fill={d.color}
              transform={`rotate(${d.tilt}, ${cx}, ${cy})`}
              style={{
                filter: `url(#glow-${d.name})`,
                animation: `wc-particle-pulse ${2.8 + i * 0.25}s ease-in-out infinite ${d.pulseDelay}`,
              }}
            />
            <circle
              cx={cx - d.rx * 0.9} cy={cy - d.ry * 0.2}
              r={1.8}
              fill={d.color}
              opacity={0.3}
              transform={`rotate(${d.tilt}, ${cx}, ${cy})`}
            />
          </g>
        );
      })}

      {/* Core orb */}
      <circle cx={cx} cy={cy} r={38} fill="none" stroke="rgba(91,95,239,0.15)" strokeWidth="1"
        style={{ animation: "wc-halo-breathe 5s ease-in-out infinite" }}
      />
      <circle cx={cx} cy={cy} r={30} fill="rgba(91,95,239,0.07)"
        style={{ animation: "wc-halo-breathe 4s ease-in-out infinite" }}
      />
      <circle cx={cx} cy={cy} r={20} fill="rgba(91,95,239,0.14)"
        style={{ animation: "wc-halo-breathe 4s ease-in-out infinite 0.7s" }}
      />
      <circle cx={cx} cy={cy} r={12} fill="rgba(129,140,248,0.45)"
        style={{ filter: "url(#core-glow)", animation: "wc-core-breathe 4s ease-in-out infinite 1.2s" }}
      />
      <circle cx={cx} cy={cy} r={5} fill="#818CF8" opacity={0.95}
        style={{ filter: "url(#core-glow)" }}
      />
    </svg>
  );
}
