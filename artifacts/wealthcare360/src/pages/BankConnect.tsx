/**
 * WealthCare 360 — Plaid Bank Connect Flow
 * Institution picker → OAuth simulation → Account selection → Success screen.
 * Simulates the Plaid Link flow with real institution logos and secure UX.
 */
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import {
  ChevronLeft, Search, Shield, Lock, Check, ChevronRight, Wifi, AlertCircle, Loader2,
} from "lucide-react";
import AppShell from "@/components/AppShell";

interface Institution {
  id: string;
  name: string;
  logo: string;
  color: string;
  popular: boolean;
}

const INSTITUTIONS: Institution[] = [
  { id: "chase",     name: "Chase",           logo: "🏦", color: "#117ACA", popular: true  },
  { id: "bofa",      name: "Bank of America", logo: "🔴", color: "#E31837", popular: true  },
  { id: "wells",     name: "Wells Fargo",     logo: "🟥", color: "#D71E28", popular: true  },
  { id: "citi",      name: "Citibank",        logo: "🔵", color: "#003B70", popular: true  },
  { id: "usbank",    name: "US Bank",         logo: "🏛️", color: "#003087", popular: true  },
  { id: "capital1",  name: "Capital One",     logo: "💳", color: "#D03027", popular: true  },
  { id: "amex",      name: "American Express",logo: "💠", color: "#007BC1", popular: false },
  { id: "discover",  name: "Discover",        logo: "🟠", color: "#F76F20", popular: false },
  { id: "td",        name: "TD Bank",         logo: "🍀", color: "#34B233", popular: false },
  { id: "pnc",       name: "PNC Bank",        logo: "🏦", color: "#F58025", popular: false },
  { id: "schwab",    name: "Charles Schwab",  logo: "📈", color: "#00A0DF", popular: false },
  { id: "fidelity",  name: "Fidelity",        logo: "💹", color: "#538234", popular: false },
];

interface Account {
  id: string;
  name: string;
  type: "checking" | "savings" | "credit" | "investment";
  mask: string;
  balance: number;
}

const MOCK_ACCOUNTS: Record<string, Account[]> = {
  chase: [
    { id: "chk1", name: "Chase Total Checking", type: "checking", mask: "4821", balance: 3_240.50 },
    { id: "sav1", name: "Chase Savings",         type: "savings",  mask: "9103", balance: 12_800.00 },
    { id: "cc1",  name: "Chase Sapphire",        type: "credit",   mask: "7743", balance: -1_240.00 },
  ],
  bofa: [
    { id: "chk2", name: "BofA Advantage Plus",  type: "checking", mask: "2291", balance: 5_610.00 },
    { id: "sav2", name: "BofA Rewards Savings",  type: "savings",  mask: "8847", balance: 8_500.00 },
  ],
  default: [
    { id: "chk3", name: "Primary Checking",      type: "checking", mask: "0001", balance: 4_200.00 },
    { id: "sav3", name: "High-Yield Savings",    type: "savings",  mask: "0002", balance: 15_000.00 },
  ],
};

type Step = "picker" | "search" | "oauth" | "accounts" | "success";

const ACCOUNT_TYPE_ICONS: Record<string, string> = {
  checking:   "💳",
  savings:    "🏦",
  credit:     "💰",
  investment: "📈",
};

