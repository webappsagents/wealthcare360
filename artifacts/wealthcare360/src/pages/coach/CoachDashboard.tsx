import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { useEffect } from "react";
import CoachLayout from "./CoachLayout";

const DIMENSION_COLORS: Record<string, string> = {
  physical: "#3B82F6",
  financial: "#10B981",
  emotional: "#F59E0B",
  social: "#EC4899",
  intellectual: "#8B5CF6",
  occupational: "#F97316",
  environmental: "#22C55E",
  spiritual: "#A78BFA",
};

export default function CoachDashboard() {
  const { user, loading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  const { data: clients } = trpc.coach.getClients.useQuery(undefined, {
    enabled: isAuthenticated && (user?.role === "coach" || user?.role === "admin"),
  });
  const { data: sessions } = trpc.coach.getSessions.useQuery(undefined, {
    enabled: isAuthenticated && (user?.role === "coach" || user?.role === "admin"),
  });

  useEffect(() => {
    if (!loading && (!isAuthenticated || (user && user.role !== "coach" && user.role !== "admin"))) {
      setLocation("/coach-portal");
    }
  }, [user, loading, isAuthenticated, setLocation]);

  const upcomingSessions = sessions?.filter(
    (s) => s.status === "scheduled" && new Date(s.scheduledAt) > new Date()
  ) ?? [];

  const totalActiveGoals = clients?.reduce((sum, c) => sum + (c?.activeGoalCount ?? 0), 0) ?? 0;
  const avgWellnessScore =
      clients && clients.length > 0
      ? (
          clients.reduce((sum, c) => sum + (c?.overallScore ?? 0), 0) / clients.length
        ).toFixed(1)
      : "—";

  return (
    <CoachLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1
              className="text-2xl font-bold text-white"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              Good {getTimeOfDay()}, {user?.name?.split(" ")[0] ?? "Coach"} 👋
            </h1>
            <p className="text-white/40 text-sm mt-1" style={{ fontFamily: "'DM Sans', sans-serif" }}>
              {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
            </p>
          </div>
          <button
            onClick={() => setLocation("/coach-portal/clients")}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all"
            style={{
              background: "linear-gradient(135deg, #7C3AED, #4F46E5)",
              boxShadow: "0 4px 16px rgba(124,58,237,0.3)",
              fontFamily: "'DM Sans', sans-serif",
            }}
          >
            + New Session
          </button>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Active Clients", value: clients?.length ?? 0, icon: "👥", color: "#7C3AED" },
            { label: "Upcoming Sessions", value: upcomingSessions.length, icon: "📅", color: "#3B82F6" },
            { label: "Active Goals", value: totalActiveGoals, icon: "🎯", color: "#10B981" },
            { label: "Avg Wellness Score", value: avgWellnessScore, icon: "📊", color: "#F59E0B" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl p-5"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.07)",
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{ background: `${stat.color}18`, border: `1px solid ${stat.color}30` }}
                >
                  <span className="text-base">{stat.icon}</span>
                </div>
              </div>
              <div
                className="text-2xl font-bold text-white"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                {stat.value}
              </div>
              <div
                className="text-white/40 text-xs mt-1"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
              >
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Client roster preview */}
          <div
            className="rounded-2xl p-6"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-white font-semibold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                Clients
              </h2>
              <button
                onClick={() => setLocation("/coach-portal/clients")}
                className="text-violet-400 text-xs hover:text-violet-300 transition-colors"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
              >
                View all →
              </button>
            </div>
            {!clients || clients.length === 0 ? (
              <EmptyState
                icon="👥"
                title="No clients yet"
                desc="Generate an invite link to connect your first client."
              />
            ) : (
              <div className="space-y-3">
                {clients.slice(0, 5).map((client) => (
                  <button
                    key={client!.id}
                    onClick={() => setLocation(`/coach-portal/clients/${client!.id}`)}
                    className="w-full flex items-center gap-3 p-3 rounded-xl transition-all hover:bg-white/5 text-left"
                  >
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold text-white"
                      style={{ background: "linear-gradient(135deg, #7C3AED, #4F46E5)" }}
                    >
                      {(client!.name ?? "?")[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div
                        className="text-white text-sm font-medium truncate"
                        style={{ fontFamily: "'DM Sans', sans-serif" }}
                      >
                        {client!.name ?? "Unknown"}
                      </div>
                      <div className="text-white/40 text-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                        {client!.activeGoalCount} active goal{client!.activeGoalCount !== 1 ? "s" : ""}
                      </div>
                    </div>
                    {client!.overallScore != null && (
                      <div className="flex items-center gap-1.5">
                        <WellnessScorePill score={client!.overallScore} />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Upcoming sessions */}
          <div
            className="rounded-2xl p-6"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-white font-semibold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                Upcoming Sessions
              </h2>
              <button
                onClick={() => setLocation("/coach-portal/sessions")}
                className="text-violet-400 text-xs hover:text-violet-300 transition-colors"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
              >
                View all →
              </button>
            </div>
            {upcomingSessions.length === 0 ? (
              <EmptyState
                icon="📅"
                title="No upcoming sessions"
                desc="Schedule a session with a client to get started."
              />
            ) : (
              <div className="space-y-3">
                {upcomingSessions.slice(0, 5).map((session) => (
                  <div
                    key={session.id}
                    className="flex items-center gap-3 p-3 rounded-xl"
                    style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}
                  >
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: "rgba(59,130,246,0.15)", border: "1px solid rgba(59,130,246,0.3)" }}
                    >
                      <span className="text-sm">
                        {session.sessionType === "video" ? "📹" : session.sessionType === "phone" ? "📞" : "💬"}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div
                        className="text-white text-sm font-medium truncate"
                        style={{ fontFamily: "'DM Sans', sans-serif" }}
                      >
                        {(session as any).client?.name ?? "Client"}
                      </div>
                      <div className="text-white/40 text-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                        {new Date(session.scheduledAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                        {session.topic ? ` · ${session.topic}` : ""}
                      </div>
                    </div>
                    <div
                      className="text-xs px-2 py-0.5 rounded-full"
                      style={{ background: "rgba(59,130,246,0.15)", color: "#60a5fa" }}
                    >
                      {session.sessionType}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </CoachLayout>
  );
}

function WellnessScorePill({ score }: { score: number }) {
  const pct = Math.round((score / 5) * 100);
  const color = pct >= 70 ? "#10B981" : pct >= 40 ? "#F59E0B" : "#EF4444";
  return (
    <div className="flex items-center gap-1.5">
      <div className="w-16 h-1.5 rounded-full bg-white/10 overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="text-xs text-white/50" style={{ fontFamily: "'DM Sans', sans-serif" }}>
        {score.toFixed(1)}
      </span>
    </div>
  );
}

function EmptyState({ icon, title, desc }: { icon: string; title: string; desc: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-center">
      <div className="text-3xl mb-3">{icon}</div>
      <div className="text-white/60 text-sm font-medium mb-1" style={{ fontFamily: "'DM Sans', sans-serif" }}>
        {title}
      </div>
      <div className="text-white/30 text-xs max-w-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>
        {desc}
      </div>
    </div>
  );
}

function getTimeOfDay() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}
