/**
 * WealthCare 360 — Financial Wellness
 * Design: Obsidian Premium — financial tracking screen
 */
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { ChevronLeft, TrendingUp, TrendingDown, Shield, CreditCard, PiggyBank, Target } from "lucide-react";
import { BarChart, Bar, XAxis, ResponsiveContainer, Tooltip } from "recharts";

const monthlyData = [
  { month: "Aug", income: 4200, expense: 2800 },
  { month: "Sep", income: 4200, expense: 3100 },
  { month: "Oct", income: 4800, expense: 2600 },
  { month: "Nov", income: 4200, expense: 3400 },
  { month: "Dec", income: 5200, expense: 2900 },
  { month: "Jan", income: 4200, expense: 2847 },
];

const ACCOUNTS = [
  { name: "Chase Checking", balance: 8420, type: "Checking", color: "#003087", last4: "4521" },
  { name: "Chase Savings", balance: 16430, type: "Savings", color: "#00A651", last4: "8834" },
  { name: "Citi Credit", balance: -1240, type: "Credit", color: "#003B70", last4: "2291" },
];

const CATEGORIES = [
  { name: "Housing", amount: 1200, budget: 1200, pct: 100, color: "#5B5FEF" },
  { name: "Food & Dining", amount: 643, budget: 700, pct: 92, color: "#F59E0B" },
  { name: "Transportation", amount: 302, budget: 400, pct: 76, color: "#3B82F6" },
  { name: "Health", amount: 185, budget: 300, pct: 62, color: "#10B981" },
  { name: "Entertainment", amount: 127, budget: 200, pct: 64, color: "#EC4899" },
  { name: "Shopping", amount: 390, budget: 350, pct: 111, color: "#FF6B6B" },
];

