/**
 * WealthCare 360 — Wellness Hub
 * All 8 dimensions with unique color-coded identities, correct routing to detail pages.
 * Uses TimeTheme for sky background.
 */
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import {
  Activity, DollarSign, Heart, Users, BookOpen,
  Briefcase, Leaf, Sparkles, ChevronRight, TrendingUp, Award,
  Home, PieChart, Plus, User
} from "lucide-react";
import { useTimeTheme } from "@/contexts/TimeThemeContext";
import { useState } from "react";

const DIMS = [
  {
    slug: "physical",
    label: "Physical",
    tagline: "Move, Rest, Thrive",
    score: 78,
    change: 3,
    color: "#3B82F6",
    gradient: "linear-gradient(135deg, #1E40AF 0%, #3B82F6 100%)",
    icon: Activity,
    highlights: ["8,432 steps today", "7.5h sleep", "42 active min"],
    tip: "You walked 8,432 steps today — 84% of your goal.",
  },
  {
    slug: "financial",
    label: "Financial",
    tagline: "Build Wealth, Reduce Stress",
    score: 85,
    change: 5,
    color: "#10B981",
    gradient: "linear-gradient(135deg, #065F46 0%, #10B981 100%)",
    icon: DollarSign,
    highlights: ["$24,850 balance", "28% savings rate", "80% emergency fund"],
    tip: "Your savings rate improved by 4% this month.",
  },
  {
    slug: "emotional",
    label: "Emotional",
    tagline: "Feel, Reflect, Grow",
    score: 72,
    change: -2,
    color: "#F59E0B",
    gradient: "linear-gradient(135deg, #92400E 0%, #F59E0B 100%)",
    icon: Heart,
    highlights: ["Mood avg 7.2/10", "6/7 check-ins", "Low stress"],
    tip: "Log your mood daily to improve your score.",
  },
  {
    slug: "social",
    label: "Social",
    tagline: "Connect, Belong, Flourish",
    score: 68,
    change: 4,
    color: "#EC4899",
    gradient: "linear-gradient(135deg, #831843 0%, #EC4899 100%)",
    icon: Users,
    highlights: ["24 connections", "3 events this week", "Active community"],
    tip: "You have 2 upcoming social events this week.",
  },
  {
    slug: "intellectual",
    label: "Intellectual",
    tagline: "Learn, Discover, Evolve",
    score: 90,
    change: 7,
    color: "#8B5CF6",
    gradient: "linear-gradient(135deg, #4C1D95 0%, #8B5CF6 100%)",
    icon: BookOpen,
    highlights: ["7/12 books read", "3 active courses", "45 min/day learning"],
    tip: "You completed 3 courses this month — excellent!",
  },
  {
    slug: "occupational",
    label: "Occupational",
    tagline: "Purpose, Balance, Excellence",
    score: 75,
    change: 2,
    color: "#F97316",
    gradient: "linear-gradient(135deg, #7C2D12 0%, #F97316 100%)",
    icon: Briefcase,
    highlights: ["Work-life 7.5/10", "82% productivity", "4.2h focus time"],
    tip: "Work-life balance score: 75. Great boundaries!",
  },
  {
    slug: "environmental",
    label: "Environmental",
    tagline: "Nurture Your World",
    score: 82,
    change: 6,
    color: "#22C55E",
    gradient: "linear-gradient(135deg, #14532D 0%, #22C55E 100%)",
    icon: Leaf,
    highlights: ["Carbon score B+", "85% recycling", "3h/wk outdoors"],
    tip: "Reduced carbon footprint by 8.2kg this month.",
  },
  {
    slug: "spiritual",
    label: "Spiritual",
    tagline: "Purpose, Peace, Presence",
    score: 70,
    change: 3,
    color: "#A78BFA",
    gradient: "linear-gradient(135deg, #3B0764 0%, #A78BFA 100%)",
    icon: Sparkles,
    highlights: ["22-day meditation streak", "Gratitude 6/7 days", "Purpose 8.1/10"],
    tip: "15-min morning meditation streak: 22 days.",
  },
];

