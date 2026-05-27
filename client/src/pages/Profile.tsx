/**
 * WealthCare 360 — Profile
 * Content from Figma Group12: user profile, stats, settings, linked accounts
 */
import { useState } from "react";
import { useBiometric } from "@/hooks/useBiometric";
import { Fingerprint, ScanFace } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useTimeTheme } from "@/contexts/TimeThemeContext";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import {
  User, Settings, Bell, Shield, CreditCard, HelpCircle,
  ChevronRight, Sun, Moon, Star, Award, TrendingUp, Heart,
  LogOut, Edit3, Camera, Watch, Footprints, Activity, Zap
} from "lucide-react";
import { useLocation } from "wouter";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  ResponsiveContainer, Tooltip,
  AreaChart, Area,
} from "recharts";

const WELLNESS_SCORES = [
  { label: "Physical",      score: 78, color: "#3B82F6" },
  { label: "Financial",     score: 85, color: "#10B981" },
  { label: "Emotional",     score: 72, color: "#F59E0B" },
  { label: "Social",        score: 68, color: "#EC4899" },
  { label: "Intellectual",  score: 90, color: "#8B5CF6" },
  { label: "Occupational",  score: 75, color: "#F97316" },
  { label: "Environmental", score: 82, color: "#22C55E" },
  { label: "Spiritual",     score: 70, color: "#A78BFA" },
];

const SETTINGS_SECTIONS = [
  {
    title: "Account",
    items: [
      { icon: User,       label: "Personal Information",  sub: "Name, email, phone" },
      { icon: Shield,     label: "Privacy & Security",    sub: "2FA, biometrics" },
      { icon: CreditCard, label: "Linked Accounts",       sub: "2 banks connected" },
    ],
  },
  {
    title: "Preferences",
    items: [
      { icon: Bell,       label: "Notifications",         sub: "24 active alerts" },
      { icon: Settings,   label: "App Preferences",       sub: "Theme, language" },
    ],
  },
  {
    title: "Support",
    items: [
      { icon: HelpCircle, label: "Help & Support",        sub: "FAQs, contact us" },
      { icon: Star,       label: "Rate the App",          sub: "Share your feedback" },
    ],
  },
];

