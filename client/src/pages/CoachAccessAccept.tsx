import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { useState, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { getLoginUrl } from "@/const";

export default function CoachAccessAccept() {
  const { user, isAuthenticated, loading } = useAuth();
  const [, setLocation] = useLocation();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const token = params.get("token");
  const [accepted, setAccepted] = useState(false);

  const { data: tokenInfo, isLoading: tokenLoading, error: tokenError } = trpc.coach.validateInviteToken.useQuery(
    { token: token! },
    { enabled: !!token && isAuthenticated }
  );

  const acceptAccess = trpc.coach.acceptCoachAccess.useMutation({
    onSuccess: () => {
      setAccepted(true);
    },
  });

  const denyAccess = trpc.coach.denyCoachAccess.useMutation({
    onSuccess: () => {
      setLocation("/settings");
    },
  });

  if (!token) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-4"
        style={{ background: "#05071A" }}
      >
        <div className="text-center">
          <div className="text-4xl mb-4">❌</div>
          <div className="text-white/60 text-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>
            Invalid or missing invite token.
          </div>
          <button
            onClick={() => setLocation("/")}
            className="mt-4 text-violet-400 text-sm hover:text-violet-300 transition-colors"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  if (!loading && !isAuthenticated) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-4"
        style={{ background: "#05071A" }}
      >
        <div
          className="w-full max-w-sm rounded-3xl p-8 text-center space-y-5"
          style={{
            background: "rgba(13,17,48,0.95)",
            border: "1px solid rgba(255,255,255,0.08)",
            boxShadow: "0 32px 80px rgba(0,0,0,0.5)",
          }}
        >
          <div className="text-4xl">🔐</div>
          <div>
            <h2
              className="text-white text-xl font-bold"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              Sign In Required
            </h2>
            <p
              className="text-white/45 text-sm mt-2"
              style={{ fontFamily: "'DM Sans', sans-serif" }}
            >
              You need to be signed in to your WealthCare 360 account to accept a coach access request.
            </p>
          </div>
          <button
            onClick={() => {
              window.location.href = getLoginUrl();
            }}
            className="w-full py-3 rounded-2xl text-sm font-bold text-white"
            style={{
              background: "linear-gradient(135deg, #7C3AED, #4F46E5)",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
            }}
          >
            Sign In to Continue
          </button>
        </div>
      </div>
    );
  }

  if (accepted) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-4"
        style={{ background: "#05071A" }}
      >
        <div
          className="w-full max-w-sm rounded-3xl p-8 text-center space-y-5"
          style={{
            background: "rgba(13,17,48,0.95)",
            border: "1px solid rgba(16,185,129,0.2)",
            boxShadow: "0 32px 80px rgba(0,0,0,0.5)",
          }}
        >
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center mx-auto"
            style={{ background: "rgba(16,185,129,0.15)", border: "1px solid rgba(16,185,129,0.3)" }}
          >
            <span className="text-3xl">✅</span>
          </div>
          <div>
            <h2
              className="text-white text-xl font-bold"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              Access Granted!
            </h2>
            <p
              className="text-white/45 text-sm mt-2"
              style={{ fontFamily: "'DM Sans', sans-serif" }}
            >
              Your wellness coach now has access to your profile. You can revoke this at any time from{" "}
              <strong className="text-white/70">Settings → Coach Access</strong>.
            </p>
          </div>
          <button
            onClick={() => setLocation("/dashboard")}
            className="w-full py-3 rounded-2xl text-sm font-bold text-white"
            style={{
              background: "linear-gradient(135deg, #7C3AED, #4F46E5)",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
            }}
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: "#05071A" }}
    >
      {/* Ambient glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 60% 50% at 50% 50%, rgba(124,58,237,0.12) 0%, transparent 70%)",
        }}
      />

      <div
        className="relative w-full max-w-sm rounded-3xl p-8 space-y-6"
        style={{
          background: "rgba(13,17,48,0.97)",
          border: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "0 32px 80px rgba(0,0,0,0.5)",
        }}
      >
        {tokenLoading ? (
          <div className="flex flex-col items-center py-8 gap-4">
            <div className="w-8 h-8 rounded-full border-2 border-violet-500/30 border-t-violet-500 animate-spin" />
            <p className="text-white/40 text-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>
              Validating invite...
            </p>
          </div>
        ) : tokenError || !tokenInfo ? (
          <div className="text-center py-4">
            <div className="text-4xl mb-4">⚠️</div>
            <h2
              className="text-white text-lg font-bold mb-2"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              Invalid Invite
            </h2>
            <p
              className="text-white/45 text-sm"
              style={{ fontFamily: "'DM Sans', sans-serif" }}
            >
              This invite link is invalid or has expired. Ask your coach to generate a new one.
            </p>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="text-center">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
                style={{ background: "rgba(124,58,237,0.15)", border: "1px solid rgba(124,58,237,0.3)" }}
              >
                <span className="text-3xl">🏋️</span>
              </div>
              <h2
                className="text-white text-xl font-bold"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                Coach Access Request
              </h2>
              <p
                className="text-white/45 text-sm mt-2"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
              >
                A wellness coach is requesting access to your WealthCare 360 profile.
              </p>
            </div>

            {/* Coach info */}
            <div
              className="rounded-2xl p-4"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0"
                  style={{ background: "linear-gradient(135deg, #7C3AED, #4F46E5)" }}
                >
                  {(tokenInfo.coachName ?? "C")[0]?.toUpperCase()}
                </div>
                <div>
                  <div
                    className="text-white font-semibold text-sm"
                    style={{ fontFamily: "'DM Sans', sans-serif" }}
                  >
                    {tokenInfo.coachName ?? "Your Wellness Coach"}
                  </div>
                  <div
                    className="text-white/35 text-xs"
                    style={{ fontFamily: "'DM Sans', sans-serif" }}
                  >
                    Certified Wellness Coach
                  </div>
                </div>
              </div>
            </div>

            {/* What they can see */}
            <div>
              <p
                className="text-white/40 text-xs uppercase tracking-widest mb-3"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
              >
                If you approve, they can view:
              </p>
              <div className="space-y-2">
                {[
                  { icon: "🎯", text: "Your wellness goals and progress" },
                  { icon: "📊", text: "Daily check-in scores and trends" },
                  { icon: "📝", text: "Your wellness profile and dimensions" },
                  { icon: "💬", text: "Send and receive messages with you" },
                ].map((item) => (
                  <div key={item.text} className="flex items-center gap-3">
                    <span className="text-sm">{item.icon}</span>
                    <span
                      className="text-white/60 text-sm"
                      style={{ fontFamily: "'DM Sans', sans-serif" }}
                    >
                      {item.text}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Privacy note */}
            <div
              className="rounded-xl p-3"
              style={{ background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.15)" }}
            >
              <p
                className="text-emerald-300/70 text-xs"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
              >
                🔒 You can revoke access at any time from{" "}
                <strong className="text-emerald-300/90">Settings → Coach Access</strong>. Financial account data is never shared with coaches.
              </p>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <button
                onClick={() => denyAccess.mutate({ token: token! })}
                disabled={denyAccess.isPending}
                className="flex-1 py-3 rounded-2xl text-sm font-semibold text-white/50 hover:text-white/70 transition-colors"
                style={{ border: "1px solid rgba(255,255,255,0.1)", fontFamily: "'DM Sans', sans-serif" }}
              >
                Decline
              </button>
              <button
                onClick={() => acceptAccess.mutate({ token: token! })}
                disabled={acceptAccess.isPending}
                className="flex-1 py-3 rounded-2xl text-sm font-bold text-white"
                style={{
                  background: "linear-gradient(135deg, #7C3AED, #4F46E5)",
                  boxShadow: "0 8px 24px rgba(124,58,237,0.35)",
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                }}
              >
                {acceptAccess.isPending ? "Granting..." : "Grant Access ✓"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
