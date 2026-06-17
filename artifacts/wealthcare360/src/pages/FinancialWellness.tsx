/**
 * WealthCare 360 — Financial Wellness
 * Design: Obsidian Premium — financial tracking screen
 * All data sourced from live tRPC procedures. No hardcoded values.
 */
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import {
  ChevronLeft, TrendingUp, TrendingDown, Shield, CreditCard,
  PiggyBank, Target, Landmark, Loader2, Link2
} from "lucide-react";
import { BarChart, Bar, XAxis, ResponsiveContainer, Tooltip } from "recharts";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useMemo } from "react";

const CAT_COLORS: Record<string, string> = {
  housing: "#5B5FEF",
  food_and_drink: "#F59E0B",
  transportation: "#3B82F6",
  health: "#10B981",
  entertainment: "#EC4899",
  shopping: "#FF6B6B",
  savings: "#22C55E",
  income: "#A78BFA",
  subscriptions: "#F97316",
  travel: "#06B6D4",
  other: "#6B7280",
};

function catColor(cat: string) {
  return CAT_COLORS[cat] ?? "#6B7280";
}

export default function FinancialWellness() {
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();

  const { data: accounts, isLoading: acctLoading } = trpc.plaid.getLinkedAccounts.useQuery(
    undefined,
    { enabled: isAuthenticated, staleTime: 1000 * 60 * 5 }
  );
  const { data: summary, isLoading: summaryLoading } = trpc.transactions.getSpendingSummary.useQuery(
    undefined,
    { enabled: isAuthenticated, staleTime: 1000 * 60 * 5 }
  );
  const { data: recentTx, isLoading: txLoading } = trpc.plaid.getTransactions.useQuery(
    { limit: 30 },
    { enabled: isAuthenticated, staleTime: 1000 * 60 * 5 }
  );
  const { data: goalsData } = trpc.goals.getGoals.useQuery(
    undefined,
    { enabled: isAuthenticated, staleTime: 1000 * 60 * 5 }
  );

  const isLinked = (accounts?.length ?? 0) > 0;
  const isLoading = acctLoading || summaryLoading || txLoading;

  const monthlyChartData = useMemo(() => {
    if (!recentTx?.length) return [];
    const byMonth: Record<string, { income: number; expense: number }> = {};
    for (const tx of recentTx) {
      const month = tx.date.slice(0, 7);
      if (!byMonth[month]) byMonth[month] = { income: 0, expense: 0 };
      if (tx.amount < 0) byMonth[month].income += Math.abs(tx.amount);
      else byMonth[month].expense += tx.amount;
    }
    return Object.entries(byMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, vals]) => ({
        month: new Date(month + "-01").toLocaleString("default", { month: "short" }),
        income: Math.round(vals.income),
        expense: Math.round(vals.expense),
      }));
  }, [recentTx]);

  const topCategories = useMemo(() => {
    if (!summary?.categories?.length) return [];
    return summary.categories
      .filter((c: { total: number; category: string }) => c.total > 0 && c.category !== "income" && c.category !== "savings")
      .slice(0, 6);
  }, [summary]);

  const financialGoals = useMemo(() => {
    if (!goalsData?.length) return [];
    return (goalsData as Array<{ id: number; dimension: string; status: string; title: string; progress: number | null }>)
      .filter(g => g.dimension === "financial" && g.status === "active")
      .slice(0, 4);
  }, [goalsData]);

  const netFlow = summary?.netFlow ?? 0;
  const totalSpend = summary?.totalSpend ?? 0;
  const totalIncome = summary?.totalIncome ?? 0;

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "#050810" }}>
      <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 80% 40% at 50% 0%, rgba(16,185,129,0.08) 0%, transparent 60%)" }} />
      <div className="phone-frame relative z-10" style={{ background: "#0A0E1A" }}>
        <div className="screen flex flex-col" style={{ height: 844 }}>

          {/* Header */}
          <div className="px-5 pt-14 pb-4 flex items-center justify-between flex-shrink-0">
            <button
              onClick={() => setLocation("/dashboard")}
              className="w-9 h-9 rounded-full flex items-center justify-center"
              style={{ background: "rgba(255,255,255,0.06)" }}
            >
              <ChevronLeft size={18} color="white" />
            </button>
            <h1 className="text-white font-extrabold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, letterSpacing: "-0.02em" }}>
              Financial Wellness
            </h1>
            <div className="w-9" />
          </div>

          {/* Scrollable content */}
          <div className="flex-1 overflow-y-auto px-5 pb-24" style={{ scrollbarWidth: "none" }}>

            {/* Loading */}
            {isLoading && (
              <div className="flex flex-col items-center justify-center py-20 gap-3">
                <Loader2 size={28} color="#10B981" className="animate-spin" />
                <p className="text-white/50 text-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                  Loading your financial data…
                </p>
              </div>
            )}

            {/* Not linked — empty state */}
            {!isLoading && !isLinked && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center justify-center py-16 gap-5"
              >
                <div
                  className="w-20 h-20 rounded-3xl flex items-center justify-center"
                  style={{ background: "rgba(16,185,129,0.12)", border: "1.5px solid rgba(16,185,129,0.25)" }}
                >
                  <Landmark size={36} color="#10B981" />
                </div>
                <div className="text-center">
                  <h2 className="text-white font-bold text-lg mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                    Connect Your Bank
                  </h2>
                  <p className="text-white/50 text-sm leading-relaxed max-w-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                    Link a bank account to unlock your Financial Wellness score, spending insights, and budget tracking.
                  </p>
                </div>
                <button
                  onClick={() => setLocation("/devices")}
                  className="flex items-center gap-2 px-6 py-3 rounded-2xl font-semibold text-sm"
                  style={{
                    background: "linear-gradient(135deg, #10B981, #059669)",
                    color: "#fff",
                    fontFamily: "'DM Sans', sans-serif",
                    boxShadow: "0 8px 24px rgba(16,185,129,0.3)",
                  }}
                >
                  <Link2 size={16} />
                  Connect Bank Account
                </button>
                <p className="text-white/30 text-xs text-center max-w-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                  Bank-level 256-bit encryption. We never store your credentials.
                </p>
              </motion.div>
            )}

            {/* Linked — live data */}
            {!isLoading && isLinked && (
              <>
                {/* Summary cards */}
                <div className="grid grid-cols-3 gap-3 mb-5 animate-slide-up-1">
                  {[
                    { label: "Income", value: `$${totalIncome.toLocaleString(undefined, { maximumFractionDigits: 0 })}`, icon: TrendingUp, color: "#10B981" },
                    { label: "Spent", value: `$${totalSpend.toLocaleString(undefined, { maximumFractionDigits: 0 })}`, icon: CreditCard, color: "#F59E0B" },
                    { label: "Net", value: `${netFlow >= 0 ? "+" : ""}$${Math.abs(netFlow).toLocaleString(undefined, { maximumFractionDigits: 0 })}`, icon: netFlow >= 0 ? TrendingUp : TrendingDown, color: netFlow >= 0 ? "#10B981" : "#FF6B6B" },
                  ].map((card) => {
                    const Icon = card.icon;
                    return (
                      <div key={card.label} className="rounded-2xl p-3 flex flex-col gap-1" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
                        <Icon size={14} color={card.color} />
                        <span className="font-bold text-sm" style={{ color: card.color, fontFamily: "'DM Mono', monospace" }}>{card.value}</span>
                        <span className="text-white/40 text-[10px]" style={{ fontFamily: "'DM Sans', sans-serif" }}>{card.label}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Monthly chart */}
                {monthlyChartData.length > 0 && (
                  <div className="mb-5 animate-slide-up-2">
                    <p className="mb-3" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "rgba(255,255,255,0.4)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                      Income vs Spending
                    </p>
                    <div className="rounded-2xl p-4" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
                      <ResponsiveContainer width="100%" height={100}>
                        <BarChart data={monthlyChartData} barCategoryGap="30%">
                          <XAxis dataKey="month" tick={{ fill: "rgba(255,255,255,0.35)", fontSize: 10, fontFamily: "'DM Sans', sans-serif" }} axisLine={false} tickLine={false} />
                          <Tooltip contentStyle={{ background: "#1A1F35", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, fontSize: 11 }} labelStyle={{ color: "rgba(255,255,255,0.6)" }} formatter={(v: number) => [`$${v.toLocaleString()}`, ""]} />
                          <Bar dataKey="income" fill="#10B981" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="expense" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                      <div className="flex items-center gap-4 mt-2 justify-center">
                        <span className="flex items-center gap-1 text-[10px]" style={{ color: "rgba(255,255,255,0.4)", fontFamily: "'DM Sans', sans-serif" }}>
                          <span className="w-2 h-2 rounded-full inline-block" style={{ background: "#10B981" }} /> Income
                        </span>
                        <span className="flex items-center gap-1 text-[10px]" style={{ color: "rgba(255,255,255,0.4)", fontFamily: "'DM Sans', sans-serif" }}>
                          <span className="w-2 h-2 rounded-full inline-block" style={{ background: "#F59E0B" }} /> Spending
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Linked accounts */}
                <div className="mb-5 animate-slide-up-3">
                  <p className="mb-3" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "rgba(255,255,255,0.4)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                    Linked Accounts
                  </p>
                  <div className="flex flex-col gap-2">
                    {accounts!.map((acc) => (
                      <div key={acc.id} className="rounded-2xl px-4 py-3 flex items-center justify-between" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "rgba(16,185,129,0.15)" }}>
                            <Landmark size={14} color="#10B981" />
                          </div>
                          <div>
                            <p className="text-white text-xs font-semibold" style={{ fontFamily: "'DM Sans', sans-serif" }}>{acc.institutionName ?? "Bank Account"}</p>
                            {acc.lastSyncedAt && (
                              <p className="text-white/30 text-[10px]" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                                Synced {new Date(acc.lastSyncedAt).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold" style={{ background: "rgba(16,185,129,0.15)", color: "#10B981" }}>Active</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Spending by category */}
                {topCategories.length > 0 && (
                  <div className="mb-5 animate-slide-up-4">
                    <p className="mb-3" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "rgba(255,255,255,0.4)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                      Spending by Category
                    </p>
                    <div className="flex flex-col gap-3">
                      {topCategories.map((cat: { category: string; total: number }, i: number) => {
                        const maxSpend = topCategories[0]?.total ?? 1;
                        const pct = Math.round((cat.total / maxSpend) * 100);
                        const color = catColor(cat.category);
                        const label = cat.category.replace(/_/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase());
                        return (
                          <div key={cat.category}>
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-white/70 text-xs font-semibold" style={{ fontFamily: "'DM Sans', sans-serif" }}>{label}</span>
                              <span className="text-white/40 text-xs" style={{ fontFamily: "'DM Mono', monospace" }}>${cat.total.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                            </div>
                            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.06)" }}>
                              <motion.div
                                className="h-full rounded-full"
                                style={{ background: `linear-gradient(90deg, ${color}, ${color}88)` }}
                                initial={{ width: 0 }}
                                animate={{ width: `${pct}%` }}
                                transition={{ duration: 0.8, delay: i * 0.05 }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Financial goals */}
                <div className="mb-5 animate-slide-up-5">
                  <p className="mb-3" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "rgba(255,255,255,0.4)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                    Financial Goals
                  </p>
                  {financialGoals.length > 0 ? (
                    <div className="grid grid-cols-2 gap-3">
                      {financialGoals.map((goal) => (
                        <div key={goal.id} className="rounded-2xl p-3" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
                          <div className="flex items-center gap-2 mb-2">
                            <Target size={14} color="#10B981" />
                            <span className="text-white/70 text-xs font-semibold" style={{ fontFamily: "'DM Sans', sans-serif" }}>{goal.title}</span>
                          </div>
                          <div className="h-1 rounded-full overflow-hidden mb-1" style={{ background: "rgba(255,255,255,0.06)" }}>
                            <motion.div className="h-full rounded-full" style={{ background: "#10B981" }} initial={{ width: 0 }} animate={{ width: `${goal.progress ?? 0}%` }} transition={{ duration: 0.8 }} />
                          </div>
                          <span className="text-xs font-bold" style={{ color: "#10B981", fontFamily: "'DM Mono', monospace" }}>{goal.progress ?? 0}%</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl p-5 flex flex-col items-center gap-3" style={{ background: "rgba(255,255,255,0.03)", border: "1px dashed rgba(255,255,255,0.1)" }}>
                      <PiggyBank size={24} color="rgba(255,255,255,0.2)" />
                      <p className="text-white/40 text-xs text-center" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                        No financial goals yet. Set one to start tracking your progress.
                      </p>
                      <button
                        onClick={() => setLocation("/goals/new")}
                        className="px-4 py-2 rounded-xl text-xs font-semibold"
                        style={{ background: "rgba(16,185,129,0.15)", color: "#10B981", fontFamily: "'DM Sans', sans-serif" }}
                      >
                        + Add Financial Goal
                      </button>
                    </div>
                  )}
                </div>

                {/* Manage accounts */}
                <div className="mb-5">
                  <button
                    onClick={() => setLocation("/devices")}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-semibold"
                    style={{ background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)", color: "#10B981", fontFamily: "'DM Sans', sans-serif" }}
                  >
                    <Shield size={14} />
                    Manage Connected Accounts
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Bottom nav */}
          <div className="bottom-nav absolute bottom-0 left-0 right-0 flex items-center justify-around px-4 py-3">
            {["Home", "", "", "Wellness", "Profile"].map((label, i) => (
              <button key={i} onClick={() => { if (i === 0) setLocation("/dashboard"); if (i === 3) setLocation("/wellness"); if (i === 4) setLocation("/profile"); }} className="flex flex-col items-center gap-1">
                {i === 2 ? (
                  <div className="w-12 h-12 rounded-full flex items-center justify-center -mt-6" style={{ background: "linear-gradient(135deg, #5B5FEF, #818CF8)", boxShadow: "0 8px 24px rgba(91,95,239,0.5)" }}>
                    <span className="text-white text-2xl font-light">+</span>
                  </div>
                ) : (
                  label && <span className="text-xs font-medium" style={{ color: "rgba(255,255,255,0.35)", fontFamily: "'DM Sans', sans-serif", fontSize: 10 }}>{label}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
