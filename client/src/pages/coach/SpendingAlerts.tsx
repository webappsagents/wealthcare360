/**
 * WealthCare 360 — Coach Portal: Spending Alerts
 * Coaches can set category spending thresholds for each client.
 * When a client's spending exceeds the threshold, the coach is notified.
 */
import { useState } from "react";
import { useParams } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import CoachLayout from "./CoachLayout";
import {
  Bell, Plus, Trash2, ToggleLeft, ToggleRight,
  TrendingUp, AlertTriangle, CheckCircle, Loader2,
  ChevronDown, DollarSign, Calendar
} from "lucide-react";
import { toast } from "sonner";

const CATEGORIES = [
  { id: "housing",       label: "Housing",       icon: "🏠", color: "#6366f1" },
  { id: "food",          label: "Food & Dining",  icon: "🍔", color: "#f59e0b" },
  { id: "transport",     label: "Transport",      icon: "🚗", color: "#3b82f6" },
  { id: "health",        label: "Health",         icon: "🏥", color: "#ef4444" },
  { id: "entertainment", label: "Entertainment",  icon: "🎬", color: "#8b5cf6" },
  { id: "shopping",      label: "Shopping",       icon: "🛍️", color: "#ec4899" },
  { id: "education",     label: "Education",      icon: "📚", color: "#06b6d4" },
  { id: "savings",       label: "Savings",        icon: "💰", color: "#10b981" },
  { id: "utilities",     label: "Utilities",      icon: "💡", color: "#64748b" },
  { id: "insurance",     label: "Insurance",      icon: "🛡️", color: "#0ea5e9" },
  { id: "subscriptions", label: "Subscriptions",  icon: "📱", color: "#a855f7" },
  { id: "travel",        label: "Travel",         icon: "✈️", color: "#14b8a6" },
  { id: "personal_care", label: "Personal Care",  icon: "💆", color: "#f97316" },
  { id: "other",         label: "Other",          icon: "📄", color: "#94a3b8" },
] as const;

const PERIODS = [
  { id: "weekly",      label: "Weekly" },
  { id: "monthly",     label: "Monthly" },
  { id: "rolling_30",  label: "Rolling 30 Days" },
  { id: "rolling_120", label: "Rolling 120 Days" },
] as const;

type CategoryId = typeof CATEGORIES[number]["id"];
type PeriodId = typeof PERIODS[number]["id"];

