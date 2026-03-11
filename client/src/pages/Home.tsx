/**
 * WealthCare 360 — Home / Splash Screen
 * Design: Obsidian Premium
 *
 * 8 Orbital Rings — each ring symbolizes one of the 8 wellness dimensions:
 *   1. Physical       — Blue       #3B82F6
 *   2. Financial      — Emerald    #10B981
 *   3. Emotional      — Amber      #F59E0B
 *   4. Social         — Pink       #EC4899
 *   5. Intellectual   — Violet     #8B5CF6
 *   6. Occupational   — Orange     #F97316
 *   7. Environmental  — Green      #22C55E
 *   8. Spiritual      — Lavender   #A78BFA
 */
import { useEffect, useState } from "react";
import { useLocation } from "wouter";

const LOGO_URL =
  "https://d2xsxph8kpxj0f.cloudfront.net/310519663371093544/kc2fNgVHt3C36CX4a6MXzp/WealthCare-Logoofficial_e83533c9.png";

const DIMENSIONS = [
  { name: "Physical",       color: "#3B82F6", rx: 68,  ry: 22,  tilt: 0,    duration: 13, dir:  1, pulseDelay: "0s"   },
  { name: "Financial",      color: "#10B981", rx: 90,  ry: 30,  tilt: 25,   duration: 18, dir: -1, pulseDelay: "0.6s" },
  { name: "Emotional",      color: "#F59E0B", rx: 112, ry: 38,  tilt: -40,  duration: 23, dir:  1, pulseDelay: "1.2s" },
  { name: "Social",         color: "#EC4899", rx: 134, ry: 46,  tilt: 55,   duration: 29, dir: -1, pulseDelay: "1.8s" },
  { name: "Intellectual",   color: "#8B5CF6", rx: 156, ry: 53,  tilt: -68,  duration: 36, dir:  1, pulseDelay: "2.4s" },
  { name: "Occupational",   color: "#F97316", rx: 178, ry: 60,  tilt: 80,   duration: 44, dir: -1, pulseDelay: "3.0s" },
  { name: "Environmental",  color: "#22C55E", rx: 200, ry: 67,  tilt: -92,  duration: 53, dir:  1, pulseDelay: "3.6s" },
  { name: "Spiritual",      color: "#A78BFA", rx: 222, ry: 74,  tilt: 108,  duration: 63, dir: -1, pulseDelay: "4.2s" },
];

export default function Home() {
  const [, setLocation] = useLocation();
  const [phase, setPhase] = useState<"loading" | "logo" | "ready">("loading");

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
          {/* ── 8-Ring Orbital System ────────────────────────────────── */}
          <OrbitalSystem cx={195} cy={400} />

          {/* ── Logo + tagline ──────────────────────────────────────── */}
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

          {/* ── Dimension legend ────────────────────────────────────── */}
          <div
            className="relative z-10 mt-7 flex flex-wrap justify-center gap-x-3 gap-y-1.5 px-12"
            style={{
              opacity: phase === "loading" ? 0 : 0.7,
              transition: "opacity 1.2s ease 0.5s",
              maxWidth: 340,
            }}
          >
            {DIMENSIONS.map((d) => (
              <div key={d.name} className="flex items-center gap-1.5">
                <div
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background: d.color,
                    boxShadow: `0 0 6px ${d.color}`,
                    flexShrink: 0,
                  }}
                />
                <span
                  className="text-white/45"
                  style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 9.5, letterSpacing: "0.03em" }}
                >
                  {d.name}
                </span>
              </div>
            ))}
          </div>

          {/* ── Loading spinner ─────────────────────────────────────── */}
          <div
            className="relative z-10 mt-8"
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

          {/* ── CTA buttons ─────────────────────────────────────────── */}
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
          </div>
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
          0%, 100% { opacity: 0.7;  }
          50%       { opacity: 1;   }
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

/* ─── 8-Ring Orbital System Component ───────────────────────────────── */
function OrbitalSystem({ cx, cy }: { cx: number; cy: number }) {
  return (
    <svg
      viewBox="0 0 390 844"
      xmlns="http://www.w3.org/2000/svg"
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ overflow: "visible" }}
    >
      <defs>
        {/* Per-dimension glow filters */}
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

        {/* Ring soft blur */}
        <filter id="ring-blur" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Core glow */}
        <filter id="core-glow" x="-150%" y="-150%" width="400%" height="400%">
          <feGaussianBlur stdDeviation="12" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Per-dimension gradient strokes — arc-style fade */}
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

      {/* Outermost ambient halo */}
      <circle
        cx={cx} cy={cy} r={240}
        fill="none"
        stroke="rgba(91,95,239,0.04)"
        strokeWidth="100"
        style={{ animation: "wc-halo-breathe 7s ease-in-out infinite" }}
      />

      {/* ── 8 Orbital Rings ─────────────────────────────────────────── */}
      {DIMENSIONS.map((d, i) => {
        const animName = d.dir === 1 ? "wc-orbit-cw" : "wc-orbit-ccw";
        // Dash: ~70% of circumference visible, 30% gap
        const circumference = Math.PI * (d.rx + d.ry); // approx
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
            {/* The ring */}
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

            {/* Leading bright particle */}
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

            {/* Trailing dim particle */}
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

      {/* ── Core orb ─────────────────────────────────────────────────── */}
      {/* Outer halo ring */}
      <circle cx={cx} cy={cy} r={38}
        fill="none"
        stroke="rgba(91,95,239,0.15)"
        strokeWidth="1"
        style={{ animation: "wc-halo-breathe 5s ease-in-out infinite" }}
      />
      {/* Glow layers */}
      <circle cx={cx} cy={cy} r={30}
        fill="rgba(91,95,239,0.07)"
        style={{ animation: "wc-halo-breathe 4s ease-in-out infinite" }}
      />
      <circle cx={cx} cy={cy} r={20}
        fill="rgba(91,95,239,0.14)"
        style={{ animation: "wc-halo-breathe 4s ease-in-out infinite 0.7s" }}
      />
      <circle cx={cx} cy={cy} r={12}
        fill="rgba(129,140,248,0.45)"
        style={{
          filter: "url(#core-glow)",
          animation: "wc-core-breathe 4s ease-in-out infinite 1.2s",
        }}
      />
      {/* Center pinpoint */}
      <circle cx={cx} cy={cy} r={5}
        fill="#818CF8"
        opacity={0.95}
        style={{ filter: "url(#core-glow)" }}
      />
    </svg>
  );
}
