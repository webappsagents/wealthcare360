/**
 * WealthCare 360 — Sign In
 * Design: Obsidian Premium — clean, focused login screen
 */
import { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Eye, EyeOff, ChevronLeft, Fingerprint } from "lucide-react";

const LOGO_URL = "https://d2xsxph8kpxj0f.cloudfront.net/310519663371093544/kc2fNgVHt3C36CX4a6MXzp/WealthCare-Logoofficial_e83533c9.png";
const SPLASH_BG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663371093544/kc2fNgVHt3C36CX4a6MXzp/splash-screen-VVHYBPdMV47QGQ2wsSk6vg.webp";

export default function SignIn() {
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    if (!email.trim() || !password.trim()) {
      setError("Please enter your email and password.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed. Please try again.");
        return;
      }
      // Read returnTo from query string if present
      const params = new URLSearchParams(window.location.search);
      const returnTo = params.get("returnTo") || "/dashboard";
      window.location.href = returnTo;
    } catch {
      setError("Network error. Please check your connection.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    window.location.href = "/api/auth/google?returnTo=/dashboard";
  };

  const handleAppleSignIn = () => {
    window.location.href = "/api/auth/apple?returnTo=/dashboard";
  };

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "#050810" }}>
      <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 80% 50% at 50% 0%, rgba(91,95,239,0.1) 0%, transparent 60%)" }} />

      <div className="phone-frame relative z-10" style={{ background: "#0A0E1A" }}>
        <div className="screen flex flex-col" style={{ height: 844 }}>

          {/* Top image strip */}
          <div className="relative flex-shrink-0" style={{ height: 220 }}>
            <img src={SPLASH_BG} alt="" className="w-full h-full object-cover" style={{ objectPosition: "center 30%" }} />
            <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(10,14,26,0.3) 0%, rgba(10,14,26,1) 100%)" }} />
            <button
              onClick={() => setLocation("/")}
              className="absolute top-14 left-6 w-9 h-9 rounded-full flex items-center justify-center"
              style={{ background: "rgba(0,0,0,0.4)", backdropFilter: "blur(8px)" }}
            >
              <ChevronLeft size={18} color="white" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 flex flex-col px-8 pt-2 pb-10">
            {/* Logo + heading */}
            <div className="flex flex-col gap-1 mb-8 animate-slide-up-1">
              <img src={LOGO_URL} alt="WealthCare 360" className="h-7 object-contain object-left mb-2" style={{ filter: "brightness(0) invert(1)" }} />
              <h1 className="text-white font-extrabold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 26, letterSpacing: "-0.03em" }}>
                Welcome back
              </h1>
              <p className="text-white/45 text-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                Sign in to continue your journey
              </p>
            </div>

            {/* Form */}
            <div className="flex flex-col gap-4 flex-1 animate-slide-up-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-white/50 text-xs font-semibold uppercase tracking-wider" style={{ fontFamily: "'DM Sans', sans-serif" }}>Email</label>
                <input
                  className="input-dark"
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-white/50 text-xs font-semibold uppercase tracking-wider" style={{ fontFamily: "'DM Sans', sans-serif" }}>Password</label>
                  <button className="text-indigo-400 text-xs font-semibold" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    className="input-dark pr-12"
                    type={showPassword ? "text" : "password"}
                    placeholder="Your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* Biometric option */}
              <div className="flex items-center gap-3 p-4 rounded-2xl cursor-pointer hover:opacity-80 transition-opacity" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "rgba(91,95,239,0.15)" }}>
                  <Fingerprint size={20} color="#818CF8" />
                </div>
                <div>
                  <p className="text-white/80 text-sm font-semibold" style={{ fontFamily: "'DM Sans', sans-serif" }}>Use Face ID / Touch ID</p>
                  <p className="text-white/35 text-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>Sign in instantly with biometrics</p>
                </div>
              </div>
            </div>

            {/* CTA */}
            <div className="flex flex-col gap-3 animate-slide-up-3">
              {error && (
                <div className="px-4 py-3 rounded-xl text-sm text-red-300 text-center" style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.2)" }}>
                  {error}
                </div>
              )}
              <motion.button
                className="w-full py-4 rounded-2xl font-bold text-base text-white relative overflow-hidden"
                style={{
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  background: loading ? "rgba(91,95,239,0.5)" : "linear-gradient(135deg, #5B5FEF, #818CF8)",
                  boxShadow: "0 8px 32px rgba(91,95,239,0.4)",
                  fontSize: 16,
                }}
                onClick={handleSignIn}
                whileTap={{ scale: 0.97 }}
                disabled={loading}
              >
                {loading ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    Signing in...
                  </div>
                ) : "Sign In"}
              </motion.button>

              <div className="flex items-center gap-3">
                <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.08)" }} />
                <span className="text-white/30 text-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>or</span>
                <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.08)" }} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={handleGoogleSignIn}
                  className="flex items-center justify-center gap-2 py-3 rounded-2xl font-semibold text-white/70 text-sm hover:text-white transition-colors"
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)", fontFamily: "'DM Sans', sans-serif" }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                  </svg>
                  Continue with Google
                </button>
                <button
                  onClick={handleAppleSignIn}
                  className="flex items-center justify-center gap-2 py-3 rounded-2xl font-semibold text-white/70 text-sm hover:text-white transition-colors"
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)", fontFamily: "'DM Sans', sans-serif" }}
                >
                  <svg width="14" height="16" viewBox="0 0 814 1000" fill="white">
                    <path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76 0-103.7 40.8-165.9 40.8s-105-57.8-155.5-127.4C46 376.7 0 246.2 0 121.4c0-73.4 25.5-141.4 71.8-189.4C117.2 85.6 173.6 58.4 234 58.4c65.4 0 117.9 43.4 158.4 43.4 39 0 100.3-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z"/>
                  </svg>
                  Continue with Apple
                </button>
              </div>

              <p className="text-center text-white/35 text-xs mt-1" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                Don't have an account?{" "}
                <button className="text-indigo-400 font-semibold" onClick={() => setLocation("/signup")}>Sign Up</button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
