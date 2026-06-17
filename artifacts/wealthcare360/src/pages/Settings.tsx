/**
 * WealthCare 360 — Settings Screen
 * Design: Obsidian Premium + Time-based sky theme
 * Sections: Profile, Account, Coach Access (with DM), Privacy & Security,
 *           Notifications, App Preferences, Help & Support, Sign Out
 */
import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useTimeTheme } from "@/contexts/TimeThemeContext";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import AppShell from "@/components/AppShell";
import {
  User, CreditCard, HelpCircle,
  ChevronRight, LogOut, Lock,
  Smartphone, Globe, Eye,
  Star, MessageCircle, FileText, ExternalLink,
  UserCheck, ShieldCheck, ShieldOff,
  ChevronDown, ChevronUp, Send, ArrowLeft, X
} from "lucide-react";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────
interface CoachEntry {
  access: { id: number; coachId: number; status: string; grantedAt?: Date | null };
  coach: { id: number; name?: string | null } | null;
  profile: { displayName: string; title?: string | null; bio?: string | null } | null;
}

export default function Settings() {
  const [, setLocation] = useLocation();
  const theme = useTimeTheme();
  const { isAuthenticated, user } = useAuth();
  const ts = theme.textSecondary;
  const tp = theme.textPrimary;

  // ── Toggle states ────────────────────────────────────────────────────────────
  const [toggles, setToggles] = useState<Record<string, boolean>>({
    biometrics: true,
    twoFactor: false,
    goalReminders: true,
    weeklyReport: true,
    marketAlerts: false,
    checkInReminder: true,
    pushNotifications: true,
    emailDigest: false,
    darkMode: true,
    haptics: true,
    soundEffects: false,
    dataSharing: false,
    locationServices: false,
    analyticsOptIn: true,
  });

  // ── Coach section state ───────────────────────────────────────────────────────
  const [coachSectionOpen, setCoachSectionOpen] = useState(true);
  const [revokingId, setRevokingId] = useState<number | null>(null);

  // ── Message sheet state ───────────────────────────────────────────────────────
  const [activeCoach, setActiveCoach] = useState<CoachEntry | null>(null);
  const [msgInput, setMsgInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const utils = trpc.useUtils();

  // ── Fetch coaches ─────────────────────────────────────────────────────────────
  const { data: myCoaches, isLoading: coachesLoading } = trpc.coach.getMyCoaches.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  // ── Fetch messages with active coach ─────────────────────────────────────────
  const { data: threadMessages, isLoading: msgsLoading } = trpc.coach.getMessagesWithCoach.useQuery(
    { coachId: activeCoach?.access.coachId ?? 0 },
    {
      enabled: !!activeCoach && activeCoach.access.status === "active",
      refetchInterval: 5000, // poll every 5s for new messages
    }
  );

  // ── Send message mutation ─────────────────────────────────────────────────────
  const sendMsg = trpc.coach.sendMessageToCoach.useMutation({
    onMutate: async ({ content }) => {
      // Optimistic update
      await utils.coach.getMessagesWithCoach.cancel({ coachId: activeCoach?.access.coachId ?? 0 });
      const prev = utils.coach.getMessagesWithCoach.getData({ coachId: activeCoach?.access.coachId ?? 0 });
      utils.coach.getMessagesWithCoach.setData(
        { coachId: activeCoach?.access.coachId ?? 0 },
        (old) => [
          ...(old ?? []),
          {
            id: Date.now(),
            senderId: user?.id ?? 0,
            receiverId: activeCoach?.access.coachId ?? 0,
            content,
            isRead: false,
            createdAt: new Date(),
          },
        ]
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      utils.coach.getMessagesWithCoach.setData(
        { coachId: activeCoach?.access.coachId ?? 0 },
        ctx?.prev
      );
      toast.error("Failed to send message");
    },
    onSettled: () => {
      utils.coach.getMessagesWithCoach.invalidate({ coachId: activeCoach?.access.coachId ?? 0 });
    },
  });

  // ── Revoke access ─────────────────────────────────────────────────────────────
  const revokeAccess = trpc.coach.revokeMyCoachAccess.useMutation({
    onSuccess: () => {
      toast.success("Coach access revoked");
      setRevokingId(null);
      utils.coach.getMyCoaches.invalidate();
    },
    onError: () => {
      toast.error("Failed to revoke access");
      setRevokingId(null);
    },
  });

  // ── Mark messages as read when thread is opened ─────────────────────────────
  const markRead = trpc.coach.markMessagesRead.useMutation({
    onSuccess: () => {
      // Refresh unread count badge in the nav
      utils.coach.getUnreadMessageCount.invalidate();
    },
  });

  useEffect(() => {
    if (activeCoach && activeCoach.access.status === "active") {
      markRead.mutate({ coachId: activeCoach.access.coachId });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCoach?.access.coachId]);

  // ── Auto-scroll messages to bottom ───────────────────────────────────────────
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [threadMessages]);

  // ── Helpers ───────────────────────────────────────────────────────────────────
  const toggle = (key: string) => {
    setToggles(prev => ({ ...prev, [key]: !prev[key] }));
    toast.success(`${key.replace(/([A-Z])/g, ' $1').trim()} ${!toggles[key] ? 'enabled' : 'disabled'}`);
  };

  const handleSend = () => {
    const content = msgInput.trim();
    if (!content || !activeCoach) return;
    setMsgInput("");
    sendMsg.mutate({ coachId: activeCoach.access.coachId, content });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // ── Sub-components ────────────────────────────────────────────────────────────
  const ToggleRow = ({ id, label, sub }: { id: string; label: string; sub: string }) => (
    <div className="flex items-center justify-between py-3 px-4">
      <div className="flex-1">
        <p className="text-sm font-medium" style={{ color: tp }}>{label}</p>
        <p className="text-xs mt-0.5" style={{ color: ts }}>{sub}</p>
      </div>
      <button
        onClick={() => toggle(id)}
        className="relative w-12 h-6 rounded-full transition-all duration-300 flex-shrink-0"
        style={{
          background: toggles[id]
            ? 'linear-gradient(135deg, #3b82f6, #6366f1)'
            : 'rgba(255,255,255,0.15)'
        }}
      >
        <motion.div
          animate={{ x: toggles[id] ? 24 : 2 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
          className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-md"
        />
      </button>
    </div>
  );

  const NavRow = ({ icon: Icon, label, sub, color, onClick }: {
    icon: any; label: string; sub: string; color: string; onClick?: () => void
  }) => (
    <button
      onClick={onClick || (() => toast.info(`${label} — coming soon`))}
      className="w-full flex items-center gap-3 py-3 px-4 text-left transition-all active:scale-95"
    >
      <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{ background: `${color}22` }}>
        <Icon size={18} color={color} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium" style={{ color: tp }}>{label}</p>
        <p className="text-xs truncate mt-0.5" style={{ color: ts }}>{sub}</p>
      </div>
      <ChevronRight size={16} color={ts} />
    </button>
  );

  const SectionCard = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="mx-4 mb-3 rounded-2xl overflow-hidden"
      style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)' }}>
      <p className="text-xs font-semibold uppercase tracking-widest px-4 pt-3 pb-1"
        style={{ color: ts }}>{title}</p>
      <div className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
        {children}
      </div>
    </div>
  );

  const statusBadge = (status: string) => {
    const map: Record<string, { bg: string; color: string; label: string }> = {
      active:  { bg: "rgba(16,185,129,0.15)",  color: "#34d399", label: "Active"  },
      pending: { bg: "rgba(245,158,11,0.15)",  color: "#fbbf24", label: "Pending" },
      revoked: { bg: "rgba(239,68,68,0.15)",   color: "#f87171", label: "Revoked" },
    };
    const s = map[status] ?? map.pending;
    return (
      <span className="text-xs px-2.5 py-1 rounded-full font-medium"
        style={{ background: s.bg, color: s.color }}>
        {s.label}
      </span>
    );
  };

  const coachInitial = (c: CoachEntry) =>
    (c.profile?.displayName ?? c.coach?.name ?? "C")[0]?.toUpperCase();

  const coachDisplayName = (c: CoachEntry) =>
    c.profile?.displayName ?? c.coach?.name ?? "Wellness Coach";

  // ── Format timestamp ──────────────────────────────────────────────────────────
  const formatTime = (d: Date | string) => {
    const date = new Date(d);
    return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  };

  return (
    <AppShell>
      <div className="flex flex-col h-full overflow-y-auto" style={{ paddingBottom: 80 }}>

        {/* Header */}
        <div className="px-4 pt-4 pb-3 flex items-center gap-3">
          <button
            onClick={() => setLocation("/profile")}
            className="w-9 h-9 rounded-full flex items-center justify-center"
            style={{ background: 'rgba(255,255,255,0.1)' }}
          >
            <ChevronRight size={18} color={tp} className="rotate-180" />
          </button>
          <div>
            <p className="text-xs uppercase tracking-widest font-semibold" style={{ color: ts }}>ACCOUNT</p>
            <h1 className="text-xl font-bold" style={{ color: tp }}>Settings</h1>
          </div>
        </div>

        {/* Profile Summary Card */}
        <div className="mx-4 mb-4 p-4 rounded-2xl flex items-center gap-3"
          style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.25), rgba(59,130,246,0.15))', border: '1px solid rgba(99,102,241,0.3)' }}>
          <div className="w-14 h-14 rounded-full flex items-center justify-center text-2xl font-bold flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #6366f1, #3b82f6)' }}>
            {user?.name ? user.name.split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 2) : "WC"}
          </div>
          <div className="flex-1">
            <p className="font-bold text-base" style={{ color: tp }}>{user?.name || "WealthCare User"}</p>
            {user?.email && <p className="text-xs" style={{ color: ts }}>{user.email}</p>}
            <p className="text-xs mt-0.5" style={{ color: ts }}>Premium Member</p>
          </div>
          <button
            onClick={() => toast.info("Edit profile coming soon")}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold"
            style={{ background: 'rgba(99,102,241,0.3)', color: '#a5b4fc' }}>
            Edit
          </button>
        </div>

        {/* Account */}
        <SectionCard title="Account">
          <NavRow icon={User} label="Personal Information" sub="Name, email, phone" color="#6366f1" />
          <NavRow icon={CreditCard} label="Linked Accounts" sub="2 banks connected via Plaid" color="#10b981"
            onClick={() => setLocation("/bank-connect")} />
          <NavRow icon={Star} label="Subscription Plan" sub="Premium — $9.99/mo" color="#f59e0b" />
        </SectionCard>

        {/* ── Coach Access Section ─────────────────────────────────────────────── */}
        <div className="mx-4 mb-3 rounded-2xl overflow-hidden"
          style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)' }}>

          {/* Collapsible header */}
          <button
            onClick={() => setCoachSectionOpen(v => !v)}
            className="w-full flex items-center justify-between px-4 pt-3 pb-2"
          >
            <div className="flex items-center gap-2">
              <UserCheck size={14} color="#a78bfa" />
              <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: ts }}>
                Coach Access
              </p>
              {myCoaches && myCoaches.filter(c => c.access.status === "active").length > 0 && (
                <span className="text-xs px-1.5 py-0.5 rounded-full font-semibold"
                  style={{ background: "rgba(167,139,250,0.2)", color: "#c4b5fd" }}>
                  {myCoaches.filter(c => c.access.status === "active").length}
                </span>
              )}
            </div>
            {coachSectionOpen
              ? <ChevronUp size={14} color={ts} />
              : <ChevronDown size={14} color={ts} />}
          </button>

          <AnimatePresence initial={false}>
            {coachSectionOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22, ease: "easeInOut" }}
                style={{ overflow: "hidden" }}
              >
                <div className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>

                  {/* Privacy banner */}
                  <div className="px-4 py-3">
                    <div className="rounded-xl p-3 flex items-start gap-3"
                      style={{ background: "rgba(167,139,250,0.08)", border: "1px solid rgba(167,139,250,0.15)" }}>
                      <ShieldCheck size={16} color="#a78bfa" className="flex-shrink-0 mt-0.5" />
                      <p className="text-xs leading-relaxed"
                        style={{ color: "rgba(196,181,253,0.7)", fontFamily: "'DM Sans', sans-serif" }}>
                        Coaches you approve can view your goals, check-in scores, and wellness profile.{" "}
                        <strong style={{ color: "#c4b5fd" }}>Financial account data is never shared.</strong>{" "}
                        You can message or revoke access at any time.
                      </p>
                    </div>
                  </div>

                  {/* Coach list */}
                  {coachesLoading ? (
                    <div className="px-4 py-4 flex items-center gap-3">
                      <div className="w-5 h-5 rounded-full border-2 border-violet-500/30 border-t-violet-500 animate-spin flex-shrink-0" />
                      <p className="text-xs" style={{ color: ts }}>Loading coaches...</p>
                    </div>
                  ) : !myCoaches || myCoaches.length === 0 ? (
                    <div className="px-4 py-5 flex flex-col items-center text-center gap-2">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center"
                        style={{ background: "rgba(255,255,255,0.05)" }}>
                        <UserCheck size={18} color={ts} />
                      </div>
                      <p className="text-sm font-medium" style={{ color: tp }}>No coaches connected</p>
                      <p className="text-xs max-w-xs" style={{ color: ts }}>
                        When a wellness coach sends you an invite link, it will appear here for you to approve.
                      </p>
                    </div>
                  ) : (
                    (myCoaches as CoachEntry[]).map((entry) => (
                      <div key={entry.access.id} className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {/* Avatar */}
                          <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0"
                            style={{ background: "linear-gradient(135deg, #7C3AED, #4F46E5)" }}>
                            {coachInitial(entry)}
                          </div>

                          {/* Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-sm font-semibold" style={{ color: tp }}>
                                {coachDisplayName(entry)}
                              </p>
                              {statusBadge(entry.access.status)}
                            </div>
                            {entry.profile?.title && (
                              <p className="text-xs mt-0.5 truncate" style={{ color: ts }}>
                                {entry.profile.title}
                              </p>
                            )}
                            {entry.access.grantedAt && (
                              <p className="text-xs mt-0.5" style={{ color: ts }}>
                                Access granted{" "}
                                {new Date(entry.access.grantedAt).toLocaleDateString("en-US", {
                                  month: "short", day: "numeric", year: "numeric",
                                })}
                              </p>
                            )}
                          </div>

                          {/* Action buttons — only for active coaches */}
                          {entry.access.status === "active" && (
                            <div className="flex items-center gap-2 flex-shrink-0">
                              {/* Message button */}
                              <button
                                onClick={() => { setActiveCoach(entry); setMsgInput(""); }}
                                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl transition-all active:scale-95"
                                style={{
                                  background: "rgba(99,102,241,0.15)",
                                  border: "1px solid rgba(99,102,241,0.3)",
                                  color: "#a5b4fc",
                                }}
                              >
                                <MessageCircle size={12} />
                                Message
                              </button>

                              {/* Revoke button */}
                              {revokingId === entry.access.id ? (
                                <div className="flex items-center gap-1.5">
                                  <button onClick={() => setRevokingId(null)}
                                    className="text-xs px-2 py-1 rounded-lg"
                                    style={{ color: ts, background: "rgba(255,255,255,0.06)" }}>
                                    Cancel
                                  </button>
                                  <button
                                    onClick={() => revokeAccess.mutate({ coachId: entry.access.coachId })}
                                    disabled={revokeAccess.isPending}
                                    className="text-xs px-2 py-1 rounded-lg font-semibold"
                                    style={{ background: "rgba(239,68,68,0.2)", color: "#f87171" }}>
                                    {revokeAccess.isPending ? "..." : "Confirm"}
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => setRevokingId(entry.access.id)}
                                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl transition-all active:scale-95"
                                  style={{
                                    background: "rgba(239,68,68,0.1)",
                                    border: "1px solid rgba(239,68,68,0.2)",
                                    color: "#f87171",
                                  }}>
                                  <ShieldOff size={12} />
                                  Revoke
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Bio snippet */}
                        {entry.profile?.bio && entry.access.status === "active" && (
                          <p className="text-xs mt-2 leading-relaxed"
                            style={{ color: ts, paddingLeft: "3.25rem" }}>
                            {entry.profile.bio.length > 100
                              ? `${entry.profile.bio.slice(0, 100)}…`
                              : entry.profile.bio}
                          </p>
                        )}
                      </div>
                    ))
                  )}

                  {/* Footer hint */}
                  <div className="px-4 py-2.5">
                    <p className="text-xs" style={{ color: ts }}>
                      To add a coach, ask them to send you an invite link. Tapping the link while signed in will bring you to an approval screen.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Privacy & Security */}
        <SectionCard title="Privacy & Security">
          <ToggleRow id="biometrics" label="Face ID / Biometrics" sub="Use biometrics to unlock app" />
          <ToggleRow id="twoFactor" label="Two-Factor Authentication" sub="Extra layer of account security" />
          <ToggleRow id="dataSharing" label="Data Sharing" sub="Share anonymized wellness data" />
          <NavRow icon={Lock} label="Change Password" sub="Last changed 30 days ago" color="#ef4444" />
          <NavRow icon={Eye} label="Privacy Policy" sub="How we handle your data" color="#8b5cf6" />
        </SectionCard>

        {/* Notifications */}
        <SectionCard title="Notifications">
          <ToggleRow id="pushNotifications" label="Push Notifications" sub="Real-time alerts on your device" />
          <ToggleRow id="goalReminders" label="Goal Reminders" sub="Daily nudges for active goals" />
          <ToggleRow id="checkInReminder" label="Daily Check-In Reminder" sub="Morning wellness ritual prompt" />
          <ToggleRow id="weeklyReport" label="Weekly Wellness Report" sub="Sunday summary of your progress" />
          <ToggleRow id="marketAlerts" label="Market & Finance Alerts" sub="Spending limits, unusual activity" />
          <ToggleRow id="emailDigest" label="Email Digest" sub="Weekly summary to your inbox" />
        </SectionCard>

        {/* App Preferences */}
        <SectionCard title="App Preferences">
          <ToggleRow id="darkMode" label="Dark Mode" sub="Obsidian dark theme (recommended)" />
          <ToggleRow id="haptics" label="Haptic Feedback" sub="Vibration on interactions" />
          <ToggleRow id="soundEffects" label="Sound Effects" sub="Audio cues for achievements" />
          <NavRow icon={Globe} label="Language" sub="English (US)" color="#06b6d4" />
          <NavRow icon={Smartphone} label="App Version" sub="v1.0.0 — Up to date" color="#64748b" />
        </SectionCard>

        {/* Help & Support */}
        <SectionCard title="Help & Support">
          <NavRow icon={MessageCircle} label="Contact Support" sub="Chat with our wellness team" color="#10b981" />
          <NavRow icon={HelpCircle} label="FAQ & Help Center" sub="Answers to common questions" color="#3b82f6" />
          <NavRow icon={FileText} label="Terms of Service" sub="Legal agreements and policies" color="#64748b" />
          <NavRow icon={ExternalLink} label="Rate WealthCare 360" sub="Leave a review on the App Store" color="#f59e0b" />
        </SectionCard>

        {/* Sign Out */}
        <div className="mx-4 mb-4">
          <button
            onClick={() => {
              toast.success("Signed out successfully");
              setTimeout(() => setLocation("/"), 1000);
            }}
            className="w-full py-3.5 rounded-2xl flex items-center justify-center gap-2 font-semibold text-sm transition-all active:scale-95"
            style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171' }}
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </div>

        <p className="text-center text-xs pb-4" style={{ color: ts }}>
          WealthCare 360 · v1.0.0 · Build 2026.03
        </p>
      </div>

      {/* ── Direct Message Sheet ─────────────────────────────────────────────── */}
      <AnimatePresence>
        {activeCoach && (
          <>
            {/* Backdrop */}
            <motion.div
              className="absolute inset-0 z-40"
              style={{ background: "rgba(5,7,26,0.75)", backdropFilter: "blur(6px)" }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveCoach(null)}
            />

            {/* Sheet */}
            <motion.div
              className="absolute bottom-0 left-0 right-0 z-50 flex flex-col rounded-t-3xl overflow-hidden"
              style={{
                background: "linear-gradient(160deg, #0D1130 0%, #080C22 100%)",
                border: "1px solid rgba(99,102,241,0.25)",
                borderBottom: "none",
                boxShadow: "0 -20px 60px rgba(99,102,241,0.15)",
                maxHeight: "82vh",
              }}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
            >
              {/* Sheet header */}
              <div className="flex items-center gap-3 px-4 py-3 flex-shrink-0"
                style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                <button
                  onClick={() => setActiveCoach(null)}
                  className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: "rgba(255,255,255,0.08)" }}
                >
                  <X size={15} color="rgba(255,255,255,0.6)" />
                </button>

                {/* Coach avatar */}
                <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0"
                  style={{ background: "linear-gradient(135deg, #7C3AED, #4F46E5)" }}>
                  {coachInitial(activeCoach)}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white truncate">
                    {coachDisplayName(activeCoach)}
                  </p>
                  {activeCoach.profile?.title && (
                    <p className="text-xs truncate" style={{ color: "rgba(255,255,255,0.4)" }}>
                      {activeCoach.profile.title}
                    </p>
                  )}
                </div>

                {/* Active indicator */}
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <div className="w-2 h-2 rounded-full bg-emerald-400" style={{ boxShadow: "0 0 6px #34d399" }} />
                  <span className="text-xs" style={{ color: "#34d399" }}>Active</span>
                </div>
              </div>

              {/* Messages area */}
              <div className="flex-1 overflow-y-auto px-4 py-3" style={{ minHeight: 0 }}>
                {msgsLoading ? (
                  <div className="flex items-center justify-center py-8 gap-2">
                    <div className="w-4 h-4 rounded-full border-2 border-indigo-500/30 border-t-indigo-500 animate-spin" />
                    <p className="text-xs" style={{ color: "rgba(255,255,255,0.3)" }}>Loading messages...</p>
                  </div>
                ) : !threadMessages || threadMessages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 gap-3">
                    <div className="w-12 h-12 rounded-full flex items-center justify-center"
                      style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)" }}>
                      <MessageCircle size={20} color="#818cf8" />
                    </div>
                    <p className="text-sm font-medium text-white/70">Start the conversation</p>
                    <p className="text-xs text-center max-w-xs" style={{ color: "rgba(255,255,255,0.35)" }}>
                      Send a message to {coachDisplayName(activeCoach)}. They'll be notified and can reply from their coach portal.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {threadMessages.map((msg) => {
                      const isMe = msg.senderId === user?.id;
                      return (
                        <div key={msg.id}
                          className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                          <div
                            className="max-w-[78%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed"
                            style={isMe ? {
                              background: "linear-gradient(135deg, #6366f1, #4f46e5)",
                              color: "#fff",
                              borderBottomRightRadius: 6,
                            } : {
                              background: "rgba(255,255,255,0.09)",
                              color: "rgba(255,255,255,0.85)",
                              borderBottomLeftRadius: 6,
                            }}
                          >
                            <p style={{ fontFamily: "'DM Sans', sans-serif" }}>{msg.content}</p>
                            <p className="text-right mt-1"
                              style={{ fontSize: 10, color: isMe ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.3)" }}>
                              {formatTime(msg.createdAt)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              {/* Message input */}
              <div className="flex-shrink-0 px-4 pb-6 pt-3"
                style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>
                <div className="flex items-end gap-2">
                  <div className="flex-1 rounded-2xl px-4 py-3 flex items-end gap-2"
                    style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)" }}>
                    <textarea
                      value={msgInput}
                      onChange={e => setMsgInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder={`Message ${coachDisplayName(activeCoach)}…`}
                      rows={1}
                      className="flex-1 bg-transparent resize-none outline-none text-sm leading-relaxed"
                      style={{
                        color: "rgba(255,255,255,0.85)",
                        fontFamily: "'DM Sans', sans-serif",
                        maxHeight: 96,
                        overflowY: "auto",
                      }}
                    />
                  </div>
                  <button
                    onClick={handleSend}
                    disabled={!msgInput.trim() || sendMsg.isPending}
                    className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 transition-all active:scale-90 disabled:opacity-40"
                    style={{
                      background: msgInput.trim()
                        ? "linear-gradient(135deg, #6366f1, #4f46e5)"
                        : "rgba(255,255,255,0.1)",
                      boxShadow: msgInput.trim() ? "0 4px 16px rgba(99,102,241,0.4)" : "none",
                    }}
                  >
                    <Send size={16} color="#fff" />
                  </button>
                </div>
                <p className="text-center text-xs mt-2" style={{ color: "rgba(255,255,255,0.2)" }}>
                  Press Enter to send · Shift+Enter for new line
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
