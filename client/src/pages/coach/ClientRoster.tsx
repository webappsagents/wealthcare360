import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import CoachLayout from "./CoachLayout";
import { toast } from "sonner";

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

export default function ClientRoster() {
  const { user, isAuthenticated, loading } = useAuth();
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const [showInviteModal, setShowInviteModal] = useState(false);

  const { data: clients, isLoading } = trpc.coach.getClients.useQuery(undefined, {
    enabled: isAuthenticated && (user?.role === "coach" || user?.role === "admin"),
  });

  const generateInvite = trpc.coach.generateInviteLink.useMutation({
    onSuccess: (data) => {
      const fullUrl = `${window.location.origin}${data.inviteUrl}`;
      navigator.clipboard.writeText(fullUrl).then(() => {
        toast.success("Invite link copied to clipboard!");
      });
    },
    onError: () => toast.error("Failed to generate invite link"),
  });

  useEffect(() => {
    if (!loading && (!isAuthenticated || (user && user.role !== "coach" && user.role !== "admin"))) {
      setLocation("/coach-portal");
    }
  }, [user, loading, isAuthenticated, setLocation]);

  const filtered = (clients ?? []).filter(
    (c) =>
      c &&
      ((c.name ?? "").toLowerCase().includes(search.toLowerCase()) ||
        (c.email ?? "").toLowerCase().includes(search.toLowerCase()))
  );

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
              Clients
            </h1>
            <p className="text-white/40 text-sm mt-1" style={{ fontFamily: "'DM Sans', sans-serif" }}>
              {clients?.length ?? 0} active client{(clients?.length ?? 0) !== 1 ? "s" : ""}
            </p>
          </div>
          <button
            onClick={() => setShowInviteModal(true)}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all"
            style={{
              background: "linear-gradient(135deg, #7C3AED, #4F46E5)",
              boxShadow: "0 4px 16px rgba(124,58,237,0.3)",
              fontFamily: "'DM Sans', sans-serif",
            }}
          >
            + Invite Client
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 text-sm">🔍</span>
          <input
            type="text"
            placeholder="Search clients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-3 rounded-xl text-white text-sm outline-none placeholder-white/25"
            style={{
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.08)",
              fontFamily: "'DM Sans', sans-serif",
            }}
          />
        </div>

        {/* Client grid */}
        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="rounded-2xl p-5 h-40 animate-pulse"
                style={{ background: "rgba(255,255,255,0.04)" }}
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="text-4xl mb-4">👥</div>
            <div
              className="text-white/60 text-base font-medium mb-2"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              {search ? "No clients found" : "No clients yet"}
            </div>
            <div
              className="text-white/30 text-sm max-w-xs mb-6"
              style={{ fontFamily: "'DM Sans', sans-serif" }}
            >
              {search
                ? "Try a different search term."
                : "Generate an invite link and share it with your clients so they can grant you access."}
            </div>
            {!search && (
              <button
                onClick={() => setShowInviteModal(true)}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white"
                style={{
                  background: "linear-gradient(135deg, #7C3AED, #4F46E5)",
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                Generate Invite Link
              </button>
            )}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((client) => (
              <button
                key={client!.id}
                onClick={() => setLocation(`/coach-portal/clients/${client!.id}`)}
                className="rounded-2xl p-5 text-left transition-all hover:scale-[1.02] active:scale-[0.98]"
                style={{
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.07)",
                }}
              >
                {/* Avatar + name */}
                <div className="flex items-center gap-3 mb-4">
                  <div
                    className="w-11 h-11 rounded-full flex items-center justify-center text-base font-bold text-white flex-shrink-0"
                    style={{ background: "linear-gradient(135deg, #7C3AED, #4F46E5)" }}
                  >
                    {(client!.name ?? "?")[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div
                      className="text-white font-semibold text-sm truncate"
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    >
                      {client!.name ?? "Unknown"}
                    </div>
                    <div
                      className="text-white/35 text-xs truncate"
                      style={{ fontFamily: "'DM Sans', sans-serif" }}
                    >
                      {client!.email ?? "No email"}
                    </div>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-2">
                  <div
                    className="rounded-xl p-2.5"
                    style={{ background: "rgba(124,58,237,0.1)", border: "1px solid rgba(124,58,237,0.2)" }}
                  >
                    <div
                      className="text-violet-300 text-lg font-bold"
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    >
                      {client!.activeGoalCount}
                    </div>
                    <div
                      className="text-violet-300/50 text-xs"
                      style={{ fontFamily: "'DM Sans', sans-serif" }}
                    >
                      Active Goals
                    </div>
                  </div>
                  <div
                    className="rounded-xl p-2.5"
                    style={{ background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.2)" }}
                  >
                    <div
                      className="text-emerald-300 text-lg font-bold"
                      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    >
                      {client!.overallScore != null ? client!.overallScore.toFixed(1) : "—"}
                    </div>
                    <div
                      className="text-emerald-300/50 text-xs"
                      style={{ fontFamily: "'DM Sans', sans-serif" }}
                    >
                      Wellness Score
                    </div>
                  </div>
                </div>

                {/* Last check-in */}
                {client!.lastCheckIn && (
                  <div
                    className="mt-3 text-white/25 text-xs"
                    style={{ fontFamily: "'DM Sans', sans-serif" }}
                  >
                    Last check-in:{" "}
                    {new Date(client!.lastCheckIn.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Invite Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setShowInviteModal(false)}
          />
          <div
            className="relative w-full max-w-md rounded-2xl p-6 space-y-5"
            style={{
              background: "rgba(13,17,48,0.98)",
              border: "1px solid rgba(255,255,255,0.1)",
            }}
          >
            <div>
              <h3
                className="text-white text-lg font-bold"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                Invite a Client
              </h3>
              <p
                className="text-white/45 text-sm mt-1"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
              >
                Generate a secure invite link. Your client must click it while logged into WealthCare 360 to grant you access to their profile.
              </p>
            </div>

            <div
              className="rounded-xl p-4"
              style={{ background: "rgba(124,58,237,0.1)", border: "1px solid rgba(124,58,237,0.2)" }}
            >
              <div className="flex items-start gap-3">
                <span className="text-violet-400 text-lg">🔐</span>
                <div>
                  <p
                    className="text-violet-300 text-sm font-semibold"
                    style={{ fontFamily: "'DM Sans', sans-serif" }}
                  >
                    Privacy-first access
                  </p>
                  <p
                    className="text-violet-300/60 text-xs mt-0.5"
                    style={{ fontFamily: "'DM Sans', sans-serif" }}
                  >
                    Clients can revoke your access at any time from their Settings. You will only see data they have chosen to share.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowInviteModal(false)}
                className="flex-1 py-3 rounded-xl text-sm font-semibold text-white/50 hover:text-white/70 transition-colors"
                style={{ border: "1px solid rgba(255,255,255,0.1)", fontFamily: "'DM Sans', sans-serif" }}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  generateInvite.mutate({});
                  setShowInviteModal(false);
                }}
                disabled={generateInvite.isPending}
                className="flex-1 py-3 rounded-xl text-sm font-semibold text-white transition-all"
                style={{
                  background: "linear-gradient(135deg, #7C3AED, #4F46E5)",
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                {generateInvite.isPending ? "Generating..." : "Copy Invite Link"}
              </button>
            </div>
          </div>
        </div>
      )}
    </CoachLayout>
  );
}
