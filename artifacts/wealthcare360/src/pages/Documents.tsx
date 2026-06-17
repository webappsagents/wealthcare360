/**
 * WealthCare 360 — Secure Document Portal
 * Design: Obsidian Premium
 * Features: Upload (base64), list, download, share with coach, delete
 */
import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTimeTheme } from "@/contexts/TimeThemeContext";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import AppShell from "@/components/AppShell";
import {
  Upload, FileText, File, Shield, Trash2, Download,
  Share2, X, ChevronDown, Lock, Eye, EyeOff, Plus,
  CheckCircle, AlertCircle, Loader2, FolderOpen
} from "lucide-react";
import { toast } from "sonner";

const CATEGORIES = [
  { id: "identity",   label: "Identity",    color: "#6366f1", icon: "🪪" },
  { id: "financial",  label: "Financial",   color: "#10b981", icon: "💰" },
  { id: "medical",    label: "Medical",     color: "#ef4444", icon: "🏥" },
  { id: "legal",      label: "Legal",       color: "#f59e0b", icon: "⚖️" },
  { id: "insurance",  label: "Insurance",   color: "#3b82f6", icon: "🛡️" },
  { id: "tax",        label: "Tax",         color: "#8b5cf6", icon: "📋" },
  { id: "investment", label: "Investment",  color: "#06b6d4", icon: "📈" },
  { id: "other",      label: "Other",       color: "#64748b", icon: "📄" },
] as const;

