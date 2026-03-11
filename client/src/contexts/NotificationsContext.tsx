/**
 * WealthCare 360 — Notifications Context
 * Shared notification state: goal reminders, system alerts, daily check-in nudges
 */
import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type NotifCategory = "goal" | "financial" | "wellness" | "system" | "checkin";

export interface Notification {
  id: string;
  category: NotifCategory;
  title: string;
  body: string;
  timestamp: Date;
  read: boolean;
  actionLabel?: string;
  actionRoute?: string;
  goalId?: string;
  dimensionColor?: string;
}

interface NotificationsContextValue {
  notifications: Notification[];
  unreadCount: number;
  addNotification: (n: Omit<Notification, "id" | "timestamp" | "read">) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  removeNotification: (id: string) => void;
  addGoalReminder: (goalId: string, goalTitle: string, dimension: string, dimensionColor: string) => void;
  removeGoalReminder: (goalId: string) => void;
  hasReminderForGoal: (goalId: string) => boolean;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

const SEED_NOTIFICATIONS: Notification[] = [
  {
    id: "n1",
    category: "financial",
    title: "Budget Alert",
    body: "You've used 85% of your dining budget this month.",
    timestamp: new Date(Date.now() - 1000 * 60 * 30),
    read: false,
    dimensionColor: "#10B981",
  },
  {
    id: "n2",
    category: "wellness",
    title: "Physical Wellness Tip",
    body: "You haven't logged a workout in 3 days. Keep your streak alive!",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
    read: false,
    dimensionColor: "#3B82F6",
    actionLabel: "Log Workout",
    actionRoute: "/wellness/physical",
  },
  {
    id: "n3",
    category: "goal",
    title: "Goal Milestone",
    body: "Emergency Fund is 80% complete — you're almost there!",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5),
    read: true,
    dimensionColor: "#10B981",
    actionLabel: "View Goal",
    actionRoute: "/goals",
  },
  {
    id: "n4",
    category: "checkin",
    title: "Daily Check-In Ready",
    body: "Take 60 seconds to rate your wellness across all 8 dimensions.",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 8),
    read: true,
    actionLabel: "Check In Now",
    actionRoute: "/checkin",
  },
  {
    id: "n5",
    category: "system",
    title: "Accounts Synced",
    body: "Your Chase accounts synced successfully. 12 new transactions imported.",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24),
    read: true,
    dimensionColor: "#10B981",
  },
];

function loadFromStorage(): Notification[] {
  try {
    const raw = localStorage.getItem("wc360_notifications");
    if (!raw) return SEED_NOTIFICATIONS;
    const parsed = JSON.parse(raw) as Notification[];
    return parsed.map(n => ({ ...n, timestamp: new Date(n.timestamp) }));
  } catch {
    return SEED_NOTIFICATIONS;
  }
}

function saveToStorage(notifications: Notification[]) {
  try {
    localStorage.setItem("wc360_notifications", JSON.stringify(notifications));
  } catch {}
}

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>(loadFromStorage);

  useEffect(() => {
    saveToStorage(notifications);
  }, [notifications]);

  const unreadCount = notifications.filter(n => !n.read).length;

  function addNotification(n: Omit<Notification, "id" | "timestamp" | "read">) {
    const newNotif: Notification = {
      ...n,
      id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date(),
      read: false,
    };
    setNotifications(prev => [newNotif, ...prev]);
  }

  function markRead(id: string) {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  }

  function markAllRead() {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }

  function removeNotification(id: string) {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }

  function addGoalReminder(goalId: string, goalTitle: string, dimension: string, dimensionColor: string) {
    // Remove any existing reminder for this goal first
    setNotifications(prev => {
      const filtered = prev.filter(n => !(n.category === "goal" && n.goalId === goalId && n.title.startsWith("Reminder:")));
      const newNotif: Notification = {
        id: `reminder_${goalId}`,
        category: "goal",
        title: `Reminder: ${goalTitle}`,
        body: `Daily reminder for your ${dimension} goal. Stay consistent to reach your target!`,
        timestamp: new Date(),
        read: false,
        goalId,
        dimensionColor,
        actionLabel: "View Goal",
        actionRoute: `/goals/${goalId}`,
      };
      return [newNotif, ...filtered];
    });
  }

  function removeGoalReminder(goalId: string) {
    setNotifications(prev => prev.filter(n => !(n.category === "goal" && n.goalId === goalId && n.title.startsWith("Reminder:"))));
  }

  function hasReminderForGoal(goalId: string) {
    return notifications.some(n => n.category === "goal" && n.goalId === goalId && n.title.startsWith("Reminder:"));
  }

  return (
    <NotificationsContext.Provider value={{
      notifications,
      unreadCount,
      addNotification,
      markRead,
      markAllRead,
      removeNotification,
      addGoalReminder,
      removeGoalReminder,
      hasReminderForGoal,
    }}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error("useNotifications must be used within NotificationsProvider");
  return ctx;
}
