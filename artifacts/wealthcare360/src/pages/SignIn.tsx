/**
 * WealthCare 360 — Sign In
 * Design: Obsidian Premium — clean, focused login screen
 */
import { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Eye, EyeOff, ChevronLeft, Fingerprint } from "lucide-react";
import { trpc } from "@/lib/trpc";

const LOGO_URL = "https://d2xsxph8kpxj0f.cloudfront.net/310519663371093544/kc2fNgVHt3C36CX4a6MXzp/WealthCare-Logoofficial_e83533c9.png";
const SPLASH_BG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663371093544/kc2fNgVHt3C36CX4a6MXzp/splash-screen-VVHYBPdMV47QGQ2wsSk6vg.webp";

export default function SignIn() {
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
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
      // Wait for auth state to be confirmed before navigating — no hard reload, no flash
      await utils.auth.me.refetch();
      const params = new URLSearchParams(window.location.search);
      const returnTo = params.get("returnTo") || "/dashboard";
      setLocation(returnTo);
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
