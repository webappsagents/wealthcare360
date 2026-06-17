import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { useEffect } from "react";
import { useLocation } from "wouter";
import CoachLayout from "./CoachLayout";
import { toast } from "sonner";

const STATUS_STYLES: Record<string, { bg: string; color: string; label: string }> = {
  pending: { bg: "rgba(245,158,11,0.15)", color: "#fbbf24", label: "Pending" },
  active: { bg: "rgba(16,185,129,0.15)", color: "#34d399", label: "Active" },
  revoked: { bg: "rgba(239,68,68,0.15)", color: "#f87171", label: "Revoked" },
};

export default function CoachAccess() {
  const { user, isAuthenticated, loading } = useAuth();
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();

  const { data: accessList, isLoading } = trpc.coach.getPendingAccess.useQuery(undefined, {
    enabled: isAuthenticated && (user?.role === "coach" || user?.role === "admin"),
  });

  const generateInvite = trpc.coach.generateInviteLink.useMutation({
    onSuccess: (data) => {
      const fullUrl = `${window.location.origin}${data.inviteUrl}`;
      navigator.clipboard.writeText(fullUrl).then(() => {
        toast.success("Invite link copied to clipboard!");
      });
      utils.coach.getPendingAccess.invalidate();
    },
    onError: () => toast.error("Failed to generate invite link"),
  });

  const revokeAccess = trpc.coach.revokeAccess.useMutation({
    onSuccess: () => {
      toast.success("Access revoked");
      utils.coach.getPendingAccess.invalidate();
    },
  });

  useEffect(() => {
    if (!loading && (!isAuthenticated || (user && user.role !== "coach" && user.role !== "admin"))) {
      setLocation("/coach-portal");
    }
  }, [user, loading, isAuthenticated, setLocation]);

  const activeCount = accessList?.filter((a) => a.status === "active").length ?? 0;
  const pendingCount = accessList?.filter((a) => a.status === "pending").length ?? 0;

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
              Client Access
            </h1>
            <p className="text-white/40 text-sm mt-1" style={{ fontFamily: "'DM Sans', sans-serif" }}>
              {activeCount} active · {pendingCount} pending
            </p>
          </div>
          <button
            onClick={() => generateInvite.mutate()}
            disabled={generateInvite.isPending}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-white"
            style={{
              background: "linear-gradient(135deg, #7C3AED, #4F46E5)",
              boxShadow: "0 4px 16px rgba(124,58,237,0.3)",
              fontFamily: "'DM Sans', sans-serif",
            }}
          >
            {generateInvite.isPending ? "Generating..." : "🔗 Generate Invite Link"}
          </button>
        </div>

        {/* How it works */}
        <div
          className="rounded-2xl p-5"
          style={{ background: "rgba(124,58,237,0.08)", border: "1px solid rgba(124,58,237,0.2)" }}
        >
          <h3
            className="text-violet-300 font-semibold text-sm mb-3"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            🔐 How Client Access Works
          </h3>
          <div className="space-y-2">
            {[
              { step: "1", text: "Generate a secure invite link from this page" },
              { step: "2", text: "Share the link with your client via email or message" },
              { step: "3", text: "Client clicks the link while logged into WealthCare 360" },
              { step: "4", text: "Client reviews and approves access to their profile" },
              { step: "5", text: "You gain access to their goals, check-ins, and wellness data" },
            ].map((item) => (
              <div key={item.step} className="flex items-center gap-3">
                <div
                  className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold"
                  style={{ background: "rgba(124,58,237,0.3)", color: "#c4b5fd" }}
                >
                  {item.step}
                </div>
                <span
                  className="text-violet-200/60 text-sm"
                  style={{ fontFamily: "'DM Sans', sans-serif" }}
                >
                  {item.text}
                </span>
              </div>
            ))}
          </div>
          <div
            className="mt-3 pt-3 border-t border-violet-500/15 text-violet-300/40 text-xs"
            style={{ fontFamily: "'DM Sans', sans-serif" }}
          >
            Clients can revoke your access at any time from their app Settings → Coach Access.
          </div>
        </div>

        {/* Access list */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="rounded-2xl h-20 animate-pulse"
                style={{ background: "rgba(255,255,255,0.04)" }}
              />
            ))}
          </div>
        ) : !accessList || accessList.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="text-4xl mb-4">🔗</div>
            <div
              className="text-white/60 text-base font-medium mb-2"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              No invite links yet
            </div>
            <div
              className="text-white/30 text-sm max-w-xs"
              style={{ fontFamily: "'DM Sans', sans-serif" }}
            >
              Generate your first invite link to start connecting with clients.
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {accessList.map((access) => {
              const statusStyle = STATUS_STYLES[access.status] ?? STATUS_STYLES.pending;
              return (
                <div
                  key={access.id}
                  className="rounded-2xl p-5"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                        style={{ background: statusStyle.bg, border: `1px solid ${statusStyle.color}30` }}
                      >
                        <span className="text-sm">
                          {access.status === "active" ? "✓" : access.status === "pending" ? "⏳" : "✕"}
                        </span>
                      </div>
                      <div>
                        <div
                          className="text-white text-sm font-medium"
                          style={{ fontFamily: "'DM Sans', sans-serif" }}
                        >
                          {access.status === "active"
                            ? `Client #${access.clientId}`
                            : access.status === "pending"
                            ? "Awaiting client acceptance"
                            : "Access revoked"}
                        </div>
                        <div
                          className="text-white/30 text-xs"
                          style={{ fontFamily: "'DM Sans', sans-serif" }}
                        >
                          Created{" "}
                          {new Date(access.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                          {access.grantedAt &&
                            ` · Granted ${new Date(access.grantedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className="text-xs px-2.5 py-1 rounded-full font-medium"
                        style={{ background: statusStyle.bg, color: statusStyle.color, fontFamily: "'DM Sans', sans-serif" }}
                      >
                        {statusStyle.label}
                      </span>
                      {access.status === "active" && (
                        <button
                          onClick={() => {
                            if (confirm("Revoke this client's access?")) {
                              revokeAccess.mutate({ clientId: access.clientId });
                            }
                          }}
                          className="text-white/25 hover:text-red-400 transition-colors text-xs"
                          title="Revoke access"
                        >
                          ✕
                        </button>
                      )}
                      {access.status === "pending" && access.inviteToken && (
                        <button
                          onClick={() => {
                            const url = `${window.location.origin}/coach-access/accept?token=${access.inviteToken}`;
                            navigator.clipboard.writeText(url).then(() =>
                              toast.success("Link copied!")
                            );
                          }}
                          className="text-violet-400/60 hover:text-violet-400 transition-colors text-xs"
                          title="Copy invite link"
                        >
                          📋
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </CoachLayout>
  );
}
