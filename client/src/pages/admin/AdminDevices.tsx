/**
 * WealthCare 360 — Admin Devices Panel
 * Admin/support view of all connected devices across all users,
 * with per-user health data drill-down and sync statistics.
 */

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import {
  Watch, Users, RefreshCw, ChevronDown, ChevronUp,
  Activity, Heart, Moon, Footprints, Flame, Shield,
  AlertCircle, CheckCircle2, Loader2, ArrowLeft,
  TrendingUp, Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fmtSleep(min: number | null | undefined) {
  if (!min) return "—";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h}h ${m}m`;
}

function fmtDate(d: Date | null | undefined) {
  if (!d) return "Never";
  return new Date(d).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function timeAgo(d: Date | null | undefined) {
  if (!d) return "Never";
  const diff = Date.now() - new Date(d).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const PROVIDER_META = {
  fitbit: { color: "#00B0B9", emoji: "⌚", label: "Fitbit" },
  oura: { color: "#B8860B", emoji: "💍", label: "Oura Ring" },
} as const;

// ─── Stat card ────────────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, color }: {
  icon: React.ElementType; label: string; value: number | string; color: string;
}) {
  return (
    <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex items-center gap-3">
      <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: `${color}22` }}>
        <Icon size={18} style={{ color }} />
      </div>
      <div>
        <p className="text-xs text-white/40">{label}</p>
        <p className="text-xl font-bold text-white">{value}</p>
      </div>
    </div>
  );
}

// ─── User device row ──────────────────────────────────────────────────────────
function UserDeviceRow({ conn }: {
  conn: {
    connectionId: number;
    userId: number;
    userName: string | null;
    userEmail: string | null;
    provider: "fitbit" | "oura";
    displayName: string | null;
    isActive: boolean;
    lastSyncedAt: Date | null;
    connectedAt: Date;
    scopes: string | null;
  };
}) {
  const [expanded, setExpanded] = useState(false);
  const meta = PROVIDER_META[conn.provider];

  const dataQuery = trpc.devices.adminGetUserDeviceData.useQuery(
    { userId: conn.userId, days: 7 },
    { enabled: expanded }
  );

  const latestRecord = dataQuery.data?.[0];

  return (
    <motion.div
      layout
      className="rounded-xl border border-white/10 bg-white/3 overflow-hidden"
    >
      {/* Row header */}
      <button
        className="w-full p-4 flex items-center gap-3 text-left hover:bg-white/5 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        {/* Provider badge */}
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center text-lg shrink-0"
          style={{ background: `${meta.color}22`, border: `1px solid ${meta.color}33` }}
        >
          {meta.emoji}
        </div>

        {/* User info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-white truncate">
              {conn.userName ?? "Unknown User"}
            </span>
            <Badge
              className="text-[10px] py-0 px-1.5 shrink-0"
              style={{ background: `${meta.color}22`, color: meta.color, borderColor: `${meta.color}44` }}
            >
              {meta.label}
            </Badge>
            {conn.isActive ? (
              <Badge className="text-[10px] py-0 px-1.5 bg-emerald-500/20 text-emerald-400 border-emerald-500/30 shrink-0">
                Active
              </Badge>
            ) : (
              <Badge className="text-[10px] py-0 px-1.5 bg-red-500/20 text-red-400 border-red-500/30 shrink-0">
                Disconnected
              </Badge>
            )}
          </div>
          <p className="text-xs text-white/40 truncate">{conn.userEmail ?? "—"}</p>
        </div>

        {/* Sync info */}
        <div className="text-right shrink-0 hidden sm:block">
          <p className="text-xs text-white/60">{timeAgo(conn.lastSyncedAt)}</p>
          <p className="text-[10px] text-white/30">Last sync</p>
        </div>

        {/* Expand icon */}
        <div className="shrink-0 text-white/30">
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </button>

      {/* Expanded detail */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <Separator className="bg-white/8" />
            <div className="p-4 space-y-4">
              {/* Connection metadata */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-white/40">Provider Account</p>
                  <p className="text-white/80 font-medium">{conn.displayName ?? "—"}</p>
                </div>
                <div>
                  <p className="text-white/40">Connected</p>
                  <p className="text-white/80 font-medium">{fmtDate(conn.connectedAt)}</p>
                </div>
                <div>
                  <p className="text-white/40">Last Synced</p>
                  <p className="text-white/80 font-medium">{fmtDate(conn.lastSyncedAt)}</p>
                </div>
                <div>
                  <p className="text-white/40">Scopes</p>
                  <p className="text-white/60 text-[10px] leading-relaxed">{conn.scopes ?? "—"}</p>
                </div>
              </div>

              {/* Latest health metrics */}
              <div>
                <p className="text-[11px] text-white/40 uppercase tracking-wider mb-2">Latest Health Data</p>
                {dataQuery.isLoading ? (
                  <div className="grid grid-cols-3 gap-2">
                    {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-14 rounded-lg bg-white/5" />)}
                  </div>
                ) : latestRecord ? (
                  <div className="space-y-2">
                    <p className="text-[10px] text-white/30">Date: {latestRecord.date}</p>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-2 rounded-lg bg-white/5 border border-white/8 text-center">
                        <Footprints size={12} className="mx-auto mb-1 text-cyan-400" />
                        <p className="text-sm font-bold text-white">{latestRecord.steps?.toLocaleString() ?? "—"}</p>
                        <p className="text-[10px] text-white/40">Steps</p>
                      </div>
                      <div className="p-2 rounded-lg bg-white/5 border border-white/8 text-center">
                        <Heart size={12} className="mx-auto mb-1 text-red-400" />
                        <p className="text-sm font-bold text-white">{latestRecord.restingHeartRate ?? "—"}</p>
                        <p className="text-[10px] text-white/40">HR bpm</p>
                      </div>
                      <div className="p-2 rounded-lg bg-white/5 border border-white/8 text-center">
                        <Moon size={12} className="mx-auto mb-1 text-purple-400" />
                        <p className="text-sm font-bold text-white">{fmtSleep(latestRecord.sleepDurationMin)}</p>
                        <p className="text-[10px] text-white/40">Sleep</p>
                      </div>
                      {conn.provider === "fitbit" && (
                        <>
                          <div className="p-2 rounded-lg bg-white/5 border border-white/8 text-center">
                            <Activity size={12} className="mx-auto mb-1 text-emerald-400" />
                            <p className="text-sm font-bold text-white">{latestRecord.hrv ? Math.round(latestRecord.hrv) : "—"}</p>
                            <p className="text-[10px] text-white/40">HRV ms</p>
                          </div>
                          <div className="p-2 rounded-lg bg-white/5 border border-white/8 text-center">
                            <Flame size={12} className="mx-auto mb-1 text-orange-400" />
                            <p className="text-sm font-bold text-white">{latestRecord.caloriesBurned ?? "—"}</p>
                            <p className="text-[10px] text-white/40">Calories</p>
                          </div>
                          <div className="p-2 rounded-lg bg-white/5 border border-white/8 text-center">
                            <Zap size={12} className="mx-auto mb-1 text-yellow-400" />
                            <p className="text-sm font-bold text-white">{latestRecord.activeMinutes ?? "—"}</p>
                            <p className="text-[10px] text-white/40">Active min</p>
                          </div>
                        </>
                      )}
                      {conn.provider === "oura" && (
                        <>
                          <div className="p-2 rounded-lg bg-white/5 border border-white/8 text-center">
                            <TrendingUp size={12} className="mx-auto mb-1 text-amber-400" />
                            <p className="text-sm font-bold text-white">{latestRecord.readinessScore ?? "—"}</p>
                            <p className="text-[10px] text-white/40">Readiness</p>
                          </div>
                          <div className="p-2 rounded-lg bg-white/5 border border-white/8 text-center">
                            <Moon size={12} className="mx-auto mb-1 text-indigo-400" />
                            <p className="text-sm font-bold text-white">{latestRecord.sleepScore ?? "—"}</p>
                            <p className="text-[10px] text-white/40">Sleep score</p>
                          </div>
                          <div className="p-2 rounded-lg bg-white/5 border border-white/8 text-center">
                            <Flame size={12} className="mx-auto mb-1 text-orange-400" />
                            <p className="text-sm font-bold text-white">{latestRecord.caloriesBurned ?? "—"}</p>
                            <p className="text-[10px] text-white/40">Calories</p>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-white/30 text-xs py-2">
                    <AlertCircle size={12} />
                    <span>No health data synced yet for this user.</span>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─── Main admin panel ─────────────────────────────────────────────────────────
export default function AdminDevices() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  const [filterProvider, setFilterProvider] = useState<"all" | "fitbit" | "oura">("all");
  const [search, setSearch] = useState("");

  const statsQuery = trpc.devices.adminGetStats.useQuery(undefined, { enabled: user?.role === "admin" });
  const connectionsQuery = trpc.devices.adminGetAllConnections.useQuery(undefined, { enabled: user?.role === "admin" });

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0E1A] flex items-center justify-center">
        <Loader2 size={24} className="animate-spin text-white/40" />
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#0A0E1A] flex flex-col items-center justify-center gap-4 px-6">
        <Shield size={40} className="text-red-400" />
        <p className="text-white font-semibold">Admin access required</p>
        <p className="text-white/40 text-sm text-center">This panel is restricted to WealthCare 360 administrators.</p>
        <Button variant="outline" onClick={() => navigate("/dashboard")} className="border-white/20 text-white/70">
          Back to Dashboard
        </Button>
      </div>
    );
  }

  const allConnections = connectionsQuery.data ?? [];
  const filtered = allConnections.filter(c => {
    const matchProvider = filterProvider === "all" || c.provider === filterProvider;
    const q = search.toLowerCase();
    const matchSearch = !q || (c.userName ?? "").toLowerCase().includes(q) || (c.userEmail ?? "").toLowerCase().includes(q);
    return matchProvider && matchSearch;
  });

  const stats = statsQuery.data;

  return (
    <div className="min-h-screen bg-[#0A0E1A] px-4 py-6 pb-24">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <button
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-1.5 text-white/40 text-xs mb-4 hover:text-white/70 transition-colors"
        >
          <ArrowLeft size={14} />
          Dashboard
        </button>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500/30 to-purple-500/30 border border-violet-500/30 flex items-center justify-center">
              <Watch size={18} className="text-violet-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Device Connections</h1>
              <p className="text-xs text-white/40">Admin support panel — all user wearables</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="text-xs gap-1.5 border-white/10 text-white/60 hover:text-white"
              onClick={() => navigate("/admin/financial-data")}
            >
              Financial Data
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-xs gap-1.5 border-white/10 text-white/60 hover:text-white"
              onClick={() => navigate("/admin/users")}
            >
              <Users size={13} />
              Users
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Stats row */}
      {statsQuery.isLoading ? (
        <div className="grid grid-cols-2 gap-3 mb-6">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl bg-white/5" />)}
        </div>
      ) : stats && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 gap-3 mb-6"
        >
          <StatCard icon={Users} label="Total Connected" value={stats.totalConnections} color="#8B5CF6" />
          <StatCard icon={RefreshCw} label="Synced Today" value={stats.syncedToday} color="#10B981" />
          <StatCard icon={Watch} label="Fitbit Users" value={stats.fitbitCount} color="#00B0B9" />
          <StatCard icon={Watch} label="Oura Users" value={stats.ouraCount} color="#B8860B" />
        </motion.div>
      )}

      {/* Filters */}
      <div className="flex gap-2 mb-4">
        <input
          type="text"
          placeholder="Search by name or email…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="flex-1 h-9 px-3 rounded-lg bg-white/8 border border-white/15 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-white/30"
        />
        <div className="flex gap-1.5">
          {(["all", "fitbit", "oura"] as const).map(p => (
            <button
              key={p}
              onClick={() => setFilterProvider(p)}
              className={`px-3 h-9 rounded-lg text-xs font-medium transition-colors ${
                filterProvider === p
                  ? "bg-white/15 text-white"
                  : "bg-white/5 text-white/40 hover:bg-white/10"
              }`}
            >
              {p === "all" ? "All" : p === "fitbit" ? "⌚ Fitbit" : "💍 Oura"}
            </button>
          ))}
        </div>
      </div>

      {/* Connections list */}
      {connectionsQuery.isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl bg-white/5" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-white/30">
          <Watch size={32} />
          <p className="text-sm">No device connections found</p>
          {search && <p className="text-xs">Try clearing your search filter</p>}
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="space-y-3"
        >
          <p className="text-xs text-white/30 mb-2">{filtered.length} connection{filtered.length !== 1 ? "s" : ""}</p>
          {filtered.map(conn => (
            <UserDeviceRow key={conn.connectionId} conn={conn as Parameters<typeof UserDeviceRow>[0]["conn"]} />
          ))}
        </motion.div>
      )}
    </div>
  );
}
