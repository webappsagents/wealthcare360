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
  passwordHash: varchar("passwordHash", { length: 255 }),
  role: mysqlEnum("role", ["user", "admin", "coach"]).default("user").notNull(),
  avatarUrl: text("avatarUrl"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── User Profiles ────────────────────────────────────────────────────────────
// Extended profile data for all users — persisted separately from the auth users
// table so it can be updated freely without touching OAuth session data.
export const userProfiles = mysqlTable("user_profiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  displayName: varchar("displayName", { length: 120 }),
  bio: text("bio"),
  phone: varchar("phone", { length: 32 }),
  location: varchar("location", { length: 120 }),
  birthday: varchar("birthday", { length: 10 }),          // YYYY-MM-DD string
  pronouns: varchar("pronouns", { length: 32 }),
  occupation: varchar("occupation", { length: 120 }),
  avatarUrl: text("avatarUrl"),
  wellnessGoals: json("wellnessGoals").$type<string[]>().default([]),
  primaryDimension: mysqlEnum("primaryDimension", [
    "physical", "financial", "emotional", "social",
    "intellectual", "occupational", "environmental", "spiritual",
  ]),
  notificationsEnabled: boolean("notificationsEnabled").default(true).notNull(),
  reminderTime: varchar("reminderTime", { length: 5 }).default("20:00"),  // HH:MM
  preferredLanguage: varchar("preferredLanguage", { length: 8 }).default("en"),
  timezone: varchar("timezone", { length: 64 }).default("America/New_York"),
  onboardingCompleted: boolean("onboardingCompleted").default(false).notNull(),
  primaryGoal: varchar("primaryGoal", { length: 120 }),       // e.g. "Build financial security"
  biggestChallenge: varchar("biggestChallenge", { length: 120 }), // e.g. "Managing stress"
  wantsBank: boolean("wantsBank").default(false),              // wants to connect bank account
  wantsFitness: boolean("wantsFitness").default(false),        // wants to connect fitness device
  incomeRange: varchar("incomeRange", { length: 32 }),          // e.g. "50000-75000" or "under_30000"
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type UserProfile = typeof userProfiles.$inferSelect;
export type InsertUserProfile = typeof userProfiles.$inferInsert;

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

// ─── Secure Documents ─────────────────────────────────────────────────────────────────────────────────
// Files uploaded by clients; optionally shared with their connected coach.
export const documents = mysqlTable("documents", {
  id: int("id").autoincrement().primaryKey(),
  ownerId: int("ownerId").notNull(),           // references users.id
  sharedWithCoachId: int("sharedWithCoachId"), // null = private; set = shared with this coach
  fileName: varchar("fileName", { length: 255 }).notNull(),
  fileKey: varchar("fileKey", { length: 512 }).notNull(), // S3 key
  fileUrl: text("fileUrl").notNull(),          // CDN / presigned URL (refreshed on read)
  mimeType: varchar("mimeType", { length: 128 }),
  sizeBytes: int("sizeBytes"),
  category: mysqlEnum("category", [
    "identity", "financial", "medical", "legal", "insurance",
    "tax", "investment", "other",
  ]).default("other").notNull(),
  description: varchar("description", { length: 500 }),
  uploadedAt: timestamp("uploadedAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Document = typeof documents.$inferSelect;
export type InsertDocument = typeof documents.$inferInsert;

// ─── Transactions ───────────────────────────────────────────────────────────────────────────────────────
// Synced from Plaid (or manually entered). Scoped to 120 days.
export const transactions = mysqlTable("transactions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  plaidTransactionId: varchar("plaidTransactionId", { length: 128 }).unique(), // null = manual
  accountId: varchar("accountId", { length: 128 }),
  accountName: varchar("accountName", { length: 128 }),
  date: varchar("date", { length: 10 }).notNull(), // YYYY-MM-DD
  description: varchar("description", { length: 500 }).notNull(),
  merchantName: varchar("merchantName", { length: 255 }),
  amount: float("amount").notNull(),               // positive = debit, negative = credit
  currency: varchar("currency", { length: 8 }).default("USD").notNull(),
  plaidCategory: varchar("plaidCategory", { length: 128 }), // raw Plaid category
  customCategory: mysqlEnum("customCategory", [
    "housing", "food", "transport", "health", "entertainment",
    "shopping", "education", "savings", "income", "utilities",
    "insurance", "subscriptions", "travel", "personal_care", "other",
  ]),
  pending: boolean("pending").default(false).notNull(),
  notes: varchar("notes", { length: 500 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = typeof transactions.$inferInsert;

// ─── Plaid Items (linked bank accounts) ─────────────────────────────────────
export const plaidItems = mysqlTable("plaid_items", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  plaidItemId: varchar("plaidItemId", { length: 128 }).notNull().unique(),
  plaidAccessToken: varchar("plaidAccessToken", { length: 512 }).notNull(),
  institutionId: varchar("institutionId", { length: 64 }),
  institutionName: varchar("institutionName", { length: 128 }),
  lastSyncedAt: timestamp("lastSyncedAt"),
  syncCursor: varchar("syncCursor", { length: 512 }), // Plaid /transactions/sync cursor
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PlaidItem = typeof plaidItems.$inferSelect;
export type InsertPlaidItem = typeof plaidItems.$inferInsert;

// ─── Spending Alerts ─────────────────────────────────────────────────────────
// Coaches set category spend thresholds for clients; system fires notification on breach.
export const spendingAlerts = mysqlTable("spending_alerts", {
  id: int("id").autoincrement().primaryKey(),
  coachId: int("coachId").notNull(),
  clientId: int("clientId").notNull(),
  category: mysqlEnum("category", [
    "housing", "food", "transport", "health", "entertainment",
    "shopping", "education", "savings", "income", "utilities",
    "insurance", "subscriptions", "travel", "personal_care", "other",
  ]).notNull(),
  thresholdAmount: float("thresholdAmount").notNull(),
  period: mysqlEnum("period", ["weekly", "monthly", "rolling_30", "rolling_120"]).default("monthly").notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  lastFiredAt: timestamp("lastFiredAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SpendingAlert = typeof spendingAlerts.$inferSelect;
export type InsertSpendingAlert = typeof spendingAlerts.$inferInsert;

// ─── Device Connections (Fitbit / Oura Ring) ─────────────────────────────────
// One row per user per provider. Tokens are encrypted at rest via application logic.
export const deviceConnections = mysqlTable("device_connections", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  provider: mysqlEnum("provider", ["fitbit", "oura"]).notNull(),
  providerUserId: varchar("providerUserId", { length: 128 }),
  accessToken: text("accessToken").notNull(),
  refreshToken: text("refreshToken"),
  tokenExpiresAt: timestamp("tokenExpiresAt"),
  scopes: varchar("scopes", { length: 512 }),
  displayName: varchar("displayName", { length: 128 }),  // provider profile name
  avatarUrl: text("avatarUrl"),
  isActive: boolean("isActive").default(true).notNull(),
  lastSyncedAt: timestamp("lastSyncedAt"),
  connectedAt: timestamp("connectedAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type DeviceConnection = typeof deviceConnections.$inferSelect;
export type InsertDeviceConnection = typeof deviceConnections.$inferInsert;

// ─── Device Data (daily health metrics from Fitbit / Oura) ───────────────────
// One row per user per provider per date. Upserted on each sync.
export const deviceData = mysqlTable("device_data", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  provider: mysqlEnum("provider", ["fitbit", "oura"]).notNull(),
  date: varchar("date", { length: 10 }).notNull(),          // YYYY-MM-DD
  steps: int("steps"),
  activeMinutes: int("activeMinutes"),
  caloriesBurned: int("caloriesBurned"),
  distanceKm: float("distanceKm"),
  restingHeartRate: int("restingHeartRate"),
  heartRateAvg: int("heartRateAvg"),
  heartRateMax: int("heartRateMax"),
  hrv: float("hrv"),                                        // heart rate variability (ms)
  spo2: float("spo2"),                                      // blood oxygen %
  sleepDurationMin: int("sleepDurationMin"),                 // total sleep in minutes
  sleepScore: int("sleepScore"),                            // 0-100 provider score
  sleepDeepMin: int("sleepDeepMin"),
  sleepRemMin: int("sleepRemMin"),
  sleepLightMin: int("sleepLightMin"),
  sleepAwakeMin: int("sleepAwakeMin"),
  readinessScore: int("readinessScore"),                    // Oura-specific 0-100
  stressLevel: int("stressLevel"),                          // Fitbit stress management score
  bodyWeight: float("bodyWeight"),                          // kg
  bodyFatPercent: float("bodyFatPercent"),
  rawJson: json("rawJson"),                                  // full provider response for future use
  syncedAt: timestamp("syncedAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type DeviceData = typeof deviceData.$inferSelect;
export type InsertDeviceData = typeof deviceData.$inferInsert;

// ─── User Events (behavioral tracking for personalization) ────────────────────
// Logs key in-app actions to power personalization, streak tracking, and nudges.
export const userEvents = mysqlTable("user_events", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  type: varchar("type", { length: 64 }).notNull(), // e.g. "checkin_completed", "goal_created", "document_uploaded", "dimension_tapped", "ai_suggestion_dismissed"
  metadata: json("metadata").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type UserEvent = typeof userEvents.$inferSelect;
export type InsertUserEvent = typeof userEvents.$inferInsert;

// ─── Smart Nudges (AI-generated proactive notifications) ─────────────────────
// Generated by the daily cron job or triggered by webhook events.
export const smartNudges = mysqlTable("smart_nudges", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  type: varchar("type", { length: 64 }).notNull(), // "physical_drop", "spending_spike", "checkin_missed", "plaid_sync", "goal_progress"
  message: text("message").notNull(),
  actionLabel: varchar("actionLabel", { length: 64 }),
  actionRoute: varchar("actionRoute", { length: 128 }),
  triggeredAt: timestamp("triggeredAt").defaultNow().notNull(),
  readAt: timestamp("readAt"),
});
export type SmartNudge = typeof smartNudges.$inferSelect;
export type InsertSmartNudge = typeof smartNudges.$inferInsert;
