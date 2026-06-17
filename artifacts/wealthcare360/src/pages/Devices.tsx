/**
 * WealthCare 360 — Devices Page
 * Allows users to connect Fitbit and Oura Ring via OAuth,
 * trigger manual data syncs, and view their latest health metrics.
 */

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";
import { useLocation } from "wouter";
import {
  Activity, Heart, Moon, Zap, RefreshCw, Link2, Link2Off,
  CheckCircle2, AlertCircle, Loader2, ChevronRight, Watch,
  Footprints, Flame, Clock, TrendingUp, Droplets, Building2, DollarSign, Unlink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

// ─── Provider metadata ────────────────────────────────────────────────────────
const PROVIDERS = {
  fitbit: {
    name: "Fitbit",
    tagline: "Activity, sleep & heart rate tracking",
    color: "#00B0B9",
    bgGradient: "from-[#00B0B9]/20 to-[#00B0B9]/5",
    borderColor: "border-[#00B0B9]/30",
    logo: "https://d2xsxph8kpxj0f.cloudfront.net/310519663371093544/kc2fNgVHt3C36CX4a6MXzp/fitbit-logo_placeholder.svg",
    emoji: "⌚",
    scopes: ["Steps & Activity", "Heart Rate", "Sleep Analysis", "Body Weight", "HRV"],
    helpUrl: "https://dev.fitbit.com/apps/new",
  },
  oura: {
    name: "Oura Ring",
    tagline: "Readiness, sleep & recovery insights",
    color: "#B8860B",
    bgGradient: "from-amber-500/20 to-amber-500/5",
    borderColor: "border-amber-500/30",
    logo: "https://d2xsxph8kpxj0f.cloudfront.net/310519663371093544/kc2fNgVHt3C36CX4a6MXzp/oura-logo_placeholder.svg",
    emoji: "💍",
    scopes: ["Readiness Score", "Sleep Score", "Activity", "Heart Rate", "Body Temperature"],
    helpUrl: "https://cloud.ouraring.com/personal-access-tokens",
  },
} as const;

type Provider = keyof typeof PROVIDERS;

// ─── Metric display helpers ───────────────────────────────────────────────────
function fmtSleep(min: number | null | undefined) {
  if (!min) return "—";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h}h ${m}m`;
}

function fmtDate(d: Date | null | undefined) {
  if (!d) return "Never";
  return new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

// ─── Score ring ───────────────────────────────────────────────────────────────
function ScoreRing({ score, color, size = 56 }: { score: number; color: string; size?: number }) {
  const r = (size - 8) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  return (
    <svg width={size} height={size} className="rotate-[-90deg]">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={6} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={color} strokeWidth={6} strokeLinecap="round"
        strokeDasharray={circ} strokeDashoffset={offset}
        style={{ transition: "stroke-dashoffset 0.8s ease" }}
      />
      <text x="50%" y="50%" dominantBaseline="middle" textAnchor="middle"
        fill="white" fontSize={size * 0.22} fontWeight="700"
        style={{ transform: "rotate(90deg)", transformOrigin: "center", fontSize: `${size * 0.22}px` }}
        className="rotate-90 origin-center"
      >
        {String(score)}
      </text>
    </svg>
  );
}

// ─── Metric card ─────────────────────────────────────────────────────────────
function MetricCard({ icon: Icon, label, value, unit, color }: {
  icon: React.ElementType; label: string; value: string | number | null | undefined; unit?: string; color: string;
}) {
  return (
    <div className="flex flex-col gap-1 p-3 rounded-xl bg-white/5 border border-white/10">
      <div className="flex items-center gap-1.5 text-xs text-white/50">
        <Icon size={12} style={{ color }} />
        <span>{label}</span>
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-lg font-bold text-white">{value ?? "—"}</span>
        {unit && value != null && <span className="text-xs text-white/40">{unit}</span>}
      </div>
    </div>
  );
}

// ─── Relative time helper ───────────────────────────────────────────────────
function relativeTimeDev(ts: number): string {
  const diffMs = Date.now() - ts;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

// ─── Provider card ────────────────────────────────────────────────────────────
function ProviderCard({
  provider,
  connection,
  latestData,
  onConnect,
  onDisconnect,
  onSync,
  isSyncing,
  isConnecting,
}: {
  provider: Provider;
  connection?: { id: number; displayName: string | null; lastSyncedAt: Date | null; connectedAt: Date };
  latestData?: Record<string, unknown> | null;
  onConnect: () => void;
  onDisconnect: () => void;
  onSync: () => void;
  isSyncing: boolean;
  isConnecting: boolean;
}) {
  const meta = PROVIDERS[provider];
  const isConnected = !!connection;
  const data = latestData?.[provider] as Record<string, unknown> | undefined;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-2xl border ${meta.borderColor} bg-gradient-to-br ${meta.bgGradient} backdrop-blur-sm overflow-hidden`}
    >
      {/* Header */}
      <div className="p-5 flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl"
            style={{ background: `${meta.color}22`, border: `1.5px solid ${meta.color}44` }}
          >
            {meta.emoji}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-white">{meta.name}</h3>
              {isConnected && (
                <Badge className="text-[10px] py-0 px-1.5 bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                  Connected
                </Badge>
              )}
            </div>
            <p className="text-xs text-white/50 mt-0.5">{meta.tagline}</p>
            {isConnected && (
              <div className="flex items-center gap-1 mt-1">
                <Clock size={10} style={{ color: connection.lastSyncedAt ? "#00C896" : "rgba(255,255,255,0.3)" }} />
                {connection.lastSyncedAt ? (
                  <>
                    <p className="text-[11px]" style={{ color: "#00C896", fontFamily: "'DM Sans', sans-serif" }}>
                      Synced {relativeTimeDev(new Date(connection.lastSyncedAt).getTime())}
                    </p>
                    <span className="text-[10px] text-white/30">·</span>
                    <p className="text-[10px] text-white/30">{fmtDate(connection.lastSyncedAt)}</p>
                  </>
                ) : (
                  <p className="text-[11px] text-white/40">Never synced — tap Sync to start</p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end gap-2 shrink-0">
          {isConnected ? (
            <>
              <Button
                size="sm"
                variant="outline"
                className="h-8 gap-1.5 text-xs border-white/20 bg-white/5 hover:bg-white/10"
                onClick={onSync}
                disabled={isSyncing}
              >
                {isSyncing ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                Sync
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 gap-1 text-[11px] text-red-400/70 hover:text-red-400 hover:bg-red-400/10 px-2"
                onClick={onDisconnect}
              >
                <Link2Off size={11} />
                Disconnect
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              className="h-9 gap-1.5 text-xs font-semibold"
              style={{ background: meta.color, color: "#000" }}
              onClick={onConnect}
              disabled={isConnecting}
            >
              {isConnecting ? <Loader2 size={12} className="animate-spin" /> : <Link2 size={12} />}
              Connect
            </Button>
          )}
        </div>
      </div>

      {/* Scopes */}
      {!isConnected && (
        <div className="px-5 pb-4">
          <p className="text-[11px] text-white/40 mb-2">Data we'll access:</p>
          <div className="flex flex-wrap gap-1.5">
            {meta.scopes.map(s => (
              <span key={s} className="text-[11px] px-2 py-0.5 rounded-full bg-white/8 border border-white/10 text-white/60">
                {s}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Latest data */}
      <AnimatePresence>
        {isConnected && data && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <Separator className="bg-white/10" />
            <div className="p-4">
              <p className="text-[11px] text-white/40 mb-3 uppercase tracking-wider">Today's Metrics</p>
              <div className="grid grid-cols-2 gap-2">
                {provider === "fitbit" && (
                  <>
                    <MetricCard icon={Footprints} label="Steps" value={data.steps as number} color={meta.color} />
                    <MetricCard icon={Heart} label="Resting HR" value={data.restingHeartRate as number} unit="bpm" color="#EF4444" />
                    <MetricCard icon={Moon} label="Sleep" value={fmtSleep(data.sleepDurationMin as number)} color="#8B5CF6" />
                    <MetricCard icon={Activity} label="HRV" value={data.hrv ? Math.round(data.hrv as number) : null} unit="ms" color="#10B981" />
                    <MetricCard icon={Flame} label="Calories" value={data.caloriesBurned as number} unit="kcal" color="#F97316" />
                    <MetricCard icon={Clock} label="Active" value={data.activeMinutes as number} unit="min" color={meta.color} />
                  </>
                )}
                {provider === "oura" && (
                  <>
                    <div className="col-span-2 flex items-center gap-4 p-3 rounded-xl bg-white/5 border border-white/10">
                      <div>
                        <p className="text-[11px] text-white/40">Readiness</p>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="w-2 h-2 rounded-full" style={{ background: meta.color }} />
                          <span className="text-2xl font-bold text-white">{(data.readinessScore as number) ?? "—"}</span>
                          <span className="text-xs text-white/40">/100</span>
                        </div>
                      </div>
                      <Separator orientation="vertical" className="h-10 bg-white/10" />
                      <div>
                        <p className="text-[11px] text-white/40">Sleep Score</p>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="w-2 h-2 rounded-full bg-purple-400" />
                          <span className="text-2xl font-bold text-white">{(data.sleepScore as number) ?? "—"}</span>
                          <span className="text-xs text-white/40">/100</span>
                        </div>
                      </div>
                    </div>
                    <MetricCard icon={Moon} label="Sleep" value={fmtSleep(data.sleepDurationMin as number)} color="#8B5CF6" />
                    <MetricCard icon={Heart} label="Resting HR" value={data.restingHeartRate as number} unit="bpm" color="#EF4444" />
                    <MetricCard icon={Footprints} label="Steps" value={data.steps as number} color={meta.color} />
                    <MetricCard icon={Flame} label="Calories" value={data.caloriesBurned as number} unit="kcal" color="#F97316" />
                  </>
                )}
              </div>
              {data.syncedAt != null && (
                <p className="text-[10px] text-white/30 mt-3 text-right">
                  Data from {new Date(String(data.syncedAt)).toLocaleDateString()}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* No data yet */}
      {isConnected && !data && (
        <div className="px-5 pb-5">
          <Separator className="bg-white/10 mb-4" />
          <div className="flex items-center gap-2 text-white/40 text-sm">
            <AlertCircle size={14} />
            <span>No data yet — tap Sync to fetch your latest metrics.</span>
          </div>
        </div>
      )}
    </motion.div>
  );
}

// ─── Plaid bank card ─────────────────────────────────────────────────────────
function PlaidBankCard() {
  const { isAuthenticated } = useAuth();
  const accountsQuery = trpc.plaid.getLinkedAccounts.useQuery(undefined, { enabled: isAuthenticated });
  const createLinkTokenMutation = trpc.plaid.createLinkToken.useMutation();
  const exchangeMutation = trpc.plaid.exchangePublicToken.useMutation({
    onSuccess: () => {
      toast.success("Bank account linked! Syncing transactions…");
      accountsQuery.refetch();
    },
    onError: (err) => toast.error(`Link failed: ${err.message}`),
  });
  const unlinkMutation = trpc.plaid.unlinkAccount.useMutation({
    onSuccess: () => {
      toast.success("Bank account unlinked");
      accountsQuery.refetch();
    },
    onError: (err) => toast.error(`Unlink failed: ${err.message}`),
  });
  const syncMutation = trpc.plaid.syncTransactions.useMutation({
    onSuccess: (data) => {
      toast.success(data.message);
      accountsQuery.refetch();
    },
    onError: (err) => toast.error(`Sync failed: ${err.message}`),
  });

  const handleConnect = async () => {
    try {
      const { linkToken } = await createLinkTokenMutation.mutateAsync();
      // Open Plaid Link in a popup-style redirect
      // In production this would use the react-plaid-link SDK;
      // here we store the token and guide the user to the Plaid hosted flow.
      toast.info("Plaid Link token generated. In production, the Plaid Link SDK opens here.", {
        description: `Token: ${linkToken.slice(0, 20)}…`,
        duration: 6000,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Setup required: ${msg}`);
    }
  };

  const accounts = accountsQuery.data ?? [];
  const isLinked = accounts.length > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
      className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/15 to-emerald-500/5 backdrop-blur-sm overflow-hidden"
    >
      {/* Header */}
      <div className="p-5 flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl"
            style={{ background: "#10B98122", border: "1.5px solid #10B98144" }}>
            🏦
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-white">Bank Account</h3>
              {isLinked && (
                <Badge className="text-[10px] py-0 px-1.5 bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                  {accounts.length} linked
                </Badge>
              )}
            </div>
            <p className="text-xs text-white/50 mt-0.5">Spending, savings & Financial wellness score</p>
            {isLinked && (
              <div className="flex items-center gap-1 mt-1">
                <Clock size={10} className="text-emerald-400" />
                <p className="text-[11px] text-emerald-400">
                  {accounts[0].lastSyncedAt
                    ? `Synced ${relativeTimeDev(new Date(accounts[0].lastSyncedAt).getTime())}`
                    : "Never synced"}
                </p>
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-col items-end gap-2 shrink-0">
          {isLinked ? (
            <>
              <Button
                size="sm"
                variant="outline"
                className="h-8 gap-1.5 text-xs border-white/20 bg-white/5 hover:bg-white/10"
                onClick={() => syncMutation.mutate()}
                disabled={syncMutation.isPending}
              >
                {syncMutation.isPending ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                Sync
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              className="h-9 gap-1.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-black"
              onClick={handleConnect}
              disabled={createLinkTokenMutation.isPending}
            >
              {createLinkTokenMutation.isPending ? <Loader2 size={12} className="animate-spin" /> : <Link2 size={12} />}
              Connect
            </Button>
          )}
        </div>
      </div>

      {/* Scopes when not linked */}
      {!isLinked && (
        <div className="px-5 pb-4">
          <p className="text-[11px] text-white/40 mb-2">Data we'll access:</p>
          <div className="flex flex-wrap gap-1.5">
            {["Account Balances", "Transactions (120 days)", "Spending Categories", "Income Detection", "Savings Rate"].map(s => (
              <span key={s} className="text-[11px] px-2 py-0.5 rounded-full bg-white/8 border border-white/10 text-white/60">{s}</span>
            ))}
          </div>
        </div>
      )}

      {/* Linked accounts list */}
      {isLinked && (
        <>
          <Separator className="bg-white/10" />
          <div className="p-4 space-y-3">
            <p className="text-[11px] text-white/40 uppercase tracking-wider">Linked Institutions</p>
            {accounts.map((acct) => (
              <div key={acct.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="flex items-center gap-2">
                  <Building2 size={14} className="text-emerald-400" />
                  <div>
                    <p className="text-sm font-medium text-white">{acct.institutionName ?? "Unknown Bank"}</p>
                    <p className="text-[10px] text-white/40">
                      Connected {new Date(acct.connectedAt ?? acct.lastSyncedAt ?? Date.now()).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 gap-1 text-[11px] text-red-400/70 hover:text-red-400 hover:bg-red-400/10 px-2"
                  onClick={() => unlinkMutation.mutate({ itemId: acct.id })}
                  disabled={unlinkMutation.isPending}
                >
                  <Unlink size={11} />
                  Unlink
                </Button>
              </div>
            ))}
          </div>
        </>
      )}
    </motion.div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function DevicesPage() {
  const [, navigate] = useLocation();
  const [syncingProvider, setSyncingProvider] = useState<Provider | null>(null);
  const [connectingProvider, setConnectingProvider] = useState<Provider | null>(null);

  // Handle OAuth callback (?provider=fitbit&code=xxx)
  const [callbackHandled, setCallbackHandled] = useState(false);
  const handleCallbackMutation = trpc.devices.handleCallback.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.provider === "fitbit" ? "Fitbit" : "Oura Ring"} connected! Welcome, ${data.displayName ?? "friend"} 🎉`);
      connectionsQuery.refetch();
      latestDataQuery.refetch();
    },
    onError: (err) => {
      toast.error(`Connection failed: ${err.message}`);
    },
  });

  useEffect(() => {
    if (callbackHandled) return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const provider = params.get("provider") as Provider | null;
    if (code && provider && (provider === "fitbit" || provider === "oura")) {
      setCallbackHandled(true);
      const redirectUri = `${window.location.origin}/devices?provider=${provider}`;
      handleCallbackMutation.mutate({ provider, code, redirectUri });
      // Clean URL
      window.history.replaceState({}, "", "/devices");
    }
  }, [callbackHandled]);

  const { isAuthenticated } = useAuth();
  const connectionsQuery = trpc.devices.getConnections.useQuery(undefined, { enabled: isAuthenticated });
  const latestDataQuery = trpc.devices.getLatestData.useQuery(undefined, { enabled: isAuthenticated });

  const getAuthUrlMutation = trpc.devices.getAuthUrl.useMutation({
    onSuccess: (data) => {
      window.location.href = data.url;
    },
    onError: (err) => {
      setConnectingProvider(null);
      toast.error(`Setup required: ${err.message}`);
    },
  });

  const disconnectMutation = trpc.devices.disconnect.useMutation({
    onSuccess: (_, vars) => {
      toast.success(`${PROVIDERS[vars.provider].name} disconnected`);
      connectionsQuery.refetch();
      latestDataQuery.refetch();
    },
  });

  const syncMutation = trpc.devices.syncData.useMutation({
    onSuccess: (data, vars) => {
      setSyncingProvider(null);
      toast.success(`${PROVIDERS[vars.provider].name} synced! ${data.steps ?? 0} steps today`);
      latestDataQuery.refetch();
      connectionsQuery.refetch();
    },
    onError: (err, vars) => {
      setSyncingProvider(null);
      toast.error(`Sync failed: ${err.message}`);
    },
  });

  const handleConnect = (provider: Provider) => {
    setConnectingProvider(provider);
    const redirectUri = `${window.location.origin}/devices?provider=${provider}`;
    getAuthUrlMutation.mutate({ provider, redirectUri });
  };

  const handleSync = (provider: Provider) => {
    setSyncingProvider(provider);
    syncMutation.mutate({ provider });
  };

  const connections = connectionsQuery.data ?? [];
  const latestData = latestDataQuery.data ?? {};
  const connMap = Object.fromEntries(connections.map(c => [c.provider, c]));

  const isLoading = connectionsQuery.isLoading;

  return (
    <div className="min-h-screen bg-[#0A0E1A] px-4 py-6 pb-24">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/30 to-blue-500/30 border border-cyan-500/30 flex items-center justify-center">
            <Watch size={18} className="text-cyan-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Connected Devices</h1>
            <p className="text-xs text-white/40">Sync your wearables to enrich your wellness data</p>
          </div>
        </div>
      </motion.div>

      {/* Setup notice if no keys configured */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="mb-5 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 flex gap-3"
      >
        <AlertCircle size={16} className="text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-white/60 leading-relaxed">
          <span className="text-amber-400 font-semibold">Developer setup required.</span>{" "}
          To enable live device sync, add your <span className="text-white/80">FITBIT_CLIENT_ID</span>,{" "}
          <span className="text-white/80">FITBIT_CLIENT_SECRET</span>,{" "}
          <span className="text-white/80">OURA_CLIENT_ID</span>, and{" "}
          <span className="text-white/80">OURA_CLIENT_SECRET</span> in Settings → Secrets.
          The OAuth flow and data storage are fully built — only API credentials are needed.
        </div>
      </motion.div>

      {/* Provider cards */}
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-48 w-full rounded-2xl bg-white/5" />
          <Skeleton className="h-48 w-full rounded-2xl bg-white/5" />
          <Skeleton className="h-40 w-full rounded-2xl bg-white/5" />
        </div>
      ) : (
        <div className="space-y-4">
          {(["fitbit", "oura"] as Provider[]).map((provider) => (
            <ProviderCard
              key={provider}
              provider={provider}
              connection={connMap[provider]}
              latestData={latestData}
              onConnect={() => handleConnect(provider)}
              onDisconnect={() => disconnectMutation.mutate({ provider })}
              onSync={() => handleSync(provider)}
              isSyncing={syncingProvider === provider}
              isConnecting={connectingProvider === provider}
            />
          ))}
          {/* Plaid bank account card */}
          <PlaidBankCard />
        </div>
      )}

      {/* Privacy note */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="mt-6 p-4 rounded-xl bg-white/3 border border-white/8"
      >
        <div className="flex items-start gap-2">
          <CheckCircle2 size={14} className="text-emerald-400 shrink-0 mt-0.5" />
          <p className="text-[11px] text-white/40 leading-relaxed">
            Your device data is stored securely and used only to personalise your WealthCare 360 wellness insights.
            We never sell your health data. You can disconnect and delete your data at any time.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
