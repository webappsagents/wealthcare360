import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { useLocation } from "wouter";

const LOGO_URL =
  "https://d2xsxph8kpxj0f.cloudfront.net/310519663371093544/kc2fNgVHt3C36CX4a6MXzp/WealthCare-Logoofficial_e83533c9.png";

const NAV_ITEMS = [
  { icon: "🏠", label: "Overview", path: "/coach-portal/dashboard", adminOnly: false },
  { icon: "👥", label: "Clients", path: "/coach-portal/clients", adminOnly: false },
  { icon: "📅", label: "Sessions", path: "/coach-portal/sessions", adminOnly: false },
  { icon: "💬", label: "Messages", path: "/coach-portal/messages", adminOnly: false },
  { icon: "🔗", label: "Access Links", path: "/coach-portal/access", adminOnly: false },
  { icon: "⌚", label: "Device Health", path: "/admin/devices", adminOnly: true },
  { icon: "⚙️", label: "Settings", path: "/coach-portal/settings", adminOnly: false },
];

export default function CoachLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: () => {
      window.location.href = "/coach-portal";
    },
  });

  return (
    <div
      className="min-h-screen flex"
      style={{ background: "#05071A" }}
    >
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 flex flex-col transition-transform duration-300 lg:relative lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{
          background: "rgba(13,17,48,0.98)",
          borderRight: "1px solid rgba(255,255,255,0.06)",
          backdropFilter: "blur(20px)",
        }}
      >
        {/* Logo */}
        <div className="p-6 border-b border-white/5">
          <div className="flex items-center gap-3">
            <img src={LOGO_URL} alt="WealthCare 360" className="h-7 object-contain brightness-0 invert" />
          </div>
          <div className="mt-2 flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
            <span
              className="text-violet-300/60 text-xs font-semibold tracking-widest uppercase"
              style={{ fontFamily: "'DM Sans', sans-serif" }}
            >
              Coach Portal
            </span>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.filter(item => !item.adminOnly || user?.role === "admin").map((item) => {
            const isActive = location === item.path || location.startsWith(item.path + "/");
            return (
              <button
                key={item.path}
                onClick={() => { setLocation(item.path); setSidebarOpen(false); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all duration-150"
                style={{
                  background: isActive ? "rgba(124,58,237,0.15)" : "transparent",
                  border: isActive ? "1px solid rgba(124,58,237,0.3)" : "1px solid transparent",
                  color: isActive ? "#c4b5fd" : "rgba(255,255,255,0.45)",
                }}
              >
                <span className="text-base w-5 text-center">{item.icon}</span>
                <span
                  className="text-sm font-medium"
                  style={{ fontFamily: "'DM Sans', sans-serif" }}
                >
                  {item.label}
                </span>
                {item.adminOnly && (
                  <span
                    className="ml-auto text-xs px-1.5 py-0.5 rounded-md"
                    style={{ background: "rgba(124,58,237,0.2)", color: "#a78bfa", fontSize: 9, letterSpacing: "0.05em" }}
                  >
                    ADMIN
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* User profile */}
        <div className="p-4 border-t border-white/5">
          <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: "rgba(255,255,255,0.04)" }}>
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0"
              style={{ background: "linear-gradient(135deg, #7C3AED, #4F46E5)" }}
            >
              {(user?.name ?? "C")[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div
                className="text-white text-xs font-semibold truncate"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
              >
                {user?.name ?? "Coach"}
              </div>
              <div
                className="text-white/30 text-xs truncate"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
              >
                {user?.email ?? ""}
              </div>
            </div>
            <button
              onClick={() => logoutMutation.mutate()}
              className="text-white/30 hover:text-white/60 transition-colors text-xs"
              title="Sign out"
            >
              ↩
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile topbar */}
        <div
          className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-white/5"
          style={{ background: "rgba(13,17,48,0.98)" }}
        >
          <button
            onClick={() => setSidebarOpen(true)}
            className="w-8 h-8 flex flex-col items-center justify-center gap-1.5"
          >
            <span className="w-5 h-0.5 bg-white/60 rounded-full" />
            <span className="w-5 h-0.5 bg-white/60 rounded-full" />
            <span className="w-5 h-0.5 bg-white/60 rounded-full" />
          </button>
          <img src={LOGO_URL} alt="WealthCare 360" className="h-6 object-contain brightness-0 invert" />
          <div className="w-8" />
        </div>

        {/* Page content */}
        <main className="flex-1 p-6 lg:p-8 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
