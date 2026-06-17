import { createContext, useContext, ReactNode } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";

export type WellnessDimension =
  | "physical"
  | "financial"
  | "emotional"
  | "social"
  | "intellectual"
  | "occupational"
  | "environmental"
  | "spiritual";

export interface Goal {
  id: number;
  dimension: WellnessDimension;
  title: string;
  description: string | null;
  targetDate: Date | null;
  progress: number;
  status: "active" | "completed" | "paused" | "cancelled";
  milestones: { label: string; completed: boolean }[];
  createdAt: Date;
  updatedAt: Date;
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
    targetDate?: Date | null;
    milestones?: { label: string; completed: boolean }[];
  }) => Promise<void>;
  updateGoal: (
    id: number,
    updates: {
      title?: string;
      description?: string | null;
      targetDate?: Date | null;
      progress?: number;
      status?: "active" | "completed" | "paused" | "cancelled";
      milestones?: { label: string; completed: boolean }[];
    }
  ) => Promise<void>;
  deleteGoal: (id: number) => Promise<void>;
  getGoalsByDimension: (dimension: WellnessDimension) => Goal[];
  refetch: () => void;
}

export const DIMENSION_COLORS: Record<WellnessDimension, string> = {
  physical: "#3B82F6",
  financial: "#10B981",
  emotional: "#F59E0B",
  social: "#EC4899",
  intellectual: "#8B5CF6",
  occupational: "#F97316",
  environmental: "#22C55E",
  spiritual: "#A78BFA",
};

export const DIMENSION_ICONS: Record<WellnessDimension, string> = {
  physical: "🏃",
  financial: "💰",
  emotional: "❤️",
  social: "👥",
  intellectual: "📚",
  occupational: "💼",
  environmental: "🌿",
  spiritual: "✨",
};

const GoalsContext = createContext<GoalsContextValue | null>(null);

export function GoalsProvider({ children }: { children: ReactNode }) {
  const utils = trpc.useUtils();
  const { isAuthenticated } = useAuth();
  const { data: rawGoals = [], isLoading, refetch } = trpc.goals.getGoals.useQuery(
    undefined,
    { enabled: isAuthenticated, retry: false },
  );

  const goals: Goal[] = rawGoals.map((g) => ({
    ...g,
    description: g.description ?? null,
    targetDate: g.targetDate ?? null,
    milestones: (g.milestones ?? []) as { label: string; completed: boolean }[],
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
    targetDate?: Date | null;
    milestones?: { label: string; completed: boolean }[];
  }) => {
    await createMutation.mutateAsync({
      ...goal,
      targetDate: goal.targetDate?.toISOString(),
    });
  };

  const updateGoal = async (
    id: number,
    updates: {
      title?: string;
      description?: string | null;
      targetDate?: Date | null;
      progress?: number;
      status?: "active" | "completed" | "paused" | "cancelled";
      milestones?: { label: string; completed: boolean }[];
    }
  ) => {
    await updateMutation.mutateAsync({
      id,
      ...updates,
      description: updates.description ?? undefined,
      targetDate: updates.targetDate !== undefined
        ? updates.targetDate?.toISOString() ?? null
        : undefined,
    });
  };

  const deleteGoal = async (id: number) => {
    await deleteMutation.mutateAsync({ id });
  };

  const getGoalsByDimension = (dimension: WellnessDimension) =>
    goals.filter((g) => g.dimension === dimension);

  return (
    <GoalsContext.Provider
      value={{ goals, isLoading, addGoal, updateGoal, deleteGoal, getGoalsByDimension, refetch }}
    >
      {children}
    </GoalsContext.Provider>
  );
}

export function useGoals() {
  const ctx = useContext(GoalsContext);
  if (!ctx) throw new Error("useGoals must be used within GoalsProvider");
  return ctx;
}