type CategoryId = typeof CATEGORIES[number]["id"];

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB
const ALLOWED_TYPES = [
  "application/pdf",
  "image/jpeg", "image/png", "image/webp",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(",")[1]); // strip data:...;base64, prefix
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function Documents() {
  const theme = useTimeTheme();
  const { isAuthenticated } = useAuth();
  const tp = theme.textPrimary;
  const ts = theme.textSecondary;

  const [activeCategory, setActiveCategory] = useState<CategoryId | "all">("all");
  const [showUploadSheet, setShowUploadSheet] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [sharingDocId, setSharingDocId] = useState<number | null>(null); // doc being toggled

  // Upload form state
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadCategory, setUploadCategory] = useState<CategoryId>("other");
  const [uploadDescription, setUploadDescription] = useState("");
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const utils = trpc.useUtils();

  // Fetch active coach connections so we know who to share with
  const { data: coachAccess } = trpc.coach.getMyCoaches.useQuery(undefined, {
    enabled: isAuthenticated,
  });
  const activeCoaches = (coachAccess ?? []).filter((a: any) => a.status === "active");

  const updateSharingMutation = trpc.documents.updateSharing.useMutation({
    onMutate: async ({ documentId, shareWithCoachId }) => {
      // Optimistic update
      await utils.documents.listDocuments.cancel();
      const prev = utils.documents.listDocuments.getData(undefined);
      utils.documents.listDocuments.setData(undefined, (old: any) =>
        (old ?? []).map((d: any) =>
          d.id === documentId ? { ...d, sharedWithCoachId: shareWithCoachId } : d
        )
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      utils.documents.listDocuments.setData(undefined, ctx?.prev);
      toast.error("Share update failed");
    },
    onSuccess: (_data, vars) => {
      toast.success(vars.shareWithCoachId ? "Shared with coach" : "Unshared from coach");
      setSharingDocId(null);
    },
    onSettled: () => utils.documents.listDocuments.invalidate(),
  });

  const { data: docs, isLoading } = trpc.documents.listDocuments.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const uploadMutation = trpc.documents.uploadDocument.useMutation({
    onSuccess: () => {
      toast.success("Document uploaded securely");
      utils.documents.listDocuments.invalidate();
      setShowUploadSheet(false);
      setUploadFile(null);
      setUploadDescription("");
      setUploadCategory("other");
    },
    onError: (e) => toast.error(`Upload failed: ${e.message}`),
  });

  const deleteMutation = trpc.documents.deleteDocument.useMutation({
    onSuccess: () => {
      toast.success("Document deleted");
      setDeletingId(null);
      utils.documents.listDocuments.invalidate();
    },
    onError: () => { toast.error("Delete failed"); setDeletingId(null); },
  });

  const getDownloadUrl = trpc.documents.getDownloadUrl.useQuery(
    { documentId: downloadingId ?? 0 },
    { enabled: !!downloadingId }
  );

  // Handle download URL result via effect
  const prevDownloadData = useRef<string | null>(null);
  if (getDownloadUrl.data && getDownloadUrl.data.url !== prevDownloadData.current) {
    prevDownloadData.current = getDownloadUrl.data.url;
    window.open(getDownloadUrl.data.url, "_blank");
    setDownloadingId(null);
  }
  if (getDownloadUrl.isError && downloadingId) {
    toast.error("Download failed");
    setDownloadingId(null);
  }

  const handleFileSelect = (file: File) => {
    if (file.size > MAX_FILE_SIZE) {
      toast.error("File too large — maximum 20 MB");
      return;
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error("File type not supported");
      return;
    }
    setUploadFile(file);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  }, []);

  const handleUpload = async () => {
    if (!uploadFile) return;
    setUploading(true);
    try {
      const fileBase64 = await fileToBase64(uploadFile);
      await uploadMutation.mutateAsync({
        fileName: uploadFile.name,
        mimeType: uploadFile.type,
        sizeBytes: uploadFile.size,
        fileBase64,
        category: uploadCategory,
        description: uploadDescription || undefined,
      });
    } finally {
      setUploading(false);
    }
  };

  const filteredDocs = (docs ?? []).filter(d =>
    activeCategory === "all" || d.category === activeCategory
  );

  const getCatInfo = (id: string) =>
    CATEGORIES.find(c => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];

  return (
    <AppShell>
      <div className="flex flex-col h-full overflow-y-auto" style={{ paddingBottom: 80 }}>

        {/* Header */}
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-center justify-between mb-1">
            <div>
              <p className="text-xs uppercase tracking-widest font-semibold" style={{ color: ts }}>SECURE VAULT</p>
              <h1 className="text-2xl font-bold" style={{ color: tp }}>Documents</h1>
            </div>
            <button
              onClick={() => setShowUploadSheet(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-95"
              style={{ background: "linear-gradient(135deg, #6366f1, #4f46e5)", color: "#fff", boxShadow: "0 4px 16px rgba(99,102,241,0.35)" }}
            >
              <Plus size={15} />
              Upload
            </button>
          </div>

          {/* Security badge */}
          <div className="flex items-center gap-2 mt-2 px-3 py-2 rounded-xl"
            style={{ background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.15)" }}>
            <Shield size={13} color="#34d399" />
            <p className="text-xs" style={{ color: "#34d399" }}>
              All documents are encrypted at rest and in transit. Only you and coaches you explicitly share with can access them.
            </p>
          </div>
        </div>

        {/* Category filter */}
        <div className="px-4 mb-3">
          <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
            <button
              onClick={() => setActiveCategory("all")}
              className="flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
              style={{
                background: activeCategory === "all" ? "rgba(99,102,241,0.3)" : "rgba(255,255,255,0.07)",
                color: activeCategory === "all" ? "#a5b4fc" : ts,
                border: activeCategory === "all" ? "1px solid rgba(99,102,241,0.4)" : "1px solid rgba(255,255,255,0.1)",
              }}
            >
              All ({(docs ?? []).length})
            </button>
            {CATEGORIES.map(cat => {
              const count = (docs ?? []).filter(d => d.category === cat.id).length;
              if (count === 0) return null;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                  style={{
                    background: activeCategory === cat.id ? `${cat.color}22` : "rgba(255,255,255,0.07)",
                    color: activeCategory === cat.id ? cat.color : ts,
                    border: activeCategory === cat.id ? `1px solid ${cat.color}44` : "1px solid rgba(255,255,255,0.1)",
                  }}
                >
                  {cat.icon} {cat.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Document list */}
        <div className="px-4 flex flex-col gap-3">
          {isLoading ? (
            <div className="flex items-center justify-center py-12 gap-3">
              <Loader2 size={20} color={ts} className="animate-spin" />
              <p className="text-sm" style={{ color: ts }}>Loading documents...</p>
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 gap-3">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
                style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)" }}>
                <FolderOpen size={28} color="#818cf8" />
              </div>
              <p className="text-base font-semibold" style={{ color: tp }}>No documents yet</p>
              <p className="text-sm text-center max-w-xs" style={{ color: ts }}>
                Upload identity, financial, medical, or legal documents to your secure vault.
              </p>
              <button
                onClick={() => setShowUploadSheet(true)}
                className="mt-1 px-5 py-2.5 rounded-xl text-sm font-semibold"
                style={{ background: "linear-gradient(135deg, #6366f1, #4f46e5)", color: "#fff" }}
              >
                Upload First Document
              </button>
            </div>
          ) : (
            filteredDocs.map(doc => {
              const cat = getCatInfo(doc.category);
              const isDeleting = deletingId === doc.id;
              return (
                <motion.div
                  key={doc.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="rounded-2xl p-4"
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.09)" }}
                >
                  <div className="flex items-start gap-3">
                    {/* Icon */}
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
                      style={{ background: `${cat.color}18`, border: `1px solid ${cat.color}30` }}>
                      {cat.icon}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate" style={{ color: tp }}>{doc.fileName}</p>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className="text-xs px-2 py-0.5 rounded-full"
                          style={{ background: `${cat.color}18`, color: cat.color }}>
                          {cat.label}
                        </span>
                        {doc.sizeBytes && (
                          <span className="text-xs" style={{ color: ts }}>{formatBytes(doc.sizeBytes)}</span>
                        )}
                        {doc.sharedWithCoachId && (
                          <span className="text-xs flex items-center gap-1"
                            style={{ color: "#34d399" }}>
                            <Share2 size={10} /> Shared with coach
                          </span>
                        )}
                      </div>
                      {doc.description && (
                        <p className="text-xs mt-1 line-clamp-2" style={{ color: ts }}>{doc.description}</p>
                      )}
                      <p className="text-xs mt-1" style={{ color: ts }}>
                        {new Date(doc.uploadedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-2 mt-3 pt-3"
                    style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>

                    {/* Share toggle — only show if user has active coaches */}
                    {activeCoaches.length > 0 && (
                      <div className="flex items-center justify-between py-1">
                        <div className="flex items-center gap-2">
                          <Share2 size={12} color={doc.sharedWithCoachId ? "#34d399" : "rgba(255,255,255,0.3)"} />
                          <span className="text-xs" style={{ color: doc.sharedWithCoachId ? "#34d399" : "rgba(255,255,255,0.4)" }}>
                            {doc.sharedWithCoachId ? "Shared with coach" : "Not shared with coach"}
                          </span>
                        </div>
                        {activeCoaches.length === 1 ? (
                          // Single coach — simple toggle
                          <button
                            disabled={updateSharingMutation.isPending && sharingDocId === doc.id}
                            onClick={() => {
                              setSharingDocId(doc.id);
                              const coachUserId = (activeCoaches[0] as any).coachUserId ?? (activeCoaches[0] as any).coachId;
                              updateSharingMutation.mutate({
                                documentId: doc.id,
                                shareWithCoachId: doc.sharedWithCoachId ? null : coachUserId,
                              });
                            }}
                            className="relative w-10 h-5 rounded-full transition-all flex-shrink-0"
                            style={{
                              background: doc.sharedWithCoachId ? "rgba(52,211,153,0.3)" : "rgba(255,255,255,0.1)",
                              border: doc.sharedWithCoachId ? "1px solid rgba(52,211,153,0.4)" : "1px solid rgba(255,255,255,0.15)",
                            }}
                          >
                            <span
                              className="absolute top-0.5 w-4 h-4 rounded-full transition-all"
                              style={{
                                background: doc.sharedWithCoachId ? "#34d399" : "rgba(255,255,255,0.35)",
                                left: doc.sharedWithCoachId ? "calc(100% - 18px)" : "2px",
                              }}
                            />
                          </button>
                        ) : (
                          // Multiple coaches — show picker
                          <button
                            onClick={() => setSharingDocId(sharingDocId === doc.id ? null : doc.id)}
                            className="text-xs px-2.5 py-1 rounded-lg transition-all"
                            style={{ background: "rgba(99,102,241,0.12)", color: "#a5b4fc" }}
                          >
                            Manage
                          </button>
                        )}
                      </div>
                    )}

                    {/* Multi-coach picker */}
                    {sharingDocId === doc.id && activeCoaches.length > 1 && (
                      <div className="rounded-xl p-3 flex flex-col gap-2"
                        style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.15)" }}>
                        <p className="text-xs font-semibold" style={{ color: "#a5b4fc" }}>Share with coach:</p>
                        {activeCoaches.map((coach: any) => {
                          const coachUserId = coach.coachUserId ?? coach.coachId;
                          const isShared = doc.sharedWithCoachId === coachUserId;
                          return (
                            <button
                              key={coachUserId}
                              onClick={() => updateSharingMutation.mutate({
                                documentId: doc.id,
                                shareWithCoachId: isShared ? null : coachUserId,
                              })}
                              className="flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-all"
                              style={{
                                background: isShared ? "rgba(52,211,153,0.1)" : "rgba(255,255,255,0.04)",
                                border: isShared ? "1px solid rgba(52,211,153,0.25)" : "1px solid rgba(255,255,255,0.08)",
                                color: isShared ? "#34d399" : "rgba(255,255,255,0.7)",
                              }}
                            >
                              <span>{coach.coachName ?? "Coach"}</span>
                              {isShared && <CheckCircle size={12} />}
                            </button>
                          );
                        })}
                        <button onClick={() => setSharingDocId(null)}
                          className="text-xs text-center pt-1" style={{ color: "rgba(255,255,255,0.3)" }}>Done</button>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                    <button
                      onClick={() => setDownloadingId(doc.id)}
                      disabled={downloadingId === doc.id}
                      className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-all active:scale-95"
                      style={{ background: "rgba(99,102,241,0.12)", color: "#a5b4fc" }}
                    >
                      {downloadingId === doc.id
                        ? <Loader2 size={11} className="animate-spin" />
                        : <Download size={11} />}
                      Download
                    </button>

                    {isDeleting ? (
                      <div className="flex items-center gap-1.5 ml-auto">
                        <button onClick={() => setDeletingId(null)}
                          className="text-xs px-2.5 py-1.5 rounded-lg"
                          style={{ color: ts, background: "rgba(255,255,255,0.06)" }}>
                          Cancel
                        </button>
                        <button
                          onClick={() => deleteMutation.mutate({ documentId: doc.id })}
                          disabled={deleteMutation.isPending}
                          className="text-xs px-2.5 py-1.5 rounded-lg font-semibold"
                          style={{ background: "rgba(239,68,68,0.2)", color: "#f87171" }}>
                          {deleteMutation.isPending ? "..." : "Delete"}
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setDeletingId(doc.id)}
                        className="ml-auto flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-all active:scale-95"
                        style={{ background: "rgba(239,68,68,0.08)", color: "#f87171" }}
                      >
                        <Trash2 size={11} />
                        Delete
                      </button>
                    )}
                    </div>{/* end flex items-center gap-2 */}
                  </div>{/* end actions */}
                </motion.div>
              );
            })
          )}
        </div>
      </div>

      {/* ── Upload Sheet ──────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {showUploadSheet && (
          <>
            <motion.div
              className="absolute inset-0 z-40"
              style={{ background: "rgba(5,7,26,0.8)", backdropFilter: "blur(6px)" }}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => !uploading && setShowUploadSheet(false)}
            />
            <motion.div
              className="absolute bottom-0 left-0 right-0 z-50 rounded-t-3xl overflow-hidden flex flex-col"
              style={{
                background: "linear-gradient(160deg, #0D1130 0%, #080C22 100%)",
                border: "1px solid rgba(99,102,241,0.2)",
                borderBottom: "none",
                maxHeight: "90vh",
              }}
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
            >
              {/* Sheet header */}
              <div className="flex items-center justify-between px-4 py-3 flex-shrink-0"
                style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                <div className="flex items-center gap-2">
                  <Lock size={15} color="#818cf8" />
                  <p className="text-base font-bold text-white">Secure Upload</p>
                </div>
                <button onClick={() => !uploading && setShowUploadSheet(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center"
                  style={{ background: "rgba(255,255,255,0.08)" }}>
                  <X size={15} color="rgba(255,255,255,0.6)" />
                </button>
              </div>

              <div className="overflow-y-auto flex-1 px-4 py-4 flex flex-col gap-4">
                {/* Drop zone */}
                <div
                  onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-2xl flex flex-col items-center justify-center py-8 gap-3 cursor-pointer transition-all"
                  style={{
                    border: `2px dashed ${dragOver ? "#6366f1" : "rgba(255,255,255,0.15)"}`,
                    background: dragOver ? "rgba(99,102,241,0.08)" : "rgba(255,255,255,0.03)",
                  }}
                >
                  {uploadFile ? (
                    <>
                      <CheckCircle size={28} color="#34d399" />
                      <p className="text-sm font-semibold text-white">{uploadFile.name}</p>
                      <p className="text-xs" style={{ color: ts }}>{formatBytes(uploadFile.size)}</p>
                      <button
                        onClick={e => { e.stopPropagation(); setUploadFile(null); }}
                        className="text-xs px-3 py-1 rounded-full"
                        style={{ background: "rgba(239,68,68,0.15)", color: "#f87171" }}>
                        Remove
                      </button>
                    </>
                  ) : (
                    <>
                      <Upload size={28} color="#818cf8" />
                      <p className="text-sm font-semibold text-white">Tap to select or drag a file</p>
                      <p className="text-xs text-center" style={{ color: ts }}>
                        PDF, Word, Excel, Images · Max 20 MB
                      </p>
                    </>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ALLOWED_TYPES.join(",")}
                    className="hidden"
                    onChange={e => { const f = e.target.files?.[0]; if (f) handleFileSelect(f); }}
                  />
                </div>

                {/* Category */}
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: ts }}>Category</p>
                  <div className="grid grid-cols-4 gap-2">
                    {CATEGORIES.map(cat => (
                      <button
                        key={cat.id}
                        onClick={() => setUploadCategory(cat.id)}
                        className="flex flex-col items-center gap-1 py-2.5 rounded-xl text-xs font-medium transition-all"
                        style={{
                          background: uploadCategory === cat.id ? `${cat.color}22` : "rgba(255,255,255,0.05)",
                          border: uploadCategory === cat.id ? `1px solid ${cat.color}44` : "1px solid rgba(255,255,255,0.08)",
                          color: uploadCategory === cat.id ? cat.color : ts,
                        }}
                      >
                        <span className="text-base">{cat.icon}</span>
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Description */}
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: ts }}>Description (optional)</p>
                  <textarea
                    value={uploadDescription}
                    onChange={e => setUploadDescription(e.target.value)}
                    placeholder="Brief description of this document..."
                    rows={2}
                    maxLength={500}
                    className="w-full rounded-xl px-3 py-2.5 text-sm bg-transparent resize-none outline-none"
                    style={{
                      background: "rgba(255,255,255,0.06)",
                      border: "1px solid rgba(255,255,255,0.12)",
                      color: "rgba(255,255,255,0.85)",
                    }}
                  />
                </div>

                {/* Upload button */}
                <button
                  onClick={handleUpload}
                  disabled={!uploadFile || uploading}
                  className="w-full py-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50"
                  style={{ background: "linear-gradient(135deg, #6366f1, #4f46e5)", color: "#fff", boxShadow: "0 4px 20px rgba(99,102,241,0.35)" }}
                >
                  {uploading ? (
                    <><Loader2 size={16} className="animate-spin" /> Encrypting & Uploading...</>
                  ) : (
                    <><Lock size={15} /> Upload Securely</>
                  )}
                </button>

                <p className="text-center text-xs pb-2" style={{ color: ts }}>
                  256-bit AES encryption · TLS 1.3 in transit · Access logged
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