export default function FinancialWellness() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "#050810" }}>
      <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 80% 40% at 50% 0%, rgba(16,185,129,0.08) 0%, transparent 60%)" }} />

      <div className="phone-frame relative z-10" style={{ background: "#0A0E1A" }}>
        <div className="screen flex flex-col" style={{ height: 844 }}>

          {/* Header */}
          <div className="px-5 pt-14 pb-4 flex items-center justify-between flex-shrink-0">
            <button onClick={() => setLocation("/dashboard")} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.06)" }}>
              <ChevronLeft size={18} color="white" />
            </button>
            <h1 className="text-white font-extrabold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, letterSpacing: "-0.02em" }}>
              Financial Wellness
            </h1>
            <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.06)" }}>
              <Shield size={16} color="rgba(255,255,255,0.5)" />
            </div>
          </div>

          {/* Scrollable */}
          <div className="flex-1 overflow-y-auto px-5 pb-24" style={{ scrollbarWidth: "none" }}>

            {/* Financial Score */}
            <div className="rounded-3xl p-5 mb-4 relative overflow-hidden animate-slide-up-1" style={{ background: "linear-gradient(135deg, #0A2A1A 0%, #061510 100%)", border: "1px solid rgba(16,185,129,0.2)" }}>
              <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full" style={{ background: "radial-gradient(circle, rgba(16,185,129,0.2) 0%, transparent 70%)" }} />
              <p className="section-label mb-1" style={{ color: "#10B981" }}>Financial Wellness Score</p>
              <div className="flex items-end gap-2 mb-1">
                <span className="text-white font-extrabold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 52, letterSpacing: "-0.04em", lineHeight: 1 }}>82</span>
                <span className="text-white/40 text-xl mb-2">/100</span>
                <div className="flex items-center gap-1 mb-2 ml-2">
                  <TrendingUp size={14} color="#00C896" />
                  <span className="text-sm font-bold" style={{ color: "#00C896", fontFamily: "'DM Mono', monospace" }}>+5 pts</span>
                </div>
              </div>
              <p className="text-white/40 text-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>Last month: 77 · Year high: 85</p>
            </div>

            {/* Net Worth */}
            <div className="grid grid-cols-2 gap-3 mb-4 animate-slide-up-2">
              <div className="rounded-2xl p-4" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
                <p className="section-label mb-1">Net Worth</p>
                <p className="text-white font-bold display-number" style={{ fontFamily: "'DM Mono', monospace", fontSize: 20 }}>$23,610</p>
                <div className="flex items-center gap-1 mt-1">
                  <TrendingUp size={11} color="#00C896" />
                  <span className="text-xs" style={{ color: "#00C896", fontFamily: "'DM Mono', monospace" }}>+$1,240 mo</span>
                </div>
              </div>
              <div className="rounded-2xl p-4" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
                <p className="section-label mb-1">Monthly Savings</p>
                <p className="text-white font-bold display-number" style={{ fontFamily: "'DM Mono', monospace", fontSize: 20 }}>$1,353</p>
                <div className="flex items-center gap-1 mt-1">
                  <span className="text-xs" style={{ color: "#5B5FEF", fontFamily: "'DM Mono', monospace" }}>32% rate</span>
                </div>
              </div>
            </div>

            {/* Income vs Expense Chart */}
            <div className="rounded-2xl p-4 mb-4 animate-slide-up-3" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
              <div className="flex items-center justify-between mb-3">
                <p className="text-white/80 font-bold text-sm" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Income vs Expenses</p>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full" style={{ background: "#10B981" }} />
                    <span className="text-white/40 text-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>Income</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full" style={{ background: "#5B5FEF" }} />
                    <span className="text-white/40 text-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>Expenses</span>
                  </div>
                </div>
              </div>
              <div style={{ height: 100 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyData} barGap={2} barCategoryGap="30%">
                    <XAxis dataKey="month" tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 10, fontFamily: "'DM Sans', sans-serif" }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ background: "#1C2333", border: "none", borderRadius: 8, fontSize: 11, color: "white" }}
                      formatter={(v: number) => [`$${v.toLocaleString()}`, ""]}
                    />
                    <Bar dataKey="income" fill="#10B981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expense" fill="#5B5FEF" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Accounts */}
            <div className="mb-4 animate-slide-up-4">
              <p className="section-label mb-3">Connected Accounts</p>
              <div className="flex flex-col gap-2">
                {ACCOUNTS.map((acc) => (
                  <div key={acc.name} className="flex items-center gap-3 p-3 rounded-2xl" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: acc.color }}>
                      <CreditCard size={16} color="white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-white/80 text-sm font-semibold" style={{ fontFamily: "'DM Sans', sans-serif" }}>{acc.name}</p>
                      <p className="text-white/35 text-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>{acc.type} ···· {acc.last4}</p>
                    </div>
                    <span className="font-bold display-number text-sm" style={{ fontFamily: "'DM Mono', monospace", color: acc.balance < 0 ? "#FF6B6B" : "rgba(255,255,255,0.8)" }}>
                      {acc.balance < 0 ? "-" : ""}${Math.abs(acc.balance).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Spending by Category */}
            <div className="mb-4 animate-slide-up-5">
              <p className="section-label mb-3">Spending by Category</p>
              <div className="flex flex-col gap-3">
                {CATEGORIES.map((cat) => (
                  <div key={cat.name}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-white/70 text-xs font-semibold" style={{ fontFamily: "'DM Sans', sans-serif" }}>{cat.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-white/40 text-xs" style={{ fontFamily: "'DM Mono', monospace" }}>${cat.amount} / ${cat.budget}</span>
                        {cat.pct > 100 && <TrendingUp size={10} color="#FF6B6B" />}
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.06)" }}>
                      <motion.div
                        className="h-full rounded-full"
                        style={{ background: cat.pct > 100 ? "#FF6B6B" : `linear-gradient(90deg, ${cat.color}, ${cat.color}88)`, maxWidth: "100%" }}
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(cat.pct, 100)}%` }}
                        transition={{ duration: 0.8, delay: CATEGORIES.indexOf(cat) * 0.05 }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Financial Goals */}
            <div className="mb-4">
              <p className="section-label mb-3">Financial Goals</p>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "Emergency Fund", progress: 80, color: "#F5A623", icon: Shield },
                  { label: "Vacation Fund", progress: 45, color: "#5B5FEF", icon: Target },
                  { label: "Investment", progress: 30, color: "#10B981", icon: TrendingUp },
                  { label: "Retirement", progress: 15, color: "#A78BFA", icon: PiggyBank },
                ].map((goal) => {
                  const Icon = goal.icon;
                  return (
                    <div key={goal.label} className="rounded-2xl p-3" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
                      <div className="flex items-center gap-2 mb-2">
                        <Icon size={14} color={goal.color} />
                        <span className="text-white/70 text-xs font-semibold" style={{ fontFamily: "'DM Sans', sans-serif" }}>{goal.label}</span>
                      </div>
                      <div className="h-1 rounded-full overflow-hidden mb-1" style={{ background: "rgba(255,255,255,0.06)" }}>
                        <motion.div
                          className="h-full rounded-full"
                          style={{ background: goal.color }}
                          initial={{ width: 0 }}
                          animate={{ width: `${goal.progress}%` }}
                          transition={{ duration: 0.8 }}
                        />
                      </div>
                      <span className="text-xs font-bold" style={{ color: goal.color, fontFamily: "'DM Mono', monospace" }}>{goal.progress}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom nav */}
          <div className="bottom-nav absolute bottom-0 left-0 right-0 flex items-center justify-around px-4 py-3">
            {["Home", "", "", "Wellness", "Profile"].map((label, i) => (
              <button key={i} onClick={() => { if (i === 0) setLocation("/dashboard"); if (i === 3) setLocation("/wellness"); }} className="flex flex-col items-center gap-1">
                {i === 2 ? (
                  <div className="w-12 h-12 rounded-full flex items-center justify-center -mt-6" style={{ background: "linear-gradient(135deg, #5B5FEF, #818CF8)", boxShadow: "0 8px 24px rgba(91,95,239,0.5)" }}>
                    <span className="text-white text-2xl font-light">+</span>
                  </div>
                ) : (
                  label && <span className="text-xs font-medium" style={{ color: i === 1 ? "#818CF8" : "rgba(255,255,255,0.35)", fontFamily: "'DM Sans', sans-serif", fontSize: 10 }}>{label}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
