/**
 * WealthCare 360 — Onboarding Flow
 * Design: Obsidian Premium — Apple-quality onboarding
 * Full-bleed visuals, one idea per screen, spring transitions, morphing progress dots
 */
import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";

const SLIDES = [
  {
    id: 1,
    image: "https://d2xsxph8kpxj0f.cloudfront.net/310519663371093544/kc2fNgVHt3C36CX4a6MXzp/onboarding-1-78cYdafAzDTrQuevsFWzMu.webp",
    eyebrow: "Welcome to",
    title: "WealthCare 360",
    subtitle: "The only platform that manages your complete life — financial health and personal wellness, unified.",
    accent: "#5B5FEF",
  },
  {
    id: 2,
    image: "https://d2xsxph8kpxj0f.cloudfront.net/310519663371093544/kc2fNgVHt3C36CX4a6MXzp/onboarding-2-bz26hZKmrN32y7ERgzxgCg.webp",
    eyebrow: "Bank-Grade Security",
    title: "Connect Your Finances",
    subtitle: "Link your bank accounts securely via Plaid. Your data is encrypted end-to-end — we never store your credentials.",
    accent: "#00C896",
  },
  {
    id: 3,
    image: "https://d2xsxph8kpxj0f.cloudfront.net/310519663371093544/kc2fNgVHt3C36CX4a6MXzp/onboarding-3-dyayBdTM8i6hfx25DpXiRh.webp",
    eyebrow: "8 Dimensions of Life",
    title: "Track What Matters",
    subtitle: "Physical. Financial. Emotional. Social. Intellectual. Occupational. Environmental. Spiritual. All in one place.",
    accent: "#A78BFA",
  },
  {
    id: 4,
    image: "https://d2xsxph8kpxj0f.cloudfront.net/310519663371093544/kc2fNgVHt3C36CX4a6MXzp/onboarding-4-EgsvQsUmX9ogeKemW5rrtT.webp",
    eyebrow: "AI-Powered Coaching",
    title: "Your Personal Coach",
    subtitle: "Get personalized insights, goal recommendations, and daily nudges powered by AI — like having a life coach in your pocket.",
    accent: "#F5A623",
  },
];

const slideVariants = {
  enter: (dir: number) => ({
    x: dir > 0 ? "100%" : "-100%",
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
    transition: { type: "spring" as const, stiffness: 300, damping: 30 },
  },
  exit: (dir: number) => ({
    x: dir < 0 ? "100%" : "-100%",
    opacity: 0,
    transition: { type: "spring" as const, stiffness: 300, damping: 30 },
  }),
};

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(1);
  const touchStartX = useRef<number | null>(null);

  const goTo = (idx: number) => {
    setDirection(idx > current ? 1 : -1);
    setCurrent(idx);
  };

  const next = () => {
    if (current < SLIDES.length - 1) {
      goTo(current + 1);
    } else {
      setLocation("/signup");
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      if (diff > 0 && current < SLIDES.length - 1) goTo(current + 1);
      else if (diff < 0 && current > 0) goTo(current - 1);
    }
    touchStartX.current = null;
  };

  const slide = SLIDES[current];
  const isLast = current === SLIDES.length - 1;

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "#050810" }}>
      {/* Ambient background glow */}
      <div
        className="absolute inset-0 transition-all duration-1000"
        style={{
          background: `radial-gradient(ellipse 80% 60% at 50% 20%, ${slide.accent}22 0%, transparent 70%)`,
        }}
      />

      {/* Phone frame */}
      <div className="phone-frame relative z-10" style={{ background: "#0A0E1A" }}>
        <div
          className="screen relative overflow-hidden"
          style={{ height: 844 }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Full-bleed slide */}
          <AnimatePresence custom={direction} mode="popLayout">
            <motion.div
              key={slide.id}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="absolute inset-0 flex flex-col"
            >
              {/* Hero image — top 55% */}
              <div className="relative flex-shrink-0" style={{ height: "55%" }}>
                <img
                  src={slide.image}
                  alt=""
                  className="w-full h-full object-cover"
                  style={{ objectPosition: "center top" }}
                />
                {/* Gradient overlay — image to dark */}
                <div
                  className="absolute inset-0"
                  style={{
                    background: "linear-gradient(to bottom, rgba(10,14,26,0) 40%, rgba(10,14,26,0.6) 70%, rgba(10,14,26,1) 100%)",
                  }}
                />
                {/* Skip button */}
                {!isLast && (
                  <button
                    className="absolute top-14 right-6 text-white/50 text-sm font-medium hover:text-white/80 transition-colors"
                    style={{ fontFamily: "'DM Sans', sans-serif" }}
                    onClick={() => setLocation("/signup")}
                  >
                    Skip
                  </button>
                )}
              </div>

              {/* Text content — bottom 45% */}
              <div className="flex-1 flex flex-col justify-between px-8 pb-10 pt-2" style={{ background: "#0A0E1A" }}>
                <div className="flex flex-col gap-3">
                  {/* Eyebrow */}
                  <motion.p
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1, duration: 0.5 }}
                    className="section-label"
                    style={{ color: slide.accent }}
                  >
                    {slide.eyebrow}
                  </motion.p>

                  {/* Title */}
                  <motion.h1
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.18, duration: 0.5, type: "spring", stiffness: 200 }}
                    className="text-white font-extrabold leading-tight"
                    style={{
                      fontFamily: "'Plus Jakarta Sans', sans-serif",
                      fontSize: 30,
                      letterSpacing: "-0.03em",
                    }}
                  >
                    {slide.title}
                  </motion.h1>

                  {/* Subtitle */}
                  <motion.p
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.26, duration: 0.5 }}
                    className="text-white/55 leading-relaxed"
                    style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 15 }}
                  >
                    {slide.subtitle}
                  </motion.p>
                </div>

                {/* Bottom controls */}
                <div className="flex flex-col gap-5">
                  {/* Progress dots */}
                  <div className="flex items-center justify-center gap-2">
                    {SLIDES.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => goTo(i)}
                        className="progress-dot"
                        style={{
                          width: i === current ? 24 : 8,
                          background: i === current
                            ? `linear-gradient(90deg, ${slide.accent}, ${slide.accent}99)`
                            : "rgba(255,255,255,0.2)",
                          transition: "all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)",
                        }}
                      />
                    ))}
                  </div>

                  {/* CTA button */}
                  <motion.button
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.35, duration: 0.5 }}
                    className="w-full py-4 rounded-2xl font-bold text-base text-white relative overflow-hidden"
                    style={{
                      fontFamily: "'Plus Jakarta Sans', sans-serif",
                      background: `linear-gradient(135deg, ${slide.accent}, ${slide.accent}CC)`,
                      boxShadow: `0 8px 32px ${slide.accent}44`,
                      fontSize: 16,
                    }}
                    onClick={next}
                    whileTap={{ scale: 0.97 }}
                  >
                    {isLast ? "Create My Account" : "Continue"}
                  </motion.button>

                  {/* Sign in link */}
                  {isLast && (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.5 }}
                      className="text-center text-white/40 text-sm"
                      style={{ fontFamily: "'DM Sans', sans-serif" }}
                    >
                      Already have an account?{" "}
                      <button
                        className="font-semibold"
                        style={{ color: slide.accent }}
                        onClick={() => setLocation("/signin")}
                      >
                        Sign In
                      </button>
                    </motion.p>
                  )}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
