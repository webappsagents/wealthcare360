/**
 * WealthCare 360 — Profile
 * All profile fields are loaded from and persisted to the database via
 * trpc.profile.getProfile / trpc.profile.updateProfile / trpc.profile.uploadAvatar.
 */
import { useState, useRef, useEffect } from "react";
import { useBiometric } from "@/hooks/useBiometric";
import { Fingerprint, ScanFace } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useTimeTheme } from "@/contexts/TimeThemeContext";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import {
  User, Settings, Bell, Shield, CreditCard, HelpCircle,
  ChevronRight, Sun, Moon, Star, Award, TrendingUp, Heart,
  LogOut, Edit3, Camera, Watch, Footprints, Activity, Zap,
  Check, X, Loader2, MapPin, Phone, Briefcase, Calendar,
  Sparkles, Flame, ArrowUp,
} from "lucide-react";
import { useLocation } from "wouter";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  ResponsiveContainer, Tooltip,
  AreaChart, Area,
} from "recharts";
import { toast } from "sonner";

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

// ─── Edit Profile Modal ───────────────────────────────────────────────────────
interface EditProfileModalProps {
  open: boolean;
  onClose: () => void;
}

function EditProfileModal({ open, onClose }: EditProfileModalProps) {
  const theme = useTimeTheme();
  const isDark = theme.isDark;
  const utils = trpc.useUtils();
  const { isAuthenticated } = useAuth();
  const profileQuery = trpc.profile.getProfile.useQuery(undefined, { enabled: isAuthenticated });
  const updateMutation = trpc.profile.updateProfile.useMutation({
    onSuccess: () => {
      utils.profile.getProfile.invalidate();
      toast.success("Profile saved — your changes have been saved.");
      onClose();
    },
    onError: (err) => {
      toast.error(`Save failed: ${err.message}`);
    },
  });

  const p = profileQuery.data;
  const [form, setForm] = useState({
    displayName: "",
    bio: "",
    phone: "",
    location: "",
    birthday: "",
    pronouns: "",
    occupation: "",
  });

  // Populate form when data loads
  useEffect(() => {
    if (p) {
      setForm({
        displayName: p.displayName ?? "",
        bio: p.bio ?? "",
        phone: p.phone ?? "",
        location: p.location ?? "",
        birthday: p.birthday ?? "",
        pronouns: p.pronouns ?? "",
        occupation: p.occupation ?? "",
      });
    }
  }, [p?.displayName, p?.bio, p?.phone, p?.location, p?.birthday, p?.pronouns, p?.occupation]);

  if (!open) return null;

  const bg = isDark ? "#0F1623" : "#F0F4FA";
  const card = isDark ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.9)";
  const border = isDark ? "rgba(255,255,255,0.12)" : "rgba(100,160,220,0.2)";
  const tp = theme.textPrimary;
  const ts = theme.textSecondary;

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 12,
    border: `1px solid ${border}`,
    background: card,
    color: tp,
    fontFamily: "'DM Sans', sans-serif",
    fontSize: 13,
    outline: "none",
  };

  const fields: Array<{ key: keyof typeof form; label: string; placeholder: string; multiline?: boolean }> = [
    { key: "displayName", label: "Display Name", placeholder: "Your full name" },
    { key: "bio", label: "Bio", placeholder: "Tell your story…", multiline: true },
    { key: "phone", label: "Phone", placeholder: "+1 (555) 000-0000" },
    { key: "location", label: "Location", placeholder: "City, State" },
    { key: "birthday", label: "Birthday (YYYY-MM-DD)", placeholder: "1990-01-15" },
    { key: "pronouns", label: "Pronouns", placeholder: "they/them, she/her, he/him…" },
    { key: "occupation", label: "Occupation", placeholder: "What do you do?" },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full max-w-md rounded-t-3xl overflow-y-auto"
        style={{ background: bg, maxHeight: "90vh", padding: "24px 20px 40px" }}
      >
        {/* Handle */}
        <div className="w-10 h-1 rounded-full mx-auto mb-5" style={{ background: isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.15)" }} />

        <div className="flex items-center justify-between mb-5">
          <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 700, color: tp }}>Edit Profile</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)" }}>
            <X size={15} color={ts} />
          </button>
        </div>

        {profileQuery.isLoading ? (
          <div className="flex justify-center py-10"><Loader2 size={24} color={theme.accent} className="animate-spin" /></div>
        ) : (
          <div className="space-y-4">
            {fields.map(({ key, label, placeholder, multiline }) => (
              <div key={key}>
                <label style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, fontWeight: 600, color: ts, textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 5 }}>
                  {label}
                </label>
                {multiline ? (
                  <textarea
                    value={form[key]}
                    onChange={(e) => setForm(f => ({ ...f, [key]: e.target.value }))}
                    placeholder={placeholder}
                    rows={3}
                    style={{ ...inputStyle, resize: "none" }}
                  />
                ) : (
                  <input
                    type="text"
                    value={form[key]}
                    onChange={(e) => setForm(f => ({ ...f, [key]: e.target.value }))}
                    placeholder={placeholder}
                    style={inputStyle}
                  />
                )}
              </div>
            ))}

            <button
              onClick={() => updateMutation.mutate(form)}
              disabled={updateMutation.isPending}
              className="w-full py-3.5 rounded-2xl flex items-center justify-center gap-2 mt-2"
              style={{ background: theme.accent, color: "#fff", fontFamily: "'DM Sans', sans-serif", fontSize: 14, fontWeight: 700 }}
            >
              {updateMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
              {updateMutation.isPending ? "Saving…" : "Save Changes"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Avatar Upload ────────────────────────────────────────────────────────────
interface AvatarProps {
  avatarUrl?: string;
  initials: string;
  accent: string;
  onUpload: (base64: string, mimeType: string) => void;
  uploading: boolean;
}

function AvatarWithUpload({ avatarUrl, initials, accent, onUpload, uploading }: AvatarProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const mimeType = file.type as "image/jpeg" | "image/png" | "image/webp";
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(",")[1];
      onUpload(base64, mimeType);
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="relative mb-3">
      {avatarUrl ? (
        <img src={avatarUrl} alt="Avatar" className="w-20 h-20 rounded-full object-cover" />
      ) : (
        <div className="w-20 h-20 rounded-full flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${accent} 0%, #8B5CF6 100%)` }}>
          <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 28, fontWeight: 700, color: "#fff" }}>{initials}</span>
        </div>
      )}
      <button
        className="absolute bottom-0 right-0 w-7 h-7 rounded-full flex items-center justify-center"
        style={{ background: accent }}
        onClick={() => fileRef.current?.click()}
        disabled={uploading}
      >
        {uploading ? <Loader2 size={11} color="#fff" className="animate-spin" /> : <Camera size={12} color="#fff" />}
      </button>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleFile} />
    </div>
  );
}