export default function WellnessHub() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("wellness");
  const theme = useTimeTheme();
  const isDark = theme.isDark;

  const overall = Math.round(DIMS.reduce((s, d) => s + d.score, 0) / DIMS.length);

  const cardBg = isDark ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.65)";
  const cardBorder = isDark ? "rgba(255,255,255,0.08)" : "rgba(100,160,220,0.18)";
  const tp = theme.textPrimary;
  const ts = theme.textSecondary;

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: isDark ? "#020818" : "#C8E8FA" }}>
      <div className="phone-frame relative z-10">
        {/* Sky background */}
        <div
          className="absolute inset-0 rounded-[44px] overflow-hidden"
          style={{ background: theme.gradient, transition: "background 4s ease" }}
        />
        <div className="screen flex flex-col relative z-10" style={{ height: 844 }}>

          {/* Header */}
          <div className="px-5 pt-14 pb-3 flex-shrink-0">
            <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 22, fontWeight: 700, color: tp }}>
              Wellness Hub
            </h1>
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts }}>
              Your 360° life management center
            </p>
          </div>

          {/* Scrollable */}
          <div className="flex-1 overflow-y-auto px-5 pb-24" style={{ scrollbarWidth: "none" }}>

            {/* Overall score banner */}
            <div
              className="rounded-3xl p-5 mb-5 relative overflow-hidden"
              style={{
                background: isDark ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.6)",
                border: `1px solid ${cardBorder}`,
              }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts }}>Overall Life Score</p>
                  <div className="flex items-end gap-2 mt-1">
                    <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 48, fontWeight: 800, color: tp, lineHeight: 1 }}>
                      {overall}
                    </span>
                    <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 16, color: ts, marginBottom: 4 }}>/100</span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <TrendingUp size={13} color="#10B981" />
                    <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "#10B981", fontWeight: 600 }}>
                      +5 points this month
                    </span>
                  </div>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: "rgba(167,139,250,0.2)", border: "2px solid rgba(167,139,250,0.3)" }}>
                    <Award size={24} color="#A78BFA" />
                  </div>
                  <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: ts }}>Premium</span>
                </div>
              </div>

              {/* Score bars mini chart */}
              <div className="mt-4 flex gap-1 items-end" style={{ height: 28 }}>
                {DIMS.map((d, i) => (
                  <motion.div
                    key={d.slug}
                    className="flex-1 rounded-sm"
                    style={{ background: d.color, opacity: 0.85 }}
                    initial={{ height: 0 }}
                    animate={{ height: `${(d.score / 100) * 28}px` }}
                    transition={{ duration: 0.8, delay: i * 0.05, ease: "easeOut" }}
                  />
                ))}
              </div>
            </div>

            {/* 8 Dimension Cards */}
            <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, fontWeight: 700, color: tp, marginBottom: 12 }}>
              All 8 Dimensions
            </h2>

            <div className="flex flex-col gap-3">
              {DIMS.map((dim, i) => (
                <motion.button
                  key={dim.slug}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05, duration: 0.4 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setLocation(`/wellness/${dim.slug}`)}
                  className="rounded-2xl p-4 text-left w-full"
                  style={{ background: cardBg, border: `1px solid ${cardBorder}` }}
                >
                  <div className="flex items-center gap-3">
                    {/* Color-coded gradient icon */}
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
                      style={{ background: dim.gradient }}
                    >
                      <dim.icon size={22} color="#fff" />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-0.5">
                        <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 15, fontWeight: 700, color: tp }}>
                          {dim.label}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 20, fontWeight: 800, color: dim.color }}>
                            {dim.score}
                          </span>
                          <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, fontWeight: 600, color: dim.change >= 0 ? "#10B981" : "#EF4444" }}>
                            {dim.change >= 0 ? "+" : ""}{dim.change}
                          </span>
                          <ChevronRight size={14} color={ts} />
                        </div>
                      </div>
                      <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: ts, marginBottom: 7 }}>
                        {dim.tagline}
                      </p>
                      {/* Progress bar */}
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,30,80,0.08)" }}>
                        <motion.div
                          className="h-full rounded-full"
                          style={{ background: dim.gradient }}
                          initial={{ width: 0 }}
                          animate={{ width: `${dim.score}%` }}
                          transition={{ duration: 0.8, delay: i * 0.05 + 0.2 }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Highlight chips */}
                  <div className="flex gap-1.5 mt-3 flex-wrap">
                    {dim.highlights.map(h => (
                      <span
                        key={h}
                        className="px-2.5 py-1 rounded-full"
                        style={{
                          background: `${dim.color}18`,
                          color: dim.color,
                          fontFamily: "'DM Sans', sans-serif",
                          fontSize: 10,
                          fontWeight: 500,
                        }}
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Bottom Navigation */}
          <div
            className="absolute bottom-0 left-0 right-0 flex items-center justify-around px-4 py-3"
            style={{
              background: isDark ? "rgba(10,14,26,0.85)" : "rgba(255,255,255,0.85)",
              backdropFilter: "blur(20px)",
              borderTop: `1px solid ${cardBorder}`,
            }}
          >
            {[
              { id: "home",      icon: Home,     label: "Home",    route: "/dashboard" },
              { id: "financial", icon: PieChart,  label: "Finance", route: "/financial" },
              { id: "add",       icon: Plus,      label: "",        route: null },
              { id: "wellness",  icon: Activity,  label: "Wellness",route: "/wellness" },
              { id: "profile",   icon: User,      label: "Profile", route: "/profile" },
            ].map((tab) => {
              const Icon = tab.icon;
              const isAdd = tab.id === "add";
              const isActive = tab.id === "wellness";
              return (
                <button
                  key={tab.id}
                  onClick={() => { setActiveTab(tab.id); if (tab.route) setLocation(tab.route); }}
                  className="flex flex-col items-center gap-1"
                >
                  {isAdd ? (
                    <div className="w-12 h-12 rounded-full flex items-center justify-center -mt-6 shadow-lg" style={{ background: "linear-gradient(135deg, #5B5FEF, #818CF8)", boxShadow: "0 8px 24px rgba(91,95,239,0.5)" }}>
                      <Plus size={22} color="white" />
                    </div>
                  ) : (
                    <>
                      <Icon size={20} color={isActive ? "#818CF8" : ts} />
                      {tab.label && (
                        <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: isActive ? "#818CF8" : ts, fontWeight: isActive ? 600 : 400 }}>
                          {tab.label}
                        </span>
                      )}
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
