import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { useState, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import CoachLayout from "./CoachLayout";
import { toast } from "sonner";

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

type Tab = "overview" | "goals" | "checkins" | "notes" | "messages";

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

  const { user: client, goals, checkIns, notes } = profile;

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
          <div className="space-y-3">
            <h2
              className="text-white font-semibold"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              Check-in History
            </h2>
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
