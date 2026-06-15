/**
 * WealthCare 360 — 120-Day Transaction Viewer
 * Design: Obsidian Premium
 * Features: 120-day history, search, category filter, inline categorization, spending summary chart
 */
import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTimeTheme } from "@/contexts/TimeThemeContext";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import AppShell from "@/components/AppShell";
import {
  Search, X, ChevronDown, TrendingUp, TrendingDown,
  Loader2, RefreshCw, Tag, DollarSign, BarChart3,
  ArrowUpRight, ArrowDownLeft, Sparkles, Upload
} from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

const CATEGORIES = [
  { id: "housing",       label: "Housing",       color: "#6366f1", emoji: "🏠" },
  { id: "food",          label: "Food",           color: "#f59e0b", emoji: "🍔" },
  { id: "transport",     label: "Transport",      color: "#3b82f6", emoji: "🚗" },
  { id: "health",        label: "Health",         color: "#ef4444", emoji: "🏥" },
  { id: "entertainment", label: "Entertainment",  color: "#ec4899", emoji: "🎬" },
  { id: "shopping",      label: "Shopping",       color: "#8b5cf6", emoji: "🛍️" },
  { id: "education",     label: "Education",      color: "#06b6d4", emoji: "📚" },
  { id: "savings",       label: "Savings",        color: "#10b981", emoji: "💰" },
  { id: "income",        label: "Income",         color: "#34d399", emoji: "💵" },
  { id: "utilities",     label: "Utilities",      color: "#64748b", emoji: "⚡" },
  { id: "insurance",     label: "Insurance",      color: "#0ea5e9", emoji: "🛡️" },
  { id: "subscriptions", label: "Subscriptions",  color: "#a855f7", emoji: "🔄" },
  { id: "travel",        label: "Travel",         color: "#f97316", emoji: "✈️" },
  { id: "personal_care", label: "Personal Care",  color: "#fb7185", emoji: "💅" },
  { id: "other",         label: "Other",          color: "#94a3b8", emoji: "📦" },
] as const;

type CategoryId = typeof CATEGORIES[number]["id"];

