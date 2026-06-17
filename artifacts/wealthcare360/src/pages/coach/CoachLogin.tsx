import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { useEffect } from "react";
import { useLocation } from "wouter";

const LOGO_URL =
  "https://d2xsxph8kpxj0f.cloudfront.net/310519663371093544/kc2fNgVHt3C36CX4a6MXzp/WealthCare-Logoofficial_e83533c9.png";

const DIMENSIONS = [
  { color: "#3B82F6", label: "Physical" },
  { color: "#10B981", label: "Financial" },
  { color: "#F59E0B", label: "Emotional" },
  { color: "#EC4899", label: "Social" },
  { color: "#8B5CF6", label: "Intellectual" },
  { color: "#F97316", label: "Occupational" },
  { color: "#22C55E", label: "Environmental" },
  { color: "#A78BFA", label: "Spiritual" },
];

export default function CoachLogin() {
  const { user, loading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!loading && isAuthenticated && user) {
      if (user.role === "coach" || user.role === "admin") {
        setLocation("/coach-portal/dashboard");
      } else {
        // Authenticated but not a coach — show access denied
      }
    }
  }, [user, loading, isAuthenticated, setLocation]);

  const handleLogin = () => {
    window.location.href = getLoginUrl();
  };

  return (
    <div
      className="min-h-screen flex"
      style={{ background: "linear-gradient(135deg, #05071A 0%, #0D1130 50%, #05071A 100%)" }}
    >
      {/* Left Panel — Branding */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative overflow-hidden">
        {/* Animated dimension rings background */}
        <div className="absolute inset-0 pointer-events-none">
          <svg viewBox="0 0 600 700" className="w-full h-full opacity-20">
            {DIMENSIONS.map((d, i) => (
              <ellipse
                key={d.label}
                cx={300}
                cy={350}
                rx={60 + i * 28}
                ry={20 + i * 10}
                fill="none"
                stroke={d.color}
                strokeWidth="1.5"
                transform={`rotate(${i * 22.5}, 300, 350)`}
                style={{
                  animation: `orbit-${i % 2 === 0 ? "cw" : "ccw"} ${12 + i * 4}s linear infinite`,
                }}
              />
            ))}
          </svg>
        </div>

        {/* Logo */}
        <div className="relative z-10">
          <img src={LOGO_URL} alt="WealthCare 360" className="h-10 object-contain brightness-0 invert" />
        </div>

        {/* Center content */}
        <div className="relative z-10 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-violet-500/30 bg-violet-500/10">
            <div className="w-2 h-2 rounded-full bg-violet-400 animate-pulse" />
            <span className="text-violet-300 text-xs font-semibold tracking-widest uppercase">Coach Portal</span>
          </div>
          <h1 className="text-4xl font-bold text-white leading-tight" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            Empower Your<br />
            <span className="bg-gradient-to-r from-violet-400 to-blue-400 bg-clip-text text-transparent">
              Clients' Wellness
            </span>
          </h1>
          <p className="text-white/50 text-base leading-relaxed max-w-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>
            Access your client roster, manage goals across all 8 wellness dimensions, track progress, and communicate — all in one secure dashboard.
          </p>

          {/* Feature highlights */}
          <div className="space-y-3 mt-8">
            {[
              { icon: "👥", text: "Full client profile access (with permission)" },
              { icon: "🎯", text: "Add, edit & track goals per dimension" },
              { icon: "📊", text: "Wellness trend analytics & check-in history" },
              { icon: "💬", text: "Secure encrypted messaging" },
              { icon: "📅", text: "Session scheduling & notes" },
            ].map((f) => (
              <div key={f.text} className="flex items-center gap-3">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: "rgba(139,92,246,0.15)", border: "1px solid rgba(139,92,246,0.3)" }}
                >
                  <span className="text-sm">{f.icon}</span>
                </div>
                <span className="text-white/60 text-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>{f.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Dimension legend */}
        <div className="relative z-10 flex flex-wrap gap-2">
          {DIMENSIONS.map((d) => (
            <div key={d.label} className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full" style={{ background: d.color, boxShadow: `0 0 6px ${d.color}` }} />
              <span className="text-white/30 text-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>{d.label}</span>
            </div>
          ))}
        </div>

        <style>{`
          @keyframes orbit-cw { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
          @keyframes orbit-ccw { from { transform: rotate(0deg); } to { transform: rotate(-360deg); } }
        `}</style>
      </div>

      {/* Right Panel — Login */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md space-y-8">
          {/* Mobile logo */}
          <div className="lg:hidden flex justify-center">
            <img src={LOGO_URL} alt="WealthCare 360" className="h-8 object-contain brightness-0 invert" />
          </div>

          {/* Card */}
          <div
            className="rounded-2xl p-8 space-y-6"
            style={{
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.08)",
              backdropFilter: "blur(20px)",
            }}
          >
            {/* Header */}
            <div className="space-y-1">
              <div className="flex items-center gap-2 mb-4">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ background: "linear-gradient(135deg, #7C3AED, #4F46E5)" }}
                >
                  <span className="text-lg">🏥</span>
                </div>
                <div>
                  <p className="text-white/40 text-xs uppercase tracking-widest" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                    WealthCare 360
                  </p>
                  <p className="text-white font-semibold text-sm" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                    Coach Portal
                  </p>
                </div>
              </div>
              <h2 className="text-2xl font-bold text-white" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                Welcome back, Coach
              </h2>
              <p className="text-white/45 text-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                Sign in with your Manus account to access your dashboard.
              </p>
            </div>

            {/* Auth state feedback */}
            {!loading && isAuthenticated && user && user.role !== "coach" && user.role !== "admin" && (
              <div
                className="rounded-xl p-4 flex gap-3"
                style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)" }}
              >
                <span className="text-red-400 text-lg">⚠️</span>
                <div>
                  <p className="text-red-300 text-sm font-semibold">Access Restricted</p>
                  <p className="text-red-300/70 text-xs mt-0.5">
                    Your account ({user.email}) does not have coach privileges. Contact your administrator to be granted coach access.
                  </p>
                </div>
              </div>
            )}

            {/* Login button */}
            <button
              onClick={handleLogin}
              disabled={loading}
              className="w-full py-4 rounded-xl font-bold text-white text-base transition-all duration-200 active:scale-98 disabled:opacity-50"
              style={{
                background: "linear-gradient(135deg, #7C3AED 0%, #4F46E5 100%)",
                boxShadow: "0 8px 32px rgba(124,58,237,0.35)",
                fontFamily: "'Plus Jakarta Sans', sans-serif",
              }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span
                    className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin"
                  />
                  Checking session...
                </span>
              ) : isAuthenticated ? (
                "Go to Dashboard →"
              ) : (
                "Sign In with Manus →"
              )}
            </button>

            {/* Security note */}
            <div className="flex items-center gap-2 justify-center">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M6 1L10 3V6C10 8.5 8 10.5 6 11C4 10.5 2 8.5 2 6V3L6 1Z" stroke="#4ade80" strokeWidth="1" fill="rgba(74,222,128,0.1)" />
              </svg>
              <span className="text-white/25 text-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                256-bit encrypted · HIPAA-aligned · SOC 2 compliant
              </span>
            </div>
          </div>

          {/* Footer */}
          <p className="text-center text-white/20 text-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>
            Not a coach?{" "}
            <a href="/" className="text-violet-400/60 hover:text-violet-400 transition-colors">
              Return to app
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
