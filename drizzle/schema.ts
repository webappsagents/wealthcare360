import {
  boolean,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  json,
  float,
} from "drizzle-orm/mysql-core";

// ─── Core Users ──────────────────────────────────────────────────────────────
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin", "coach"]).default("user").notNull(),
  avatarUrl: text("avatarUrl"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Coach Profiles ───────────────────────────────────────────────────────────
export const coachProfiles = mysqlTable("coach_profiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  displayName: varchar("displayName", { length: 120 }).notNull(),
  title: varchar("title", { length: 120 }),
  bio: text("bio"),
  specialties: json("specialties").$type<string[]>().default([]),
  avatarUrl: text("avatarUrl"),
  rating: float("rating").default(5.0),
  totalSessions: int("totalSessions").default(0),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CoachProfile = typeof coachProfiles.$inferSelect;

// ─── Coach–Client Access ──────────────────────────────────────────────────────
// A client must explicitly grant a coach access to their profile.
export const coachClientAccess = mysqlTable("coach_client_access", {
  id: int("id").autoincrement().primaryKey(),
  coachId: int("coachId").notNull(),       // references users.id (role=coach)
  clientId: int("clientId").notNull(),     // references users.id (role=user)
  status: mysqlEnum("status", ["pending", "active", "revoked"]).default("pending").notNull(),
  inviteToken: varchar("inviteToken", { length: 64 }),
  grantedAt: timestamp("grantedAt"),
  revokedAt: timestamp("revokedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CoachClientAccess = typeof coachClientAccess.$inferSelect;

// ─── Client Goals ─────────────────────────────────────────────────────────────
export const goals = mysqlTable("goals", {
  id: int("id").autoincrement().primaryKey(),
  clientId: int("clientId").notNull(),
  coachId: int("coachId"),                 // null = self-created
  dimension: mysqlEnum("dimension", [
    "physical", "financial", "emotional", "social",
    "intellectual", "occupational", "environmental", "spiritual",
  ]).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description"),
  targetDate: timestamp("targetDate"),
  progress: int("progress").default(0).notNull(),
  status: mysqlEnum("status", ["active", "completed", "paused", "cancelled"]).default("active").notNull(),
  milestones: json("milestones").$type<{ label: string; completed: boolean }[]>().default([]),
  coachNotes: text("coachNotes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Goal = typeof goals.$inferSelect;
export type InsertGoal = typeof goals.$inferInsert;

// ─── Daily Check-In Scores ────────────────────────────────────────────────────
export const checkIns = mysqlTable("check_ins", {
  id: int("id").autoincrement().primaryKey(),
  clientId: int("clientId").notNull(),
  date: varchar("date", { length: 10 }).notNull(), // YYYY-MM-DD
  physical: int("physical"),
  financial: int("financial"),
  emotional: int("emotional"),
  social: int("social"),
  intellectual: int("intellectual"),
  occupational: int("occupational"),
  environmental: int("environmental"),
  spiritual: int("spiritual"),
  overallScore: float("overallScore"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type CheckIn = typeof checkIns.$inferSelect;

// ─── Coach Sessions ───────────────────────────────────────────────────────────
export const coachSessions = mysqlTable("coach_sessions", {
  id: int("id").autoincrement().primaryKey(),
  coachId: int("coachId").notNull(),
  clientId: int("clientId").notNull(),
  scheduledAt: timestamp("scheduledAt").notNull(),
  durationMinutes: int("durationMinutes").default(60),
  sessionType: mysqlEnum("sessionType", ["video", "phone", "chat"]).default("video"),
  topic: varchar("topic", { length: 300 }),
  status: mysqlEnum("status", ["scheduled", "completed", "cancelled", "no_show"]).default("scheduled").notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CoachSession = typeof coachSessions.$inferSelect;

// ─── Messages ─────────────────────────────────────────────────────────────────
export const messages = mysqlTable("messages", {
  id: int("id").autoincrement().primaryKey(),
  senderId: int("senderId").notNull(),
  receiverId: int("receiverId").notNull(),
  content: text("content").notNull(),
  isRead: boolean("isRead").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Message = typeof messages.$inferSelect;

// ─── Coach Notes (private, per client) ───────────────────────────────────────
export const coachNotes = mysqlTable("coach_notes", {
  id: int("id").autoincrement().primaryKey(),
  coachId: int("coachId").notNull(),
  clientId: int("clientId").notNull(),
  content: text("content").notNull(),
  isPinned: boolean("isPinned").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CoachNote = typeof coachNotes.$inferSelect;