// ─── Relative time helper ─────────────────────────────────────────────────────
function relativeTime(ts: number | null | undefined): string {
  if (!ts) return "Never synced";
  const diffMs = Date.now() - ts;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

// ─── Device Data Section ──────────────────────────────────────────────────────
function DeviceDataSection() {
  const theme = useTimeTheme();
  const isDark = theme.isDark;
  const [, setLocation] = useLocation();
  const connectionsQuery = trpc.devices.getConnections.useQuery();
  const latestDataQuery = trpc.devices.getLatestData.useQuery();
  const historyQuery = trpc.devices.getDeviceHistory.useQuery({ days: 7 });

  const connections = connectionsQuery.data ?? [];
  const latestData = latestDataQuery.data ?? {};
  const history = historyQuery.data ?? [];

  if (connections.length === 0) {
    return (
      <div className="mb-5">
        <h3 style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, fontWeight: 600, color: theme.textSecondary, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
          Connected Devices
        </h3>
        <button
          onClick={() => setLocation("/devices")}
          className="w-full flex items-center gap-3 px-4 py-4 rounded-2xl text-left"
          style={{ background: isDark ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.7)", border: `1px solid ${isDark ? "rgba(255,255,255,0.1)" : "rgba(100,160,220,0.18)"}` }}
        >
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: `${theme.accent}18` }}>
            <Watch size={16} color={theme.accent} />
          </div>
          <div className="flex-1">
            <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 13, fontWeight: 600, color: theme.textPrimary }}>Connect Fitbit or Oura Ring</div>
            <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: theme.textSecondary }}>Sync your wearable health data</div>
          </div>
          <ChevronRight size={15} color={theme.textSecondary} />
        </button>
      </div>
    );
  }

  return (
    <div className="mb-5">
      <div className="flex items-center justify-between mb-2">
        <h3 style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, fontWeight: 600, color: theme.textSecondary, textTransform: "uppercase", letterSpacing: "0.08em" }}>
          Connected Devices
        </h3>
        <button onClick={() => setLocation("/devices")} style={{ fontSize: 11, color: theme.accent }}>Manage</button>
      </div>
      <div className="space-y-3">
        {connections.map(conn => {
          const data = latestData[conn.provider] as Record<string, unknown> | undefined;
          const providerLabel = conn.provider === "fitbit" ? "⌚ Fitbit" : "💍 Oura Ring";
          const providerColor = conn.provider === "fitbit" ? "#00B0B9" : "#B8860B";

          // Build sparkline data for this provider
          const providerHistory = history.filter(h => h.provider === conn.provider);
          const fitbitSparkData = providerHistory.map(h => ({
            date: h.date,
            value: h.steps ?? 0,
          }));
          const ouraSparkData = providerHistory.map(h => ({
            date: h.date,
            value: h.readinessScore ?? 0,
          }));
          const sparkData = conn.provider === "fitbit" ? fitbitSparkData : ouraSparkData;
          const sparkLabel = conn.provider === "fitbit" ? "Steps (7d)" : "Readiness (7d)";
          const sparkMax = conn.provider === "fitbit" ? Math.max(...sparkData.map(d => d.value), 1) : 100;

          // Last synced from connection
          const lastSynced = (conn as Record<string, unknown>).lastSyncedAt as number | null | undefined;

          return (
            <div
              key={conn.id}
              className="rounded-2xl p-4"
              style={{ background: isDark ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.7)", border: `1px solid ${isDark ? "rgba(255,255,255,0.1)" : "rgba(100,160,220,0.18)"}` }}
            >
              {/* Header row */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span style={{ fontSize: 18 }}>{conn.provider === "fitbit" ? "⌚" : "💍"}</span>
                  <div>
                    <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 13, fontWeight: 700, color: theme.textPrimary }}>{providerLabel}</span>
                    <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: theme.textSecondary, marginTop: 1 }}>
                      Synced {relativeTime(lastSynced)}
                    </div>
                  </div>
                </div>
                <span style={{ fontSize: 10, color: providerColor, background: `${providerColor}22`, padding: "2px 8px", borderRadius: 99, border: `1px solid ${providerColor}44` }}>Connected</span>
              </div>

              {/* Metrics grid */}
              {data ? (
                <div className="grid grid-cols-3 gap-2 mb-3">
                  <div className="flex flex-col items-center p-2 rounded-xl" style={{ background: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)" }}>
                    <Footprints size={13} color="#00B0B9" />
                    <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, fontWeight: 700, color: theme.textPrimary, marginTop: 2 }}>{(data.steps as number)?.toLocaleString() ?? "—"}</span>
                    <span style={{ fontSize: 9, color: theme.textSecondary }}>Steps</span>
                  </div>
                  <div className="flex flex-col items-center p-2 rounded-xl" style={{ background: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)" }}>
                    <Heart size={13} color="#EF4444" />
                    <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, fontWeight: 700, color: theme.textPrimary, marginTop: 2 }}>{(data.restingHeartRate as number) ?? "—"}</span>
                    <span style={{ fontSize: 9, color: theme.textSecondary }}>HR bpm</span>
                  </div>
                  <div className="flex flex-col items-center p-2 rounded-xl" style={{ background: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)" }}>
                    <Moon size={13} color="#8B5CF6" />
                    <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 12, fontWeight: 700, color: theme.textPrimary, marginTop: 2 }}>
                      {(data.sleepDurationMin as number) ? `${Math.floor((data.sleepDurationMin as number) / 60)}h ${(data.sleepDurationMin as number) % 60}m` : "—"}
                    </span>
                    <span style={{ fontSize: 9, color: theme.textSecondary }}>Sleep</span>
                  </div>
                  {conn.provider === "oura" && (data.readinessScore as number) != null && (
                    <div className="col-span-3 flex items-center gap-2 p-2 rounded-xl" style={{ background: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)" }}>
                      <Activity size={13} color="#B8860B" />
                      <span style={{ fontSize: 11, color: theme.textSecondary }}>Readiness Score</span>
                      <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 15, fontWeight: 700, color: "#B8860B", marginLeft: "auto" }}>{data.readinessScore as number}</span>
                      <span style={{ fontSize: 10, color: theme.textSecondary }}>/100</span>
                    </div>
                  )}
                </div>
              ) : (
                <p style={{ fontSize: 11, color: theme.textSecondary, marginBottom: 12 }}>No data yet — tap Sync on the Devices page.</p>
              )}

              {/* 7-day sparkline chart */}
              {sparkData.length > 1 && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: theme.textSecondary }}>{sparkLabel}</span>
                    <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: providerColor }}>
                      {sparkData.length}d trend
                    </span>
                  </div>
                  <div style={{ height: 52 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={sparkData} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
                        <defs>
                          <linearGradient id={`sparkGrad-${conn.provider}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={providerColor} stopOpacity={0.35} />
                            <stop offset="100%" stopColor={providerColor} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <Area
                          type="monotone"
                          dataKey="value"
                          stroke={providerColor}
                          strokeWidth={2}
                          fill={`url(#sparkGrad-${conn.provider})`}
                          dot={false}
                          isAnimationActive={true}
                        />
                        <Tooltip
                          contentStyle={{
                            background: isDark ? "#1C2333" : "#fff",
                            border: "none",
                            borderRadius: 8,
                            fontSize: 11,
                            color: theme.textPrimary,
                            boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
                          }}
                          formatter={(v: number) => [
                            conn.provider === "fitbit" ? v.toLocaleString() : `${v}/100`,
                            conn.provider === "fitbit" ? "Steps" : "Readiness",
                          ]}
                          labelFormatter={(label: string) => label}
                          labelStyle={{ color: theme.textSecondary, fontSize: 10 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  {/* Min / Max labels */}
                  <div className="flex justify-between mt-0.5">
                    <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 9, color: theme.textSecondary }}>
                      {sparkData[0]?.date?.slice(5)}
                    </span>
                    <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 9, color: theme.textSecondary }}>
                      {sparkData[sparkData.length - 1]?.date?.slice(5)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Biometric Settings Section ──────────────────────────────────────────────
function BiometricSettingsSection() {
  const theme = useTimeTheme();
  const isDark = theme.isDark;
  const { isAvailable, isEnabled, isChecking, biometricType, setEnabled, prompt } = useBiometric();
  const [isVerifying, setIsVerifying] = useState(false);

  const card = isDark ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.7)";
  const border = isDark ? "rgba(255,255,255,0.1)" : "rgba(100,160,220,0.18)";
  const tp = theme.textPrimary;
  const ts = theme.textSecondary;

  // Don't render on web or while checking
  if (isChecking || !isAvailable) return null;

  const BiometricIcon = biometricType === "faceId" || biometricType === "face" ? ScanFace : Fingerprint;
  const label = biometricType === "faceId" ? "Face ID" : biometricType === "touchId" ? "Touch ID" : biometricType === "face" ? "Face Unlock" : "Fingerprint";

  async function handleToggle() {
    if (isEnabled) {
      // Disable — no re-auth needed
      setEnabled(false);
      return;
    }
    // Enable — require a successful biometric prompt first
    setIsVerifying(true);
    try {
      const success = await prompt(`Verify to enable ${label} login`);
      if (success) setEnabled(true);
    } finally {
      setIsVerifying(false);
    }
  }

  return (
    <div className="mb-5">
      <h3 style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, fontWeight: 600, color: ts, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
        Quick Access
      </h3>
      <div className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${border}` }}>
        <div className="flex items-center gap-3 px-4 py-3.5" style={{ background: card }}>
          <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: `${theme.accent}15` }}>
            <BiometricIcon size={15} color={theme.accent} />
          </div>
          <div className="flex-1">
            <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 13, fontWeight: 600, color: tp }}>{label} Login</div>
            <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: ts }}>
              {isEnabled ? `${label} is enabled for quick sign-in` : `Use ${label} to sign in instantly`}
            </div>
          </div>
          {/* Toggle switch */}
          <button
            onClick={handleToggle}
            disabled={isVerifying}
            aria-label={isEnabled ? `Disable ${label}` : `Enable ${label}`}
            className="relative w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none disabled:opacity-50"
            style={{ background: isEnabled ? theme.accent : isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.15)" }}
          >
            <span
              className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200"
              style={{ transform: isEnabled ? "translateX(20px)" : "translateX(0)" }}
            />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Profile() {
  const theme = useTimeTheme();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const isDark = theme.isDark;
  const card = isDark ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.7)";
  const border = isDark ? "rgba(255,255,255,0.1)" : "rgba(100,160,220,0.18)";
  const tp = theme.textPrimary;
  const ts = theme.textSecondary;

  // Derive display name and initials from auth
  const displayName = user?.name || "My Profile";
  const initials = displayName
    .split(" ")
    .map((w: string) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  const email = user?.email || "";

  const overallScore = Math.round(WELLNESS_SCORES.reduce((a, b) => a + b.score, 0) / WELLNESS_SCORES.length);

  const radarData = WELLNESS_SCORES.map(s => ({ subject: s.label.slice(0, 3), score: s.score, fullMark: 100 }));

  return (
    <AppShell>
      <div className="px-5 pb-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 22, fontWeight: 700, color: tp }}>
            Profile
          </h1>
          <div className="flex gap-2">
            {/* Light/Dark toggle */}
            <button
              onClick={() =>
                theme.setManualOverride(
                  theme.manualOverride === "dark" ? "light" :
                  theme.manualOverride === "light" ? null :
                  theme.isDark ? "light" : "dark"
                )
              }
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: card, border: `1px solid ${border}` }}
            >
              {isDark ? <Sun size={16} color={ts} /> : <Moon size={16} color={ts} />}
            </button>
            <button
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: card, border: `1px solid ${border}` }}
              onClick={() => setLocation("/settings")}
            >
              <Settings size={16} color={ts} />
            </button>
          </div>
        </div>

        {/* Avatar + name */}
        <div className="flex flex-col items-center mb-6">
          <div className="relative mb-3">
            <div className="w-20 h-20 rounded-full flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${theme.accent} 0%, #8B5CF6 100%)` }}>
              <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 28, fontWeight: 700, color: "#fff" }}>{initials}</span>
            </div>
            <button className="absolute bottom-0 right-0 w-7 h-7 rounded-full flex items-center justify-center" style={{ background: theme.accent }}>
              <Camera size={12} color="#fff" />
            </button>
          </div>
          <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 700, color: tp }}>{displayName}</h2>
          {email && <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts, marginTop: 2 }}>{email}</p>}
          <div className="flex gap-2 mt-3">
            <button className="px-4 py-1.5 rounded-xl text-xs font-semibold" style={{ background: theme.accent, color: "#fff", fontFamily: "'DM Sans', sans-serif" }}>
              <Edit3 size={11} className="inline mr-1" />Edit Profile
            </button>
            <button className="px-4 py-1.5 rounded-xl text-xs font-semibold" style={{ background: card, color: tp, border: `1px solid ${border}`, fontFamily: "'DM Sans', sans-serif" }}>
              <Award size={11} className="inline mr-1" />View Badges
            </button>
          </div>
        </div>

        {/* Overall score card */}
        <div className="rounded-2xl p-4 mb-5 flex items-center gap-4" style={{ background: `linear-gradient(135deg, ${theme.accent}22 0%, #8B5CF622 100%)`, border: `1px solid ${theme.accent}33` }}>
          <div className="flex-1">
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: ts, marginBottom: 2 }}>Overall Wellness Score</p>
            <div className="flex items-end gap-1">
              <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 36, fontWeight: 800, color: theme.accent, lineHeight: 1 }}>{overallScore}</span>
              <span style={{ fontSize: 14, color: ts, marginBottom: 4 }}>/100</span>
            </div>
            <div className="flex items-center gap-1 mt-1">
              <TrendingUp size={11} color="#00C896" />
              <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: "#00C896", fontWeight: 600 }}>+4 pts this month</span>
            </div>
          </div>
          {/* Radar chart */}
          <div style={{ width: 90, height: 90 }}>
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius={38}>
                <PolarGrid stroke={`${theme.accent}30`} />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 7, fill: ts }} />
                <Radar dataKey="score" stroke={theme.accent} fill={theme.accent} fillOpacity={0.25} />
                <Tooltip contentStyle={{ background: isDark ? "#1C2333" : "#fff", border: "none", borderRadius: 8, fontSize: 10 }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          {[
            { label: "Streak", value: "12d", icon: Zap, color: "#F59E0B" },
            { label: "Check-ins", value: "47", icon: Star, color: "#8B5CF6" },
            { label: "Goals Met", value: "89%", icon: Award, color: "#10B981" },
          ].map(stat => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="rounded-2xl p-3 flex flex-col items-center gap-1" style={{ background: card, border: `1px solid ${border}` }}>
                <Icon size={16} color={stat.color} />
                <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 16, fontWeight: 700, color: tp }}>{stat.value}</span>
                <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: ts }}>{stat.label}</span>
              </div>
            );
          })}
        </div>

        {/* Device data section with sparklines */}
        <DeviceDataSection />

        {/* Biometric Authentication Toggle */}
        <BiometricSettingsSection />

        {/* Settings sections */}
        {SETTINGS_SECTIONS.map(section => (
          <div key={section.title} className="mb-5">
            <h3 style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, fontWeight: 600, color: ts, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
              {section.title}
            </h3>
            <div className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${border}` }}>
              {section.items.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    className="w-full flex items-center gap-3 px-4 py-3.5 text-left"
                    style={{
                      background: card,
                      borderBottom: idx < section.items.length - 1 ? `1px solid ${border}` : "none",
                    }}
                    onClick={() => {}}
                  >
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: `${theme.accent}15` }}>
                      <Icon size={15} color={theme.accent} />
                    </div>
                    <div className="flex-1">
                      <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 13, fontWeight: 600, color: tp }}>{item.label}</div>
                      <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: ts }}>{item.sub}</div>
                    </div>
                    <ChevronRight size={14} color={ts} />
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {/* Logout */}
        <button
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl mb-6"
          style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)" }}
          onClick={() => {}}
        >
          <LogOut size={15} color="#EF4444" />
          <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 14, fontWeight: 600, color: "#EF4444" }}>Sign Out</span>
        </button>
      </div>
    </AppShell>
  );
}
