/**
 * WealthCare 360 — Notifications Screen
 * Obsidian Premium design system — fully consistent dark/light theming.
 * All cards share the same glass-morphism surface, no mixed light/dark backgrounds.
 */
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import {
  Bell, BellOff, CheckCheck, Trash2, ChevronRight,
  TrendingUp, Target, Sparkles, Calendar, Shield, Settings,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import { useTimeTheme } from "@/contexts/TimeThemeContext";
import { useNotifications, type NotifCategory } from "@/contexts/NotificationsContext";

function timeAgo(date: Date): string {
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

const CATEGORY_ICONS: Record<NotifCategory, React.FC<{ size: number; color: string }>> = {
  goal: Target,
  financial: TrendingUp,
  wellness: Sparkles,
  system: Shield,
  checkin: Calendar,
};

const CATEGORY_COLORS: Record<NotifCategory, string> = {
  goal: "#818CF8",
  financial: "#10B981",
  wellness: "#3B82F6",
  system: "#6B7280",
  checkin: "#F59E0B",
};

const STATIC_NOTIFICATIONS = [
  {
    id: "static-1",
    category: "financial" as NotifCategory,
    title: "Savings Milestone Reached! 🎉",
    body: "Congratulations! You've reached 80% of your emergency fund goal. Just $2,000 more to go!",
    timestamp: new Date(Date.now() - 2 * 60000),
    read: false,
    actionLabel: "View Progress",
    actionRoute: "/wellness/financial",
    dimensionColor: "#F59E0B",
  },
  {
    id: "static-2",
    category: "wellness" as NotifCategory,
    title: "Time for Your Morning Walk",
    body: "You've been sitting for 3 hours. A 10-minute walk can boost your energy and focus.",
    timestamp: new Date(Date.now() - 15 * 60000),
    read: false,
    actionLabel: "Start Activity",
    actionRoute: "/wellness/physical",
    dimensionColor: "#3B82F6",
  },
  {
    id: "static-3",
    category: "financial" as NotifCategory,
    title: "Spending Pattern Insight",
    body: "You're spending 20% less on dining out this month. Great job maintaining your budget!",
    timestamp: new Date(Date.now() - 60 * 60000),
    read: true,
    actionLabel: "View Details",
    actionRoute: "/wellness/financial",
    dimensionColor: "#10B981",
  },
  {
    id: "static-4",
    category: "wellness" as NotifCategory,
    title: "Reading Goal Progress",
    body: "You're ahead of schedule! 7 books completed out of 12. Keep up the great work.",
    timestamp: new Date(Date.now() - 2 * 60 * 60000),
    read: true,
    actionLabel: "Update Progress",
    actionRoute: "/wellness/intellectual",
    dimensionColor: "#8B5CF6",
  },
  {
    id: "static-5",
    category: "checkin" as NotifCategory,
    title: "Daily Check-In Reminder",
    body: "Take 60 seconds to rate your wellness dimensions and keep your journey on track.",
    timestamp: new Date(Date.now() - 3 * 60 * 60000),
    read: true,
    actionLabel: "Check In Now",
    actionRoute: "/checkin",
    dimensionColor: "#F59E0B",
  },
  {
    id: "static-6",
    category: "wellness" as NotifCategory,
    title: "Weekly Wellness Summary",
    body: "Your overall wellness score improved by 8 points this week. Physical and Financial dimensions showed the most growth.",
    timestamp: new Date(Date.now() - 24 * 60 * 60000),
    read: true,
    actionLabel: "View Report",
    actionRoute: "/profile",
    dimensionColor: "#EC4899",
  },
  {
    id: "static-7",
    category: "system" as NotifCategory,
    title: "New Course Completed",
    body: 'Congratulations on completing "Financial Planning Basics". Your intellectual wellness score increased!',
    timestamp: new Date(Date.now() - 4 * 24 * 60 * 60000),
    read: true,
    dimensionColor: "#818CF8",
  },
];

export default function Notifications() {
  const theme = useTimeTheme();
  const [, setLocation] = useLocation();
  const {
    notifications: liveNotifications,
    unreadCount,
    markRead,
    markAllRead,
    removeNotification,
  } = useNotifications();

  const [filter, setFilter] = useState<NotifCategory | "all">("all");
  const [deletedStatic, setDeletedStatic] = useState<Set<string>>(new Set());
  const [readStatic, setReadStatic] = useState<Set<string>>(new Set());

  const isDark = theme.isDark;

  // ── Design tokens — single source of truth ──────────────────────────────────
  // All cards use the same surface so there are no mixed light/dark backgrounds.
  const pageBg = isDark ? "transparent" : "transparent"; // AppShell owns the bg
  const cardBase = isDark
    ? "rgba(255,255,255,0.07)"
    : "rgba(255,255,255,0.72)";
  const cardUnread = (color: string) =>
    isDark ? `${color}14` : `${color}10`;
  const borderBase = isDark
    ? "rgba(255,255,255,0.10)"
    : "rgba(100,160,220,0.18)";
  const borderUnread = (color: string) =>
    isDark ? `${color}35` : `${color}28`;
  const tp = theme.textPrimary;
  const ts = theme.textSecondary;
  const tsMuted = isDark ? "rgba(255,255,255,0.28)" : "rgba(0,30,80,0.32)";
  const pillActive = theme.accent;
  const pillInactive = isDark ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.65)";
  const pillBorderInactive = isDark ? "rgba(255,255,255,0.12)" : "rgba(100,160,220,0.22)";

  // ── Data ─────────────────────────────────────────────────────────────────────
  const allNotifications = [
    ...liveNotifications,
    ...STATIC_NOTIFICATIONS
      .filter(n => !deletedStatic.has(n.id))
      .map(n => ({ ...n, read: n.read || readStatic.has(n.id) })),
  ].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

  const filtered = filter === "all"
    ? allNotifications
    : allNotifications.filter(n => n.category === filter);

  const totalUnread =
    unreadCount +
    STATIC_NOTIFICATIONS.filter(
      n => !n.read && !readStatic.has(n.id) && !deletedStatic.has(n.id)
    ).length;

  // ── Handlers ─────────────────────────────────────────────────────────────────
  function handleAction(notif: typeof allNotifications[0]) {
    if (notif.id.startsWith("static-")) {
      setReadStatic(prev => new Set(Array.from(prev).concat(notif.id)));
    } else {
      markRead(notif.id);
    }
    if (notif.actionRoute) setLocation(notif.actionRoute);
  }

  function handleDelete(id: string) {
    if (id.startsWith("static-")) {
      setDeletedStatic(prev => new Set(Array.from(prev).concat(id)));
    } else {
      removeNotification(id);
    }
  }

  function handleMarkRead(id: string) {
    if (id.startsWith("static-")) {
      setReadStatic(prev => new Set(Array.from(prev).concat(id)));
    } else {
      markRead(id);
    }
  }

  function handleMarkAllRead() {
    markAllRead();
    const ids = STATIC_NOTIFICATIONS
      .filter(n => !n.read && !deletedStatic.has(n.id))
      .map(n => n.id);
    setReadStatic(prev => new Set(Array.from(prev).concat(ids)));
  }

  const FILTERS: Array<{ key: NotifCategory | "all"; label: string }> = [
    { key: "all", label: "All" },
    { key: "goal", label: "Goals" },
    { key: "financial", label: "Finance" },
    { key: "wellness", label: "Wellness" },
    { key: "checkin", label: "Check-In" },
    { key: "system", label: "System" },
  ];

  return (
    <AppShell>
      <div className="px-5 pb-6" style={{ background: pageBg }}>

        {/* ── Header ─────────────────────────────────────────────────────────── */}
        <div className="flex items-start justify-between mb-5 pt-1">
          <div>
            <h1
              style={{
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                fontSize: 24,
                fontWeight: 800,
                color: tp,
                letterSpacing: "-0.4px",
                lineHeight: 1.15,
              }}
            >
              Notifications
            </h1>
            {totalUnread > 0 ? (
              <p
                style={{
                  fontFamily: "'DM Sans', sans-serif",
                  fontSize: 12,
                  fontWeight: 600,
                  color: theme.accent,
                  marginTop: 3,
                }}
              >
                {totalUnread} unread
              </p>
            ) : (
              <p
                style={{
                  fontFamily: "'DM Sans', sans-serif",
                  fontSize: 12,
                  color: ts,
                  marginTop: 3,
                }}
              >
                All caught up
              </p>
            )}
          </div>

          <div className="flex gap-2 mt-1">
            {totalUnread > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl"
                style={{
                  background: `${theme.accent}18`,
                  border: `1px solid ${theme.accent}35`,
                }}
              >
                <CheckCheck size={13} color={theme.accent} />
                <span
                  style={{
                    fontFamily: "'DM Sans', sans-serif",
                    fontSize: 11,
                    fontWeight: 700,
                    color: theme.accent,
                  }}
                >
                  All Read
                </span>
              </button>
            )}
            <button
              className="w-9 h-9 rounded-2xl flex items-center justify-center"
              style={{
                background: cardBase,
                border: `1px solid ${borderBase}`,
              }}
            >
              <Settings size={15} color={ts} />
            </button>
          </div>
        </div>

        {/* ── Filter chips — horizontally scrollable, no clip ─────────────────── */}
        <div
          className="flex gap-2 mb-5"
          style={{
            overflowX: "auto",
            scrollbarWidth: "none",
            paddingBottom: 2,
            marginLeft: -20,
            paddingLeft: 20,
            marginRight: -20,
            paddingRight: 20,
          }}
        >
          {FILTERS.map(f => {
            const isActive = filter === f.key;
            return (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className="flex-shrink-0 px-4 py-2 rounded-full"
                style={{
                  background: isActive ? pillActive : pillInactive,
                  border: `1.5px solid ${isActive ? pillActive : pillBorderInactive}`,
                  fontFamily: "'DM Sans', sans-serif",
                  fontSize: 12,
                  fontWeight: 600,
                  color: isActive ? "#fff" : ts,
                  transition: "all 0.18s ease",
                  backdropFilter: "blur(8px)",
                }}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {/* ── Notification list ───────────────────────────────────────────────── */}
        <div className="flex flex-col gap-3">
          <AnimatePresence>
            {filtered.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center py-20 gap-4"
              >
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center"
                  style={{ background: cardBase, border: `1px solid ${borderBase}` }}
                >
                  <BellOff size={24} color={ts} />
                </div>
                <p
                  style={{
                    fontFamily: "'DM Sans', sans-serif",
                    fontSize: 14,
                    color: ts,
                    textAlign: "center",
                  }}
                >
                  No notifications here yet
                </p>
              </motion.div>
            ) : (
              filtered.map(notif => {
                const Icon = CATEGORY_ICONS[notif.category];
                const catColor = notif.dimensionColor || CATEGORY_COLORS[notif.category];
                const isUnread = !notif.read;

                return (
                  <motion.div
                    key={notif.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: 40, height: 0, marginBottom: 0 }}
                    transition={{ duration: 0.22 }}
                    onClick={() => handleMarkRead(notif.id)}
                    className="relative rounded-2xl p-4 cursor-pointer group"
                    style={{
                      background: isUnread ? cardUnread(catColor) : cardBase,
                      border: `1px solid ${isUnread ? borderUnread(catColor) : borderBase}`,
                      backdropFilter: "blur(12px)",
                    }}
                  >
                    {/* Unread indicator dot */}
                    {isUnread && (
                      <div
                        className="absolute top-4 right-11 w-2 h-2 rounded-full"
                        style={{ background: catColor, boxShadow: `0 0 6px ${catColor}80` }}
                      />
                    )}

                    {/* Delete button — visible on hover/press */}
                    <button
                      onClick={e => { e.stopPropagation(); handleDelete(notif.id); }}
                      className="absolute top-3 right-3 w-7 h-7 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      style={{ background: "rgba(239,68,68,0.15)" }}
                    >
                      <Trash2 size={12} color="#EF4444" />
                    </button>

                    <div className="flex gap-3">
                      {/* Category icon */}
                      <div
                        className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0"
                        style={{
                          background: `${catColor}20`,
                          border: `1px solid ${catColor}35`,
                        }}
                      >
                        <Icon size={18} color={catColor} />
                      </div>

                      {/* Text content */}
                      <div className="flex-1 min-w-0 pr-5">
                        <p
                          style={{
                            fontFamily: "'Plus Jakarta Sans', sans-serif",
                            fontSize: 13.5,
                            fontWeight: isUnread ? 700 : 600,
                            color: tp,
                            lineHeight: 1.3,
                            marginBottom: 4,
                          }}
                        >
                          {notif.title}
                        </p>
                        <p
                          style={{
                            fontFamily: "'DM Sans', sans-serif",
                            fontSize: 12,
                            color: ts,
                            lineHeight: 1.55,
                            marginBottom: 10,
                          }}
                        >
                          {notif.body}
                        </p>

                        <div className="flex items-center justify-between">
                          <span
                            style={{
                              fontFamily: "'DM Sans', sans-serif",
                              fontSize: 10.5,
                              color: tsMuted,
                              fontWeight: 500,
                            }}
                          >
                            {timeAgo(notif.timestamp)}
                          </span>

                          {notif.actionLabel && (
                            <button
                              onClick={e => { e.stopPropagation(); handleAction(notif); }}
                              className="flex items-center gap-0.5"
                              style={{
                                fontFamily: "'DM Sans', sans-serif",
                                fontSize: 11.5,
                                fontWeight: 700,
                                color: catColor,
                              }}
                            >
                              {notif.actionLabel}
                              <ChevronRight size={12} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>

        {/* ── Customize banner ────────────────────────────────────────────────── */}
        <div
          className="rounded-3xl p-5 mt-6 flex flex-col items-center text-center gap-2"
          style={{
            background: isDark
              ? `linear-gradient(135deg, ${theme.accent}CC 0%, #8B5CF6CC 100%)`
              : `linear-gradient(135deg, ${theme.accent} 0%, #8B5CF6 100%)`,
            boxShadow: `0 8px 32px ${theme.accent}40`,
          }}
        >
          <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center mb-1">
            <Bell size={22} color="#fff" />
          </div>
          <h3
            style={{
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              fontSize: 16,
              fontWeight: 700,
              color: "#fff",
            }}
          >
            Customize Your Notifications
          </h3>
          <p
            style={{
              fontFamily: "'DM Sans', sans-serif",
              fontSize: 12,
              color: "rgba(255,255,255,0.85)",
              lineHeight: 1.5,
            }}
          >
            Choose what matters most and when you want to be notified.
          </p>
          <button
            className="mt-2 px-6 py-2.5 rounded-2xl font-semibold text-sm"
            style={{
              background: "rgba(255,255,255,0.95)",
              color: theme.accent,
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              fontSize: 13,
              fontWeight: 700,
              boxShadow: "0 2px 12px rgba(0,0,0,0.15)",
            }}
          >
            Notification Settings
          </button>
        </div>

      </div>
    </AppShell>
  );
}
