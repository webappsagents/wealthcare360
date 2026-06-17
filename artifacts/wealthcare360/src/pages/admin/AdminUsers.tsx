/**
 * AdminUsers — User Management Panel
 * Admin-only page at /admin/users
 *
 * Features:
 * - View all registered users with profile summary
 * - Search by name or email
 * - Upload a CSV file to assign transactions to a specific user
 * - One-click demo dataset assignment
 * - Clear all transactions for a user
 */
import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import {
  Search,
  ArrowLeft,
  Users,
  Upload,
  Sparkles,
  Trash2,
  ChevronDown,
  ChevronUp,
  Mail,
  Phone,
  Briefcase,
  DollarSign,
  Calendar,
  Target,
  CheckCircle2,
} from "lucide-react";

const INCOME_LABELS: Record<string, string> = {
  under_30000: "Under $30K",
  "30000_60000": "$30K – $60K",
  "60000_100000": "$60K – $100K",
  "100000_200000": "$100K – $200K",
  "200000_plus": "$200K+",
};

function formatDate(ts: Date | string | null | undefined) {
  if (!ts) return "—";
  return new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// ─── Per-user row ─────────────────────────────────────────────────────────────
function UserRow({ user, onUploadCsv, onAssignDemo, onClearTransactions }: {
  user: any;
  onUploadCsv: (userId: number, userName: string) => void;
  onAssignDemo: (userId: number, userName: string) => void;
  onClearTransactions: (userId: number, userName: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const txCountQuery = trpc.admin.getUserTransactionCount.useQuery(
    { userId: user.id },
    { enabled: expanded }
  );

  const displayName = user.displayName ?? user.name ?? "Unnamed User";
  const initials = displayName.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);

  return (
    <div
      className="rounded-2xl overflow-hidden transition-all"
      style={{
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      {/* Header row */}
      <div
        className="flex items-center gap-4 p-4 cursor-pointer"
        onClick={() => setExpanded((v) => !v)}
      >
        {/* Avatar */}
        <div
          className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold text-white"
          style={{
            background: user.avatarUrl
              ? "transparent"
              : "linear-gradient(135deg, #5B5FEF, #818CF8)",
          }}
        >
          {user.avatarUrl ? (
            <img src={user.avatarUrl} alt={displayName} className="w-11 h-11 rounded-full object-cover" />
          ) : (
            initials
          )}
        </div>

        {/* Name + email */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-white font-semibold text-sm truncate" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              {displayName}
            </span>
            {user.role === "admin" && (
              <Badge variant="secondary" className="text-xs px-1.5 py-0" style={{ background: "rgba(91,95,239,0.25)", color: "#818CF8", border: "1px solid rgba(91,95,239,0.3)" }}>
                Admin
              </Badge>
            )}
            {user.role === "coach" && (
              <Badge variant="secondary" className="text-xs px-1.5 py-0" style={{ background: "rgba(16,185,129,0.2)", color: "#34D399", border: "1px solid rgba(16,185,129,0.25)" }}>
                Coach
              </Badge>
            )}
            {user.onboardingCompleted && (
              <CheckCircle2 size={14} className="text-emerald-400 flex-shrink-0" />
            )}
          </div>
          <p className="text-white/40 text-xs truncate mt-0.5">{user.email ?? "—"}</p>
        </div>

        {/* Joined date */}
        <div className="hidden sm:block text-right flex-shrink-0">
          <p className="text-white/30 text-xs">Joined</p>
          <p className="text-white/60 text-xs font-medium">{formatDate(user.createdAt)}</p>
        </div>

        {/* Expand chevron */}
        <div className="text-white/30 flex-shrink-0">
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div
          className="px-4 pb-4 border-t"
          style={{ borderColor: "rgba(255,255,255,0.06)" }}
        >
          {/* Profile fields */}
          <div className="grid grid-cols-2 gap-3 mt-4 mb-4">
            {user.phone && (
              <div className="flex items-center gap-2">
                <Phone size={13} className="text-white/30 flex-shrink-0" />
                <span className="text-white/60 text-xs">{user.phone}</span>
              </div>
            )}
            {user.birthday && (
              <div className="flex items-center gap-2">
                <Calendar size={13} className="text-white/30 flex-shrink-0" />
                <span className="text-white/60 text-xs">{user.birthday}</span>
              </div>
            )}
            {user.occupation && (
              <div className="flex items-center gap-2">
                <Briefcase size={13} className="text-white/30 flex-shrink-0" />
                <span className="text-white/60 text-xs">{user.occupation}</span>
              </div>
            )}
            {user.incomeRange && (
              <div className="flex items-center gap-2">
                <DollarSign size={13} className="text-white/30 flex-shrink-0" />
                <span className="text-white/60 text-xs">{INCOME_LABELS[user.incomeRange] ?? user.incomeRange}</span>
              </div>
            )}
            {user.primaryGoal && (
              <div className="flex items-center gap-2 col-span-2">
                <Target size={13} className="text-white/30 flex-shrink-0" />
                <span className="text-white/60 text-xs">{user.primaryGoal}</span>
              </div>
            )}
          </div>

          {/* Transaction count */}
          {txCountQuery.data !== undefined && (
            <p className="text-white/40 text-xs mb-3">
              {txCountQuery.data.count} transaction{txCountQuery.data.count !== 1 ? "s" : ""} on record
            </p>
          )}

          {/* Action buttons */}
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              className="text-xs gap-1.5 border-white/10 text-white/70 hover:text-white hover:border-white/20"
              onClick={() => onUploadCsv(user.id, displayName)}
            >
              <Upload size={13} />
              Upload CSV
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-xs gap-1.5"
              style={{ borderColor: "rgba(91,95,239,0.4)", color: "#818CF8" }}
              onClick={() => onAssignDemo(user.id, displayName)}
            >
              <Sparkles size={13} />
              Apply Demo Data
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-xs gap-1.5 border-red-500/20 text-red-400 hover:border-red-500/40"
              onClick={() => onClearTransactions(user.id, displayName)}
            >
              <Trash2 size={13} />
              Clear Transactions
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function AdminUsers() {
  const [, navigate] = useLocation();
  const { user, loading } = useAuth();

  const [search, setSearch] = useState("");

  // CSV upload state
  const [csvTarget, setCsvTarget] = useState<{ userId: number; userName: string } | null>(null);
  const [csvUploading, setCsvUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Demo dataset confirm state
  const [demoTarget, setDemoTarget] = useState<{ userId: number; userName: string } | null>(null);

  // Clear transactions confirm state
  const [clearTarget, setClearTarget] = useState<{ userId: number; userName: string } | null>(null);

  const usersQuery = trpc.admin.getAllUsers.useQuery(
    { search: search.trim() || undefined },
    { enabled: user?.role === "admin" }
  );

  const assignDemoMutation = trpc.admin.assignDemoDataset.useMutation({
    onSuccess: (data) => {
      toast.success(`Demo data applied — ${data.inserted} transactions assigned.`);
      usersQuery.refetch();
      setDemoTarget(null);
    },
    onError: (err) => toast.error(err.message),
  });

  const clearMutation = trpc.admin.clearUserTransactions.useMutation({
    onSuccess: () => {
      toast.success("Transactions cleared.");
      usersQuery.refetch();
      setClearTarget(null);
    },
    onError: (err) => toast.error(err.message),
  });

  // ── CSV upload handler ──────────────────────────────────────────────────────
  async function handleCsvFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !csvTarget) return;

    if (!file.name.endsWith(".csv")) {
      toast.error("Please upload a .csv file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Maximum CSV size is 5 MB.");
      return;
    }

    setCsvUploading(true);
    try {
      const formData = new FormData();
      formData.append("csv", file);
      formData.append("targetUserId", String(csvTarget.userId));

      const res = await fetch("/api/transactions/import-csv", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Upload failed");

      toast.success(`${json.imported ?? 0} transactions added for ${csvTarget.userName}.`);
      usersQuery.refetch();
      setCsvTarget(null);
    } catch (err: any) {
      toast.error(err.message ?? "Upload failed");
    } finally {
      setCsvUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  // ── Guard ───────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0A0B0F" }}>
        <div className="w-8 h-8 rounded-full border-2 border-indigo-400/30 border-t-indigo-400 animate-spin" />
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-6" style={{ background: "#0A0B0F" }}>
        <p className="text-white/60 text-sm text-center">You do not have permission to access this page.</p>
        <Button variant="outline" size="sm" onClick={() => navigate("/dashboard")} className="border-white/10 text-white/60">
          <ArrowLeft size={14} className="mr-1.5" /> Back to Dashboard
        </Button>
      </div>
    );
  }

  const userList = usersQuery.data ?? [];

  return (
    <div className="min-h-screen" style={{ background: "#0A0B0F", fontFamily: "'DM Sans', sans-serif" }}>
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv"
        className="hidden"
        onChange={handleCsvFile}
      />

      {/* Header */}
      <div
        className="sticky top-0 z-10 px-5 pt-12 pb-4"
        style={{ background: "rgba(10,11,15,0.95)", backdropFilter: "blur(20px)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}
      >
        <div className="flex items-center gap-3 mb-4">
          <button
            onClick={() => navigate("/admin/devices")}
            className="w-9 h-9 rounded-full flex items-center justify-center transition-colors"
            style={{ background: "rgba(255,255,255,0.06)" }}
          >
            <ArrowLeft size={16} className="text-white/60" />
          </button>
          <div className="flex-1">
            <h1 className="text-white font-bold text-lg" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              User Management
            </h1>
            <p className="text-white/40 text-xs">
              {usersQuery.isLoading ? "Loading…" : `${userList.length} user${userList.length !== 1 ? "s" : ""}`}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => navigate("/admin/financial-data")}
              className="px-3 py-1.5 rounded-xl text-xs font-medium transition-colors border border-white/15 text-white/60 hover:text-white hover:bg-white/8"
            >
              Financial Data
            </button>
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center"
              style={{ background: "rgba(91,95,239,0.15)", border: "1px solid rgba(91,95,239,0.3)" }}
            >
              <Users size={16} className="text-indigo-400" />
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email…"
            className="pl-9 text-sm border-white/10 bg-white/5 text-white placeholder:text-white/25 focus:border-indigo-500/50"
          />
        </div>
      </div>

      {/* User list */}
      <div className="px-5 py-4 flex flex-col gap-3 pb-24">
        {usersQuery.isLoading && (
          <div className="flex items-center justify-center py-16">
            <div className="w-7 h-7 rounded-full border-2 border-indigo-400/30 border-t-indigo-400 animate-spin" />
          </div>
        )}

        {!usersQuery.isLoading && userList.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Users size={36} className="text-white/15" />
            <p className="text-white/40 text-sm text-center">
              {search ? "No users match your search." : "No users registered yet."}
            </p>
          </div>
        )}

        {userList.map((u) => (
          <UserRow
            key={u.id}
            user={u}
            onUploadCsv={(userId, userName) => {
              setCsvTarget({ userId, userName });
              // Trigger file picker after state update
              setTimeout(() => fileInputRef.current?.click(), 50);
            }}
            onAssignDemo={(userId, userName) => setDemoTarget({ userId, userName })}
            onClearTransactions={(userId, userName) => setClearTarget({ userId, userName })}
          />
        ))}
      </div>

      {/* CSV upload dialog — shows while uploading */}
      <Dialog open={csvUploading} onOpenChange={() => {}}>
        <DialogContent className="max-w-xs text-center" style={{ background: "#13141A", border: "1px solid rgba(255,255,255,0.1)" }}>
          <DialogHeader>
            <DialogTitle className="text-white text-base">Uploading CSV…</DialogTitle>
            <DialogDescription className="text-white/50 text-sm">
              Parsing and importing transactions for {csvTarget?.userName}.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-center py-4">
            <div className="w-8 h-8 rounded-full border-2 border-indigo-400/30 border-t-indigo-400 animate-spin" />
          </div>
        </DialogContent>
      </Dialog>

      {/* Demo dataset confirm dialog */}
      <AlertDialog open={!!demoTarget} onOpenChange={(open) => !open && setDemoTarget(null)}>
        <AlertDialogContent style={{ background: "#13141A", border: "1px solid rgba(255,255,255,0.1)" }}>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">Apply Demo Dataset?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/50">
              This will replace all existing transactions for <strong className="text-white/80">{demoTarget?.userName}</strong> with a realistic 90-day demo dataset (44 transactions). This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/10 text-white/60 bg-transparent">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="text-white"
              style={{ background: "linear-gradient(135deg, #5B5FEF, #818CF8)" }}
              onClick={() => demoTarget && assignDemoMutation.mutate({ userId: demoTarget.userId })}
              disabled={assignDemoMutation.isPending}
            >
              {assignDemoMutation.isPending ? "Applying…" : "Apply Demo Data"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Clear transactions confirm dialog */}
      <AlertDialog open={!!clearTarget} onOpenChange={(open) => !open && setClearTarget(null)}>
        <AlertDialogContent style={{ background: "#13141A", border: "1px solid rgba(255,255,255,0.1)" }}>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">Clear All Transactions?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/50">
              This will permanently delete all transactions for <strong className="text-white/80">{clearTarget?.userName}</strong>. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/10 text-white/60 bg-transparent">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-500/80 hover:bg-red-500 text-white border-0"
              onClick={() => clearTarget && clearMutation.mutate({ userId: clearTarget.userId })}
              disabled={clearMutation.isPending}
            >
              {clearMutation.isPending ? "Clearing…" : "Clear Transactions"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
