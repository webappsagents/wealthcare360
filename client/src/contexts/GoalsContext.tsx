/**
 * WealthCare 360 — Goals Context
 * All goal data is persisted to the database via tRPC.
 * No localStorage, no seed data — every user starts with an empty goals list.
 */
import { createContext, useContext, ReactNode } from "react";
import { trpc } from "@/lib/trpc";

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
  id: number;
  dimension: WellnessDimension;
  title: string;
  description: string;
  targetDate: number | null;
  progress: number;
  status: "active" | "completed" | "paused" | "cancelled";
  milestones: { label: string; completed: boolean }[];
  createdAt: number;
  updatedAt: number;
  // Derived helpers for UI compatibility
  completed: boolean;
  color: string;
  icon: string;
}

interface GoalsContextValue {
  goals: Goal[];
  isLoading: boolean;
  addGoal: (goal: {
    dimension: WellnessDimension;
    title: string;
    description?: string;
    targetDate?: number | null;
    milestones?: { label: string; completed: boolean }[];
  }) => Promise<void>;
  updateGoal: (id: number, updates: {
    title?: string;
    description?: string | null;
    targetDate?: number | null;
    progress?: number;
    status?: "active" | "completed" | "paused" | "cancelled";
    milestones?: { label: string; completed: boolean }[];
  }) => Promise<void>;
  deleteGoal: (id: number) => Promise<void>;
  getGoalsByDimension: (dimension: WellnessDimension) => Goal[];
  refetch: () => void;
}

export const DIMENSION_COLORS: Record<WellnessDimension, string> = {
  physical:      "#3B82F6",
  financial:     "#10B981",
  emotional:     "#F59E0B",
  social:        "#EC4899",
  intellectual:  "#8B5CF6",
  occupational:  "#F97316",
  environmental: "#22C55E",
  spiritual:     "#A78BFA",
};

export const DIMENSION_ICONS: Record<WellnessDimension, string> = {
  physical:      "🏃",
  financial:     "💰",
  emotional:     "❤️",
  social:        "👥",
  intellectual:  "📚",
  occupational:  "💼",
  environmental: "🌿",
  spiritual:     "✨",
};

const GoalsContext = createContext<GoalsContextValue | null>(null);

export function GoalsProvider({ children }: { children: ReactNode }) {
  const utils = trpc.useUtils();

  const { data: rawGoals = [], isLoading, refetch } = trpc.goals.getGoals.useQuery();

  const goals: Goal[] = rawGoals.map((g) => ({
    ...g,
    dimension: g.dimension as WellnessDimension,
    status: g.status as Goal["status"],
    completed: g.status === "completed",
    color: DIMENSION_COLORS[g.dimension as WellnessDimension] ?? "#818CF8",
    icon: DIMENSION_ICONS[g.dimension as WellnessDimension] ?? "⭐",
  }));

  const createMutation = trpc.goals.createGoal.useMutation({
    onSuccess: () => utils.goals.getGoals.invalidate(),
  });

  const updateMutation = trpc.goals.updateGoal.useMutation({
    onSuccess: () => utils.goals.getGoals.invalidate(),
  });

  const deleteMutation = trpc.goals.deleteGoal.useMutation({
    onSuccess: () => utils.goals.getGoals.invalidate(),
  });

  const addGoal = async (goal: {
    dimension: WellnessDimension;
    title: string;
    description?: string;
    targetDate?: number | null;
    milestones?: { label: string; completed: boolean }[];
  }) => {
    await createMutation.mutateAsync(goal);
  };

  const updateGoal = async (id: number, updates: {
    title?: string;
    description?: string | null;
    targetDate?: number | null;
    progress?: number;
    status?: "active" | "completed" | "paused" | "cancelled";
    milestones?: { label: string; completed: boolean }[];
  }) => {
    await updateMutation.mutateAsync({ id, ...updates });
  };

  const deleteGoal = async (id: number) => {
    await deleteMutation.mutateAsync({ id });
  };

  const getGoalsByDimension = (dimension: WellnessDimension) =>
    goals.filter((g) => g.dimension === dimension);

  return (
    <GoalsContext.Provider value={{
      goals,
      isLoading,
      addGoal,
      updateGoal,
      deleteGoal,
      getGoalsByDimension,
      refetch,
    }}>
      {children}
    </GoalsContext.Provider>
  );
}

export function useGoals() {
  const ctx = useContext(GoalsContext);
  if (!ctx) throw new Error("useGoals must be used within GoalsProvider");
  return ctx;
}