export default function BankConnect() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<Step>("picker");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Institution | null>(null);
  const [oauthProgress, setOauthProgress] = useState(0);
  const [oauthStatus, setOauthStatus] = useState<"idle" | "connecting" | "verifying" | "done" | "error">("idle");
  const [selectedAccounts, setSelectedAccounts] = useState<Set<string>>(new Set());
  const [connectedAccounts, setConnectedAccounts] = useState<Account[]>([]);

  const filtered = INSTITUTIONS.filter((i) =>
    i.name.toLowerCase().includes(query.toLowerCase())
  );
  const popular = filtered.filter((i) => i.popular);
  const others = filtered.filter((i) => !i.popular);

  function handleSelectInstitution(inst: Institution) {
    setSelected(inst);
    setStep("oauth");
    setOauthStatus("connecting");
    setOauthProgress(0);

    // Simulate OAuth progress
    const steps = [
      { delay: 400,  progress: 25, status: "connecting" as const },
      { delay: 1200, progress: 55, status: "verifying" as const },
      { delay: 2200, progress: 85, status: "verifying" as const },
      { delay: 3000, progress: 100, status: "done" as const },
    ];
    steps.forEach(({ delay, progress, status }) => {
      setTimeout(() => {
        setOauthProgress(progress);
        setOauthStatus(status);
        if (status === "done") {
          setTimeout(() => {
            // Pre-select all accounts by default
            const accts = MOCK_ACCOUNTS[inst.id] ?? MOCK_ACCOUNTS.default;
            setSelectedAccounts(new Set(accts.map((a) => a.id)));
            setStep("accounts");
          }, 500);
        }
      }, delay);
    });
  }

  function toggleAccount(id: string) {
    setSelectedAccounts((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleConnect() {
    const accounts = (MOCK_ACCOUNTS[selected?.id ?? "default"] ?? MOCK_ACCOUNTS.default)
      .filter((a) => selectedAccounts.has(a.id));
    setConnectedAccounts(accounts);
    setStep("success");
  }

  const accounts = MOCK_ACCOUNTS[selected?.id ?? "default"] ?? MOCK_ACCOUNTS.default;
  const canConnect = selectedAccounts.size > 0;

  return (
    <AppShell hideNav gradientOverride="linear-gradient(160deg, #10B98128 0%, #020818 50%)">
      <div className="flex flex-col min-h-full">

        {/* Header */}
        <div className="flex items-center gap-3 px-5 pt-2 pb-4">
          <button
            onClick={() => {
              if (step === "picker" || step === "search") {
                setLocation("/wellness/financial");
              } else if (step === "oauth") {
                setStep("picker");
                setSelected(null);
                setOauthStatus("idle");
              } else if (step === "accounts") {
                setStep("picker");
                setSelected(null);
              } else if (step === "success") {
                setLocation("/wellness/financial");
              }
            }}
            className="w-9 h-9 rounded-full flex items-center justify-center transition-all active:scale-95"
            style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.15)" }}
          >
            {step === "success" ? <Check size={16} color="#10B981" /> : <ChevronLeft size={18} color="white" />}
          </button>
          <div className="flex-1">
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.5)", letterSpacing: "0.08em" }}>
              SECURE CONNECTION
            </p>
            <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 18, fontWeight: 700, color: "white" }}>
              {step === "picker" || step === "search" ? "Connect Your Bank" :
               step === "oauth" ? `Connecting to ${selected?.name}` :
               step === "accounts" ? "Select Accounts" :
               "Accounts Connected!"}
            </h1>
          </div>
          {/* Plaid security badge */}
          <div
            className="flex items-center gap-1 px-2.5 py-1 rounded-full"
            style={{ background: "rgba(16,185,129,0.15)", border: "1px solid rgba(16,185,129,0.3)" }}
          >
            <Shield size={10} color="#10B981" />
            <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: "#10B981", fontWeight: 600 }}>
              Plaid
            </span>
          </div>
        </div>

        <AnimatePresence mode="wait">

          {/* ── STEP: Institution Picker ── */}
          {(step === "picker" || step === "search") && (
            <motion.div
              key="picker"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col flex-1 px-5 pb-6"
            >
              {/* Security info banner */}
              <div
                className="flex gap-3 rounded-2xl p-4 mb-5"
                style={{ background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)" }}
              >
                <Lock size={16} color="#10B981" className="flex-shrink-0 mt-0.5" />
                <div>
                  <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "rgba(255,255,255,0.75)", lineHeight: 1.5 }}>
                    <span style={{ color: "#10B981", fontWeight: 600 }}>Bank-level security. </span>
                    WealthCare 360 uses Plaid to securely connect your accounts. We never store your bank credentials.
                  </p>
                </div>
              </div>

              {/* Search */}
              <div
                className="flex items-center gap-3 rounded-2xl px-4 py-3 mb-5"
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}
              >
                <Search size={16} color="rgba(255,255,255,0.4)" />
                <input
                  type="text"
                  placeholder="Search your bank or credit union..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="flex-1 bg-transparent outline-none"
                  style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: "white" }}
                />
              </div>

              {/* Popular */}
              {popular.length > 0 && (
                <>
                  <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.35)", letterSpacing: "0.06em", marginBottom: 10 }}>
                    POPULAR BANKS
                  </p>
                  <div className="grid grid-cols-2 gap-2.5 mb-5">
                    {popular.map((inst) => (
                      <motion.button
                        key={inst.id}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => handleSelectInstitution(inst)}
                        className="flex items-center gap-3 rounded-2xl p-3.5 text-left transition-all"
                        style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
                      >
                        <span className="text-xl">{inst.logo}</span>
                        <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, fontWeight: 500, color: "white" }}>
                          {inst.name}
                        </span>
                      </motion.button>
                    ))}
                  </div>
                </>
              )}

              {/* Others */}
              {others.length > 0 && (
                <>
                  <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.35)", letterSpacing: "0.06em", marginBottom: 10 }}>
                    MORE INSTITUTIONS
                  </p>
                  <div className="flex flex-col gap-2">
                    {others.map((inst) => (
                      <motion.button
                        key={inst.id}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => handleSelectInstitution(inst)}
                        className="flex items-center gap-3 rounded-2xl p-3.5 text-left transition-all"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
                      >
                        <span className="text-xl">{inst.logo}</span>
                        <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, fontWeight: 500, color: "rgba(255,255,255,0.8)" }}>
                          {inst.name}
                        </span>
                        <ChevronRight size={14} color="rgba(255,255,255,0.25)" className="ml-auto" />
                      </motion.button>
                    ))}
                  </div>
                </>
              )}

              {filtered.length === 0 && (
                <div className="flex flex-col items-center gap-3 py-12">
                  <AlertCircle size={32} color="rgba(255,255,255,0.2)" />
                  <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: "rgba(255,255,255,0.35)", textAlign: "center" }}>
                    No banks found for "{query}". Try a different name.
                  </p>
                </div>
              )}
            </motion.div>
          )}

          {/* ── STEP: OAuth Simulation ── */}
          {step === "oauth" && selected && (
            <motion.div
              key="oauth"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col flex-1 items-center justify-center px-8 pb-8 gap-8"
            >
              {/* Institution logo */}
              <motion.div
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 1.5, repeat: oauthStatus !== "done" ? Infinity : 0 }}
                className="w-24 h-24 rounded-3xl flex items-center justify-center text-5xl"
                style={{
                  background: `${selected.color}22`,
                  border: `2px solid ${selected.color}44`,
                  boxShadow: `0 0 40px ${selected.color}33`,
                }}
              >
                {selected.logo}
              </motion.div>

              {/* Status text */}
              <div className="text-center">
                <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 20, fontWeight: 700, color: "white" }}>
                  {oauthStatus === "connecting" ? "Establishing Connection" :
                   oauthStatus === "verifying"  ? "Verifying Identity" :
                   oauthStatus === "done"        ? "Connection Verified!" :
                   "Connecting..."}
                </h2>
                <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: "rgba(255,255,255,0.45)", marginTop: 6 }}>
                  {oauthStatus === "connecting" ? `Connecting to ${selected.name}…` :
                   oauthStatus === "verifying"  ? "Verifying your credentials securely…" :
                   oauthStatus === "done"        ? "Your accounts are ready to import." :
                   "Please wait…"}
                </p>
              </div>

              {/* Progress bar */}
              <div className="w-full">
                <div
                  className="w-full h-2 rounded-full overflow-hidden"
                  style={{ background: "rgba(255,255,255,0.08)" }}
                >
                  <motion.div
                    className="h-full rounded-full"
                    animate={{ width: `${oauthProgress}%` }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                    style={{ background: `linear-gradient(90deg, #10B981, ${selected.color})` }}
                  />
                </div>
                <div className="flex justify-between mt-2">
                  <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: "rgba(255,255,255,0.3)" }}>
                    {oauthStatus === "connecting" ? "Connecting" : oauthStatus === "verifying" ? "Verifying" : "Complete"}
                  </span>
                  <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: "#10B981" }}>
                    {oauthProgress}%
                  </span>
                </div>
              </div>

              {/* Security steps */}
              <div className="w-full flex flex-col gap-2.5">
                {[
                  { label: "256-bit SSL encryption", done: oauthProgress >= 25 },
                  { label: "Multi-factor authentication",  done: oauthProgress >= 55 },
                  { label: "Account data encrypted",       done: oauthProgress >= 85 },
                  { label: "Secure connection established", done: oauthProgress >= 100 },
                ].map((s, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div
                      className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 transition-all"
                      style={{
                        background: s.done ? "rgba(16,185,129,0.2)" : "rgba(255,255,255,0.06)",
                        border: `1px solid ${s.done ? "rgba(16,185,129,0.5)" : "rgba(255,255,255,0.1)"}`,
                      }}
                    >
                      {s.done ? (
                        <Check size={10} color="#10B981" />
                      ) : (
                        <Loader2 size={10} color="rgba(255,255,255,0.2)" className="animate-spin" />
                      )}
                    </div>
                    <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: s.done ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.3)" }}>
                      {s.label}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* ── STEP: Account Selection ── */}
          {step === "accounts" && selected && (
            <motion.div
              key="accounts"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col flex-1 px-5 pb-6"
            >
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: "rgba(255,255,255,0.5)", marginBottom: 16 }}>
                Select the accounts you want to track in WealthCare 360.
              </p>

              {/* Institution header */}
              <div
                className="flex items-center gap-3 rounded-2xl p-4 mb-4"
                style={{ background: `${selected.color}15`, border: `1px solid ${selected.color}30` }}
              >
                <span className="text-2xl">{selected.logo}</span>
                <div>
                  <p style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 14, fontWeight: 600, color: "white" }}>
                    {selected.name}
                  </p>
                  <div className="flex items-center gap-1 mt-0.5">
                    <Wifi size={10} color="#10B981" />
                    <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "#10B981" }}>
                      Connected
                    </span>
                  </div>
                </div>
              </div>

              {/* Account list */}
              <div className="flex flex-col gap-2.5 mb-6">
                {accounts.map((acct) => {
                  const isSelected = selectedAccounts.has(acct.id);
                  return (
                    <motion.button
                      key={acct.id}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => toggleAccount(acct.id)}
                      className="flex items-center gap-3 rounded-2xl p-4 text-left transition-all"
                      style={{
                        background: isSelected ? "rgba(16,185,129,0.1)" : "rgba(255,255,255,0.05)",
                        border: `1.5px solid ${isSelected ? "rgba(16,185,129,0.4)" : "rgba(255,255,255,0.08)"}`,
                      }}
                    >
                      <span className="text-xl">{ACCOUNT_TYPE_ICONS[acct.type]}</span>
                      <div className="flex-1 min-w-0">
                        <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, fontWeight: 600, color: "white" }}>
                          {acct.name}
                        </p>
                        <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "rgba(255,255,255,0.4)" }}>
                          ••••{acct.mask} · {acct.type.charAt(0).toUpperCase() + acct.type.slice(1)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p style={{
                          fontFamily: "'DM Mono', monospace",
                          fontSize: 14,
                          fontWeight: 700,
                          color: acct.balance < 0 ? "#EF4444" : "white",
                        }}>
                          {acct.balance < 0 ? "-" : ""}${Math.abs(acct.balance).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </p>
                        <div
                          className="w-5 h-5 rounded-full flex items-center justify-center ml-auto mt-1"
                          style={{
                            background: isSelected ? "#10B981" : "rgba(255,255,255,0.08)",
                            border: `1.5px solid ${isSelected ? "#10B981" : "rgba(255,255,255,0.15)"}`,
                          }}
                        >
                          {isSelected && <Check size={11} color="white" />}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {/* Connect button */}
              <motion.button
                onClick={handleConnect}
                disabled={!canConnect}
                whileTap={{ scale: 0.97 }}
                className="w-full py-4 rounded-2xl font-bold text-white flex items-center justify-center gap-2"
                style={{
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  fontSize: 16,
                  background: canConnect ? "linear-gradient(135deg, #10B981, #059669)" : "rgba(255,255,255,0.08)",
                  boxShadow: canConnect ? "0 8px 28px rgba(16,185,129,0.35)" : "none",
                  opacity: canConnect ? 1 : 0.5,
                }}
              >
                <Shield size={18} />
                Connect {selectedAccounts.size > 0 ? `${selectedAccounts.size} Account${selectedAccounts.size > 1 ? "s" : ""}` : "Accounts"}
              </motion.button>

              <p className="text-center mt-3" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "rgba(255,255,255,0.25)" }}>
                Read-only access · No transfers · Bank-level encryption
              </p>
            </motion.div>
          )}

          {/* ── STEP: Success ── */}
          {step === "success" && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
              className="flex flex-col flex-1 items-center justify-center px-6 pb-8 gap-6"
            >
              {/* Success icon */}
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.1 }}
                className="w-24 h-24 rounded-full flex items-center justify-center"
                style={{
                  background: "rgba(16,185,129,0.15)",
                  border: "2px solid rgba(16,185,129,0.4)",
                  boxShadow: "0 0 50px rgba(16,185,129,0.3)",
                }}
              >
                <Check size={40} color="#10B981" />
              </motion.div>

              <div className="text-center">
                <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 24, fontWeight: 800, color: "white" }}>
                  Accounts Connected!
                </h2>
                <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: "rgba(255,255,255,0.5)", marginTop: 6 }}>
                  Your {selected?.name} accounts are now syncing with WealthCare 360.
                </p>
              </div>

              {/* Connected accounts summary */}
              <div className="w-full flex flex-col gap-2.5">
                {connectedAccounts.map((acct) => (
                  <div
                    key={acct.id}
                    className="flex items-center gap-3 rounded-2xl p-3.5"
                    style={{ background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)" }}
                  >
                    <span className="text-lg">{ACCOUNT_TYPE_ICONS[acct.type]}</span>
                    <div className="flex-1">
                      <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, fontWeight: 500, color: "white" }}>
                        {acct.name}
                      </p>
                      <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "rgba(255,255,255,0.4)" }}>
                        ••••{acct.mask}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "#10B981" }}>Live</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* What's next */}
              <div
                className="w-full rounded-2xl p-4"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
              >
                <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "rgba(255,255,255,0.4)", letterSpacing: "0.06em", marginBottom: 10 }}>
                  WHAT'S NEXT
                </p>
                {[
                  "Transactions will sync automatically",
                  "AI insights will analyze your spending",
                  "Financial goals will update in real-time",
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-2.5 mb-2">
                    <div className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "rgba(16,185,129,0.2)" }}>
                      <Check size={9} color="#10B981" />
                    </div>
                    <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "rgba(255,255,255,0.6)" }}>
                      {item}
                    </p>
                  </div>
                ))}
              </div>

              {/* CTA */}
              <motion.button
                onClick={() => setLocation("/wellness/financial")}
                whileTap={{ scale: 0.97 }}
                className="w-full py-4 rounded-2xl font-bold text-white flex items-center justify-center gap-2"
                style={{
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  fontSize: 16,
                  background: "linear-gradient(135deg, #10B981, #059669)",
                  boxShadow: "0 8px 28px rgba(16,185,129,0.35)",
                }}
              >
                <Check size={18} />
                View Financial Dashboard →
              </motion.button>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </AppShell>
  );
}