function getCatInfo(id: string) {
  return CATEGORIES.find(c => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}

export default function SpendingAlerts() {
  const { clientId } = useParams<{ clientId: string }>();
  const clientIdNum = Number(clientId);
  const { isAuthenticated } = useAuth();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newCategory, setNewCategory] = useState<CategoryId>("shopping");
  const [newThreshold, setNewThreshold] = useState("");
  const [newPeriod, setNewPeriod] = useState<PeriodId>("monthly");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const utils = trpc.useUtils();

  const { data: alerts, isLoading } = trpc.plaid.listAlerts.useQuery(
    { clientId: clientIdNum },
    { enabled: isAuthenticated && !!clientIdNum }
  );

  const { data: clientInfo } = trpc.coach.getClientProfile.useQuery(
    { clientId: clientIdNum },
    { enabled: isAuthenticated && !!clientIdNum }
  );

  const createMutation = trpc.plaid.createAlert.useMutation({
    onSuccess: () => {
      toast.success("Spending alert created");
      utils.plaid.listAlerts.invalidate();
      setShowCreateForm(false);
      setNewThreshold("");
      setNewCategory("shopping");
      setNewPeriod("monthly");
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const updateMutation = trpc.plaid.updateAlert.useMutation({
    onSuccess: () => {
      toast.success("Alert updated");
      utils.plaid.listAlerts.invalidate();
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const deleteMutation = trpc.plaid.deleteAlert.useMutation({
    onSuccess: () => {
      toast.success("Alert deleted");
      setDeletingId(null);
      utils.plaid.listAlerts.invalidate();
    },
    onError: () => { toast.error("Delete failed"); setDeletingId(null); },
  });

  const handleCreate = () => {
    const amount = parseFloat(newThreshold);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Please enter a valid threshold amount");
      return;
    }
    createMutation.mutate({
      clientId: clientIdNum,
      category: newCategory,
      thresholdAmount: amount,
      period: newPeriod,
    });
  };

  const clientName = (clientInfo as any)?.name ?? "Client";

  return (
    <CoachLayout>
      <div className="max-w-2xl mx-auto px-4 py-6">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-sm text-slate-400 mb-1">Spending Alerts for</p>
            <h1 className="text-2xl font-bold text-white">{clientName}</h1>
          </div>
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-95"
            style={{
              background: showCreateForm
                ? "rgba(255,255,255,0.08)"
                : "linear-gradient(135deg, #6366f1, #4f46e5)",
              color: "#fff",
            }}
          >
            <Plus size={15} />
            New Alert
          </button>
        </div>

        {/* Explainer banner */}
        <div className="rounded-2xl p-4 mb-6 flex gap-3"
          style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)" }}>
          <Bell size={18} color="#818cf8" className="flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-white mb-1">How Spending Alerts Work</p>
            <p className="text-xs text-slate-400 leading-relaxed">
              Set a dollar threshold for any spending category. When {clientName}'s spending exceeds
              that amount within the selected period, you'll receive an instant notification so you
              can discuss it in your next session.
            </p>
          </div>
        </div>

        {/* Create form */}
        {showCreateForm && (
          <div className="rounded-2xl p-5 mb-6"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
            <p className="text-sm font-bold text-white mb-4">Create New Alert</p>

            {/* Category picker */}
            <div className="mb-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Category</p>
              <div className="grid grid-cols-4 gap-2">
                {CATEGORIES.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => setNewCategory(cat.id)}
                    className="flex flex-col items-center gap-1 py-2.5 rounded-xl text-xs font-medium transition-all"
                    style={{
                      background: newCategory === cat.id ? `${cat.color}22` : "rgba(255,255,255,0.04)",
                      border: newCategory === cat.id ? `1px solid ${cat.color}44` : "1px solid rgba(255,255,255,0.07)",
                      color: newCategory === cat.id ? cat.color : "rgba(255,255,255,0.5)",
                    }}
                  >
                    <span className="text-base">{cat.icon}</span>
                    <span className="text-center leading-tight">{cat.label.split(" ")[0]}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Threshold */}
            <div className="mb-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Threshold Amount</p>
              <div className="relative">
                <DollarSign size={15} color="rgba(255,255,255,0.4)"
                  className="absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={newThreshold}
                  onChange={e => setNewThreshold(e.target.value)}
                  placeholder="e.g. 500.00"
                  className="w-full pl-8 pr-4 py-3 rounded-xl text-sm text-white bg-transparent outline-none"
                  style={{
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.12)",
                  }}
                />
              </div>
            </div>

            {/* Period */}
            <div className="mb-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Time Period</p>
              <div className="grid grid-cols-2 gap-2">
                {PERIODS.map(p => (
                  <button
                    key={p.id}
                    onClick={() => setNewPeriod(p.id)}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm transition-all"
                    style={{
                      background: newPeriod === p.id ? "rgba(99,102,241,0.2)" : "rgba(255,255,255,0.04)",
                      border: newPeriod === p.id ? "1px solid rgba(99,102,241,0.4)" : "1px solid rgba(255,255,255,0.07)",
                      color: newPeriod === p.id ? "#a5b4fc" : "rgba(255,255,255,0.5)",
                    }}
                  >
                    <Calendar size={13} />
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setShowCreateForm(false)}
                className="flex-1 py-2.5 rounded-xl text-sm font-medium"
                style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.6)" }}
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={createMutation.isPending || !newThreshold}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                style={{ background: "linear-gradient(135deg, #6366f1, #4f46e5)", color: "#fff" }}
              >
                {createMutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <Bell size={15} />}
                Create Alert
              </button>
            </div>
          </div>
        )}

        {/* Alerts list */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12 gap-3">
            <Loader2 size={20} color="rgba(255,255,255,0.4)" className="animate-spin" />
            <p className="text-sm text-slate-400">Loading alerts...</p>
          </div>
        ) : !alerts || alerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 gap-3 text-center">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)" }}>
              <Bell size={28} color="#818cf8" />
            </div>
            <p className="text-base font-semibold text-white">No spending alerts yet</p>
            <p className="text-sm text-slate-400 max-w-xs">
              Create an alert to get notified when {clientName} exceeds a spending threshold in any category.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {alerts.map((alert: any) => {
              const cat = getCatInfo(alert.category);
              const period = PERIODS.find(p => p.id === alert.period);
              const isDeleting = deletingId === alert.id;

              return (
                <div
                  key={alert.id}
                  className="rounded-2xl p-4"
                  style={{
                    background: alert.isActive ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.03)",
                    border: `1px solid ${alert.isActive ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.05)"}`,
                    opacity: alert.isActive ? 1 : 0.6,
                  }}
                >
                  <div className="flex items-start gap-3">
                    {/* Category icon */}
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
                      style={{ background: `${cat.color}18`, border: `1px solid ${cat.color}30` }}>
                      {cat.icon}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-white">{cat.label}</p>
                        {!alert.isActive && (
                          <span className="text-xs px-2 py-0.5 rounded-full"
                            style={{ background: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.4)" }}>
                            Paused
                          </span>
                        )}
                      </div>
                      <p className="text-sm mt-0.5" style={{ color: cat.color }}>
                        Alert at <strong>${alert.thresholdAmount.toFixed(2)}</strong>
                        <span className="text-slate-400 font-normal"> · {period?.label ?? alert.period}</span>
                      </p>
                      {alert.lastFiredAt && (
                        <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                          <AlertTriangle size={10} />
                          Last fired: {new Date(alert.lastFiredAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </p>
                      )}
                    </div>

                    {/* Active toggle */}
                    <button
                      onClick={() => updateMutation.mutate({ alertId: alert.id, isActive: !alert.isActive })}
                      disabled={updateMutation.isPending}
                      className="flex-shrink-0 transition-all"
                    >
                      {alert.isActive
                        ? <ToggleRight size={28} color="#34d399" />
                        : <ToggleLeft size={28} color="rgba(255,255,255,0.25)" />
                      }
                    </button>
                  </div>

                  {/* Delete row */}
                  <div className="flex items-center justify-end mt-3 pt-3"
                    style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                    {isDeleting ? (
                      <div className="flex items-center gap-2">
                        <button onClick={() => setDeletingId(null)}
                          className="text-xs px-3 py-1.5 rounded-lg"
                          style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.5)" }}>
                          Cancel
                        </button>
                        <button
                          onClick={() => deleteMutation.mutate({ alertId: alert.id })}
                          disabled={deleteMutation.isPending}
                          className="text-xs px-3 py-1.5 rounded-lg font-semibold"
                          style={{ background: "rgba(239,68,68,0.2)", color: "#f87171" }}>
                          {deleteMutation.isPending ? "..." : "Confirm Delete"}
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setDeletingId(alert.id)}
                        className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-all"
                        style={{ background: "rgba(239,68,68,0.08)", color: "#f87171" }}
                      >
                        <Trash2 size={11} />
                        Delete Alert
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </CoachLayout>
  );
}
