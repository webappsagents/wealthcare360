/**
 * WealthCare 360 — Notifications
 * Content from Figma Group12: All, Insights, Reminders, System tabs
 */
import { useState } from "react";
import AppShell from "@/components/AppShell";
import { useTimeTheme } from "@/contexts/TimeThemeContext";
import { Bell, TrendingUp, BookOpen, Droplets, Award, Heart, Settings, ChevronRight } from "lucide-react";

const TABS = ["All 24", "Insights 8", "Reminders 12", "System 4"];

const NOTIFICATIONS = {
  today: [
    {
      id: 1,
      type: "financial",
      icon: TrendingUp,
      iconBg: "#F59E0B",
      title: "Savings Milestone Reached! 🎉",
      body: "Congratulations! You've reached 80% of your emergency fund goal. Just $2,000 more to go!",
      time: "2m ago",
      actions: ["View Progress", "Dismiss"],
      accent: "#F59E0B",
      highlight: true,
    },
    {
      id: 2,
      type: "reminder",
      icon: Bell,
      iconBg: "#818CF8",
      title: "Time for Your Morning Walk",
      body: "You've been sitting for 3 hours. A 10-minute walk can boost your energy and focus.",
      time: "15m ago",
      actions: ["Start Activity", "Snooze 30m"],
      accent: "#818CF8",
      highlight: false,
    },
    {
      id: 3,
      type: "insight",
      icon: TrendingUp,
      iconBg: "#10B981",
      title: "Spending Pattern Insight",
      body: "You're spending 20% less on dining out this month. Great job maintaining your budget!",
      time: "1h ago",
      actions: ["View Details", "Dismiss"],
      accent: "#10B981",
      highlight: false,
    },
    {
      id: 4,
      type: "reminder",
      icon: BookOpen,
      iconBg: "#8B5CF6",
      title: "Reading Goal Progress",
      body: "You're ahead of schedule! 7 books completed out of 12. Keep up the great work.",
      time: "2h ago",
      actions: ["Update Progress", "Share"],
      accent: "#8B5CF6",
      highlight: true,
    },
    {
      id: 5,
      type: "reminder",
      icon: Droplets,
      iconBg: "#3B82F6",
      title: "Hydration Reminder",
      body: "Time to drink some water! You've logged 4 out of 8 glasses today.",
      time: "3h ago",
      actions: ["Log Water", "Dismiss"],
      accent: "#3B82F6",
      highlight: false,
    },
  ],
  yesterday: [
    {
      id: 6,
      type: "insight",
      icon: Heart,
      iconBg: "#EC4899",
      title: "Weekly Wellness Summary",
      body: "Your overall wellness score improved by 8 points this week. Physical and Financial dimensions showed the most growth.",
      time: "Yesterday",
      actions: ["View Report"],
      accent: "#EC4899",
      highlight: false,
    },
    {
      id: 7,
      type: "system",
      icon: Award,
      iconBg: "#818CF8",
      title: "New Course Completed",
      body: 'Congratulations on completing "Financial Planning Basics". Your intellectual wellness score increased!',
      time: "4 days ago",
      actions: [],
      accent: "#818CF8",
      highlight: false,
    },
    {
      id: 8,
      type: "reminder",
      icon: Heart,
      iconBg: "#EF4444",
      title: "Emotional Check-In",
      body: "Your emotional wellness score is excellent this week. Remember to practice self-care.",
      time: "5 days ago",
      actions: [],
      accent: "#EF4444",
      highlight: false,
    },
    {
      id: 9,
      type: "system",
      icon: Settings,
      iconBg: "#6B7280",
      title: "System Update Available",
      body: "Version 2.1.0 is now available with improved insights and bug fixes.",
      time: "6 days ago",
      actions: ["Update Now"],
      accent: "#6B7280",
      highlight: false,
    },
  ],
};

const STATS = [
  { label: "Total This Week", value: "24", icon: Bell, color: "#818CF8" },
  { label: "Action Taken", value: "18", icon: Award, color: "#10B981" },
  { label: "Insights", value: "8", icon: TrendingUp, color: "#F59E0B" },
  { label: "Reminders", value: "12", icon: Bell, color: "#3B82F6" },
];

