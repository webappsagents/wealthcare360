/**
 * WealthCare 360 — Profile
 * Content from Figma Group12: user profile, stats, settings, linked accounts
 */
import { useState } from "react";
import AppShell from "@/components/AppShell";
import { useTimeTheme } from "@/contexts/TimeThemeContext";
import { useAuth } from "@/_core/hooks/useAuth";
import {
  User, Settings, Bell, Shield, CreditCard, HelpCircle,
  ChevronRight, Sun, Moon, Star, Award, TrendingUp, Heart,
  LogOut, Edit3, Camera
} from "lucide-react";
import { useLocation } from "wouter";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  ResponsiveContainer, Tooltip
} from "recharts";

const WELLNESS_SCORES = [
  { label: "Physical",      score: 78, color: "#3B82F6" },
  { label: "Financial",     score: 85, color: "#10B981" },
  { label: "Emotional",     score: 72, color: "#F59E0B" },
  { label: "Social",        score: 68, color: "#EC4899" },
  { label: "Intellectual",  score: 90, color: "#8B5CF6" },
  { label: "Occupational",  score: 75, color: "#F97316" },
  { label: "Environmental", score: 82, color: "#22C55E" },
  { label: "Spiritual",     score: 70, color: "#A78BFA" },
];

const SETTINGS_SECTIONS = [
  {
    title: "Account",
    items: [
      { icon: User,       label: "Personal Information",  sub: "Name, email, phone" },
      { icon: Shield,     label: "Privacy & Security",    sub: "2FA, biometrics" },
      { icon: CreditCard, label: "Linked Accounts",       sub: "2 banks connected" },
    ],
  },
  {
    title: "Preferences",
    items: [
      { icon: Bell,       label: "Notifications",         sub: "24 active alerts" },
      { icon: Settings,   label: "App Preferences",       sub: "Theme, language" },
    ],
  },
  {
    title: "Support",
    items: [
      { icon: HelpCircle, label: "Help & Support",        sub: "FAQs, contact us" },
      { icon: Star,       label: "Rate the App",          sub: "Share your feedback" },
    ],
  },
];

