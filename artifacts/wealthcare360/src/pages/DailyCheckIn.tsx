/**
 * WealthCare 360 — Daily Check-In Screen
 * 60-second morning ritual: rate each of the 8 wellness dimensions 1–5.
 * Smooth animated transitions, haptic-style spring feedback, completion summary.
 */
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import { ChevronLeft, Check, Sparkles, TrendingUp, ArrowRight } from "lucide-react";
import { useTimeTheme } from "@/contexts/TimeThemeContext";
import { useNotifications } from "@/contexts/NotificationsContext";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

const DIMENSIONS = [
  { id: "physical",      label: "Physical",      icon: "🏃",  color: "#3B82F6", tagline: "How's your body feeling today?" },
  { id: "financial",     label: "Financial",     icon: "💰",  color: "#10B981", tagline: "How's your financial confidence?" },
  { id: "emotional",     label: "Emotional",     icon: "❤️",  color: "#F59E0B", tagline: "How are you feeling emotionally?" },
  { id: "social",        label: "Social",        icon: "👥",  color: "#EC4899", tagline: "How connected do you feel today?" },
  { id: "intellectual",  label: "Intellectual",  icon: "📚",  color: "#8B5CF6", tagline: "How sharp and curious are you?" },
  { id: "occupational",  label: "Occupational",  icon: "💼",  color: "#F97316", tagline: "How engaged are you with your work?" },
  { id: "environmental", label: "Environmental", icon: "🌿",  color: "#22C55E", tagline: "How's your environment supporting you?" },
  { id: "spiritual",     label: "Spiritual",     icon: "✨",  color: "#A78BFA", tagline: "How aligned do you feel with your purpose?" },
];

const RATING_LABELS: Record<number, string> = {
  1: "Struggling",
  2: "Below Average",
  3: "Okay",
  4: "Good",
  5: "Thriving",
};

const RATING_EMOJIS: Record<number, string> = {
  1: "😔",
  2: "😕",
  3: "😐",
  4: "🙂",
  5: "🌟",
};

