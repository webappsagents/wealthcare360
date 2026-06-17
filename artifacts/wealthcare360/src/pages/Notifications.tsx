/**
 * WealthCare 360 — Notifications Screen
 * Obsidian Premium design system — fully consistent dark/light theming.
 * All notifications come from the per-user smart_nudges DB table via tRPC.
 * No shared static seed data — every user sees only their own notifications.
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
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";

type NudgeCategory = "goal" | "financial" | "wellness" | "system" | "checkin";

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

const CATEGORY_ICONS: Record<NudgeCategory, React.FC<{ size: number; color: string }>> = {
  goal:      Target,
  financial: TrendingUp,
  wellness:  Sparkles,
  system:    Shield,
  checkin:   Calendar,
};

const CATEGORY_COLORS: Record<NudgeCategory, string> = {
  goal:      "#818CF8",
  financial: "#10B981",
  wellness:  "#3B82F6",
  system:    "#6B7280",
  checkin:   "#F59E0B",
};

const FILTERS: Array<{ key: NudgeCategory | "all"; label: string }> = [
  { key: "all",       label: "All" },
  { key: "goal",      label: "Goals" },
  { key: "financial", label: "Finance" },
  { key: "wellness",  label: "Wellness" },
  { key: "checkin",   label: "Check-In" },
  { key: "system",    label: "System" },
];

export default function Notifications() {
  const theme = useTimeTheme();
  const [, setLocation] = useLocation();
  const [filter, setFilter] = useState<NudgeCategory | "all">("all");

  const isDark = theme.isDark;
  const cardBase    = isDark ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.72)";
  const cardUnread  = (color: string) => isDark ? `${color}14` : `${color}10`;
  const borderBase  = isDark ? "rgba(255,255,255,0.10)" : "rgba(100,160,220,0.18)";
  const borderUnread = (color: string) => isDark ? `${color}35` : `${color}28`;
  const tp          = theme.textPrimary;
  const ts          = theme.textSecondary;
  const tsMuted     = isDark ? "rgba(255,255,255,0.28)" : "rgba(0,30,80,0.32)";
  const pillActive  = theme.accent;
  const pillInactive = isDark ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.65)";
  const pillBorderInactive = isDark ? "rgba(255,255,255,0.12)" : "rgba(100,160,220,0.22)";

  // ── Real per-user nudges from DB ──────────────────────────────────────────
  const utils = trpc.useUtils();
  const { isAuthenticated } = useAuth();
  const { data: nudges = [], isLoading } = trpc.nudges.list.useQuery({ limit: 20 }, { enabled: isAuthenticated });
  const { data: unreadData } = trpc.nudges.unreadCount.useQuery(undefined, { enabled: isAuthenticated });
  const unreadCount = unreadData?.count ?? 0;

  const markReadMutation = trpc.nudges.markRead.useMutation({
    onSuccess: () => {
      utils.nudges.list.invalidate();
      utils.nudges.unreadCount.invalidate();
    },
  });

  const markAllReadMutation = trpc.nudges.markAllRead.useMutation({
    onSuccess: () => {
      utils.nudges.list.invalidate();
      utils.nudges.unreadCount.invalidate();
    },
  });

  // ── Map DB rows to display shape ──────────────────────────────────────────
  // The smart_nudges table uses `type` (not `category`) and `message` (not `body`).
  // We derive a display category from the type string for icon/color mapping.
  function typeToCategory(type: string): NudgeCategory {
    if (type.startsWith("physical") || type.startsWith("device") || type.startsWith("sleep") || type.startsWith("steps")) return "wellness";
    if (type.startsWith("financial") || type.startsWith("spending") || type.startsWith("plaid")) return "financial";
    if (type.startsWith("goal")) return "goal";
    if (type.startsWith("checkin")) return "checkin";
    return "system";
  }

  function nudgeTitle(type: string, message: string): string {
    // Use first sentence of message as title if no explicit title field
    const firstSentence = message.split(/[.!?]/)[0].trim();
    return firstSentence.length > 60 ? firstSentence.slice(0, 57) + "..." : firstSentence;
  }

  const allNotifications = nudges.map((n) => {
    const category = typeToCategory(n.type);
    return {
      id:          n.id,
      category,
      title:       nudgeTitle(n.type, n.message),
      body:        n.message,
      timestamp:   n.triggeredAt instanceof Date ? n.triggeredAt.getTime() : Number(n.triggeredAt),
      read:        n.readAt !== null,
      actionLabel: n.actionLabel ?? undefined,
      actionRoute: n.actionRoute ?? undefined,
      dimensionColor: CATEGORY_COLORS[category],
    };
  });

  const filtered = filter === "all"
    ? allNotifications
    : allNotifications.filter((n) => n.category === filter);

  // ── Handlers ──────────────────────────────────────────────────────────────
  function handleMarkRead(id: number) {
    markReadMutation.mutate({ id });
  }

  function handleAction(notif: typeof allNotifications[0]) {
    if (!notif.read) markReadMutation.mutate({ id: notif.id });
    if (notif.actionRoute) setLocation(notif.actionRoute);
  }

  return (
    <AppShell>
      <div className="px-5 pb-6">

        {/* ── Header ─────────────────────────────────────────────────────────── */}
        <div className="flex items-start justify-between mb-5 pt-1">
          <div>
            <h1
              style={{
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                fontSize: 24, fontWeight: 800, color: tp,
                letterSpacing: "-0.4px", lineHeight: 1.15,
              }}
            >
              Notifications
            </h1>
            {unreadCount > 0 ? (
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, fontWeight: 600, color: theme.accent, marginTop: 3 }}>
                {unreadCount} unread
              </p>
            ) : (
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts, marginTop: 3 }}>
                All caught up
              </p>
            )}
          </div>

          <div className="flex gap-2 mt-1">
            {unreadCount > 0 && (
              <button
                onClick={() => markAllReadMutation.mutate()}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl"
                style={{ background: `${theme.accent}18`, border: `1px solid ${theme.accent}35` }}
              >
                <CheckCheck size={13} color={theme.accent} />
                <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, fontWeight: 700, color: theme.accent }}>
                  All Read
                </span>
              </button>
            )}
            <button
              className="w-9 h-9 rounded-2xl flex items-center justify-center"
              style={{ background: cardBase, border: `1px solid ${borderBase}` }}
            >
              <Settings size={15} color={ts} />
            </button>
          </div>
        </div>

        {/* ── Filter chips ─────────────────────────────────────────────────────── */}
        <div
          className="flex gap-2 mb-5"
          style={{
            overflowX: "auto", scrollbarWidth: "none", paddingBottom: 2,
            marginLeft: -20, paddingLeft: 20, marginRight: -20, paddingRight: 20,
          }}
        >
          {FILTERS.map((f) => {
            const isActive = filter === f.key;
            return (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className="flex-shrink-0 px-4 py-2 rounded-full"
                style={{
                  background: isActive ? pillActive : pillInactive,
                  border: `1.5px solid ${isActive ? pillActive : pillBorderInactive}`,
                  fontFamily: "'DM Sans', sans-serif", fontSize: 12, fontWeight: 600,
                  color: isActive ? "#fff" : ts, transition: "all 0.18s ease",
                  backdropFilter: "blur(8px)",
                }}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {/* ── Notification list ─────────────────────────────────────────────────── */}
        <div className="flex flex-col gap-3">
          {isLoading ? (
            [1, 2, 3].map((i) => (
              <div
                key={i}
                className="rounded-2xl p-4 animate-pulse"
                style={{ background: cardBase, border: `1px solid ${borderBase}`, height: 96 }}
              />
            ))
          ) : (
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
                  <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: ts, textAlign: "center" }}>
                    {allNotifications.length === 0
                      ? "Your notifications will appear here as you use the app"
                      : "No notifications in this category"}
                  </p>
                </motion.div>
              ) : (
                filtered.map((notif) => {
                  const Icon = CATEGORY_ICONS[notif.category];
                  const catColor = notif.dimensionColor;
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
                      {/* Unread dot */}
                      {isUnread && (
                        <div
                          className="absolute top-4 right-4 w-2 h-2 rounded-full"
                          style={{ background: catColor, boxShadow: `0 0 6px ${catColor}80` }}
                        />
                      )}

                      <div className="flex gap-3">
                        <div
                          className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0"
                          style={{ background: `${catColor}20`, border: `1px solid ${catColor}35` }}
                        >
                          <Icon size={18} color={catColor} />
                        </div>

                        <div className="flex-1 min-w-0 pr-3">
                          <p
                            style={{
                              fontFamily: "'Plus Jakarta Sans', sans-serif",
                              fontSize: 13.5, fontWeight: isUnread ? 700 : 600,
                              color: tp, lineHeight: 1.3, marginBottom: 4,
                            }}
                          >
                            {notif.title}
                          </p>
                          <p
                            style={{
                              fontFamily: "'DM Sans', sans-serif",
                              fontSize: 12, color: ts, lineHeight: 1.55, marginBottom: 10,
                            }}
                          >
                            {notif.body}
                          </p>

                          <div className="flex items-center justify-between">
                            <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10.5, color: tsMuted, fontWeight: 500 }}>
                              {timeAgo(notif.timestamp)}
                            </span>
                            {notif.actionLabel && (
                              <button
                                onClick={(e) => { e.stopPropagation(); handleAction(notif); }}
                                className="flex items-center gap-0.5"
                                style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11.5, fontWeight: 700, color: catColor }}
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
          )}
        </div>

        {/* ── Customize banner ─────────────────────────────────────────────────── */}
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
          <h3 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, fontWeight: 700, color: "#fff" }}>
            Personalized Nudges
          </h3>
          <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.85)", lineHeight: 1.5 }}>
            AI-powered nudges are generated daily based on your wellness data, goals, and activity patterns.
          </p>
          <button
            onClick={() => setLocation("/checkin")}
            className="mt-2 px-6 py-2.5 rounded-2xl font-semibold text-sm"
            style={{
              background: "rgba(255,255,255,0.95)",
              color: theme.accent,
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              fontSize: 13, fontWeight: 700,
              boxShadow: "0 2px 12px rgba(0,0,0,0.15)",
            }}
          >
            Do Today's Check-In
          </button>
        </div>
      </div>
    </AppShell>
  );
}