export default function Profile() {
  const theme = useTimeTheme();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const isDark = theme.isDark;
  const card = isDark ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.7)";
  const border = isDark ? "rgba(255,255,255,0.1)" : "rgba(100,160,220,0.18)";
  const tp = theme.textPrimary;
  const ts = theme.textSecondary;

  // Derive display name and initials from auth
  const displayName = user?.name || "My Profile";
  const initials = displayName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  const email = user?.email || "";

  const overallScore = Math.round(WELLNESS_SCORES.reduce((a, b) => a + b.score, 0) / WELLNESS_SCORES.length);

  return (
    <AppShell>
      <div className="px-5 pb-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 22, fontWeight: 700, color: tp }}>
            Profile
          </h1>
          <div className="flex gap-2">
            {/* Light/Dark toggle */}
            <button
              onClick={() =>
                theme.setManualOverride(
                  theme.manualOverride === "dark" ? "light" :
                  theme.manualOverride === "light" ? null :
                  theme.isDark ? "light" : "dark"
                )
              }
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: card, border: `1px solid ${border}` }}
            >
              {isDark ? <Sun size={16} color={ts} /> : <Moon size={16} color={ts} />}
            </button>
            <button
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: card, border: `1px solid ${border}` }}
            >
              <Settings size={16} color={ts} />
            </button>
          </div>
        </div>

        {/* Avatar + name */}
        <div className="flex flex-col items-center mb-6">
          <div className="relative mb-3">
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center text-3xl font-bold"
              style={{
                background: `linear-gradient(135deg, ${theme.accent} 0%, ${theme.accent}80 100%)`,
                color: "#fff",
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                boxShadow: `0 8px 24px ${theme.accent}40`,
              }}
            >
              {initials}
            </div>
            <button
              className="absolute bottom-0 right-0 w-7 h-7 rounded-full flex items-center justify-center"
              style={{ background: theme.accent, boxShadow: `0 2px 8px ${theme.accent}50` }}
            >
              <Camera size={13} color="#fff" />
            </button>
          </div>
          <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 20, fontWeight: 700, color: tp }}>
            {displayName}
          </h2>
          {email && (
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: ts }}>
              {email}
            </p>
          )}
          <div className="flex items-center gap-1.5 mt-1.5">
            <Award size={13} color="#F59E0B" />
            <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "#F59E0B", fontWeight: 600 }}>
              Premium Member · Since Jan 2024
            </span>
          </div>
        </div>

        {/* Overall Wellness Score */}
        <div
          className="rounded-2xl p-5 mb-5 flex items-center gap-4"
          style={{
            background: `linear-gradient(135deg, ${theme.accent}22 0%, ${theme.accent}08 100%)`,
            border: `1px solid ${theme.accent}30`,
          }}
        >
          <div className="flex flex-col items-center">
            <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 42, fontWeight: 800, color: theme.accent, lineHeight: 1 }}>
              {overallScore}
            </div>
            <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: ts }}>/ 100</div>
          </div>
          <div className="flex-1">
            <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 15, fontWeight: 700, color: tp, marginBottom: 4 }}>
              Overall Wellness Score
            </div>
            <div className="flex items-center gap-1.5">
              <TrendingUp size={13} color="#10B981" />
              <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "#10B981", fontWeight: 600 }}>
                +5 vs last month
              </span>
            </div>
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: ts, marginTop: 4 }}>
              Excellent progress across all 8 dimensions
            </p>
          </div>
        </div>

        {/* Radar Chart */}
        <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, fontWeight: 700, color: tp, marginBottom: 12 }}>
          Shape of Wellness
        </h2>
        <div className="rounded-3xl p-4 mb-5" style={{ background: card, border: `1px solid ${border}` }}>
          <ResponsiveContainer width="100%" height={240}>
            <RadarChart data={WELLNESS_SCORES} margin={{ top: 8, right: 16, bottom: 8, left: 16 }}>
              <PolarGrid
                stroke={isDark ? "rgba(255,255,255,0.08)" : "rgba(0,30,80,0.08)"}
                strokeDasharray="3 3"
              />
              <PolarAngleAxis
                dataKey="label"
                tick={{
                  fill: isDark ? "rgba(255,255,255,0.55)" : "rgba(0,30,80,0.55)",
                  fontSize: 9,
                  fontFamily: "'DM Sans', sans-serif",
                  fontWeight: 600,
                }}
              />
              <Radar
                name="Score"
                dataKey="score"
                stroke={theme.accent}
                fill={theme.accent}
                fillOpacity={0.18}
                strokeWidth={2}
                dot={{ r: 3, fill: theme.accent, strokeWidth: 0 }}
              />
              <Tooltip
                contentStyle={{
                  background: isDark ? "#1C2333" : "#fff",
                  border: "none",
                  borderRadius: 10,
                  fontSize: 12,
                  color: isDark ? "white" : "#1C2333",
                  fontFamily: "'DM Sans', sans-serif",
                  boxShadow: "0 4px 16px rgba(0,0,0,0.2)",
                }}
                formatter={(value: number) => [`${value}/100`, "Score"]}
              />
            </RadarChart>
          </ResponsiveContainer>
          {/* Color legend dots */}
          <div className="grid grid-cols-4 gap-x-2 gap-y-1.5 mt-1 px-2">
            {WELLNESS_SCORES.map(d => (
              <div key={d.label} className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: d.color }} />
                <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 9, color: ts }}>{d.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Dimension scores */}
        <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, fontWeight: 700, color: tp, marginBottom: 12 }}>
          Wellness Breakdown
        </h2>
        <div className="rounded-2xl p-4 mb-5" style={{ background: card, border: `1px solid ${border}` }}>
          <div className="flex flex-col gap-3">
            {WELLNESS_SCORES.map(d => (
              <div key={d.label} className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: d.color }} />
                <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: tp, width: 96, flexShrink: 0 }}>{d.label}</span>
                <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,30,80,0.08)" }}>
                  <div className="h-full rounded-full" style={{ width: `${d.score}%`, background: d.color }} />
                </div>
                <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 12, fontWeight: 700, color: d.color, width: 28, textAlign: "right" }}>
                  {d.score}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Settings sections */}
        {SETTINGS_SECTIONS.map(section => (
          <div key={section.title} className="mb-5">
            <h3 style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, fontWeight: 600, color: ts, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
              {section.title}
            </h3>
            <div className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${border}` }}>
              {section.items.map((item, i) => (
                <button
                  key={item.label}
                  onClick={() => {
                    if (item.label === "Linked Accounts") {
                      setLocation("/bank-connect");
                    } else {
                      setLocation("/settings");
                    }
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3.5 text-left transition-all active:opacity-70"
                  style={{
                    background: card,
                    borderBottom: i < section.items.length - 1 ? `1px solid ${border}` : "none",
                  }}
                >
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${theme.accent}18` }}>
                    <item.icon size={16} color={theme.accent} />
                  </div>
                  <div className="flex-1">
                    <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 13, fontWeight: 600, color: tp }}>{item.label}</div>
                    <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: ts }}>{item.sub}</div>
                  </div>
                  <ChevronRight size={15} color={ts} />
                </button>
              ))}
            </div>
          </div>
        ))}

        {/* Sign out */}
        <button
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl"
          style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)" }}
          onClick={() => setLocation("/")}
        >
          <LogOut size={16} color="#EF4444" />
          <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, fontWeight: 600, color: "#EF4444" }}>
            Sign Out
          </span>
        </button>
      </div>
    </AppShell>
  );
}
