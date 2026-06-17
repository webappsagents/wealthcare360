/**
 * WealthCare 360 — AppShell
 * Phone frame wrapper with real-time sky background, status bar, and bottom nav.
 * All screens are rendered inside this shell.
 */
import { ReactNode, useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useTimeTheme } from "@/contexts/TimeThemeContext";
import { Sun, Moon, LayoutDashboard, Heart, Bell, User, TrendingUp, UserCheck, FileText, CreditCard, MessageCircle, Watch, BarChart2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";

interface AppShellProps {
  children: ReactNode;
  /** If true, hides the bottom nav (used on auth/onboarding screens) */
  hideNav?: boolean;
  /** Override the gradient for dimension pages */
  gradientOverride?: string;
}

const NAV_ITEMS = [
  { path: "/dashboard",     icon: LayoutDashboard, label: "Home"     },
  { path: "/wellness",      icon: Heart,           label: "Wellness" },
  { path: "/trends",        icon: BarChart2,        label: "Trends"   },
  { path: "/devices",       icon: Watch,           label: "Devices"  },
  { path: "/profile",       icon: User,            label: "Profile"  },
];

export default function AppShell({ children, hideNav = false, gradientOverride }: AppShellProps) {
  const theme = useTimeTheme();
  const [location, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();

  // Poll for unread messages from coaches every 30 seconds
  const { data: unreadData } = trpc.coach.getUnreadMessageCount.useQuery(undefined, {
    enabled: isAuthenticated,
    refetchInterval: 30_000,
    retry: false,
  });
  const unreadCount = unreadData?.count ?? 0;

  const bg = gradientOverride ?? theme.gradient;
  const isDark = gradientOverride ? true : theme.isDark;

  return (
    <div
      className="min-h-screen flex items-center justify-center"
      style={{ background: isDark ? "#020818" : "#C8E8FA" }}
    >
      {/* Outer ambient glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isDark
            ? "radial-gradient(ellipse 60% 50% at 50% 0%, rgba(91,95,239,0.12) 0%, transparent 65%)"
            : "radial-gradient(ellipse 60% 50% at 50% 0%, rgba(37,99,235,0.08) 0%, transparent 65%)",
        }}
      />

      {/* Phone frame */}
      <div className="phone-frame relative z-10" style={{ background: "transparent" }}>
        {/* Sky background — smooth CSS transition */}
        <div
          className="absolute inset-0 rounded-[44px] overflow-hidden"
          style={{
            background: bg,
            transition: "background 4s ease",
          }}
        />

        {/* Subtle star layer for dark phases */}
        {isDark && (
          <div className="absolute inset-0 rounded-[44px] overflow-hidden pointer-events-none">
            {STARS.map((s, i) => (
              <div
                key={i}
                className="absolute rounded-full"
                style={{
                  left: `${s.x}%`,
                  top: `${s.y}%`,
                  width: s.r,
                  height: s.r,
                  background: "rgba(255,255,255,0.7)",
                  animation: `wc-star-twinkle ${s.d}s ease-in-out infinite ${s.delay}s`,
                }}
              />
            ))}
          </div>
        )}

        {/* Screen content */}
        <div className="screen flex flex-col relative z-10" style={{ minHeight: 844 }}>

          {/* Status bar */}
          <div
            className="flex items-center justify-between px-8 pt-14 pb-2 flex-shrink-0"
            style={{ color: isDark ? "rgba(255,255,255,0.7)" : "rgba(0,30,60,0.65)" }}
          >
            <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, fontWeight: 600 }}>
              {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
            <div className="flex items-center gap-1.5">
              {/* Phase label */}
              <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, opacity: 0.6, letterSpacing: "0.05em" }}>
                {theme.phase}
              </span>
              {/* Manual override toggle */}
              <button
                onClick={() =>
                  theme.setManualOverride(
                    theme.manualOverride === "dark" ? "light" :
                    theme.manualOverride === "light" ? null :
                    theme.isDark ? "light" : "dark"
                  )
                }
                className="w-7 h-7 rounded-full flex items-center justify-center transition-all"
                style={{
                  background: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,30,80,0.1)",
                }}
              >
                {isDark
                  ? <Sun size={13} color={isDark ? "rgba(255,255,255,0.8)" : "rgba(0,30,80,0.7)"} />
                  : <Moon size={13} color="rgba(0,30,80,0.7)" />
                }
              </button>
            </div>
          </div>

          {/* Page content */}
          <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "none" }}>
            {children}
          </div>

          {/* Bottom navigation */}
          {!hideNav && (
            <div
              className="flex-shrink-0 px-4 pb-8 pt-2"
              style={{
                background: isDark
                  ? "linear-gradient(to top, rgba(2,8,24,0.95) 0%, rgba(2,8,24,0.7) 100%)"
                  : "linear-gradient(to top, rgba(200,232,250,0.95) 0%, rgba(200,232,250,0.5) 100%)",
                backdropFilter: "blur(12px)",
              }}
            >
              <div
                className="flex items-center justify-around rounded-2xl py-2 px-2"
                style={{
                  background: isDark ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.55)",
                  border: `1px solid ${isDark ? "rgba(255,255,255,0.1)" : "rgba(100,160,220,0.2)"}`,
                  backdropFilter: "blur(20px)",
                }}
              >
                {NAV_ITEMS.map(({ path, icon: Icon, label }) => {
                  const active = location === path || (path !== "/dashboard" && location.startsWith(path));
                  // Show unread badge on the Profile tab (which leads to Settings → Coach Access messages)
                  const showBadge = path === "/profile" && unreadCount > 0;
                  return (
                    <button
                      key={path}
                      onClick={() => setLocation(path)}
                      className="flex flex-col items-center gap-1 py-1.5 px-3 rounded-xl transition-all relative"
                      style={{
                        background: active
                          ? isDark ? "rgba(129,140,248,0.18)" : "rgba(37,99,235,0.12)"
                          : "transparent",
                      }}
                    >
                      {/* Icon with optional badge */}
                      <div className="relative">
                        <Icon
                          size={20}
                          color={
                            active
                              ? isDark ? "#818CF8" : "#2563EB"
                              : isDark ? "rgba(255,255,255,0.4)" : "rgba(0,30,80,0.4)"
                          }
                          strokeWidth={active ? 2.2 : 1.8}
                        />
                        {showBadge && (
                          <span
                            className="absolute -top-1 -right-1 flex items-center justify-center rounded-full text-white font-bold"
                            style={{
                              background: "#EF4444",
                              minWidth: unreadCount > 9 ? 16 : 14,
                              height: unreadCount > 9 ? 16 : 14,
                              fontSize: 8,
                              lineHeight: 1,
                              padding: "0 2px",
                            }}
                          >
                            {unreadCount > 99 ? "99+" : unreadCount}
                          </span>
                        )}
                      </div>
                      <span
                        style={{
                          fontFamily: "'DM Sans', sans-serif",
                          fontSize: 9.5,
                          fontWeight: active ? 600 : 400,
                          color: active
                            ? isDark ? "#818CF8" : "#2563EB"
                            : isDark ? "rgba(255,255,255,0.4)" : "rgba(0,30,80,0.4)",
                        }}
                      >
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Star twinkle keyframes */}
      <style>{`
        @keyframes wc-star-twinkle {
          0%, 100% { opacity: 0.3; transform: scale(1); }
          50%       { opacity: 1;   transform: scale(1.4); }
        }
      `}</style>
    </div>
  );
}

// ─── Static star positions (deterministic) ───────────────────────────────────
const STARS = Array.from({ length: 40 }, (_, i) => ({
  x: ((i * 73 + 17) % 100),
  y: ((i * 47 + 11) % 55),
  r: i % 3 === 0 ? 2 : 1.5,
  d: 2.5 + (i % 5) * 0.6,
  delay: (i % 7) * 0.4,
}));
