import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  varchar,
  json,
  real,
  serial,
} from "drizzle-orm/pg-core";

// ─── Enums ────────────────────────────────────────────────────────────────────
export const roleEnum = pgEnum("role", ["user", "admin", "coach"]);
export const dimensionEnum = pgEnum("dimension", [
  "physical",
  "financial",
  "emotional",
  "social",
  "intellectual",
  "occupational",
  "environmental",
  "spiritual",
]);
export const goalStatusEnum = pgEnum("goal_status", [
  "active",
  "completed",
  "paused",
  "cancelled",
]);
export const coachClientStatusEnum = pgEnum("coach_client_status", [
  "pending",
  "active",
  "revoked",
]);
export const sessionTypeEnum = pgEnum("session_type", [
  "video",
  "phone",
  "chat",
]);
export const sessionStatusEnum = pgEnum("session_status", [
  "scheduled",
  "completed",
  "cancelled",
  "no_show",
]);
export const documentCategoryEnum = pgEnum("document_category", [
  "identity",
  "financial",
  "medical",
  "legal",
  "insurance",
  "tax",
  "investment",
  "other",
]);
export const transactionCategoryEnum = pgEnum("transaction_category", [
  "housing",
  "food",
  "transport",
  "health",
  "entertainment",
  "shopping",
  "education",
  "savings",
  "income",
  "utilities",
  "insurance",
  "subscriptions",
  "travel",
  "personal_care",
  "other",
]);
export const alertPeriodEnum = pgEnum("alert_period", [
  "weekly",
  "monthly",
  "rolling_30",
  "rolling_120",
]);
export const deviceProviderEnum = pgEnum("device_provider", [
  "fitbit",
  "oura",
]);