export default function DailyCheckIn() {
  const theme = useTimeTheme();
  const [, setLocation] = useLocation();
  const { addNotification } = useNotifications();
  const { user } = useAuth();
  const firstName = user?.name?.split(" ")[0] || "there";

  const [step, setStep] = useState<"intro" | "rating" | "summary">("intro");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [direction, setDirection] = useState(1);

  // Persist check-in to DB
  const saveCheckIn = trpc.wellness.saveCheckIn.useMutation();

  const current = DIMENSIONS[currentIndex];
  const totalSteps = DIMENSIONS.length;
  const progress = ((currentIndex) / totalSteps) * 100;

  function handleRate(rating: number) {
    const newRatings = { ...ratings, [current.id]: rating };
    setRatings(newRatings);

    setTimeout(() => {
      if (currentIndex < totalSteps - 1) {
        setDirection(1);
        setCurrentIndex(i => i + 1);
      } else {
        // All rated — go to summary
        setStep("summary");
        // Persist to database (scores are 1-5, server expects 1-10, multiply by 2)
        saveCheckIn.mutate({
          date:          new Date().toISOString().slice(0, 10),
          physical:      newRatings["physical"]      ? newRatings["physical"] * 2      : undefined,
          financial:     newRatings["financial"]     ? newRatings["financial"] * 2     : undefined,
          emotional:     newRatings["emotional"]     ? newRatings["emotional"] * 2     : undefined,
          social:        newRatings["social"]        ? newRatings["social"] * 2        : undefined,
          intellectual:  newRatings["intellectual"]  ? newRatings["intellectual"] * 2  : undefined,
          occupational:  newRatings["occupational"]  ? newRatings["occupational"] * 2  : undefined,
          environmental: newRatings["environmental"] ? newRatings["environmental"] * 2 : undefined,
          spiritual:     newRatings["spiritual"]     ? newRatings["spiritual"] * 2     : undefined,
        });
        // Add a completion notification
        const avg = Object.values(newRatings).reduce((a, b) => a + b, 0) / Object.values(newRatings).length;
        addNotification({
          category: "checkin",
          title: "Check-In Complete!",
          body: `Your average wellness score today: ${(avg * 20).toFixed(0)}/100. Keep it up!`,
          actionLabel: "View Profile",
          actionRoute: "/profile",
        });
      }
    }, 350);
  }

  function handleBack() {
    if (currentIndex > 0) {
      setDirection(-1);
      setCurrentIndex(i => i - 1);
    } else {
      setStep("intro");
    }
  }

  const avgScore = Object.keys(ratings).length > 0
    ? Math.round((Object.values(ratings).reduce((a, b) => a + b, 0) / Object.values(ratings).length) * 20)
    : 0;

  const slideVariants = {
    enter: (dir: number) => ({ x: dir > 0 ? 60 : -60, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir: number) => ({ x: dir > 0 ? -60 : 60, opacity: 0 }),
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center"
      style={{ background: "#020818" }}
    >
      {/* Phone frame */}
      <div
        className="relative overflow-hidden flex flex-col"
        style={{
          width: "min(390px, 100vw)",
          height: "min(844px, 100vh)",
          borderRadius: "min(44px, 0px)",
          background: `linear-gradient(160deg, ${step === "rating" ? current.color + "22" : "#1a2744"} 0%, #020818 55%)`,
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-14 pb-4">
          <button
            onClick={() => step === "intro" ? setLocation("/dashboard") : handleBack()}
            className="w-9 h-9 rounded-full flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)" }}
          >
            <ChevronLeft size={18} color="white" />
          </button>
          <div className="text-center">
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "rgba(255,255,255,0.4)", letterSpacing: "0.1em" }}>
              DAILY CHECK-IN
            </p>
          </div>
          <div className="w-9" />
        </div>

        {/* Progress bar (only during rating) */}
        {step === "rating" && (
          <div className="px-5 mb-2">
            <div className="h-1 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.08)" }}>
              <motion.div
                className="h-full rounded-full"
                style={{ background: current.color }}
                animate={{ width: `${progress + (1 / totalSteps) * 100}%` }}
                transition={{ duration: 0.4, ease: "easeOut" }}
              />
            </div>
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "rgba(255,255,255,0.35)", marginTop: 6, textAlign: "right" }}>
              {currentIndex + 1} of {totalSteps}
            </p>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 flex flex-col px-5 pb-8 overflow-hidden">
          <AnimatePresence mode="wait" custom={direction}>

            {/* ── INTRO ── */}
            {step === "intro" && (
              <motion.div
                key="intro"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.35 }}
                className="flex flex-col flex-1 justify-center"
              >
                {/* Animated orb */}
                <div className="flex justify-center mb-8">
                  <motion.div
                    animate={{ scale: [1, 1.06, 1], opacity: [0.7, 1, 0.7] }}
                    transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                    className="w-28 h-28 rounded-full flex items-center justify-center text-5xl"
                    style={{
                      background: `radial-gradient(circle, ${theme.accent}40 0%, ${theme.accent}10 70%)`,
                      boxShadow: `0 0 60px ${theme.accent}30`,
                    }}
                  >
                    ✨
                  </motion.div>
                </div>

                <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 28, fontWeight: 800, color: "white", textAlign: "center", marginBottom: 12 }}>
                  Good {theme.phase === "dawn" || theme.phase === "morning" ? "Morning" : theme.phase === "afternoon" ? "Afternoon" : theme.phase === "dusk" ? "Evening" : "Night"}, {firstName}
                </h1>
                <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 15, color: "rgba(255,255,255,0.55)", textAlign: "center", lineHeight: 1.6, marginBottom: 32 }}>
                  Take 60 seconds to check in across all 8 wellness dimensions. Your honest ratings help us personalize your journey.
                </p>

                {/* Dimension preview pills */}
                <div className="flex flex-wrap gap-2 justify-center mb-10">
                  {DIMENSIONS.map(d => (
                    <div
                      key={d.id}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full"
                      style={{ background: `${d.color}18`, border: `1px solid ${d.color}30` }}
                    >
                      <span style={{ fontSize: 12 }}>{d.icon}</span>
                      <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: d.color, fontWeight: 600 }}>{d.label}</span>
                    </div>
                  ))}
                </div>

                <motion.button
                  onClick={() => setStep("rating")}
                  whileTap={{ scale: 0.97 }}
                  className="w-full py-4 rounded-2xl flex items-center justify-center gap-2"
                  style={{
                    background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent}bb)`,
                    boxShadow: `0 8px 28px ${theme.accent}44`,
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                    fontSize: 16,
                    fontWeight: 700,
                    color: "white",
                  }}
                >
                  Start Check-In <ArrowRight size={18} />
                </motion.button>
              </motion.div>
            )}

            {/* ── RATING ── */}
            {step === "rating" && (
              <motion.div
                key={`rating-${currentIndex}`}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="flex flex-col flex-1 justify-center"
              >
                {/* Dimension icon */}
                <div className="flex justify-center mb-6">
                  <motion.div
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.1, type: "spring", stiffness: 300 }}
                    className="w-24 h-24 rounded-3xl flex items-center justify-center text-5xl"
                    style={{
                      background: `${current.color}22`,
                      border: `2px solid ${current.color}44`,
                      boxShadow: `0 12px 40px ${current.color}30`,
                    }}
                  >
                    {current.icon}
                  </motion.div>
                </div>

                <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 24, fontWeight: 800, color: "white", textAlign: "center", marginBottom: 8 }}>
                  {current.label}
                </h2>
                <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: "rgba(255,255,255,0.5)", textAlign: "center", marginBottom: 40 }}>
                  {current.tagline}
                </p>

                {/* Rating buttons */}
                <div className="flex gap-3 justify-center mb-6">
                  {[1, 2, 3, 4, 5].map(r => {
                    const isSelected = ratings[current.id] === r;
                    const isHovered = hoveredRating === r;
                    return (
                      <motion.button
                        key={r}
                        onClick={() => handleRate(r)}
                        onMouseEnter={() => setHoveredRating(r)}
                        onMouseLeave={() => setHoveredRating(null)}
                        whileTap={{ scale: 0.9 }}
                        animate={{
                          scale: isSelected ? 1.15 : isHovered ? 1.08 : 1,
                          y: isSelected ? -4 : 0,
                        }}
                        transition={{ type: "spring", stiffness: 400, damping: 20 }}
                        className="flex flex-col items-center gap-1.5"
                        style={{ width: 52 }}
                      >
                        <div
                          className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl"
                          style={{
                            background: isSelected
                              ? `linear-gradient(135deg, ${current.color}, ${current.color}bb)`
                              : isHovered
                              ? `${current.color}22`
                              : "rgba(255,255,255,0.06)",
                            border: `2px solid ${isSelected ? current.color : isHovered ? current.color + "55" : "rgba(255,255,255,0.1)"}`,
                            boxShadow: isSelected ? `0 6px 20px ${current.color}44` : "none",
                            transition: "all 0.2s ease",
                          }}
                        >
                          {RATING_EMOJIS[r]}
                        </div>
                        <span style={{
                          fontFamily: "'DM Mono', monospace",
                          fontSize: 13,
                          fontWeight: 700,
                          color: isSelected ? current.color : "rgba(255,255,255,0.3)",
                        }}>
                          {r}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Label for hovered/selected */}
                <AnimatePresence mode="wait">
                  {(hoveredRating || ratings[current.id]) && (
                    <motion.p
                      key={hoveredRating || ratings[current.id]}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      style={{
                        fontFamily: "'DM Sans', sans-serif",
                        fontSize: 14,
                        fontWeight: 600,
                        color: current.color,
                        textAlign: "center",
                      }}
                    >
                      {RATING_LABELS[hoveredRating || ratings[current.id] || 0]}
                    </motion.p>
                  )}
                </AnimatePresence>

                {/* Already-rated dimensions mini-row */}
                {currentIndex > 0 && (
                  <div className="flex gap-1.5 justify-center mt-8">
                    {DIMENSIONS.slice(0, currentIndex).map(d => (
                      <div
                        key={d.id}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-xs"
                        style={{ background: `${d.color}22`, border: `1.5px solid ${d.color}44` }}
                        title={`${d.label}: ${ratings[d.id]}/5`}
                      >
                        <Check size={11} color={d.color} />
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* ── SUMMARY ── */}
            {step === "summary" && (
              <motion.div
                key="summary"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
                className="flex flex-col flex-1 justify-center"
              >
                {/* Celebration orb */}
                <div className="flex justify-center mb-6">
                  <motion.div
                    animate={{ scale: [1, 1.08, 1], rotate: [0, 5, -5, 0] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                    className="w-24 h-24 rounded-full flex items-center justify-center text-5xl"
                    style={{
                      background: `radial-gradient(circle, ${theme.accent}40 0%, transparent 70%)`,
                      boxShadow: `0 0 60px ${theme.accent}30`,
                    }}
                  >
                    🎉
                  </motion.div>
                </div>

                <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 26, fontWeight: 800, color: "white", textAlign: "center", marginBottom: 6 }}>
                  Check-In Complete!
                </h2>
                <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: "rgba(255,255,255,0.5)", textAlign: "center", marginBottom: 8 }}>
                  Today's overall wellness score
                </p>
                <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 56, fontWeight: 900, color: theme.accent, textAlign: "center", lineHeight: 1, marginBottom: 24 }}>
                  {avgScore}
                  <span style={{ fontSize: 20, color: "rgba(255,255,255,0.3)" }}>/100</span>
                </div>

                {/* Dimension results grid */}
                <div className="grid grid-cols-2 gap-2.5 mb-6">
                  {DIMENSIONS.map(d => {
                    const r = ratings[d.id] || 0;
                    return (
                      <motion.div
                        key={d.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: DIMENSIONS.indexOf(d) * 0.05 }}
                        className="flex items-center gap-2.5 rounded-2xl p-3"
                        style={{ background: `${d.color}12`, border: `1px solid ${d.color}25` }}
                      >
                        <span style={{ fontSize: 18 }}>{d.icon}</span>
                        <div className="flex-1 min-w-0">
                          <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "rgba(255,255,255,0.5)", marginBottom: 2 }}>
                            {d.label}
                          </p>
                          <div className="flex items-center gap-1">
                            {[1,2,3,4,5].map(dot => (
                              <div
                                key={dot}
                                className="w-2 h-2 rounded-full"
                                style={{ background: dot <= r ? d.color : "rgba(255,255,255,0.1)" }}
                              />
                            ))}
                          </div>
                        </div>
                        <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 14, fontWeight: 700, color: d.color }}>
                          {r}/5
                        </span>
                      </motion.div>
                    );
                  })}
                </div>

                {/* AI insight */}
                <div
                  className="flex gap-3 rounded-2xl p-4 mb-6"
                  style={{ background: "rgba(129,140,248,0.1)", border: "1px solid rgba(129,140,248,0.18)" }}
                >
                  <Sparkles size={14} color="#818CF8" className="flex-shrink-0 mt-0.5" />
                  <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "rgba(255,255,255,0.65)", lineHeight: 1.55 }}>
                    <span style={{ color: "#818CF8", fontWeight: 600 }}>AI Insight: </span>
                    {avgScore >= 80
                      ? "You're thriving across the board! Focus on maintaining your highest-scoring dimensions while nudging the lower ones."
                      : avgScore >= 60
                      ? "Solid foundation. Your strongest dimensions are pulling up the average — use that momentum to lift the others."
                      : "Today feels challenging. That's okay. Small, consistent actions in your lowest dimensions will create the biggest shifts."}
                  </p>
                </div>

                <motion.button
                  onClick={() => setLocation("/dashboard")}
                  whileTap={{ scale: 0.97 }}
                  className="w-full py-4 rounded-2xl flex items-center justify-center gap-2"
                  style={{
                    background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent}bb)`,
                    boxShadow: `0 8px 28px ${theme.accent}44`,
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                    fontSize: 16,
                    fontWeight: 700,
                    color: "white",
                  }}
                >
                  <TrendingUp size={18} /> View My Dashboard
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