function getCat(id: string | null | undefined) {
  return CATEGORIES.find(c => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}

function formatAmount(amount: number): string {
  const abs = Math.abs(amount);
  return abs >= 1000
    ? `$${(abs / 1000).toFixed(1)}k`
    : `$${abs.toFixed(2)}`;
}

function groupByDate(txns: any[]) {
  const groups: Record<string, any[]> = {};
  for (const t of txns) {
    if (!groups[t.date]) groups[t.date] = [];
    groups[t.date].push(t);
  }
  return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

export default function Transactions() {
  const theme = useTimeTheme();
  const { isAuthenticated } = useAuth();
  const tp = theme.textPrimary;
  const ts = theme.textSecondary;

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<CategoryId | "all">("all");
  const [showChart, setShowChart] = useState(false);
  const [categorizingId, setCategorizingId] = useState<number | null>(null);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [csvUploading, setCsvUploading] = useState(false);
  const csvInputRef = useRef<HTMLInputElement>(null);

  const utils = trpc.useUtils();

  async function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith(".csv")) {
      toast.error("Please upload a .csv file");
      return;
    }
    setCsvUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/transactions/import-csv", {
        method: "POST",
        body: form,
        credentials: "include",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Upload failed");
      toast.success(`Imported ${json.imported} transaction${json.imported !== 1 ? "s" : ""}${json.skipped > 0 ? ` (${json.skipped} skipped)` : ""}`);
      utils.transactions.getTransactions.invalidate();
      utils.transactions.getSpendingSummary.invalidate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "CSV import failed");
    } finally {
      setCsvUploading(false);
      if (csvInputRef.current) csvInputRef.current.value = "";
    }
  }

  const { data, isLoading, refetch } = trpc.transactions.getTransactions.useQuery(
    { limit: 500 },
    { enabled: isAuthenticated }
  );

  const { data: summary } = trpc.transactions.getSpendingSummary.useQuery(
    undefined,
    { enabled: isAuthenticated && showChart }
  );

  const seedMutation = trpc.transactions.seedDemoTransactions.useMutation({
    onSuccess: (res) => {
      toast.success(res.message);
      utils.transactions.getTransactions.invalidate();
      utils.transactions.getSpendingSummary.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const categorizeMutation = trpc.transactions.categorizeTransaction.useMutation({
    onSuccess: () => {
      toast.success("Category updated");
      utils.transactions.getTransactions.invalidate();
      utils.transactions.getSpendingSummary.invalidate();
      setCategorizingId(null);
      setShowCategoryPicker(false);
    },
    onError: (e) => toast.error(e.message),
  });

  const allTxns = data?.transactions ?? [];

  const filtered = useMemo(() => {
    let list = allTxns;
    if (activeCategory !== "all") {
      list = list.filter(t => t.customCategory === activeCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(t =>
        t.description.toLowerCase().includes(q) ||
        (t.merchantName?.toLowerCase().includes(q) ?? false)
      );
    }
    return list;
  }, [allTxns, activeCategory, search]);

  const grouped = useMemo(() => groupByDate(filtered), [filtered]);

  const chartData = useMemo(() => {
    if (!summary) return [];
    return summary.categories
      .filter(c => c.total > 0 && c.category !== "income" && c.category !== "savings")
      .slice(0, 8)
      .map(c => ({ name: getCat(c.category).label, value: c.total, color: getCat(c.category).color }));
  }, [summary]);

  return (
    <AppShell>
      <div className="flex flex-col h-full overflow-y-auto" style={{ paddingBottom: 80 }}>

        {/* Header */}
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-xs uppercase tracking-widest font-semibold" style={{ color: ts }}>LAST 120 DAYS</p>
              <h1 className="text-2xl font-bold" style={{ color: tp }}>Transactions</h1>
            </div>
            <div className="flex items-center gap-2">
              {/* Hidden CSV file input */}
              <input
                ref={csvInputRef}
                type="file"
                accept=".csv"
                className="hidden"
                onChange={handleCsvUpload}
              />
              <button
                onClick={() => csvInputRef.current?.click()}
                disabled={csvUploading}
                className="w-9 h-9 rounded-xl flex items-center justify-center transition-all active:scale-90"
                style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)" }}
                title="Import CSV"
              >
                {csvUploading
                  ? <Loader2 size={15} color={ts as string} className="animate-spin" />
                  : <Upload size={15} color={ts as string} />}
              </button>
              <button
                onClick={() => setShowChart(v => !v)}
                className="w-9 h-9 rounded-xl flex items-center justify-center transition-all active:scale-90"
                style={{
                  background: showChart ? "rgba(99,102,241,0.25)" : "rgba(255,255,255,0.07)",
                  border: showChart ? "1px solid rgba(99,102,241,0.4)" : "1px solid rgba(255,255,255,0.1)",
                }}
              >
                <BarChart3 size={16} color={showChart ? "#a5b4fc" : ts as string} />
              </button>
              <button
                onClick={() => refetch()}
                className="w-9 h-9 rounded-xl flex items-center justify-center transition-all active:scale-90"
                style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)" }}
              >
                <RefreshCw size={15} color={ts as string} />
              </button>
            </div>
          </div>

          {/* Summary pills */}
          {summary && (
            <div className="flex gap-2 mb-3">
              <div className="flex-1 rounded-xl px-3 py-2.5"
                style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.15)" }}>
                <div className="flex items-center gap-1.5 mb-0.5">
                  <ArrowUpRight size={12} color="#f87171" />
                  <p className="text-xs" style={{ color: "#f87171" }}>Spent</p>
                </div>
                <p className="text-base font-bold" style={{ color: "#fca5a5" }}>${summary.totalSpend.toLocaleString()}</p>
              </div>
              <div className="flex-1 rounded-xl px-3 py-2.5"
                style={{ background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.15)" }}>
                <div className="flex items-center gap-1.5 mb-0.5">
                  <ArrowDownLeft size={12} color="#34d399" />
                  <p className="text-xs" style={{ color: "#34d399" }}>Income</p>
                </div>
                <p className="text-base font-bold" style={{ color: "#6ee7b7" }}>${summary.totalIncome.toLocaleString()}</p>
              </div>
              <div className="flex-1 rounded-xl px-3 py-2.5"
                style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.15)" }}>
                <div className="flex items-center gap-1.5 mb-0.5">
                  <DollarSign size={12} color="#a5b4fc" />
                  <p className="text-xs" style={{ color: "#a5b4fc" }}>Net</p>
                </div>
                <p className="text-base font-bold"
                  style={{ color: summary.netFlow >= 0 ? "#6ee7b7" : "#fca5a5" }}>
                  {summary.netFlow >= 0 ? "+" : ""}${Math.abs(summary.netFlow).toLocaleString()}
                </p>
              </div>
            </div>
          )}

          {/* Search */}
          <div className="relative mb-3">
            <Search size={14} color={ts as string} className="absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search transactions..."
              className="w-full pl-9 pr-9 py-2.5 rounded-xl text-sm bg-transparent outline-none"
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.1)",
                color: "rgba(255,255,255,0.85)",
              }}
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2">
                <X size={13} color={ts as string} />
              </button>
            )}
          </div>
        </div>

        {/* Spending chart */}
        <AnimatePresence>
          {showChart && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden px-4 mb-3"
            >
              <div className="rounded-2xl p-4"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
                <p className="text-sm font-semibold mb-3" style={{ color: tp }}>Spending by Category</p>
                {chartData.length > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie data={chartData} cx="50%" cy="50%" innerRadius={50} outerRadius={80}
                          paddingAngle={2} dataKey="value">
                          {chartData.map((entry, i) => (
                            <Cell key={i} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(val: number) => [`$${val.toFixed(2)}`, ""]}
                          contentStyle={{ background: "#0D1130", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "#fff" }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="grid grid-cols-2 gap-1.5 mt-2">
                      {chartData.map(d => (
                        <div key={d.name} className="flex items-center gap-2">
                          <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: d.color }} />
                          <p className="text-xs truncate" style={{ color: ts }}>{d.name}</p>
                          <p className="text-xs font-semibold ml-auto" style={{ color: tp }}>${d.value.toFixed(0)}</p>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-center py-4" style={{ color: ts }}>No spending data yet</p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Category filter */}
        <div className="px-4 mb-3">
          <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
            <button
              onClick={() => setActiveCategory("all")}
              className="flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
              style={{
                background: activeCategory === "all" ? "rgba(99,102,241,0.25)" : "rgba(255,255,255,0.07)",
                color: activeCategory === "all" ? "#a5b4fc" : ts,
                border: activeCategory === "all" ? "1px solid rgba(99,102,241,0.4)" : "1px solid rgba(255,255,255,0.1)",
              }}
            >
              All ({allTxns.length})
            </button>
            {CATEGORIES.map(cat => {
              const count = allTxns.filter(t => t.customCategory === cat.id).length;
              if (count === 0) return null;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(activeCategory === cat.id ? "all" : cat.id)}
                  className="flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                  style={{
                    background: activeCategory === cat.id ? `${cat.color}22` : "rgba(255,255,255,0.07)",
                    color: activeCategory === cat.id ? cat.color : ts,
                    border: activeCategory === cat.id ? `1px solid ${cat.color}44` : "1px solid rgba(255,255,255,0.1)",
                  }}
                >
                  {cat.emoji} {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Transaction list */}
        <div className="px-4 flex flex-col gap-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-12 gap-3">
              <Loader2 size={20} color={ts as string} className="animate-spin" />
              <p className="text-sm" style={{ color: ts }}>Loading transactions...</p>
            </div>
          ) : allTxns.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 gap-3">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
                style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)" }}>
                <DollarSign size={28} color="#818cf8" />
              </div>
              <p className="text-base font-semibold" style={{ color: tp }}>No transactions yet</p>
              <p className="text-sm text-center max-w-xs" style={{ color: ts }}>
                Import a CSV file or connect a bank account to see your transactions here.
              </p>
              <div className="flex flex-col gap-2 mt-1 w-full max-w-xs">
                <button
                  onClick={() => csvInputRef.current?.click()}
                  disabled={csvUploading}
                  className="w-full px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2"
                  style={{ background: "linear-gradient(135deg, #10b981, #059669)", color: "#fff" }}
                >
                  {csvUploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                  Import CSV File
                </button>
                <button
                  onClick={() => seedMutation.mutate()}
                  disabled={seedMutation.isPending}
                  className="w-full px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2"
                  style={{ background: "rgba(99,102,241,0.15)", color: "#a5b4fc", border: "1px solid rgba(99,102,241,0.25)" }}
                >
                  {seedMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                  Load Sample Data (Demo)
                </button>
              </div>
            </div>
          ) : grouped.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-sm" style={{ color: ts }}>No transactions match your filter</p>
            </div>
          ) : (
            grouped.map(([date, txns]) => (
              <div key={date}>
                {/* Date header */}
                <div className="flex items-center gap-2 mb-2">
                  <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: ts }}>
                    {formatDate(date)}
                  </p>
                  <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.06)" }} />
                  <p className="text-xs" style={{ color: ts }}>
                    {txns.length} txn{txns.length !== 1 ? "s" : ""}
                  </p>
                </div>

                {/* Transactions for this date */}
                <div className="flex flex-col gap-2">
                  {txns.map((txn: any) => {
                    const cat = getCat(txn.customCategory);
                    const isIncome = txn.amount < 0;
                    return (
                      <motion.div
                        key={txn.id}
                        layout
                        className="flex items-center gap-3 px-3 py-3 rounded-xl cursor-pointer transition-all active:scale-98"
                        style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.07)" }}
                        onClick={() => {
                          setCategorizingId(txn.id);
                          setShowCategoryPicker(true);
                        }}
                      >
                        {/* Category icon */}
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
                          style={{ background: `${cat.color}18`, border: `1px solid ${cat.color}25` }}>
                          {cat.emoji}
                        </div>

                        {/* Description */}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate" style={{ color: tp }}>
                            {txn.merchantName ?? txn.description}
                          </p>
                          <p className="text-xs" style={{ color: cat.color }}>{cat.label}</p>
                        </div>

                        {/* Amount */}
                        <div className="text-right flex-shrink-0">
                          <p className="text-sm font-bold"
                            style={{ color: isIncome ? "#34d399" : "#f1f5f9" }}>
                            {isIncome ? "+" : "-"}{formatAmount(txn.amount)}
                          </p>
                          {txn.pending && (
                            <p className="text-xs" style={{ color: "#f59e0b" }}>Pending</p>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ── Category Picker Sheet ─────────────────────────────────────────────── */}
      <AnimatePresence>
        {showCategoryPicker && categorizingId && (
          <>
            <motion.div
              className="absolute inset-0 z-40"
              style={{ background: "rgba(5,7,26,0.8)", backdropFilter: "blur(6px)" }}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => { setShowCategoryPicker(false); setCategorizingId(null); }}
            />
            <motion.div
              className="absolute bottom-0 left-0 right-0 z-50 rounded-t-3xl overflow-hidden"
              style={{
                background: "linear-gradient(160deg, #0D1130 0%, #080C22 100%)",
                border: "1px solid rgba(99,102,241,0.2)",
                borderBottom: "none",
                maxHeight: "70vh",
              }}
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
            >
              <div className="flex items-center justify-between px-4 py-3"
                style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                <div className="flex items-center gap-2">
                  <Tag size={15} color="#818cf8" />
                  <p className="text-base font-bold text-white">Categorize</p>
                </div>
                <button onClick={() => { setShowCategoryPicker(false); setCategorizingId(null); }}
                  className="w-8 h-8 rounded-full flex items-center justify-center"
                  style={{ background: "rgba(255,255,255,0.08)" }}>
                  <X size={15} color="rgba(255,255,255,0.6)" />
                </button>
              </div>

              <div className="overflow-y-auto p-4">
                <div className="grid grid-cols-3 gap-2">
                  {CATEGORIES.map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => categorizeMutation.mutate({ transactionId: categorizingId, category: cat.id })}
                      disabled={categorizeMutation.isPending}
                      className="flex flex-col items-center gap-1.5 py-3 rounded-xl text-xs font-medium transition-all active:scale-95"
                      style={{
                        background: `${cat.color}12`,
                        border: `1px solid ${cat.color}25`,
                        color: cat.color,
                      }}
                    >
                      <span className="text-xl">{cat.emoji}</span>
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
