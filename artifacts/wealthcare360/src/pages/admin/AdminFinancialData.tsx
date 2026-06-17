/**
 * AdminFinancialData — Admin CSV Financial Data Upload Dashboard
 *
 * Features:
 * - Drag-and-drop or click-to-upload CSV file
 * - Preview first 10 rows before committing
 * - Target user selector (single user or all users)
 * - Batch "Apply to All Users" with confirmation
 * - Per-user demo dataset assignment
 * - Upload history / result log
 */
import { useState, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  Upload,
  FileText,
  Users,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ChevronLeft,
  Database,
  Sparkles,
  Trash2,
  Eye,
  RefreshCw,
} from "lucide-react";

interface CsvPreviewRow {
  [key: string]: string;
}

interface UploadResult {
  id: string;
  targetLabel: string;
  imported: number;
  skipped: number;
  total: number;
  errors: string[];
  timestamp: Date;
}

const CARD = "rounded-2xl border border-white/8 bg-white/4 backdrop-blur-sm p-5";
const LABEL = "text-xs font-medium text-white/50 uppercase tracking-widest mb-1";

export default function AdminFinancialData() {
  const [, navigate] = useLocation();
  const { user, loading } = useAuth();

  // File state
  const [file, setFile] = useState<File | null>(null);
  const [previewRows, setPreviewRows] = useState<CsvPreviewRow[]>([]);
  const [previewHeaders, setPreviewHeaders] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Target selection
  const [targetMode, setTargetMode] = useState<"single" | "all">("single");
  const [targetUserId, setTargetUserId] = useState<string>("");
  const [userSearch, setUserSearch] = useState("");

  // Upload state
  const [uploading, setUploading] = useState(false);
  const [showBatchConfirm, setShowBatchConfirm] = useState(false);
  const [results, setResults] = useState<UploadResult[]>([]);

  // Users query
  const usersQuery = trpc.admin.getAllUsers.useQuery(
    { search: userSearch.trim() || undefined },
    { enabled: user?.role === "admin" }
  );

  // Demo dataset mutation
  const assignDemoMutation = trpc.admin.assignDemoDataset.useMutation({
    onSuccess: (data, vars) => {
      const u = usersQuery.data?.find((x) => x.id === vars.userId);
      toast.success(`Demo data applied to ${u?.name ?? "user"} — ${data.inserted} transactions`);
      usersQuery.refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  // ── CSV parsing (client-side preview only) ────────────────────────────────
  function parsePreview(text: string) {
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) return;
    const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
    setPreviewHeaders(headers);
    const rows: CsvPreviewRow[] = [];
    for (let i = 1; i <= Math.min(10, lines.length - 1); i++) {
      const vals = lines[i].split(",").map((v) => v.trim().replace(/^"|"$/g, ""));
      const row: CsvPreviewRow = {};
      headers.forEach((h, idx) => { row[h] = vals[idx] ?? ""; });
      rows.push(row);
    }
    setPreviewRows(rows);
  }

  function handleFileSelect(selected: File | null) {
    if (!selected) return;
    if (!selected.name.endsWith(".csv")) {
      toast.error("Please select a .csv file");
      return;
    }
    if (selected.size > 5 * 1024 * 1024) {
      toast.error("Maximum file size is 5 MB");
      return;
    }
    setFile(selected);
    const reader = new FileReader();
    reader.onload = (e) => parsePreview(e.target?.result as string);
    reader.readAsText(selected);
  }

  // ── Drag and drop ─────────────────────────────────────────────────────────
  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback(() => setIsDragging(false), []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files[0];
    handleFileSelect(dropped ?? null);
  }, []);

  // ── Upload to single user ─────────────────────────────────────────────────
  async function uploadToUser(userId: number, userName: string): Promise<UploadResult> {
    if (!file) throw new Error("No file selected");
    const formData = new FormData();
    formData.append("file", file);
    formData.append("targetUserId", String(userId));
    const res = await fetch("/api/transactions/import-csv", {
      method: "POST",
      body: formData,
      credentials: "include",
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error ?? "Upload failed");
    return {
      id: `${userId}-${Date.now()}`,
      targetLabel: userName,
      imported: json.imported ?? 0,
      skipped: json.skipped ?? 0,
      total: json.total ?? 0,
      errors: json.errors ?? [],
      timestamp: new Date(),
    };
  }

  async function handleUploadSingle() {
    if (!file) { toast.error("Please select a CSV file first"); return; }
    if (!targetUserId) { toast.error("Please select a target user"); return; }
    const targetUser = usersQuery.data?.find((u) => String(u.id) === targetUserId);
    if (!targetUser) { toast.error("Selected user not found"); return; }
    setUploading(true);
    try {
      const result = await uploadToUser(targetUser.id, targetUser.name ?? targetUser.email ?? String(targetUser.id));
      setResults((prev) => [result, ...prev]);
      toast.success(`${result.imported} transactions imported for ${result.targetLabel}`);
      usersQuery.refetch();
    } catch (err: any) {
      toast.error(err.message ?? "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleUploadAll() {
    if (!file) { toast.error("Please select a CSV file first"); return; }
    const allUsers = usersQuery.data ?? [];
    if (allUsers.length === 0) { toast.error("No users found"); return; }
    setShowBatchConfirm(false);
    setUploading(true);
    let successCount = 0;
    let failCount = 0;
    const batchResults: UploadResult[] = [];
    for (const u of allUsers) {
      try {
        const result = await uploadToUser(u.id, u.name ?? u.email ?? String(u.id));
        batchResults.push(result);
        successCount++;
      } catch {
        failCount++;
      }
    }
    setResults((prev) => [...batchResults, ...prev]);
    setUploading(false);
    toast.success(`Batch complete — ${successCount} users updated${failCount > 0 ? `, ${failCount} failed` : ""}`);
    usersQuery.refetch();
  }

  // ── Guards ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0A0B0F" }}>
        <div className="w-8 h-8 rounded-full border-2 border-indigo-400/30 border-t-indigo-400 animate-spin" />
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0A0B0F" }}>
        <div className="text-center">
          <p className="text-white/50 mb-4">Admin access required</p>
          <Button variant="outline" onClick={() => navigate("/dashboard")}>Go to Dashboard</Button>
        </div>
      </div>
    );
  }

  const allUsers = usersQuery.data ?? [];
  const filteredUsers = userSearch
    ? allUsers.filter((u) => {
        const name = (u.name ?? "").toLowerCase();
        const email = (u.email ?? "").toLowerCase();
        return name.includes(userSearch.toLowerCase()) || email.includes(userSearch.toLowerCase());
      })
    : allUsers;

  return (
    <div className="min-h-screen" style={{ background: "#0A0B0F" }}>
      {/* Header */}
      <div className="border-b border-white/8 px-5 py-4 flex items-center gap-3">
        <button
          onClick={() => navigate("/admin/users")}
          className="p-2 rounded-xl hover:bg-white/8 transition-colors text-white/60 hover:text-white"
        >
          <ChevronLeft size={20} />
        </button>
        <div className="flex-1">
          <h1 className="text-lg font-semibold text-white">Financial Data Manager</h1>
          <p className="text-xs text-white/40">Upload CSV financial data for users</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/admin/users")}
            className="border-white/15 text-white/70 hover:text-white hover:bg-white/8 text-xs"
          >
            <Users size={13} className="mr-1.5" />
            Users
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/admin/devices")}
            className="border-white/15 text-white/70 hover:text-white hover:bg-white/8 text-xs"
          >
            Devices
          </Button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-5 py-6 space-y-5">

        {/* Step 1 — Upload CSV */}
        <div className={CARD}>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-6 h-6 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 text-xs font-bold">1</div>
            <h2 className="text-sm font-semibold text-white">Select CSV File</h2>
          </div>

          {/* Drop zone */}
          <div
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`
              relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all
              ${isDragging
                ? "border-indigo-400 bg-indigo-500/10"
                : file
                  ? "border-emerald-500/50 bg-emerald-500/5"
                  : "border-white/15 hover:border-white/30 hover:bg-white/3"
              }
            `}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => handleFileSelect(e.target.files?.[0] ?? null)}
            />
            {file ? (
              <div className="flex flex-col items-center gap-2">
                <FileText size={32} className="text-emerald-400" />
                <p className="text-sm font-medium text-white">{file.name}</p>
                <p className="text-xs text-white/40">{(file.size / 1024).toFixed(1)} KB · {previewRows.length} preview rows loaded</p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => { e.stopPropagation(); setFile(null); setPreviewRows([]); setPreviewHeaders([]); }}
                  className="text-white/40 hover:text-red-400 text-xs mt-1"
                >
                  <Trash2 size={12} className="mr-1" /> Remove
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <Upload size={32} className="text-white/30" />
                <p className="text-sm font-medium text-white/70">Drop a CSV file here</p>
                <p className="text-xs text-white/40">or click to browse · max 5 MB</p>
              </div>
            )}
          </div>

          {/* Supported format hint */}
          <div className="mt-3 p-3 rounded-xl bg-white/3 border border-white/6">
            <p className="text-xs text-white/40 font-medium mb-1">Supported columns</p>
            <p className="text-xs text-white/30 leading-relaxed">
              <span className="text-white/50">date</span> · <span className="text-white/50">description</span> / memo / payee / merchant ·{" "}
              <span className="text-white/50">amount</span> (or debit/credit columns) ·{" "}
              <span className="text-white/50">category</span> · notes
            </p>
          </div>
        </div>

        {/* CSV Preview */}
        {previewRows.length > 0 && (
          <div className={CARD}>
            <div className="flex items-center gap-2 mb-3">
              <Eye size={15} className="text-indigo-400" />
              <h2 className="text-sm font-semibold text-white">Preview</h2>
              <Badge className="ml-auto text-xs bg-white/8 text-white/50 border-0">
                First {previewRows.length} rows
              </Badge>
            </div>
            <div className="overflow-x-auto rounded-xl border border-white/8">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-white/8 bg-white/3">
                    {previewHeaders.map((h) => (
                      <th key={h} className="px-3 py-2 text-left text-white/50 font-medium whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {previewRows.map((row, i) => (
                    <tr key={i} className="border-b border-white/5 hover:bg-white/3">
                      {previewHeaders.map((h) => (
                        <td key={h} className="px-3 py-2 text-white/70 whitespace-nowrap max-w-[160px] truncate">
                          {row[h] ?? ""}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Step 2 — Target Selection */}
        <div className={CARD}>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-6 h-6 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 text-xs font-bold">2</div>
            <h2 className="text-sm font-semibold text-white">Choose Target</h2>
          </div>

          {/* Mode toggle */}
          <div className="flex gap-2 mb-4">
            {(["single", "all"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setTargetMode(mode)}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-medium transition-all border ${
                  targetMode === mode
                    ? "bg-indigo-500/20 border-indigo-500/40 text-indigo-300"
                    : "bg-white/3 border-white/10 text-white/50 hover:text-white hover:border-white/20"
                }`}
              >
                {mode === "single" ? "Single User" : `All Users (${allUsers.length})`}
              </button>
            ))}
          </div>

          {targetMode === "single" ? (
            <div className="space-y-3">
              <div>
                <p className={LABEL}>Search users</p>
                <Input
                  placeholder="Name or email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="bg-white/5 border-white/15 text-white placeholder:text-white/30 text-sm"
                />
              </div>
              <div>
                <p className={LABEL}>Select user</p>
                <Select value={targetUserId} onValueChange={setTargetUserId}>
                  <SelectTrigger className="bg-white/5 border-white/15 text-white text-sm">
                    <SelectValue placeholder="Choose a user..." />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1a1b23] border-white/15 text-white max-h-60">
                    {filteredUsers.map((u) => (
                      <SelectItem key={u.id} value={String(u.id)} className="text-sm focus:bg-white/10">
                        <span className="font-medium">{u.name ?? u.email}</span>
                        {u.name && <span className="text-white/40 ml-2 text-xs">{u.email}</span>}
                      </SelectItem>
                    ))}
                    {filteredUsers.length === 0 && (
                      <div className="px-3 py-2 text-xs text-white/40">No users found</div>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-amber-500/8 border border-amber-500/20">
              <div className="flex items-start gap-3">
                <AlertTriangle size={16} className="text-amber-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-amber-300">Apply to all {allUsers.length} users</p>
                  <p className="text-xs text-amber-400/70 mt-0.5">
                    This will import the CSV transactions for every registered user. Existing transactions are preserved — new rows are added.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Step 3 — Upload Action */}
        <div className={CARD}>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-6 h-6 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 text-xs font-bold">3</div>
            <h2 className="text-sm font-semibold text-white">Import Data</h2>
          </div>

          <div className="space-y-3">
            {/* Primary upload action */}
            <Button
              onClick={targetMode === "all" ? () => setShowBatchConfirm(true) : handleUploadSingle}
              disabled={!file || uploading || (targetMode === "single" && !targetUserId)}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium disabled:opacity-40"
            >
              {uploading ? (
                <><RefreshCw size={15} className="mr-2 animate-spin" /> Importing...</>
              ) : targetMode === "all" ? (
                <><Users size={15} className="mr-2" /> Import for All {allUsers.length} Users</>
              ) : (
                <><Upload size={15} className="mr-2" /> Import CSV for Selected User</>
              )}
            </Button>

            {/* Demo dataset shortcut */}
            {targetMode === "single" && targetUserId && (
              <Button
                variant="outline"
                onClick={() => {
                  const id = parseInt(targetUserId, 10);
                  if (!isNaN(id)) assignDemoMutation.mutate({ userId: id });
                }}
                disabled={assignDemoMutation.isPending}
                className="w-full border-white/15 text-white/70 hover:text-white hover:bg-white/8 text-sm"
              >
                <Sparkles size={14} className="mr-2 text-amber-400" />
                Apply Built-in Demo Dataset Instead
              </Button>
            )}
          </div>
        </div>

        {/* Upload Results Log */}
        {results.length > 0 && (
          <div className={CARD}>
            <div className="flex items-center gap-2 mb-3">
              <Database size={15} className="text-emerald-400" />
              <h2 className="text-sm font-semibold text-white">Import Log</h2>
              <Badge className="ml-auto text-xs bg-white/8 text-white/50 border-0">
                {results.length} operation{results.length !== 1 ? "s" : ""}
              </Badge>
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {results.map((r) => (
                <div
                  key={r.id}
                  className="flex items-start gap-3 p-3 rounded-xl bg-white/3 border border-white/6"
                >
                  {r.skipped === 0 ? (
                    <CheckCircle2 size={15} className="text-emerald-400 mt-0.5 shrink-0" />
                  ) : r.imported === 0 ? (
                    <XCircle size={15} className="text-red-400 mt-0.5 shrink-0" />
                  ) : (
                    <AlertTriangle size={15} className="text-amber-400 mt-0.5 shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-white truncate">{r.targetLabel}</p>
                    <p className="text-xs text-white/40 mt-0.5">
                      {r.imported} imported · {r.skipped} skipped · {r.total} total
                    </p>
                    {r.errors.length > 0 && (
                      <div className="mt-1 space-y-0.5">
                        {r.errors.slice(0, 3).map((e, i) => (
                          <p key={i} className="text-xs text-red-400/70">{e}</p>
                        ))}
                        {r.errors.length > 3 && (
                          <p className="text-xs text-white/30">+{r.errors.length - 3} more errors</p>
                        )}
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-white/30 shrink-0">
                    {r.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Batch Confirm Dialog */}
      <AlertDialog open={showBatchConfirm} onOpenChange={setShowBatchConfirm}>
        <AlertDialogContent className="bg-[#1a1b23] border-white/15 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Apply to all {allUsers.length} users?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/50">
              The CSV file <span className="text-white font-medium">{file?.name}</span> will be imported for every registered user.
              Existing transactions are preserved — new rows are added on top.
              This cannot be undone in bulk.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/15 text-white/70 hover:text-white bg-transparent">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleUploadAll}
              className="bg-indigo-600 hover:bg-indigo-500 text-white"
            >
              Yes, import for all users
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
