/**
 * WealthCare 360 — Goals Context
 * Shared state for all user goals across all 8 wellness dimensions.
 * Persisted to localStorage so goals survive page refreshes.
 */
import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type WellnessDimension =
  | "physical"
  | "financial"
  | "emotional"
  | "social"
  | "intellectual"
  | "occupational"
  | "environmental"
  | "spiritual";

export interface GoalActivity {
  id: string;
  date: string;
  note: string;
  pointsEarned: number;
}

export interface Goal {
  id: string;
  dimension: WellnessDimension;
  title: string;
  description: string;
  targetValue: number;
  currentValue: number;
  unit: string;
  deadline: string;
  createdAt: string;
  color: string;
  icon: string;
  activities: GoalActivity[];
  completed: boolean;
}

interface GoalsContextValue {
  goals: Goal[];
  addGoal: (goal: Omit<Goal, "id" | "createdAt" | "activities" | "completed">) => void;
  updateGoal: (id: string, updates: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;
  logActivity: (goalId: string, note: string, points: number, increment: number) => void;
  getGoalsByDimension: (dimension: WellnessDimension) => Goal[];
}

const GoalsContext = createContext<GoalsContextValue | null>(null);

const DIMENSION_COLORS: Record<WellnessDimension, string> = {
  physical:      "#3B82F6",
  financial:     "#10B981",
  emotional:     "#F59E0B",
  social:        "#EC4899",
  intellectual:  "#8B5CF6",
  occupational:  "#F97316",
  environmental: "#22C55E",
  spiritual:     "#A78BFA",
};

const DIMENSION_ICONS: Record<WellnessDimension, string> = {
  physical:      "🏃",
  financial:     "💰",
  emotional:     "❤️",
  social:        "👥",
  intellectual:  "📚",
  occupational:  "💼",
  environmental: "🌿",
  spiritual:     "✨",
};

// Seed goals matching the Figma design content
const SEED_GOALS: Goal[] = [
  {
    id: "seed-1",
    dimension: "financial",
    title: "Emergency Fund",
    description: "Build a 3-month emergency fund for financial security.",
    targetValue: 10000,
    currentValue: 8000,
    unit: "$",
    deadline: "2026-06-30",
    createdAt: "2026-01-01T00:00:00Z",
    color: DIMENSION_COLORS.financial,
    icon: DIMENSION_ICONS.financial,
    activities: [],
    completed: false,
  },
  {
    id: "seed-2",
    dimension: "physical",
    title: "Morning Workout Streak",
    description: "Complete 30 consecutive days of morning workouts.",
    targetValue: 30,
    currentValue: 19,
    unit: "days",
    deadline: "2026-04-15",
    createdAt: "2026-02-01T00:00:00Z",
    color: DIMENSION_COLORS.physical,
    icon: DIMENSION_ICONS.physical,
    activities: [],
    completed: false,
  },
  {
    id: "seed-3",
    dimension: "emotional",
    title: "Mindfulness Practice",
    description: "Meditate for 60 consecutive days to build emotional resilience.",
    targetValue: 60,
    currentValue: 27,
    unit: "days",
    deadline: "2026-05-01",
    createdAt: "2026-01-15T00:00:00Z",
    color: DIMENSION_COLORS.emotional,
    icon: DIMENSION_ICONS.emotional,
    activities: [],
    completed: false,
  },
  {
    id: "seed-4",
    dimension: "intellectual",
    title: "Read 12 Books",
    description: "Complete 12 books this year to expand knowledge.",
    targetValue: 12,
    currentValue: 7,
    unit: "books",
    deadline: "2026-12-31",
    createdAt: "2026-01-01T00:00:00Z",
    color: DIMENSION_COLORS.intellectual,
    icon: DIMENSION_ICONS.intellectual,
    activities: [],
    completed: false,
  },
  {
    id: "seed-5",
    dimension: "social",
    title: "Expand Social Network",
    description: "Make 10 meaningful new connections this quarter.",
    targetValue: 10,
    currentValue: 4,
    unit: "connections",
    deadline: "2026-06-30",
    createdAt: "2026-01-01T00:00:00Z",
    color: DIMENSION_COLORS.social,
    icon: DIMENSION_ICONS.social,
    activities: [],
    completed: false,
  },
];

const STORAGE_KEY = "wc360_goals";

export function GoalsProvider({ children }: { children: ReactNode }) {
  const [goals, setGoals] = useState<Goal[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) return JSON.parse(stored);
    } catch {}
    return SEED_GOALS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(goals));
    } catch {}
  }, [goals]);

  const addGoal = (goal: Omit<Goal, "id" | "createdAt" | "activities" | "completed">) => {
    const newGoal: Goal = {
      ...goal,
      id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      activities: [],
      completed: false,
    };
    setGoals((prev) => [newGoal, ...prev]);
  };

  const updateGoal = (id: string, updates: Partial<Goal>) => {
    setGoals((prev) =>
      prev.map((g) => (g.id === id ? { ...g, ...updates } : g))
    );
  };

  const deleteGoal = (id: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== id));
  };

  const logActivity = (goalId: string, note: string, points: number, increment: number) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== goalId) return g;
        const newValue = Math.min(g.currentValue + increment, g.targetValue);
        const activity: GoalActivity = {
          id: `act-${Date.now()}`,
          date: new Date().toISOString(),
          note,
          pointsEarned: points,
        };
        return {
          ...g,
          currentValue: newValue,
          completed: newValue >= g.targetValue,
          activities: [activity, ...g.activities],
        };
      })
    );
  };

  const getGoalsByDimension = (dimension: WellnessDimension) =>
    goals.filter((g) => g.dimension === dimension);

  return (
    <GoalsContext.Provider value={{ goals, addGoal, updateGoal, deleteGoal, logActivity, getGoalsByDimension }}>
      {children}
    </GoalsContext.Provider>
  );
}

export function useGoals() {
  const ctx = useContext(GoalsContext);
  if (!ctx) throw new Error("useGoals must be used within GoalsProvider");
  return ctx;
}

export { DIMENSION_COLORS, DIMENSION_ICONS };
