import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import CoachLayout from "./CoachLayout";
import { toast } from "sonner";

const SESSION_TYPES = [
  { value: "video", label: "Video Call", icon: "📹" },
  { value: "phone", label: "Phone Call", icon: "📞" },
  { value: "chat", label: "Chat Session", icon: "💬" },
];

const STATUS_STYLES: Record<string, { bg: string; color: string }> = {
  scheduled: { bg: "rgba(59,130,246,0.15)", color: "#60a5fa" },
  completed: { bg: "rgba(16,185,129,0.15)", color: "#34d399" },
  cancelled: { bg: "rgba(239,68,68,0.15)", color: "#f87171" },
  no_show: { bg: "rgba(245,158,11,0.15)", color: "#fbbf24" },
};

export default function CoachSessions() {
  const { user, isAuthenticated, loading } = useAuth();
  const [, setLocation] = useLocation();
  const [showSchedule, setShowSchedule] = useState(false);
  const [form, setForm] = useState({
    clientId: "",
    scheduledAt: "",
    durationMinutes: 60,
    sessionType: "video",
    topic: "",
  });

  const utils = trpc.useUtils();

  const { data: sessions, isLoading } = trpc.coach.getSessions.useQuery(undefined, {
    enabled: isAuthenticated && (user?.role === "coach" || user?.role === "admin"),
  });

  const { data: clients } = trpc.coach.getClients.useQuery(undefined, {
    enabled: isAuthenticated && (user?.role === "coach" || user?.role === "admin"),
  });

  const scheduleSession = trpc.coach.scheduleSession.useMutation({
    onSuccess: () => {
      toast.success("Session scheduled!");
      setShowSchedule(false);
      setForm({ clientId: "", scheduledAt: "", durationMinutes: 60, sessionType: "video", topic: "" });
      utils.coach.getSessions.invalidate();
    },
    onError: () => toast.error("Failed to schedule session"),
  });

  const updateSession = trpc.coach.updateSession.useMutation({
    onSuccess: () => {
      toast.success("Session updated");
      utils.coach.getSessions.invalidate();
    },
  });

  useEffect(() => {
    if (!loading && (!isAuthenticated || (user && user.role !== "coach" && user.role !== "admin"))) {
      setLocation("/coach-portal");
    }
  }, [user, loading, isAuthenticated, setLocation]);

  const upcoming = sessions?.filter(
    (s) => s.status === "scheduled" && new Date(s.scheduledAt) > new Date()
  ) ?? [];
  const past = sessions?.filter(
    (s) => s.status !== "scheduled" || new Date(s.scheduledAt) <= new Date()
  ) ?? [];

  return (
    <CoachLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1
              className="text-2xl font-bold text-white"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              Sessions
            </h1>
            <p className="text-white/40 text-sm mt-1" style={{ fontFamily: "'DM Sans', sans-serif" }}>
              {upcoming.length} upcoming · {past.length} past
            </p>
          </div>
          <button
            onClick={() => setShowSchedule(true)}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-white"
            style={{
              background: "linear-gradient(135deg, #7C3AED, #4F46E5)",
              boxShadow: "0 4px 16px rgba(124,58,237,0.3)",
              fontFamily: "'DM Sans', sans-serif",
            }}
          >
            + Schedule Session
          </button>
        </div>

        {/* Upcoming */}
        {upcoming.length > 0 && (
          <div>
            <h2
              className="text-white/40 text-xs uppercase tracking-widest mb-3"
              style={{ fontFamily: "'DM Sans', sans-serif" }}
            >
              Upcoming
            </h2>
            <div className="space-y-3">
              {upcoming.map((session) => (
                <SessionCard
                  key={session.id}
                  session={session}
                  onMarkComplete={() =>
                    updateSession.mutate({ sessionId: session.id, status: "completed" })
                  }
                  onCancel={() =>
                    updateSession.mutate({ sessionId: session.id, status: "cancelled" })
                  }
                />
              ))}
            </div>
          </div>
        )}

        {/* Past */}
        {past.length > 0 && (
          <div>
            <h2
              className="text-white/40 text-xs uppercase tracking-widest mb-3"
              style={{ fontFamily: "'DM Sans', sans-serif" }}
            >
              Past Sessions
            </h2>
            <div className="space-y-3">
              {past.map((session) => (
                <SessionCard key={session.id} session={session} />
              ))}
            </div>
          </div>
        )}

        {!isLoading && sessions?.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="text-4xl mb-4">📅</div>
            <div
              className="text-white/60 text-base font-medium mb-2"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              No sessions yet
            </div>
            <div
              className="text-white/30 text-sm max-w-xs"
              style={{ fontFamily: "'DM Sans', sans-serif" }}
            >
              Schedule your first session with a client to get started.
            </div>
          </div>
        )}
      </div>

      {/* Schedule Modal */}
      {showSchedule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setShowSchedule(false)}
          />
          <div
            className="relative w-full max-w-md rounded-2xl p-6 space-y-4"
            style={{ background: "rgba(13,17,48,0.98)", border: "1px solid rgba(255,255,255,0.1)" }}
          >
            <h3
              className="text-white text-lg font-bold"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              Schedule Session
            </h3>

            {/* Client */}
            <div>
              <label className="text-white/40 text-xs mb-1 block" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                Client *
              </label>
              <select
                value={form.clientId}
                onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl text-white text-sm outline-none"
                style={{
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                <option value="" style={{ background: "#0D1130" }}>Select a client...</option>
                {(clients ?? []).map((c) => (
                  <option key={c!.id} value={c!.id} style={{ background: "#0D1130" }}>
                    {c!.name ?? "Unknown"}
                  </option>
                ))}
              </select>
            </div>

            {/* Date/time */}
            <div>
              <label className="text-white/40 text-xs mb-1 block" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                Date & Time *
              </label>
              <input
                type="datetime-local"
                value={form.scheduledAt}
                onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl text-white text-sm outline-none"
                style={{
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  fontFamily: "'DM Sans', sans-serif",
                  colorScheme: "dark",
                }}
              />
            </div>

            {/* Type + Duration */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-white/40 text-xs mb-1 block" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                  Session Type
                </label>
                <select
                  value={form.sessionType}
                  onChange={(e) => setForm({ ...form, sessionType: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl text-white text-sm outline-none"
                  style={{
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    fontFamily: "'DM Sans', sans-serif",
                  }}
                >
                  {SESSION_TYPES.map((t) => (
                    <option key={t.value} value={t.value} style={{ background: "#0D1130" }}>
                      {t.icon} {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                  Duration (min)
                </label>
                <select
                  value={form.durationMinutes}
                  onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })}
                  className="w-full px-3 py-2.5 rounded-xl text-white text-sm outline-none"
                  style={{
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    fontFamily: "'DM Sans', sans-serif",
                  }}
                >
                  {[30, 45, 60, 90, 120].map((d) => (
                    <option key={d} value={d} style={{ background: "#0D1130" }}>{d} min</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Topic */}
            <div>
              <label className="text-white/40 text-xs mb-1 block" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                Topic / Agenda
              </label>
              <input
                type="text"
                placeholder="e.g., Monthly wellness review"
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl text-white text-sm outline-none placeholder-white/25"
                style={{
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  fontFamily: "'DM Sans', sans-serif",
                }}
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowSchedule(false)}
                className="flex-1 py-3 rounded-xl text-sm text-white/40 hover:text-white/60 transition-colors"
                style={{ border: "1px solid rgba(255,255,255,0.08)", fontFamily: "'DM Sans', sans-serif" }}
              >
                Cancel
              </button>
              <button
                onClick={() =>
                  scheduleSession.mutate({
                    clientId: Number(form.clientId),
                    scheduledAt: form.scheduledAt,
                    durationMinutes: form.durationMinutes,
                    sessionType: form.sessionType as any,
                    topic: form.topic || undefined,
                  })
                }
                disabled={!form.clientId || !form.scheduledAt || scheduleSession.isPending}
                className="flex-1 py-3 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
                style={{ background: "linear-gradient(135deg, #7C3AED, #4F46E5)", fontFamily: "'DM Sans', sans-serif" }}
              >
                {scheduleSession.isPending ? "Scheduling..." : "Schedule"}
              </button>
            </div>
          </div>
        </div>
      )}
    </CoachLayout>
  );
}

function SessionCard({ session, onMarkComplete, onCancel }: { session: any; onMarkComplete?: () => void; onCancel?: () => void }) {
  const statusStyle = STATUS_STYLES[session.status] ?? STATUS_STYLES.scheduled;
  const typeIcon = session.sessionType === "video" ? "📹" : session.sessionType === "phone" ? "📞" : "💬";

  return (
    <div
      className="rounded-2xl p-5"
      style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: "rgba(59,130,246,0.15)", border: "1px solid rgba(59,130,246,0.25)" }}
          >
            <span className="text-base">{typeIcon}</span>
          </div>
          <div>
            <div
              className="text-white font-medium text-sm"
              style={{ fontFamily: "'DM Sans', sans-serif" }}
            >
              {session.client?.name ?? "Client"}
            </div>
            <div
              className="text-white/40 text-xs"
              style={{ fontFamily: "'DM Sans', sans-serif" }}
            >
              {new Date(session.scheduledAt).toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
              })}
              {session.topic ? ` · ${session.topic}` : ""}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="text-xs px-2.5 py-1 rounded-full font-medium"
            style={{ background: statusStyle.bg, color: statusStyle.color, fontFamily: "'DM Sans', sans-serif" }}
          >
            {session.status}
          </span>
          <span
            className="text-white/30 text-xs"
            style={{ fontFamily: "'DM Sans', sans-serif" }}
          >
            {session.durationMinutes}m
          </span>
        </div>
      </div>

      {session.status === "scheduled" && (onMarkComplete || onCancel) && (
        <div className="flex gap-2 mt-3">
          {onMarkComplete && (
            <button
              onClick={onMarkComplete}
              className="flex-1 py-2 rounded-xl text-xs font-semibold text-emerald-300 transition-all"
              style={{ background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.2)", fontFamily: "'DM Sans', sans-serif" }}
            >
              ✓ Mark Complete
            </button>
          )}
          {onCancel && (
            <button
              onClick={onCancel}
              className="flex-1 py-2 rounded-xl text-xs font-semibold text-red-300 transition-all"
              style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", fontFamily: "'DM Sans', sans-serif" }}
            >
              ✕ Cancel
            </button>
          )}
        </div>
      )}
    </div>
  );
}
