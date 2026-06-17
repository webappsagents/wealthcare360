import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { useState, useEffect, useMemo } from "react";
import { useLocation, useParams } from "wouter";
import CoachLayout from "./CoachLayout";
import { toast } from "sonner";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer
} from "recharts";

const DIMENSIONS = [
  { key: "physical", label: "Physical", color: "#3B82F6", icon: "🏃" },
  { key: "financial", label: "Financial", color: "#10B981", icon: "💰" },
  { key: "emotional", label: "Emotional", color: "#F59E0B", icon: "🧠" },
  { key: "social", label: "Social", color: "#EC4899", icon: "🤝" },
  { key: "intellectual", label: "Intellectual", color: "#8B5CF6", icon: "📚" },
  { key: "occupational", label: "Occupational", color: "#F97316", icon: "💼" },
  { key: "environmental", label: "Environmental", color: "#22C55E", icon: "🌿" },
  { key: "spiritual", label: "Spiritual", color: "#A78BFA", icon: "✨" },
];

type Tab = "overview" | "goals" | "checkins" | "notes" | "messages" | "documents" | "transactions";

export default function ClientProfile() {
  const { user, isAuthenticated, loading } = useAuth();
  const params = useParams<{ id: string }>();
  const clientId = parseInt(params.id ?? "0");
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [showAddNote, setShowAddNote] = useState(false);
  const [noteContent, setNoteContent] = useState("");
  const [showMessagePanel, setShowMessagePanel] = useState(false);
  const [messageText, setMessageText] = useState("");

  const utils = trpc.useUtils();

  const { data: profile, isLoading } = trpc.coach.getClientProfile.useQuery(
    { clientId },
    { enabled: isAuthenticated && !!clientId && (user?.role === "coach" || user?.role === "admin") }
  );

  const addNote = trpc.coach.addNote.useMutation({
    onSuccess: () => {
      toast.success("Note saved");
      setNoteContent("");
      setShowAddNote(false);
      utils.coach.getClientProfile.invalidate({ clientId });
    },
  });

  const deleteNote = trpc.coach.deleteNote.useMutation({
    onSuccess: () => {
      toast.success("Note deleted");
      utils.coach.getClientProfile.invalidate({ clientId });
    },
  });

  const sendMessage = trpc.coach.sendMessage.useMutation({
    onSuccess: () => {
      toast.success("Message sent");
      setMessageText("");
    },
  });

  const updateGoal = trpc.coach.updateGoal.useMutation({
    onSuccess: () => {
      toast.success("Goal updated");
      utils.coach.getClientProfile.invalidate({ clientId });
    },
  });

  const deleteGoal = trpc.coach.deleteGoal.useMutation({
    onSuccess: () => {
      toast.success("Goal removed");
      utils.coach.getClientProfile.invalidate({ clientId });
    },
    onError: () => toast.error("Failed to remove goal"),
  });

  useEffect(() => {
    if (!loading && (!isAuthenticated || (user && user.role !== "coach" && user.role !== "admin"))) {
      setLocation("/coach-portal");
    }
  }, [user, loading, isAuthenticated, setLocation]);

  if (isLoading) {
    return (
      <CoachLayout>
        <div className="flex items-center justify-center h-64">
          <div
            className="w-8 h-8 rounded-full border-2 border-violet-500/30 border-t-violet-500 animate-spin"
          />
        </div>
      </CoachLayout>
    );
  }

  if (!profile) {
    return (
      <CoachLayout>
        <div className="flex flex-col items-center justify-center h-64 text-center">
          <div className="text-3xl mb-3">🚫</div>
          <div className="text-white/60 text-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>
            Client not found or access denied.
          </div>
          <button
            onClick={() => setLocation("/coach-portal/clients")}
            className="mt-4 text-violet-400 text-sm hover:text-violet-300 transition-colors"
          >
            ← Back to Clients
          </button>
        </div>
      </CoachLayout>
    );
  }

  const { user: client, allGoals: goals, recentCheckIns: checkIns, notes } = profile;

  // Compute latest dimension scores from most recent check-in
  const latestCheckIn = checkIns[0];
  const dimensionScores = latestCheckIn
    ? DIMENSIONS.map((d) => ({
        ...d,
        score: (latestCheckIn as any)[d.key] as number | null,
      }))
    : [];

  const activeGoals = goals.filter((g) => g.status === "active");
  const completedGoals = goals.filter((g) => g.status === "completed");

  const TABS: { id: Tab; label: string; icon: string }[] = [
    { id: "overview", label: "Overview", icon: "📊" },
    { id: "goals", label: `Goals (${goals.length})`, icon: "🎯" },
    { id: "checkins", label: "Check-ins", icon: "📅" },
    { id: "notes", label: `Notes (${notes.length})`, icon: "📝" },
    { id: "messages", label: "Message", icon: "💬" },
    { id: "documents", label: "Documents", icon: "📁" },
    { id: "transactions", label: "Spending", icon: "💳" },
  ];

  return (
    <CoachLayout>
      <div className="space-y-6">
        {/* Back + header */}
        <div>
          <button
            onClick={() => setLocation("/coach-portal/clients")}
            className="text-white/40 text-sm hover:text-white/60 transition-colors mb-4 flex items-center gap-1"
            style={{ fontFamily: "'DM Sans', sans-serif" }}
          >
            ← Back to Clients
          </button>
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-bold text-white flex-shrink-0"
                style={{ background: "linear-gradient(135deg, #7C3AED, #4F46E5)" }}
              >
                {(client.name ?? "?")[0]?.toUpperCase()}
              </div>
              <div>
                <h1
                  className="text-2xl font-bold text-white"
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                >
                  {client.name ?? "Unknown Client"}
                </h1>
                <p className="text-white/40 text-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                  {client.email ?? "No email"} · Member since{" "}
                  {new Date(client.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                </p>
              </div>
            </div>
            <button
              onClick={() => setLocation(`/coach-portal/clients/${clientId}/alerts`)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all flex-shrink-0"
              style={{ background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.25)", color: "#a5b4fc" }}
            >
              🔔 Spending Alerts
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 overflow-x-auto pb-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all"
              style={{
                background: activeTab === tab.id ? "rgba(124,58,237,0.2)" : "rgba(255,255,255,0.04)",
                border: activeTab === tab.id ? "1px solid rgba(124,58,237,0.4)" : "1px solid rgba(255,255,255,0.06)",
                color: activeTab === tab.id ? "#c4b5fd" : "rgba(255,255,255,0.45)",
                fontFamily: "'DM Sans', sans-serif",
              }}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab content */}
        {activeTab === "overview" && (
          <div className="space-y-5">
            {/* Wellness radar summary */}
            <div
              className="rounded-2xl p-6"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
            >
              <h2
                className="text-white font-semibold mb-4"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                Latest Wellness Scores
              </h2>
              {!latestCheckIn ? (
                <p className="text-white/35 text-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                  No check-ins recorded yet.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {dimensionScores.map((d) => (
                    <div
                      key={d.key}
                      className="rounded-xl p-3"
                      style={{ background: `${d.color}10`, border: `1px solid ${d.color}25` }}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-sm">{d.icon}</span>
                        <span
                          className="text-xs font-medium"
                          style={{ color: d.color, fontFamily: "'DM Sans', sans-serif" }}
                        >
                          {d.label}
                        </span>
                      </div>
                      <div
                        className="text-xl font-bold text-white"
                        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      >
                        {d.score != null ? d.score : "—"}
                        {d.score != null && <span className="text-white/30 text-xs">/5</span>}
                      </div>
                      {d.score != null && (
                        <div className="mt-1.5 h-1.5 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${(d.score / 5) * 100}%`, background: d.color }}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Active goals summary */}
            <div
              className="rounded-2xl p-6"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
            >
              <div className="flex items-center justify-between mb-4">
                <h2
                  className="text-white font-semibold"
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                >
                  Active Goals ({activeGoals.length})
                </h2>
                <button
                  onClick={() => { setActiveTab("goals"); setShowAddGoal(true); }}
                  className="text-violet-400 text-xs hover:text-violet-300 transition-colors"
                  style={{ fontFamily: "'DM Sans', sans-serif" }}
                >
                  + Add Goal
                </button>
              </div>
              {activeGoals.length === 0 ? (
                <p className="text-white/35 text-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                  No active goals. Add one to get started.
                </p>
              ) : (
                <div className="space-y-2">
                  {activeGoals.slice(0, 4).map((goal) => {
                    const dim = DIMENSIONS.find((d) => d.key === goal.dimension);
                    return (
                      <div
                        key={goal.id}
                        className="flex items-center gap-3 p-3 rounded-xl"
                        style={{ background: "rgba(255,255,255,0.03)" }}
                      >
                        <span className="text-base">{dim?.icon ?? "🎯"}</span>
                        <div className="flex-1 min-w-0">
                          <div
                            className="text-white text-sm font-medium truncate"
                            style={{ fontFamily: "'DM Sans', sans-serif" }}
                          >
                            {goal.title}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="flex-1 h-1 rounded-full bg-white/10 overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{ width: `${goal.progress}%`, background: dim?.color ?? "#7C3AED" }}
                              />
                            </div>
                            <span
                              className="text-white/40 text-xs flex-shrink-0"
                              style={{ fontFamily: "'DM Sans', sans-serif" }}
                            >
                              {goal.progress}%
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "goals" && (
          <GoalsTab
            goals={goals}
            clientId={clientId}
            showAddGoal={showAddGoal}
            setShowAddGoal={setShowAddGoal}
            updateGoal={updateGoal}
            deleteGoal={deleteGoal}
            onGoalAdded={() => utils.coach.getClientProfile.invalidate({ clientId })}
          />
        )}

        {activeTab === "checkins" && (
          <div className="space-y-4">
            <h2
              className="text-white font-semibold"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              Wellness Trends
            </h2>

            {/* ── Wellness Trend Chart ── */}
            {checkIns.length >= 2 ? (
              <WellnessTrendChart checkIns={checkIns} />
            ) : checkIns.length === 1 ? (
              <div className="rounded-2xl p-4 text-center"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
                <p className="text-white/40 text-sm">Need at least 2 check-ins to show trends.</p>
              </div>
            ) : null}

            <h3
              className="text-white/60 text-sm font-semibold pt-2"
              style={{ fontFamily: "'DM Sans', sans-serif" }}
            >
              Check-in History
            </h3>
            {checkIns.length === 0 ? (
              <p className="text-white/35 text-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                No check-ins recorded yet.
              </p>
            ) : (
              checkIns.map((ci) => (
                <div
                  key={ci.id}
                  className="rounded-2xl p-5"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className="text-white font-medium text-sm"
                      style={{ fontFamily: "'DM Sans', sans-serif" }}
                    >
                      {ci.date}
                    </span>
                    {ci.overallScore != null && (
                      <span
                        className="text-xs px-2.5 py-1 rounded-full font-semibold"
                        style={{
                          background: "rgba(16,185,129,0.15)",
                          color: "#34d399",
                          fontFamily: "'DM Sans', sans-serif",
                        }}
                      >
                        {ci.overallScore.toFixed(1)} avg
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {DIMENSIONS.map((d) => {
                      const score = (ci as any)[d.key] as number | null;
                      return (
                        <div key={d.key} className="text-center">
                          <div className="text-xs text-white/30 mb-1" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                            {d.icon}
                          </div>
                          <div
                            className="text-sm font-bold"
                            style={{ color: score != null ? d.color : "rgba(255,255,255,0.2)", fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                          >
                            {score ?? "—"}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "notes" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2
                className="text-white font-semibold"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                Private Notes
              </h2>
              <button
                onClick={() => setShowAddNote(true)}
                className="text-violet-400 text-xs hover:text-violet-300 transition-colors"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
              >
                + Add Note
              </button>
            </div>

            {showAddNote && (
              <div
                className="rounded-2xl p-5 space-y-3"
                style={{ background: "rgba(124,58,237,0.08)", border: "1px solid rgba(124,58,237,0.2)" }}
              >
                <textarea
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Write a private note about this client..."
                  rows={4}
                  className="w-full bg-transparent text-white text-sm outline-none placeholder-white/25 resize-none"
                  style={{ fontFamily: "'DM Sans', sans-serif" }}
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowAddNote(false)}
                    className="px-3 py-1.5 rounded-lg text-xs text-white/40 hover:text-white/60 transition-colors"
                    style={{ fontFamily: "'DM Sans', sans-serif" }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => addNote.mutate({ clientId, content: noteContent })}
                    disabled={!noteContent.trim() || addNote.isPending}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white disabled:opacity-50"
                    style={{ background: "rgba(124,58,237,0.4)", fontFamily: "'DM Sans', sans-serif" }}
                  >
                    Save Note
                  </button>
                </div>
              </div>
            )}

            {notes.length === 0 && !showAddNote ? (
              <p className="text-white/35 text-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                No notes yet. Add a private note visible only to you.
              </p>
            ) : (
              notes.map((note) => (
                <div
                  key={note.id}
                  className="rounded-2xl p-5"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p
                      className="text-white/75 text-sm leading-relaxed flex-1"
                      style={{ fontFamily: "'DM Sans', sans-serif" }}
                    >
                      {note.content}
                    </p>
                    <button
                      onClick={() => deleteNote.mutate({ noteId: note.id })}
                      className="text-white/20 hover:text-red-400 transition-colors text-xs flex-shrink-0"
                    >
                      ✕
                    </button>
                  </div>
                  <div
                    className="text-white/25 text-xs mt-2"
                    style={{ fontFamily: "'DM Sans', sans-serif" }}
                  >
                    {new Date(note.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "messages" && (
          <div className="space-y-4">
            <h2
              className="text-white font-semibold"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              Message {client.name?.split(" ")[0] ?? "Client"}
            </h2>
            <div
              className="rounded-2xl p-5 space-y-3"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
            >
              <textarea
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder={`Write a message to ${client.name?.split(" ")[0] ?? "your client"}...`}
                rows={4}
                className="w-full bg-transparent text-white text-sm outline-none placeholder-white/25 resize-none"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
              />
              <button
                onClick={() => sendMessage.mutate({ receiverId: clientId, content: messageText })}
                disabled={!messageText.trim() || sendMessage.isPending}
                className="w-full py-3 rounded-xl text-sm font-semibold text-white disabled:opacity-50 transition-all"
                style={{
                  background: "linear-gradient(135deg, #7C3AED, #4F46E5)",
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                {sendMessage.isPending ? "Sending..." : "Send Message →"}
              </button>
            </div>
          </div>
        )}

        {activeTab === "documents" && (
          <CoachDocumentsTab clientId={clientId} clientName={client.name ?? "Client"} />
        )}

        {activeTab === "transactions" && (
          <CoachTransactionsTab clientId={clientId} clientName={client.name ?? "Client"} />
        )}
      </div>
    </CoachLayout>
  );
}

// ─── Goals Tab Component ──────────────────────────────────────────────────────
function GoalsTab({
  goals,
  clientId,
  showAddGoal,
  setShowAddGoal,
  updateGoal,
  deleteGoal,
  onGoalAdded,
}: {
  goals: any[];
  clientId: number;
  showAddGoal: boolean;
  setShowAddGoal: (v: boolean) => void;
  updateGoal: any;
  deleteGoal: any;
  onGoalAdded: () => void;
}) {
  const [newGoal, setNewGoal] = useState({
    dimension: "physical" as string,
    title: "",
    description: "",
    targetDate: "",
    coachNotes: "",
  });
  const [editingGoalId, setEditingGoalId] = useState<number | null>(null);
  const [editProgress, setEditProgress] = useState(0);
  const [editNotes, setEditNotes] = useState("");

  const addGoal = trpc.coach.addGoal.useMutation({
    onSuccess: () => {
      toast.success("Goal added!");
      setShowAddGoal(false);
      setNewGoal({ dimension: "physical", title: "", description: "", targetDate: "", coachNotes: "" });
      onGoalAdded();
    },
    onError: () => toast.error("Failed to add goal"),
  });

  const activeGoals = goals.filter((g) => g.status === "active");
  const completedGoals = goals.filter((g) => g.status === "completed");
  const otherGoals = goals.filter((g) => g.status !== "active" && g.status !== "completed");

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-white font-semibold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
          Goals ({goals.length})
        </h2>
        <button
          onClick={() => setShowAddGoal(true)}
          className="px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all"
          style={{
            background: "linear-gradient(135deg, #7C3AED, #4F46E5)",
            fontFamily: "'DM Sans', sans-serif",
          }}
        >
          + Add Goal
        </button>
      </div>

      {/* Add goal form */}
      {showAddGoal && (
        <div
          className="rounded-2xl p-6 space-y-4"
          style={{ background: "rgba(124,58,237,0.08)", border: "1px solid rgba(124,58,237,0.25)" }}
        >
          <h3 className="text-white font-semibold text-sm" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            New Goal
          </h3>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-white/40 text-xs mb-1 block" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                Dimension *
              </label>
              <select
                value={newGoal.dimension}
                onChange={(e) => setNewGoal({ ...newGoal, dimension: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl text-white text-sm outline-none"
                style={{
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                {DIMENSIONS.map((d) => (
                  <option key={d.key} value={d.key} style={{ background: "#0D1130" }}>
                    {d.icon} {d.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-white/40 text-xs mb-1 block" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                Target Date
              </label>
              <input
                type="date"
                value={newGoal.targetDate}
                onChange={(e) => setNewGoal({ ...newGoal, targetDate: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl text-white text-sm outline-none"
                style={{
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  fontFamily: "'DM Sans', sans-serif",
                  colorScheme: "dark",
                }}
              />
            </div>
          </div>

          <div>
            <label className="text-white/40 text-xs mb-1 block" style={{ fontFamily: "'DM Sans', sans-serif" }}>
              Goal Title *
            </label>
            <input
              type="text"
              placeholder="e.g., Walk 10,000 steps daily"
              value={newGoal.title}
              onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl text-white text-sm outline-none placeholder-white/25"
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.1)",
                fontFamily: "'DM Sans', sans-serif",
              }}
            />
          </div>

          <div>
            <label className="text-white/40 text-xs mb-1 block" style={{ fontFamily: "'DM Sans', sans-serif" }}>
              Description
            </label>
            <textarea
              placeholder="Describe the goal in detail..."
              value={newGoal.description}
              onChange={(e) => setNewGoal({ ...newGoal, description: e.target.value })}
              rows={2}
              className="w-full px-3 py-2.5 rounded-xl text-white text-sm outline-none placeholder-white/25 resize-none"
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.1)",
                fontFamily: "'DM Sans', sans-serif",
              }}
            />
          </div>

          <div>
            <label className="text-white/40 text-xs mb-1 block" style={{ fontFamily: "'DM Sans', sans-serif" }}>
              Coach Notes (private)
            </label>
            <textarea
              placeholder="Private notes visible only to you..."
              value={newGoal.coachNotes}
              onChange={(e) => setNewGoal({ ...newGoal, coachNotes: e.target.value })}
              rows={2}
              className="w-full px-3 py-2.5 rounded-xl text-white text-sm outline-none placeholder-white/25 resize-none"
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.1)",
                fontFamily: "'DM Sans', sans-serif",
              }}
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setShowAddGoal(false)}
              className="flex-1 py-2.5 rounded-xl text-sm text-white/40 hover:text-white/60 transition-colors"
              style={{ border: "1px solid rgba(255,255,255,0.08)", fontFamily: "'DM Sans', sans-serif" }}
            >
              Cancel
            </button>
            <button
              onClick={() =>
                addGoal.mutate({
                  clientId,
                  dimension: newGoal.dimension as any,
                  title: newGoal.title,
                  description: newGoal.description || undefined,
                  targetDate: newGoal.targetDate || undefined,
                  coachNotes: newGoal.coachNotes || undefined,
                })
              }
              disabled={!newGoal.title.trim() || addGoal.isPending}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
              style={{ background: "linear-gradient(135deg, #7C3AED, #4F46E5)", fontFamily: "'DM Sans', sans-serif" }}
            >
              {addGoal.isPending ? "Adding..." : "Add Goal"}
            </button>
          </div>
        </div>
      )}

      {/* Goals list */}
      {goals.length === 0 && !showAddGoal && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="text-3xl mb-3">🎯</div>
          <div className="text-white/60 text-sm mb-1" style={{ fontFamily: "'DM Sans', sans-serif" }}>No goals yet</div>
          <div className="text-white/30 text-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>
            Add a goal to help this client track their wellness journey.
          </div>
        </div>
      )}

      {activeGoals.length > 0 && (
        <GoalGroup
          title="Active"
          goals={activeGoals}
          editingGoalId={editingGoalId}
          setEditingGoalId={setEditingGoalId}
          editProgress={editProgress}
          setEditProgress={setEditProgress}
          editNotes={editNotes}
          setEditNotes={setEditNotes}
          updateGoal={updateGoal}
          deleteGoal={deleteGoal}
        />
      )}
      {completedGoals.length > 0 && (
        <GoalGroup
          title="Completed"
          goals={completedGoals}
          editingGoalId={editingGoalId}
          setEditingGoalId={setEditingGoalId}
          editProgress={editProgress}
          setEditProgress={setEditProgress}
          editNotes={editNotes}
          setEditNotes={setEditNotes}
          updateGoal={updateGoal}
          deleteGoal={deleteGoal}
        />
      )}
      {otherGoals.length > 0 && (
        <GoalGroup
          title="Other"
          goals={otherGoals}
          editingGoalId={editingGoalId}
          setEditingGoalId={setEditingGoalId}
          editProgress={editProgress}
          setEditProgress={setEditProgress}
          editNotes={editNotes}
          setEditNotes={setEditNotes}
          updateGoal={updateGoal}
          deleteGoal={deleteGoal}
        />
      )}
    </div>
  );
}

function GoalGroup({
  title,
  goals,
  editingGoalId,
  setEditingGoalId,
  editProgress,
  setEditProgress,
  editNotes,
  setEditNotes,
  updateGoal,
  deleteGoal,
}: any) {
  return (
    <div>
      <h3
        className="text-white/40 text-xs uppercase tracking-widest mb-3"
        style={{ fontFamily: "'DM Sans', sans-serif" }}
      >
        {title}
      </h3>
      <div className="space-y-3">
        {goals.map((goal: any) => {
          const dim = DIMENSIONS.find((d) => d.key === goal.dimension);
          const isEditing = editingGoalId === goal.id;
          return (
            <div
              key={goal.id}
              className="rounded-2xl p-5"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-base">{dim?.icon ?? "🎯"}</span>
                  <div>
                    <div
                      className="text-white font-medium text-sm"
                      style={{ fontFamily: "'DM Sans', sans-serif" }}
                    >
                      {goal.title}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span
                        className="text-xs px-2 py-0.5 rounded-full"
                        style={{ background: `${dim?.color}18`, color: dim?.color, fontFamily: "'DM Sans', sans-serif" }}
                      >
                        {dim?.label}
                      </span>
                      <span
                        className="text-xs"
                        style={{
                          color: goal.status === "completed" ? "#34d399" : goal.status === "active" ? "#a78bfa" : "rgba(255,255,255,0.3)",
                          fontFamily: "'DM Sans', sans-serif",
                        }}
                      >
                        {goal.status}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setEditingGoalId(isEditing ? null : goal.id);
                      setEditProgress(goal.progress);
                      setEditNotes(goal.coachNotes ?? "");
                    }}
                    className="text-white/30 hover:text-violet-400 transition-colors text-xs"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => {
                      if (confirm("Remove this goal?")) deleteGoal.mutate({ goalId: goal.id });
                    }}
                    className="text-white/30 hover:text-red-400 transition-colors text-xs"
                  >
                    🗑️
                  </button>
                </div>
              </div>

              {/* Progress bar */}
              <div className="flex items-center gap-3 mb-2">
                <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${goal.progress}%`, background: dim?.color ?? "#7C3AED" }}
                  />
                </div>
                <span
                  className="text-white/50 text-xs w-8 text-right"
                  style={{ fontFamily: "'DM Sans', sans-serif" }}
                >
                  {goal.progress}%
                </span>
              </div>

              {goal.description && (
                <p
                  className="text-white/40 text-xs mb-2"
                  style={{ fontFamily: "'DM Sans', sans-serif" }}
                >
                  {goal.description}
                </p>
              )}

              {/* Inline edit */}
              {isEditing && (
                <div
                  className="mt-3 p-4 rounded-xl space-y-3"
                  style={{ background: "rgba(124,58,237,0.08)", border: "1px solid rgba(124,58,237,0.2)" }}
                >
                  <div>
                    <label
                      className="text-white/40 text-xs mb-1 block"
                      style={{ fontFamily: "'DM Sans', sans-serif" }}
                    >
                      Progress: {editProgress}%
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={editProgress}
                      onChange={(e) => setEditProgress(Number(e.target.value))}
                      className="w-full accent-violet-500"
                    />
                  </div>
                  <div>
                    <label
                      className="text-white/40 text-xs mb-1 block"
                      style={{ fontFamily: "'DM Sans', sans-serif" }}
                    >
                      Status
                    </label>
                    <select
                      defaultValue={goal.status}
                      onChange={(e) =>
                        updateGoal.mutate({ goalId: goal.id, status: e.target.value as any })
                      }
                      className="w-full px-3 py-2 rounded-xl text-white text-xs outline-none"
                      style={{
                        background: "rgba(255,255,255,0.06)",
                        border: "1px solid rgba(255,255,255,0.1)",
                        fontFamily: "'DM Sans', sans-serif",
                      }}
                    >
                      <option value="active" style={{ background: "#0D1130" }}>Active</option>
                      <option value="completed" style={{ background: "#0D1130" }}>Completed</option>
                      <option value="paused" style={{ background: "#0D1130" }}>Paused</option>
                      <option value="cancelled" style={{ background: "#0D1130" }}>Cancelled</option>
                    </select>
                  </div>
                  <div>
                    <label
                      className="text-white/40 text-xs mb-1 block"
                      style={{ fontFamily: "'DM Sans', sans-serif" }}
                    >
                      Coach Notes (private)
                    </label>
                    <textarea
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      rows={2}
                      className="w-full px-3 py-2 rounded-xl text-white text-xs outline-none resize-none placeholder-white/25"
                      style={{
                        background: "rgba(255,255,255,0.06)",
                        border: "1px solid rgba(255,255,255,0.1)",
                        fontFamily: "'DM Sans', sans-serif",
                      }}
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditingGoalId(null)}
                      className="flex-1 py-2 rounded-lg text-xs text-white/40 hover:text-white/60 transition-colors"
                      style={{ fontFamily: "'DM Sans', sans-serif" }}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => {
                        updateGoal.mutate({
                          goalId: goal.id,
                          progress: editProgress,
                          coachNotes: editNotes,
                        });
                        setEditingGoalId(null);
                      }}
                      className="flex-1 py-2 rounded-lg text-xs font-semibold text-white"
                      style={{ background: "rgba(124,58,237,0.4)", fontFamily: "'DM Sans', sans-serif" }}
                    >
                      Save Changes
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Coach Documents Tab ──────────────────────────────────────────────────────
function CoachDocumentsTab({ clientId, clientName }: { clientId: number; clientName: string }) {
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const { data, isLoading } = trpc.documents.listDocuments.useQuery(
    { clientId },
    { enabled: !!clientId }
  );

  const { data: downloadData } = trpc.documents.getDownloadUrl.useQuery(
    { documentId: downloadingId ?? 0 },
    { enabled: !!downloadingId }
  );

  if (downloadData && downloadingId) {
    window.open(downloadData.url, "_blank");
    setDownloadingId(null);
  }

  const docs = Array.isArray(data) ? data : [];

  function formatBytes(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-white font-semibold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
          {clientName.split(" ")[0]}'s Documents
        </h2>
        <span
          className="text-xs px-2.5 py-1 rounded-full"
          style={{ background: "rgba(99,102,241,0.15)", color: "#a5b4fc", fontFamily: "'DM Sans', sans-serif" }}
        >
          Read-only
        </span>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-10">
          <div className="w-6 h-6 rounded-full border-2 border-violet-500/30 border-t-violet-500 animate-spin" />
        </div>
      ) : docs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="text-3xl mb-3">📁</div>
          <p className="text-white/40 text-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>
            No documents uploaded yet.
          </p>
          <p className="text-white/25 text-xs mt-1" style={{ fontFamily: "'DM Sans', sans-serif" }}>
            The client can upload documents from their app.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {docs.map((doc: any) => (
            <div
              key={doc.id}
              className="flex items-center gap-3 p-4 rounded-xl"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
                style={{ background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.2)" }}
              >
                📄
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium truncate" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                  {doc.originalName}
                </p>
                <p className="text-white/30 text-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                  {doc.category} · {formatBytes(doc.fileSize)} · {new Date(doc.createdAt).toLocaleDateString()}
                </p>
              </div>
              <button
                onClick={() => setDownloadingId(doc.id)}
                className="text-violet-400 text-xs hover:text-violet-300 transition-colors flex-shrink-0"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
              >
                ↓ View
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Coach Transactions Tab ───────────────────────────────────────────────────
const COACH_CATEGORIES = [
  { id: "housing", label: "Housing", color: "#6366f1", emoji: "🏠" },
  { id: "food", label: "Food", color: "#f59e0b", emoji: "🍔" },
  { id: "transport", label: "Transport", color: "#3b82f6", emoji: "🚗" },
  { id: "health", label: "Health", color: "#ef4444", emoji: "🏥" },
  { id: "entertainment", label: "Entertainment", color: "#ec4899", emoji: "🎬" },
  { id: "shopping", label: "Shopping", color: "#8b5cf6", emoji: "🛍️" },
  { id: "education", label: "Education", color: "#06b6d4", emoji: "📚" },
  { id: "savings", label: "Savings", color: "#10b981", emoji: "💰" },
  { id: "income", label: "Income", color: "#34d399", emoji: "💵" },
  { id: "utilities", label: "Utilities", color: "#64748b", emoji: "⚡" },
  { id: "insurance", label: "Insurance", color: "#0ea5e9", emoji: "🛡️" },
  { id: "subscriptions", label: "Subscriptions", color: "#a855f7", emoji: "🔄" },
  { id: "travel", label: "Travel", color: "#f97316", emoji: "✈️" },
  { id: "personal_care", label: "Personal Care", color: "#fb7185", emoji: "💅" },
  { id: "other", label: "Other", color: "#94a3b8", emoji: "📦" },
] as const;

function getCoachCat(id: string | null | undefined) {
  return COACH_CATEGORIES.find(c => c.id === id) ?? COACH_CATEGORIES[COACH_CATEGORIES.length - 1];
}

function CoachTransactionsTab({ clientId, clientName }: { clientId: number; clientName: string }) {
  const { data, isLoading } = trpc.transactions.getTransactions.useQuery(
    { clientId, limit: 500 },
    { enabled: !!clientId }
  );

  const txns = (data ?? []) as { amount: number; description?: string; date?: string; category?: string; merchantName?: string }[];

  const totalSpend = txns
    .filter((t: any) => t.amount > 0)
    .reduce((sum: number, t: any) => sum + t.amount, 0);

  const totalIncome = txns
    .filter((t: any) => t.amount < 0)
    .reduce((sum: number, t: any) => sum + Math.abs(t.amount), 0);

  // Group by category for summary
  const catSummary = COACH_CATEGORIES.map(cat => ({
    ...cat,
    total: txns
      .filter((t: any) => t.customCategory === cat.id && t.amount > 0)
      .reduce((sum: number, t: any) => sum + t.amount, 0),
  })).filter(c => c.total > 0).sort((a, b) => b.total - a.total);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-white font-semibold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
          {clientName.split(" ")[0]}'s Spending (120 days)
        </h2>
        <span
          className="text-xs px-2.5 py-1 rounded-full"
          style={{ background: "rgba(99,102,241,0.15)", color: "#a5b4fc", fontFamily: "'DM Sans', sans-serif" }}
        >
          Read-only
        </span>
      </div>

      {/* Summary pills */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl p-3" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.15)" }}>
          <p className="text-xs mb-0.5" style={{ color: "#f87171", fontFamily: "'DM Sans', sans-serif" }}>Total Spent</p>
          <p className="text-lg font-bold" style={{ color: "#fca5a5", fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            ${totalSpend.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </p>
        </div>
        <div className="rounded-xl p-3" style={{ background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.15)" }}>
          <p className="text-xs mb-0.5" style={{ color: "#34d399", fontFamily: "'DM Sans', sans-serif" }}>Total Income</p>
          <p className="text-lg font-bold" style={{ color: "#6ee7b7", fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            ${totalIncome.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-10">
          <div className="w-6 h-6 rounded-full border-2 border-violet-500/30 border-t-violet-500 animate-spin" />
        </div>
      ) : txns.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="text-3xl mb-3">💳</div>
          <p className="text-white/40 text-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>
            No transactions available.
          </p>
          <p className="text-white/25 text-xs mt-1" style={{ fontFamily: "'DM Sans', sans-serif" }}>
            The client needs to connect a bank account.
          </p>
        </div>
      ) : (
        <>
          {/* Category breakdown */}
          {catSummary.length > 0 && (
            <div
              className="rounded-2xl p-4 space-y-2"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
            >
              <p className="text-white/50 text-xs uppercase tracking-widest mb-3" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                Category Breakdown
              </p>
              {catSummary.slice(0, 8).map(cat => (
                <div key={cat.id} className="flex items-center gap-2">
                  <span className="text-sm w-5">{cat.emoji}</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-0.5">
                      <p className="text-xs" style={{ color: cat.color, fontFamily: "'DM Sans', sans-serif" }}>{cat.label}</p>
                      <p className="text-xs font-semibold text-white" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                        ${cat.total.toFixed(0)}
                      </p>
                    </div>
                    <div className="h-1 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${Math.min((cat.total / totalSpend) * 100, 100)}%`, background: cat.color }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Recent transactions */}
          <div>
            <p className="text-white/40 text-xs uppercase tracking-widest mb-3" style={{ fontFamily: "'DM Sans', sans-serif" }}>
              Recent Transactions
            </p>
            <div className="space-y-2">
              {txns.slice(0, 20).map((txn: any) => {
                const cat = getCoachCat(txn.customCategory);
                const isIncome = txn.amount < 0;
                return (
                  <div
                    key={txn.id}
                    className="flex items-center gap-3 p-3 rounded-xl"
                    style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}
                  >
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-base flex-shrink-0"
                      style={{ background: `${cat.color}18`, border: `1px solid ${cat.color}25` }}
                    >
                      {cat.emoji}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm truncate" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                        {txn.merchantName ?? txn.description}
                      </p>
                      <p className="text-xs" style={{ color: cat.color, fontFamily: "'DM Sans', sans-serif" }}>
                        {cat.label} · {txn.date}
                      </p>
                    </div>
                    <p
                      className="text-sm font-semibold flex-shrink-0"
                      style={{ color: isIncome ? "#34d399" : "#f1f5f9", fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    >
                      {isIncome ? "+" : "-"}${Math.abs(txn.amount).toFixed(2)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Wellness Trend Chart ─────────────────────────────────────────────────────
const CHART_DIMENSIONS = [
  { key: "physical",      label: "Physical",      color: "#3B82F6" },
  { key: "financial",     label: "Financial",     color: "#10B981" },
  { key: "emotional",     label: "Emotional",     color: "#F59E0B" },
  { key: "social",        label: "Social",        color: "#EC4899" },
  { key: "intellectual",  label: "Intellectual",  color: "#8B5CF6" },
  { key: "occupational",  label: "Occupational",  color: "#F97316" },
  { key: "environmental", label: "Environmental", color: "#22C55E" },
  { key: "spiritual",     label: "Spiritual",     color: "#A78BFA" },
];

function WellnessTrendChart({ checkIns }: { checkIns: any[] }) {
  const [activeDimensions, setActiveDimensions] = useState<string[]>(
    CHART_DIMENSIONS.map(d => d.key)
  );

  // Build chart data — oldest first, max 20 points
  const chartData = useMemo(() => {
    return [...checkIns]
      .reverse()
      .slice(-20)
      .map((ci) => ({
        date: ci.date
          ? new Date(ci.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })
          : new Date(ci.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        physical:      ci.physical      ?? null,
        financial:     ci.financial     ?? null,
        emotional:     ci.emotional     ?? null,
        social:        ci.social        ?? null,
        intellectual:  ci.intellectual  ?? null,
        occupational:  ci.occupational  ?? null,
        environmental: ci.environmental ?? null,
        spiritual:     ci.spiritual     ?? null,
      }));
  }, [checkIns]);

  const toggleDimension = (key: string) => {
    setActiveDimensions(prev =>
      prev.includes(key)
        ? prev.length > 1 ? prev.filter(k => k !== key) : prev
        : [...prev, key]
    );
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="rounded-xl p-3 shadow-xl"
        style={{ background: "#0D1130", border: "1px solid rgba(99,102,241,0.3)", minWidth: 140 }}>
        <p className="text-xs font-semibold text-white mb-2">{label}</p>
        {payload.map((entry: any) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4 text-xs">
            <span style={{ color: entry.color }}>{entry.name}</span>
            <span className="font-bold text-white">{entry.value ?? "—"}</span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="rounded-2xl p-4"
      style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>

      {/* Dimension filter pills */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {CHART_DIMENSIONS.map(d => {
          const active = activeDimensions.includes(d.key);
          return (
            <button
              key={d.key}
              onClick={() => toggleDimension(d.key)}
              className="text-xs px-2.5 py-1 rounded-full transition-all font-medium"
              style={{
                background: active ? `${d.color}22` : "rgba(255,255,255,0.05)",
                border: active ? `1px solid ${d.color}55` : "1px solid rgba(255,255,255,0.08)",
                color: active ? d.color : "rgba(255,255,255,0.35)",
              }}
            >
              {d.label}
            </button>
          );
        })}
      </div>

      {/* Chart */}
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={chartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis
            dataKey="date"
            tick={{ fill: "rgba(255,255,255,0.35)", fontSize: 10 }}
            axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 10]}
            ticks={[0, 2, 4, 6, 8, 10]}
            tick={{ fill: "rgba(255,255,255,0.35)", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip />} />
          {CHART_DIMENSIONS.filter(d => activeDimensions.includes(d.key)).map(d => (
            <Line
              key={d.key}
              type="monotone"
              dataKey={d.key}
              name={d.label}
              stroke={d.color}
              strokeWidth={2}
              dot={{ r: 3, fill: d.color, strokeWidth: 0 }}
              activeDot={{ r: 5, fill: d.color }}
              connectNulls={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>

      <p className="text-xs text-center mt-2" style={{ color: "rgba(255,255,255,0.2)" }}>
        Scores 0–10 · Last {Math.min(chartData.length, 20)} check-ins
      </p>
    </div>
  );
}
