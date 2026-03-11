/**
 * WealthCare 360 — Wellness Hub
 * Design: Obsidian Premium — 8 dimensions of wellness
 */
import { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { ChevronLeft, Activity, TrendingUp, Heart, Users, BookOpen, Briefcase, Leaf, Star, ChevronRight } from "lucide-react";

const DIMS = [
  { id: "physical", label: "Physical Wellness", score: 78, change: "+3", icon: Activity, color: "#3B82F6", bg: "rgba(59,130,246,0.12)", desc: "Exercise, sleep, nutrition", tip: "You walked 8,420 steps today — 84% of your goal." },
  { id: "financial", label: "Financial Wellness", score: 82, change: "+5", icon: TrendingUp, color: "#10B981", bg: "rgba(16,185,129,0.12)", desc: "Savings, spending, debt", tip: "Your savings rate improved by 4% this month." },
  { id: "emotional", label: "Emotional Wellness", score: 65, change: "-2", icon: Heart, color: "#F59E0B", bg: "rgba(245,158,11,0.12)", desc: "Mood, stress, resilience", tip: "Log your mood daily to improve your score." },
  { id: "social", label: "Social Wellness", score: 72, change: "+1", icon: Users, color: "#EC4899", bg: "rgba(236,72,153,0.12)", desc: "Relationships, community", tip: "You have 2 upcoming social events this week." },
  { id: "intellectual", label: "Intellectual Wellness", score: 88, change: "+7", icon: BookOpen, color: "#8B5CF6", bg: "rgba(139,92,246,0.12)", desc: "Learning, creativity, growth", tip: "You completed 3 courses this month — excellent!" },
  { id: "occupational", label: "Occupational Wellness", score: 70, change: "0", icon: Briefcase, color: "#F97316", bg: "rgba(249,115,22,0.12)", desc: "Career, purpose, balance", tip: "Work-life balance score: 70. Consider boundaries." },
  { id: "environmental", label: "Environmental Wellness", score: 60, change: "+2", icon: Leaf, color: "#22C55E", bg: "rgba(34,197,94,0.12)", desc: "Sustainability, surroundings", tip: "Reduced carbon footprint by 8.2kg this month." },
  { id: "spiritual", label: "Spiritual Wellness", score: 75, change: "+4", icon: Star, color: "#A78BFA", bg: "rgba(167,139,250,0.12)", desc: "Purpose, mindfulness, values", tip: "15-min morning meditation streak: 18 days." },
];

export default function WellnessHub() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("wellness");
  const overall = Math.round(DIMS.reduce((s, d) => s + d.score, 0) / DIMS.length);

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "#050810" }}>
      <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 80% 40% at 50% 0%, rgba(167,139,250,0.08) 0%, transparent 60%)" }} />

      <div className="phone-frame relative z-10" style={{ background: "#0A0E1A" }}>
        <div className="screen flex flex-col" style={{ height: 844 }}>

          {/* Header */}
          <div className="px-5 pt-14 pb-4 flex items-center justify-between flex-shrink-0">
            <button onClick={() => setLocation("/dashboard")} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.06)" }}>
              <ChevronLeft size={18} color="white" />
            </button>
            <h1 className="text-white font-extrabold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, letterSpacing: "-0.02em" }}>
              Wellness Hub
            </h1>
            <div className="w-9" />
          </div>

          {/* Scrollable */}
          <div className="flex-1 overflow-y-auto px-5 pb-24" style={{ scrollbarWidth: "none" }}>

            {/* Overall score */}
            <div className="rounded-3xl p-5 mb-5 relative overflow-hidden animate-slide-up-1" style={{ background: "linear-gradient(135deg, #1A1040 0%, #0F0A30 100%)", border: "1px solid rgba(167,139,250,0.2)" }}>
              <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full" style={{ background: "radial-gradient(circle, rgba(167,139,250,0.25) 0%, transparent 70%)" }} />
              <p className="section-label mb-1" style={{ color: "#A78BFA" }}>Overall Life Score</p>
              <div className="flex items-end gap-2">
                <span className="text-white font-extrabold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 52, letterSpacing: "-0.04em", lineHeight: 1 }}>{overall}</span>
                <span className="text-white/40 text-xl mb-2">/100</span>
              </div>
              <p className="text-white/50 text-sm mt-1" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                Across all 8 dimensions of wellness
              </p>

              {/* Score bars */}
              <div className="mt-4 flex gap-1 items-end" style={{ height: 32 }}>
                {DIMS.map((d) => (
                  <motion.div
                    key={d.id}
                    className="flex-1 rounded-sm"
                    style={{ background: d.color, opacity: 0.8 }}
                    initial={{ height: 0 }}
                    animate={{ height: `${(d.score / 100) * 32}px` }}
                    transition={{ duration: 0.8, delay: DIMS.indexOf(d) * 0.05, ease: "easeOut" }}
                  />
                ))}
              </div>
            </div>

            {/* Dimension cards */}
            <div className="flex flex-col gap-3">
              {DIMS.map((dim, i) => {
                const Icon = dim.icon;
                const isPositive = !dim.change.startsWith("-") && dim.change !== "0";
                return (
                  <motion.div
                    key={dim.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.06, duration: 0.4 }}
                    className="rounded-2xl p-4 cursor-pointer"
                    style={{ background: dim.bg, border: `1px solid ${dim.color}22` }}
                    onClick={() => setLocation("/wellness")}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${dim.color}25` }}>
                        <Icon size={20} color={dim.color} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-white/90 text-sm font-bold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{dim.label}</p>
                          <div className="flex items-center gap-1">
                            <span className="font-bold display-number" style={{ fontFamily: "'DM Mono', monospace", color: dim.color, fontSize: 18 }}>{dim.score}</span>
                            <span className="text-xs font-semibold" style={{ color: isPositive ? "#00C896" : dim.change === "0" ? "rgba(255,255,255,0.3)" : "#FF6B6B", fontFamily: "'DM Mono', monospace" }}>
                              {dim.change !== "0" ? dim.change : "—"}
                            </span>
                          </div>
                        </div>
                        <div className="h-1.5 rounded-full overflow-hidden mb-1.5" style={{ background: "rgba(255,255,255,0.08)" }}>
                          <motion.div
                            className="h-full rounded-full"
                            style={{ background: `linear-gradient(90deg, ${dim.color}, ${dim.color}88)` }}
                            initial={{ width: 0 }}
                            animate={{ width: `${dim.score}%` }}
                            transition={{ duration: 0.8, delay: i * 0.06 + 0.2 }}
                          />
                        </div>
                        <p className="text-white/40 text-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>{dim.tip}</p>
                      </div>
                      <ChevronRight size={14} color="rgba(255,255,255,0.2)" className="flex-shrink-0" />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Bottom nav */}
          <div className="bottom-nav absolute bottom-0 left-0 right-0 flex items-center justify-around px-4 py-3">
            {[
              { id: "home", label: "Home", route: "/dashboard" },
              { id: "financial", label: "Finance", route: "/financial" },
              { id: "add", label: "", route: null },
              { id: "wellness", label: "Wellness", route: "/wellness" },
              { id: "profile", label: "Profile", route: null },
            ].map((tab) => {
              const isAdd = tab.id === "add";
              const isActive = tab.id === "wellness";
              return (
                <button key={tab.id} onClick={() => { if (tab.route) setLocation(tab.route); }} className="flex flex-col items-center gap-1">
                  {isAdd ? (
                    <div className="w-12 h-12 rounded-full flex items-center justify-center -mt-6" style={{ background: "linear-gradient(135deg, #5B5FEF, #818CF8)", boxShadow: "0 8px 24px rgba(91,95,239,0.5)" }}>
                      <span className="text-white text-2xl font-light">+</span>
                    </div>
                  ) : (
                    <>
                      <div className="w-5 h-5" />
                      <span className="text-xs font-medium" style={{ color: isActive ? "#818CF8" : "rgba(255,255,255,0.35)", fontFamily: "'DM Sans', sans-serif", fontSize: 10 }}>{tab.label}</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