// ─── Device Data Section ──────────────────────────────────────────────────────
function DeviceDataSection() {
  const theme = useTimeTheme();
  const isDark = theme.isDark;
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const connectionsQuery = trpc.devices.getConnections.useQuery(undefined, { enabled: isAuthenticated });
  const latestDataQuery = trpc.devices.getLatestData.useQuery(undefined, { enabled: isAuthenticated });
  const historyQuery = trpc.devices.getDeviceHistory.useQuery({ days: 7 }, { enabled: isAuthenticated });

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
          const providerHistory = history.filter(h => h.provider === conn.provider);
          const sparkData = providerHistory.map(h => ({
            date: h.date,
            value: conn.provider === "fitbit" ? (h.steps ?? 0) : (h.readinessScore ?? 0),
          }));
          const sparkLabel = conn.provider === "fitbit" ? "Steps (7d)" : "Readiness (7d)";
          const lastSynced = (conn as Record<string, unknown>).lastSyncedAt as number | null | undefined;

          return (
            <div key={conn.id} className="rounded-2xl p-4" style={{ background: isDark ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.7)", border: `1px solid ${isDark ? "rgba(255,255,255,0.1)" : "rgba(100,160,220,0.18)"}` }}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span style={{ fontSize: 18 }}>{conn.provider === "fitbit" ? "⌚" : "💍"}</span>
                  <div>
                    <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 13, fontWeight: 700, color: theme.textPrimary }}>{providerLabel}</span>
                    <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: theme.textSecondary, marginTop: 1 }}>Synced {relativeTime(lastSynced)}</div>
                  </div>
                </div>
                <span style={{ fontSize: 10, color: providerColor, background: `${providerColor}22`, padding: "2px 8px", borderRadius: 99, border: `1px solid ${providerColor}44` }}>Connected</span>
              </div>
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
              {sparkData.length > 1 && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: theme.textSecondary }}>{sparkLabel}</span>
                    <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: providerColor }}>{sparkData.length}d trend</span>
                  </div>
                  <div style={{ height: 52 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={sparkData} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id={`spark-${conn.provider}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={providerColor} stopOpacity={0.35} />
                            <stop offset="95%" stopColor={providerColor} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <Area type="monotone" dataKey="value" stroke={providerColor} strokeWidth={1.5} fill={`url(#spark-${conn.provider})`} dot={false} />
                        <Tooltip contentStyle={{ background: isDark ? "#1C2333" : "#fff", border: "none", borderRadius: 8, fontSize: 10 }} formatter={(v) => [v, sparkLabel]} />
                      </AreaChart>
                    </ResponsiveContainer>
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

  if (isChecking || !isAvailable) return null;

  const BiometricIcon = biometricType === "faceId" || biometricType === "face" ? ScanFace : Fingerprint;
  const label = biometricType === "faceId" ? "Face ID" : biometricType === "touchId" ? "Touch ID" : biometricType === "face" ? "Face Unlock" : "Fingerprint";
  const card = isDark ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.7)";
  const border = isDark ? "rgba(255,255,255,0.1)" : "rgba(100,160,220,0.18)";

  async function handleToggle() {
    if (isEnabled) { setEnabled(false); return; }
    setIsVerifying(true);
    try {
      const success = await prompt(`Verify to enable ${label} login`);
      if (success) setEnabled(true);
    } finally { setIsVerifying(false); }
  }

  return (
    <div className="mb-5">
      <h3 style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, fontWeight: 600, color: theme.textSecondary, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
        Quick Access
      </h3>
      <div className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${border}` }}>
        <div className="flex items-center gap-3 px-4 py-3.5" style={{ background: card }}>
          <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: `${theme.accent}15` }}>
            <BiometricIcon size={15} color={theme.accent} />
          </div>
          <div className="flex-1">
            <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 13, fontWeight: 600, color: theme.textPrimary }}>{label} Login</div>
            <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: theme.textSecondary }}>
              {isEnabled ? `${label} is enabled for quick sign-in` : `Use ${label} to sign in instantly`}
            </div>
          </div>
          <button
            onClick={handleToggle}
            disabled={isVerifying}
            className="relative w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none disabled:opacity-50"
            style={{ background: isEnabled ? theme.accent : isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.15)" }}
          >
            <span className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200" style={{ transform: isEnabled ? "translateX(20px)" : "translateX(0)" }} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Settings sections ────────────────────────────────────────────────────────
const SETTINGS_SECTIONS = [
  {
    title: "Account",
    items: [
      { icon: User,       label: "Personal Information",  sub: "Name, email, phone, goals", route: "/profile-settings" },
      { icon: Shield,     label: "Privacy & Security",    sub: "2FA, biometrics" },
      { icon: CreditCard, label: "Linked Accounts",       sub: "Banks & devices" },
    ],
  },
  {
    title: "Preferences",
    items: [
      { icon: Bell,       label: "Notifications",         sub: "Reminders & alerts" },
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

// ─── Main Profile Page ────────────────────────────────────────────────────────
export default function Profile() {
  const theme = useTimeTheme();
  const [, setLocation] = useLocation();
  const { user, logout, isAuthenticated } = useAuth();
  const isDark = theme.isDark;
  const card = isDark ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.7)";
  const border = isDark ? "rgba(255,255,255,0.1)" : "rgba(100,160,220,0.18)";
  const tp = theme.textPrimary;
  const ts = theme.textSecondary;

  const [editOpen, setEditOpen] = useState(false);
  const utils = trpc.useUtils();

  // ── Load profile from DB ──
  const profileQuery = trpc.profile.getProfile.useQuery(undefined, { enabled: isAuthenticated });
  const p = profileQuery.data;

  // ── Avatar upload ──
  const uploadAvatarMutation = trpc.profile.uploadAvatar.useMutation({
    onSuccess: () => {
      utils.profile.getProfile.invalidate();
      toast.success("Avatar updated");
    },
    onError: (err) => {
      toast.error(`Upload failed: ${err.message}`);
    },
  });

  // ── Wellness check-in data for radar ──
  const checkInQuery = trpc.wellness.getLatestCheckIn.useQuery(undefined, { enabled: isAuthenticated });
  const checkIn = checkInQuery.data;

  // ── Real stats from DB ──
  const wellnessStatsQuery = trpc.wellness.getWellnessStats.useQuery(undefined, { enabled: isAuthenticated });
  const goalsStatsQuery = trpc.goals.getWellnessStats.useQuery(undefined, { enabled: isAuthenticated });
  const streak = wellnessStatsQuery.data?.streak ?? 0;
  const totalCheckIns = wellnessStatsQuery.data?.totalCheckIns ?? 0;
  const goalsMetPercent = goalsStatsQuery.data?.goalsMetPercent ?? 0;

  // ── AI Profile Insights ──
  const insightsQuery = trpc.insights.getProfileInsights.useQuery(
    undefined,
    { enabled: isAuthenticated, staleTime: 1000 * 60 * 60 * 6, retry: false } // cache 6 hours — AI call
  );
  const insights = insightsQuery.data;

  const WELLNESS_DIMS = [
    { label: "Physical",      key: "physical",      color: "#3B82F6" },
    { label: "Financial",     key: "financial",      color: "#10B981" },
    { label: "Emotional",     key: "emotional",      color: "#F59E0B" },
    { label: "Social",        key: "social",         color: "#EC4899" },
    { label: "Intellectual",  key: "intellectual",   color: "#8B5CF6" },
    { label: "Occupational",  key: "occupational",   color: "#F97316" },
    { label: "Environmental", key: "environmental",  color: "#22C55E" },
    { label: "Spiritual",     key: "spiritual",      color: "#A78BFA" },
  ] as const;

  const STATIC_SCORES: Record<string, number> = {
    physical: 78, financial: 85, emotional: 72, social: 68,
    intellectual: 90, occupational: 75, environmental: 82, spiritual: 70,
  };

  const wellnessScores = WELLNESS_DIMS.map(d => ({
    label: d.label,
    color: d.color,
    score: checkIn ? Math.round((((checkIn as unknown) as Record<string, number>)[d.key] ?? 5) * 10) : STATIC_SCORES[d.key],
  }));

  const overallScore = Math.round(wellnessScores.reduce((a, b) => a + b.score, 0) / wellnessScores.length);
  const radarData = wellnessScores.map(s => ({ subject: s.label.slice(0, 3), score: s.score, fullMark: 100 }));

  // ── Derived display values ──
  const displayName = p?.displayName || user?.name || "My Profile";
  const initials = displayName.split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 2);
  const email = user?.email || "";
  const avatarUrl = p?.avatarUrl || user?.avatarUrl || "";

  return (
    <AppShell>
      <div className="px-5 pb-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 22, fontWeight: 700, color: tp }}>Profile</h1>
          <div className="flex gap-2">
            <button
              onClick={() => theme.setManualOverride(
                theme.manualOverride === "dark" ? "light" : theme.manualOverride === "light" ? null : theme.isDark ? "light" : "dark"
              )}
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
          <AvatarWithUpload
            avatarUrl={avatarUrl}
            initials={initials}
            accent={theme.accent}
            onUpload={(fileBase64, mimeType) => uploadAvatarMutation.mutate({ fileBase64, fileName: `avatar.${mimeType.split("/")[1]}`, mimeType: mimeType as "image/jpeg" | "image/png" | "image/webp" })}
            uploading={uploadAvatarMutation.isPending}
          />
          <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 700, color: tp }}>{displayName}</h2>
          {email && <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts, marginTop: 2 }}>{email}</p>}

          {/* Profile detail pills */}
          {p && (
            <div className="flex flex-wrap justify-center gap-2 mt-2">
              {p.location && (
                <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs" style={{ background: `${theme.accent}18`, color: theme.accent }}>
                  <MapPin size={9} />{p.location}
                </span>
              )}
              {p.occupation && (
                <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs" style={{ background: `${theme.accent}18`, color: theme.accent }}>
                  <Briefcase size={9} />{p.occupation}
                </span>
              )}
              {p.pronouns && (
                <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs" style={{ background: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)", color: ts }}>
                  {p.pronouns}
                </span>
              )}
            </div>
          )}

          {/* Bio */}
          {p?.bio && (
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: ts, textAlign: "center", marginTop: 8, maxWidth: 280, lineHeight: 1.5 }}>{p.bio}</p>
          )}

          <div className="flex gap-2 mt-3">
            <button
              className="px-4 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1"
              style={{ background: theme.accent, color: "#fff", fontFamily: "'DM Sans', sans-serif" }}
              onClick={() => setEditOpen(true)}
            >
              <Edit3 size={11} />Edit Profile
            </button>
            <button className="px-4 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1" style={{ background: card, color: tp, border: `1px solid ${border}`, fontFamily: "'DM Sans', sans-serif" }}>
              <Award size={11} />View Badges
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
              <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: "#00C896", fontWeight: 600 }}>
                {checkIn ? "From latest check-in" : "+4 pts this month"}
              </span>
            </div>
          </div>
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
            { label: "Streak",    value: streak > 0 ? `${streak}d` : "0d",  icon: Zap,   color: "#F59E0B" },
            { label: "Check-ins", value: String(totalCheckIns),               icon: Star,  color: "#8B5CF6" },
            { label: "Goals Met", value: `${goalsMetPercent}%`,               icon: Award, color: "#10B981" },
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

        {/* Profile Insights Card */}
        {insights && (
          <div
            className="rounded-3xl p-4 mb-5 relative overflow-hidden"
            style={{
              background: isDark
                ? "linear-gradient(135deg, rgba(91,95,239,0.14) 0%, rgba(167,139,250,0.08) 100%)"
                : "linear-gradient(135deg, rgba(91,95,239,0.10) 0%, rgba(167,139,250,0.06) 100%)",
              border: isDark ? "1px solid rgba(91,95,239,0.25)" : "1px solid rgba(91,95,239,0.2)",
            }}
          >
            {/* Ambient glow */}
            <div
              className="absolute -top-6 -right-6 w-24 h-24 rounded-full pointer-events-none"
              style={{ background: "radial-gradient(circle, rgba(91,95,239,0.2) 0%, transparent 70%)" }}
            />

            {/* Header */}
            <div className="flex items-center gap-2 mb-3 relative z-10">
              <div
                className="w-7 h-7 rounded-xl flex items-center justify-center"
                style={{ background: "rgba(91,95,239,0.2)", border: "1px solid rgba(91,95,239,0.35)" }}
              >
                <Sparkles size={13} color="#818CF8" />
              </div>
              <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 13, fontWeight: 700, color: tp }}>Your Wellness Insights</p>
            </div>

            {/* Personality label chip */}
            <div className="flex items-start gap-3 mb-4 relative z-10">
              <div className="flex-1">
                <div
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full mb-1.5"
                  style={{ background: "rgba(91,95,239,0.18)", border: "1px solid rgba(91,95,239,0.3)" }}
                >
                  <Sparkles size={11} color="#818CF8" />
                  <span style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 12, fontWeight: 700, color: "#818CF8" }}>
                    {insights.personalityLabel}
                  </span>
                </div>
                <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11.5, color: ts, lineHeight: 1.5 }}>
                  {insights.personalityDesc}
                </p>
              </div>
            </div>

            {/* Stat pills row */}
            <div className="grid grid-cols-2 gap-2 relative z-10">
              {/* Streak */}
              <div
                className="rounded-2xl p-3 flex items-center gap-2"
                style={{ background: isDark ? "rgba(245,158,11,0.1)" : "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.2)" }}
              >
                <Flame size={16} color="#F59E0B" />
                <div>
                  <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 15, fontWeight: 700, color: tp, lineHeight: 1 }}>
                    {insights.streak > 0 ? `${insights.streak}d` : "0d"}
                  </p>
                  <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 9.5, color: ts }}>Check-in streak</p>
                </div>
              </div>

              {/* Days as member */}
              <div
                className="rounded-2xl p-3 flex items-center gap-2"
                style={{ background: isDark ? "rgba(16,185,129,0.1)" : "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)" }}
              >
                <Star size={16} color="#10B981" />
                <div>
                  <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 15, fontWeight: 700, color: tp, lineHeight: 1 }}>
                    {insights.daysAsMember}d
                  </p>
                  <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 9.5, color: ts }}>Days as member</p>
                </div>
              </div>

              {/* Most improved */}
              {insights.mostImprovedDim && (
                <div
                  className="rounded-2xl p-3 flex items-center gap-2"
                  style={{
                    background: `${insights.mostImprovedColor}14`,
                    border: `1px solid ${insights.mostImprovedColor}30`,
                  }}
                >
                  <ArrowUp size={16} color={insights.mostImprovedColor ?? "#818CF8"} />
                  <div>
                    <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 15, fontWeight: 700, color: tp, lineHeight: 1 }}>
                      +{insights.mostImprovedDelta}%
                    </p>
                    <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 9.5, color: ts }}>
                      {insights.mostImprovedDim} (7d)
                    </p>
                  </div>
                </div>
              )}

              {/* Goals completed */}
              <div
                className="rounded-2xl p-3 flex items-center gap-2"
                style={{ background: isDark ? "rgba(139,92,246,0.1)" : "rgba(139,92,246,0.08)", border: "1px solid rgba(139,92,246,0.2)" }}
              >
                <Award size={16} color="#8B5CF6" />
                <div>
                  <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 15, fontWeight: 700, color: tp, lineHeight: 1 }}>
                    {insights.completedGoals}/{insights.totalGoals}
                  </p>
                  <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 9.5, color: ts }}>Goals completed</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Device data section */}
        <DeviceDataSection />

        {/* Biometric toggle */}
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
                    style={{ background: card, borderBottom: idx < section.items.length - 1 ? `1px solid ${border}` : "none" }}
                    onClick={() => (item as { route?: string }).route ? setLocation((item as { route?: string }).route!) : toast(`${item.label} settings are coming in a future update.`)}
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
          onClick={() => logout()}
        >
          <LogOut size={15} color="#EF4444" />
          <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 14, fontWeight: 600, color: "#EF4444" }}>Sign Out</span>
        </button>
      </div>

      {/* Edit Profile Modal */}
      <EditProfileModal open={editOpen} onClose={() => setEditOpen(false)} />
    </AppShell>
  );
}