export default function Notifications() {
  const theme = useTimeTheme();
  const [activeTab, setActiveTab] = useState(0);
  const isDark = theme.isDark;

  const card = isDark ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.7)";
  const border = isDark ? "rgba(255,255,255,0.1)" : "rgba(100,160,220,0.18)";
  const tp = theme.textPrimary;
  const ts = theme.textSecondary;

  return (
    <AppShell>
      <div className="px-5 pb-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 22, fontWeight: 700, color: tp }}>
              Notifications
            </h1>
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts }}>
              Stay on top of your wellness journey
            </p>
          </div>
          <button
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: card, border: `1px solid ${border}` }}
          >
            <Settings size={16} color={ts} />
          </button>
        </div>

        {/* Tab pills */}
        <div className="flex gap-2 mb-5 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
          {TABS.map((tab, i) => (
            <button
              key={tab}
              onClick={() => setActiveTab(i)}
              className="flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-all"
              style={{
                fontFamily: "'DM Sans', sans-serif",
                background: activeTab === i
                  ? theme.accent
                  : card,
                color: activeTab === i ? "#fff" : ts,
                border: `1px solid ${activeTab === i ? "transparent" : border}`,
                fontSize: 12,
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Today */}
        <div className="mb-2 flex items-center justify-between">
          <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, fontWeight: 600, color: ts, textTransform: "uppercase", letterSpacing: "0.08em" }}>
            Today
          </span>
          <button style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: theme.accent }}>
            Mark all read
          </button>
        </div>

        <div className="flex flex-col gap-3 mb-6">
          {NOTIFICATIONS.today.map((n) => (
            <NotifCard key={n.id} n={n} isDark={isDark} card={card} border={border} tp={tp} ts={ts} accent={theme.accent} />
          ))}
        </div>

        {/* Customize banner */}
        <div
          className="rounded-2xl p-5 mb-6 flex flex-col items-center text-center gap-2"
          style={{
            background: `linear-gradient(135deg, ${theme.accent} 0%, ${theme.accent}99 100%)`,
          }}
        >
          <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center mb-1">
            <Bell size={22} color="#fff" />
          </div>
          <h3 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, fontWeight: 700, color: "#fff" }}>
            Customize Your Notifications
          </h3>
          <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.85)" }}>
            Choose what matters most to you and when you want to be notified.
          </p>
          <button
            className="mt-1 px-5 py-2.5 rounded-xl font-semibold text-sm"
            style={{ background: "#fff", color: theme.accent, fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Notification Settings
          </button>
        </div>

        {/* Stats */}
        <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, fontWeight: 700, color: tp, marginBottom: 12 }}>
          Your Notification Stats
        </h2>
        <div className="grid grid-cols-2 gap-3 mb-6">
          {STATS.map((s) => (
            <div
              key={s.label}
              className="rounded-2xl p-4"
              style={{ background: card, border: `1px solid ${border}` }}
            >
              <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3" style={{ background: `${s.color}22` }}>
                <s.icon size={16} color={s.color} />
              </div>
              <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 24, fontWeight: 700, color: tp }}>
                {s.value}
              </div>
              <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: ts }}>
                {s.label}
              </div>
            </div>
          ))}
        </div>

        {/* Yesterday */}
        <div className="mb-2">
          <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, fontWeight: 600, color: ts, textTransform: "uppercase", letterSpacing: "0.08em" }}>
            Yesterday
          </span>
        </div>
        <div className="flex flex-col gap-3">
          {NOTIFICATIONS.yesterday.map((n) => (
            <NotifCard key={n.id} n={n} isDark={isDark} card={card} border={border} tp={tp} ts={ts} accent={theme.accent} muted />
          ))}
        </div>
      </div>
    </AppShell>
  );
}

function NotifCard({ n, isDark, card, border, tp, ts, accent, muted = false }: {
  n: typeof NOTIFICATIONS.today[0];
  isDark: boolean;
  card: string;
  border: string;
  tp: string;
  ts: string;
  accent: string;
  muted?: boolean;
}) {
  return (
    <div
      className="rounded-2xl p-4"
      style={{
        background: n.highlight
          ? isDark ? `${n.accent}15` : `${n.accent}10`
          : card,
        border: `1px solid ${n.highlight ? `${n.accent}30` : border}`,
        borderLeft: n.highlight ? `3px solid ${n.accent}` : undefined,
        opacity: muted ? 0.75 : 1,
      }}
    >
      <div className="flex gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: `${n.iconBg}22` }}
        >
          <n.icon size={18} color={n.iconBg} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 13, fontWeight: 600, color: tp, lineHeight: 1.3 }}>
              {n.title}
            </span>
            <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: ts, flexShrink: 0 }}>
              {n.time}
            </span>
          </div>
          <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts, lineHeight: 1.5, marginBottom: n.actions.length ? 10 : 0 }}>
            {n.body}
          </p>
          {n.actions.length > 0 && (
            <div className="flex gap-2">
              {n.actions.map((a, i) => (
                <button
                  key={a}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                  style={{
                    background: i === 0 ? n.accent : isDark ? "rgba(255,255,255,0.08)" : "rgba(0,30,80,0.07)",
                    color: i === 0 ? "#fff" : ts,
                    fontFamily: "'DM Sans', sans-serif",
                  }}
                >
                  {a}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