// ─── Core Users ───────────────────────────────────────────────────────────────
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  passwordHash: varchar("passwordHash", { length: 255 }),
  role: roleEnum("role").default("user").notNull(),
  avatarUrl: text("avatarUrl"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── User Profiles ─────────────────────────────────────────────────────────────
export const userProfiles = pgTable("user_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().unique(),
  displayName: varchar("displayName", { length: 120 }),
  bio: text("bio"),
  phone: varchar("phone", { length: 32 }),
  location: varchar("location", { length: 120 }),
  birthday: varchar("birthday", { length: 10 }),
  pronouns: varchar("pronouns", { length: 32 }),
  occupation: varchar("occupation", { length: 120 }),
  avatarUrl: text("avatarUrl"),
  wellnessGoals: json("wellnessGoals").$type<string[]>().default([]),
  primaryDimension: dimensionEnum("primaryDimension"),
  notificationsEnabled: boolean("notificationsEnabled").default(true).notNull(),
  reminderTime: varchar("reminderTime", { length: 5 }).default("20:00"),
  preferredLanguage: varchar("preferredLanguage", { length: 8 }).default("en"),
  timezone: varchar("timezone", { length: 64 }).default("America/New_York"),
  onboardingCompleted: boolean("onboardingCompleted").default(false).notNull(),
  primaryGoal: varchar("primaryGoal", { length: 120 }),
  biggestChallenge: varchar("biggestChallenge", { length: 120 }),
  wantsBank: boolean("wantsBank").default(false),
  wantsFitness: boolean("wantsFitness").default(false),
  incomeRange: varchar("incomeRange", { length: 32 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type UserProfile = typeof userProfiles.$inferSelect;
export type InsertUserProfile = typeof userProfiles.$inferInsert;

// ─── Coach Profiles ────────────────────────────────────────────────────────────
export const coachProfiles = pgTable("coach_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  displayName: varchar("displayName", { length: 120 }).notNull(),
  title: varchar("title", { length: 120 }),
  bio: text("bio"),
  specialties: json("specialties").$type<string[]>().default([]),
  avatarUrl: text("avatarUrl"),
  rating: real("rating").default(5.0),
  totalSessions: integer("totalSessions").default(0),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type CoachProfile = typeof coachProfiles.$inferSelect;

// ─── Coach–Client Access ───────────────────────────────────────────────────────
export const coachClientAccess = pgTable("coach_client_access", {
  id: serial("id").primaryKey(),
  coachId: integer("coachId").notNull(),
  clientId: integer("clientId").notNull(),
  status: coachClientStatusEnum("status").default("pending").notNull(),
  inviteToken: varchar("inviteToken", { length: 64 }),
  grantedAt: timestamp("grantedAt"),
  revokedAt: timestamp("revokedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type CoachClientAccess = typeof coachClientAccess.$inferSelect;

// ─── Client Goals ──────────────────────────────────────────────────────────────
export const goals = pgTable("goals", {
  id: serial("id").primaryKey(),
  clientId: integer("clientId").notNull(),
  coachId: integer("coachId"),
  dimension: dimensionEnum("dimension").notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description"),
  targetDate: timestamp("targetDate"),
  progress: integer("progress").default(0).notNull(),
  status: goalStatusEnum("status").default("active").notNull(),
  milestones: json("milestones")
    .$type<{ label: string; completed: boolean }[]>()
    .default([]),
  coachNotes: text("coachNotes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Goal = typeof goals.$inferSelect;
export type InsertGoal = typeof goals.$inferInsert;

// ─── Daily Check-In Scores ─────────────────────────────────────────────────────
export const checkIns = pgTable("check_ins", {
  id: serial("id").primaryKey(),
  clientId: integer("clientId").notNull(),
  date: varchar("date", { length: 10 }).notNull(),
  physical: integer("physical"),
  financial: integer("financial"),
  emotional: integer("emotional"),
  social: integer("social"),
  intellectual: integer("intellectual"),
  occupational: integer("occupational"),
  environmental: integer("environmental"),
  spiritual: integer("spiritual"),
  overallScore: real("overallScore"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type CheckIn = typeof checkIns.$inferSelect;

// ─── Coach Sessions ────────────────────────────────────────────────────────────
export const coachSessions = pgTable("coach_sessions", {
  id: serial("id").primaryKey(),
  coachId: integer("coachId").notNull(),
  clientId: integer("clientId").notNull(),
  scheduledAt: timestamp("scheduledAt").notNull(),
  durationMinutes: integer("durationMinutes").default(60),
  sessionType: sessionTypeEnum("sessionType").default("video"),
  topic: varchar("topic", { length: 300 }),
  status: sessionStatusEnum("status").default("scheduled").notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type CoachSession = typeof coachSessions.$inferSelect;

// ─── Messages ──────────────────────────────────────────────────────────────────
export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  senderId: integer("senderId").notNull(),
  receiverId: integer("receiverId").notNull(),
  content: text("content").notNull(),
  isRead: boolean("isRead").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Message = typeof messages.$inferSelect;

// ─── Coach Notes ───────────────────────────────────────────────────────────────
export const coachNotes = pgTable("coach_notes", {
  id: serial("id").primaryKey(),
  coachId: integer("coachId").notNull(),
  clientId: integer("clientId").notNull(),
  content: text("content").notNull(),
  isPinned: boolean("isPinned").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type CoachNote = typeof coachNotes.$inferSelect;

// ─── Secure Documents ──────────────────────────────────────────────────────────
export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  ownerId: integer("ownerId").notNull(),
  sharedWithCoachId: integer("sharedWithCoachId"),
  fileName: varchar("fileName", { length: 255 }).notNull(),
  fileKey: varchar("fileKey", { length: 512 }).notNull(),
  fileUrl: text("fileUrl").notNull(),
  mimeType: varchar("mimeType", { length: 128 }),
  sizeBytes: integer("sizeBytes"),
  category: documentCategoryEnum("category").default("other").notNull(),
  description: varchar("description", { length: 500 }),
  uploadedAt: timestamp("uploadedAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Document = typeof documents.$inferSelect;
export type InsertDocument = typeof documents.$inferInsert;

// ─── Transactions ──────────────────────────────────────────────────────────────
export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  plaidTransactionId: varchar("plaidTransactionId", { length: 128 }).unique(),
  accountId: varchar("accountId", { length: 128 }),
  accountName: varchar("accountName", { length: 128 }),
  date: varchar("date", { length: 10 }).notNull(),
  description: varchar("description", { length: 500 }).notNull(),
  merchantName: varchar("merchantName", { length: 255 }),
  amount: real("amount").notNull(),
  currency: varchar("currency", { length: 8 }).default("USD").notNull(),
  plaidCategory: varchar("plaidCategory", { length: 128 }),
  customCategory: transactionCategoryEnum("customCategory"),
  pending: boolean("pending").default(false).notNull(),
  notes: varchar("notes", { length: 500 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = typeof transactions.$inferInsert;

// ─── Plaid Items ───────────────────────────────────────────────────────────────
export const plaidItems = pgTable("plaid_items", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  plaidItemId: varchar("plaidItemId", { length: 128 }).notNull().unique(),
  plaidAccessToken: varchar("plaidAccessToken", { length: 512 }).notNull(),
  institutionId: varchar("institutionId", { length: 64 }),
  institutionName: varchar("institutionName", { length: 128 }),
  lastSyncedAt: timestamp("lastSyncedAt"),
  syncCursor: varchar("syncCursor", { length: 512 }),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type PlaidItem = typeof plaidItems.$inferSelect;
export type InsertPlaidItem = typeof plaidItems.$inferInsert;

// ─── Spending Alerts ───────────────────────────────────────────────────────────
export const spendingAlerts = pgTable("spending_alerts", {
  id: serial("id").primaryKey(),
  coachId: integer("coachId").notNull(),
  clientId: integer("clientId").notNull(),
  category: transactionCategoryEnum("category").notNull(),
  thresholdAmount: real("thresholdAmount").notNull(),
  period: alertPeriodEnum("period").default("monthly").notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  lastFiredAt: timestamp("lastFiredAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type SpendingAlert = typeof spendingAlerts.$inferSelect;
export type InsertSpendingAlert = typeof spendingAlerts.$inferInsert;

// ─── Device Connections ────────────────────────────────────────────────────────
export const deviceConnections = pgTable("device_connections", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  provider: deviceProviderEnum("provider").notNull(),
  providerUserId: varchar("providerUserId", { length: 128 }),
  accessToken: text("accessToken").notNull(),
  refreshToken: text("refreshToken"),
  tokenExpiresAt: timestamp("tokenExpiresAt"),
  scopes: varchar("scopes", { length: 512 }),
  displayName: varchar("displayName", { length: 128 }),
  avatarUrl: text("avatarUrl"),
  isActive: boolean("isActive").default(true).notNull(),
  lastSyncedAt: timestamp("lastSyncedAt"),
  connectedAt: timestamp("connectedAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type DeviceConnection = typeof deviceConnections.$inferSelect;
export type InsertDeviceConnection = typeof deviceConnections.$inferInsert;

// ─── Device Data ───────────────────────────────────────────────────────────────
export const deviceData = pgTable("device_data", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  provider: deviceProviderEnum("provider").notNull(),
  date: varchar("date", { length: 10 }).notNull(),
  steps: integer("steps"),
  activeMinutes: integer("activeMinutes"),
  caloriesBurned: integer("caloriesBurned"),
  distanceKm: real("distanceKm"),
  restingHeartRate: integer("restingHeartRate"),
  heartRateAvg: integer("heartRateAvg"),
  heartRateMax: integer("heartRateMax"),
  hrv: real("hrv"),
  spo2: real("spo2"),
  sleepDurationMin: integer("sleepDurationMin"),
  sleepScore: integer("sleepScore"),
  sleepDeepMin: integer("sleepDeepMin"),
  sleepRemMin: integer("sleepRemMin"),
  sleepLightMin: integer("sleepLightMin"),
  sleepAwakeMin: integer("sleepAwakeMin"),
  readinessScore: integer("readinessScore"),
  stressLevel: integer("stressLevel"),
  bodyWeight: real("bodyWeight"),
  bodyFatPercent: real("bodyFatPercent"),
  rawJson: json("rawJson"),
  syncedAt: timestamp("syncedAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type DeviceData = typeof deviceData.$inferSelect;
export type InsertDeviceData = typeof deviceData.$inferInsert;

// ─── User Events ───────────────────────────────────────────────────────────────
export const userEvents = pgTable("user_events", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  type: varchar("type", { length: 64 }).notNull(),
  metadata: json("metadata").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type UserEvent = typeof userEvents.$inferSelect;
export type InsertUserEvent = typeof userEvents.$inferInsert;

// ─── Smart Nudges ──────────────────────────────────────────────────────────────
export const smartNudges = pgTable("smart_nudges", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  type: varchar("type", { length: 64 }).notNull(),
  message: text("message").notNull(),
  actionLabel: varchar("actionLabel", { length: 64 }),
  actionRoute: varchar("actionRoute", { length: 128 }),
  triggeredAt: timestamp("triggeredAt").defaultNow().notNull(),
  readAt: timestamp("readAt"),
});

export type SmartNudge = typeof smartNudges.$inferSelect;
export type InsertSmartNudge = typeof smartNudges.$inferInsert;
