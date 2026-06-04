/**
 * WealthCare 360 — In-Process Scheduler
 *
 * Uses node-cron to run recurring background jobs inside the Express process.
 * Jobs are registered once at server startup via `startScheduler()`.
 *
 * Current jobs:
 *   - Daily device sync: runs at 06:00 UTC every day
 *     Refreshes OAuth tokens for all active Fitbit/Oura connections and
 *     fetches the latest health metrics, storing them in device_data.
 */

import cron from "node-cron";
import { getDb } from "./db";
import { deviceConnections, deviceData, checkIns, users, userProfiles, smartNudges } from "../drizzle/schema";
import { eq, and, gte, desc, sql } from "drizzle-orm";
import { notifyOwner } from "./_core/notification";
import { invokeLLM } from "./_core/llm";

// ─── Token refresh helpers ────────────────────────────────────────────────────

const FITBIT_TOKEN_URL = "https://api.fitbit.com/oauth2/token";
const FITBIT_API_BASE  = "https://api.fitbit.com/1";
const OURA_TOKEN_URL   = "https://api.ouraring.com/oauth/token";
const OURA_API_BASE    = "https://api.ouraring.com/v2";

function todayStr() {
  return new Date().toISOString().split("T")[0];
}
function daysAgoStr(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split("T")[0];
}

async function getValidToken(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  conn: typeof deviceConnections.$inferSelect,
  clientId: string,
  clientSecret: string
): Promise<string> {
  const fiveMin = new Date(Date.now() + 5 * 60 * 1000);
  if (conn.tokenExpiresAt && conn.tokenExpiresAt > fiveMin) return conn.accessToken;
  if (!conn.refreshToken) throw new Error("No refresh token");

  if (conn.provider === "fitbit") {
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const res = await fetch(FITBIT_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: `Basic ${basic}` },
      body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: conn.refreshToken }).toString(),
    });
    if (!res.ok) throw new Error(`Fitbit token refresh failed: ${await res.text()}`);
    const tokens = await res.json() as { access_token: string; refresh_token: string; expires_in: number };
    await db.update(deviceConnections).set({
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      tokenExpiresAt: new Date(Date.now() + tokens.expires_in * 1000),
      updatedAt: new Date(),
    }).where(eq(deviceConnections.id, conn.id));
    return tokens.access_token;
  } else {
    const res = await fetch(OURA_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: conn.refreshToken, client_id: clientId, client_secret: clientSecret }).toString(),
    });
    if (!res.ok) throw new Error(`Oura token refresh failed: ${await res.text()}`);
    const tokens = await res.json() as { access_token: string; refresh_token: string; expires_in: number };
    await db.update(deviceConnections).set({
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      tokenExpiresAt: new Date(Date.now() + tokens.expires_in * 1000),
      updatedAt: new Date(),
    }).where(eq(deviceConnections.id, conn.id));
    return tokens.access_token;
  }
}

// ─── Fitbit sync ──────────────────────────────────────────────────────────────

async function syncFitbitForUser(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  conn: typeof deviceConnections.$inferSelect,
  clientId: string,
  clientSecret: string
) {
  const token = await getValidToken(db, conn, clientId, clientSecret);
  const today = todayStr();

  const [actRes, sleepRes, hrRes] = await Promise.all([
    fetch(`${FITBIT_API_BASE}/user/-/activities/date/${today}.json`, { headers: { Authorization: `Bearer ${token}` } }),
    fetch(`${FITBIT_API_BASE}/user/-/sleep/date/${today}.json`, { headers: { Authorization: `Bearer ${token}` } }),
    fetch(`${FITBIT_API_BASE}/user/-/activities/heart/date/${today}/1d.json`, { headers: { Authorization: `Bearer ${token}` } }),
  ]);

  const actData   = actRes.ok   ? await actRes.json()   : null;
  const sleepData = sleepRes.ok ? await sleepRes.json() : null;
  const hrData    = hrRes.ok    ? await hrRes.json()    : null;

  const summary       = actData?.summary ?? {};
  const sleepSummary  = sleepData?.summary ?? {};
  const heartRateDay  = hrData?.["activities-heart"]?.[0]?.value ?? {};

  const record = {
    userId: conn.userId,
    provider: "fitbit" as const,
    date: today,
    steps:           summary.steps ?? null,
    activeMinutes:   ((summary.fairlyActiveMinutes ?? 0) + (summary.veryActiveMinutes ?? 0)) || null,
    caloriesBurned:  summary.caloriesOut ?? null,
    distanceKm:      summary.distances?.find((d: { activity: string }) => d.activity === "total")?.distance ?? null,
    restingHeartRate: heartRateDay.restingHeartRate ?? null,
    sleepDurationMin: sleepSummary.totalMinutesAsleep ?? null,
    sleepDeepMin:    sleepSummary.stages?.deep ?? null,
    sleepRemMin:     sleepSummary.stages?.rem ?? null,
    sleepLightMin:   sleepSummary.stages?.light ?? null,
    sleepAwakeMin:   sleepSummary.stages?.wake ?? null,
    rawJson:         { activity: actData, sleep: sleepData, heartRate: hrData },
    syncedAt:        new Date(),
    updatedAt:       new Date(),
  };

  const existing = await db.select({ id: deviceData.id }).from(deviceData)
    .where(eq(deviceData.userId, conn.userId))
    .limit(1);

  if (existing.length > 0) {
    await db.update(deviceData).set(record).where(eq(deviceData.id, existing[0].id));
  } else {
    await db.insert(deviceData).values(record);
  }
  await db.update(deviceConnections)
    .set({ lastSyncedAt: new Date(), updatedAt: new Date() })
    .where(eq(deviceConnections.id, conn.id));
}

// ─── Oura sync ────────────────────────────────────────────────────────────────

async function syncOuraForUser(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  conn: typeof deviceConnections.$inferSelect,
  clientId: string,
  clientSecret: string
) {
  const token     = await getValidToken(db, conn, clientId, clientSecret);
  const startDate = daysAgoStr(7);
  const today     = todayStr();

  const [readRes, sleepRes, actRes] = await Promise.all([
    fetch(`${OURA_API_BASE}/usercollection/daily_readiness?start_date=${startDate}&end_date=${today}`, { headers: { Authorization: `Bearer ${token}` } }),
    fetch(`${OURA_API_BASE}/usercollection/daily_sleep?start_date=${startDate}&end_date=${today}`, { headers: { Authorization: `Bearer ${token}` } }),
    fetch(`${OURA_API_BASE}/usercollection/daily_activity?start_date=${startDate}&end_date=${today}`, { headers: { Authorization: `Bearer ${token}` } }),
  ]);

  const readinessData = readRes.ok   ? await readRes.json()   : null;
  const sleepData     = sleepRes.ok  ? await sleepRes.json()  : null;
  const actData       = actRes.ok    ? await actRes.json()    : null;

  const todayReadiness = readinessData?.data?.find((d: { day: string }) => d.day === today);
  const todaySleep     = sleepData?.data?.find((d: { day: string }) => d.day === today);
  const todayActivity  = actData?.data?.find((d: { day: string }) => d.day === today);

  const record = {
    userId: conn.userId,
    provider: "oura" as const,
    date: today,
    readinessScore:  todayReadiness?.score ?? null,
    sleepScore:      todaySleep?.score ?? null,
    sleepDurationMin: todaySleep ? Math.round((todaySleep.total_sleep_duration ?? 0) / 60) : null,
    sleepDeepMin:    todaySleep ? Math.round((todaySleep.deep_sleep_duration ?? 0) / 60) : null,
    sleepRemMin:     todaySleep ? Math.round((todaySleep.rem_sleep_duration ?? 0) / 60) : null,
    sleepLightMin:   todaySleep ? Math.round((todaySleep.light_sleep_duration ?? 0) / 60) : null,
    steps:           todayActivity?.steps ?? null,
    caloriesBurned:  todayActivity?.total_calories ?? null,
    rawJson:         { readiness: readinessData, sleep: sleepData, activity: actData },
    syncedAt:        new Date(),
    updatedAt:       new Date(),
  };

  const existing = await db.select({ id: deviceData.id }).from(deviceData)
    .where(eq(deviceData.userId, conn.userId))
    .limit(1);

  if (existing.length > 0) {
    await db.update(deviceData).set(record).where(eq(deviceData.id, existing[0].id));
  } else {
    await db.insert(deviceData).values(record);
  }
  await db.update(deviceConnections)
    .set({ lastSyncedAt: new Date(), updatedAt: new Date() })
    .where(eq(deviceConnections.id, conn.id));
}

// ─── Main sync job ────────────────────────────────────────────────────────────

async function runDailyDeviceSync() {
  console.log("[Scheduler] Starting daily device sync…");
  const db = await getDb();
  if (!db) {
    console.error("[Scheduler] Database unavailable — skipping device sync.");
    return;
  }

  const fitbitClientId     = process.env.FITBIT_CLIENT_ID;
  const fitbitClientSecret = process.env.FITBIT_CLIENT_SECRET;
  const ouraClientId       = process.env.OURA_CLIENT_ID;
  const ouraClientSecret   = process.env.OURA_CLIENT_SECRET;

  const connections = await db.select().from(deviceConnections)
    .where(eq(deviceConnections.isActive, true));

  let synced = 0;
  let failed = 0;

  for (const conn of connections) {
    try {
      if (conn.provider === "fitbit") {
        if (!fitbitClientId || !fitbitClientSecret) {
          console.warn(`[Scheduler] Fitbit credentials not configured — skipping user ${conn.userId}`);
          failed++;
          continue;
        }
        await syncFitbitForUser(db, conn, fitbitClientId, fitbitClientSecret);
      } else if (conn.provider === "oura") {
        if (!ouraClientId || !ouraClientSecret) {
          console.warn(`[Scheduler] Oura credentials not configured — skipping user ${conn.userId}`);
          failed++;
          continue;
        }
        await syncOuraForUser(db, conn, ouraClientId, ouraClientSecret);
      }
      synced++;
    } catch (err) {
      failed++;
      console.error(`[Scheduler] Sync failed for user ${conn.userId} (${conn.provider}):`, err instanceof Error ? err.message : err);
    }
  }

  console.log(`[Scheduler] Daily device sync complete — ${synced} synced, ${failed} failed out of ${connections.length} total.`);
}

// ─── Check-in reminder job ───────────────────────────────────────────────────

async function runCheckInReminder() {
  console.log("[Scheduler] Running daily check-in reminder check…");
  const db = await getDb();
  if (!db) {
    console.error("[Scheduler] Database unavailable — skipping check-in reminder.");
    return;
  }

  const todayStr = new Date().toISOString().split("T")[0];
  const startOfDay = new Date(todayStr + "T00:00:00.000Z");

  // Fetch all users
  const allUsers = await db.select({ id: users.id, name: users.name, email: users.email }).from(users);

  // Fetch users who already checked in today
  const checkedInToday = await db
    .select({ clientId: checkIns.clientId })
    .from(checkIns)
    .where(and(
      eq(checkIns.date, todayStr),
      gte(checkIns.createdAt, startOfDay)
    ));

  const checkedInIds = new Set(checkedInToday.map(c => c.clientId));
  const missingUsers = allUsers.filter(u => !checkedInIds.has(u.id));

  if (missingUsers.length === 0) {
    console.log("[Scheduler] All users have checked in today — no reminders needed.");
    return;
  }

  console.log(`[Scheduler] ${missingUsers.length} user(s) haven't checked in today — sending reminder notification.`);

  // Notify the platform owner with a summary
  try {
    await notifyOwner({
      title: `⏰ Daily Check-In Reminder — ${missingUsers.length} user(s) pending`,
      content: `The following users have not completed their wellness check-in today (${todayStr}):\n\n` +
        missingUsers.map(u => `• ${u.name ?? "User #" + u.id}${u.email ? " (" + u.email + ")" : ""}`).join("\n") +
        `\n\nConsider reaching out to encourage them to complete their daily check-in.`,
    });
  } catch (err) {
    console.warn("[Scheduler] Could not send check-in reminder notification:", err instanceof Error ? err.message : err);
  }

  console.log(`[Scheduler] Check-in reminder complete — ${missingUsers.length} user(s) notified.`);
}

// ─── Smart Nudges Generator ──────────────────────────────────────────────────
// Runs at 09:00 UTC daily. For each user who has NOT checked in today,
// generates a personalized AI nudge and stores it in smart_nudges.

async function runSmartNudges(): Promise<void> {
  console.log("[Scheduler] Running smart nudges generation…");
  const db = await getDb();
  if (!db) {
    console.error("[Scheduler] Database unavailable — skipping smart nudges.");
    return;
  }

  const todayDate = todayStr();

  // Get all users with their profiles
  const allUsers = await db
    .select({
      id: users.id,
      name: users.name,
    })
    .from(users);

  if (allUsers.length === 0) return;

  // Get users who already checked in today
  const checkedIn = await db
    .select({ clientId: checkIns.clientId })
    .from(checkIns)
    .where(eq(checkIns.date, todayDate));

  const checkedInIds = new Set(checkedIn.map(c => c.clientId));

  let nudgesGenerated = 0;

  for (const user of allUsers) {
    try {
      const hasCheckedIn = checkedInIds.has(user.id);

      // Fetch their last check-in for context
      const [lastCheckIn] = await db
        .select()
        .from(checkIns)
        .where(eq(checkIns.clientId, user.id))
        .orderBy(desc(checkIns.createdAt))
        .limit(1);

      // Fetch profile for personalization
      const [profile] = await db
        .select({
          primaryGoal: userProfiles.primaryGoal,
          biggestChallenge: userProfiles.biggestChallenge,
          displayName: userProfiles.displayName,
        })
        .from(userProfiles)
        .where(eq(userProfiles.userId, user.id))
        .limit(1);

      const firstName = profile?.displayName?.split(" ")[0] ?? user.name?.split(" ")[0] ?? "there";

      // Build context for LLM
      const contextParts = [
        hasCheckedIn
          ? `They completed today's wellness check-in. Overall score: ${lastCheckIn?.overallScore ?? "unknown"}/10.`
          : `They have NOT completed today's wellness check-in yet.`,
        profile?.primaryGoal ? `Primary goal: ${profile.primaryGoal}.` : "",
        profile?.biggestChallenge ? `Biggest challenge: ${profile.biggestChallenge}.` : "",
        lastCheckIn
          ? `Last check-in scores — Physical: ${lastCheckIn.physical ?? "?"}  Financial: ${lastCheckIn.financial ?? "?"}  Emotional: ${lastCheckIn.emotional ?? "?"}.`
          : "No previous check-in data.",
      ].filter(Boolean).join(" ");

      let message = "";
      let actionLabel = "Check In Now";
      let actionRoute = "/wellness";
      let nudgeType = hasCheckedIn ? "goal_progress" : "checkin_missed";

      try {
        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content:
                "You are a warm, encouraging wellness coach for WealthCare 360. " +
                "Write a single short, personalized nudge (max 22 words) that motivates the user to take one specific action. " +
                "Be warm, specific, and actionable. Return plain text only.",
            },
            {
              role: "user",
              content: `Write a morning nudge for ${firstName}. ${contextParts}`,
            },
          ],
        });

        const raw = response.choices?.[0]?.message?.content;
        message = typeof raw === "string"
          ? raw.trim()
          : Array.isArray(raw)
            ? raw.map((p: { type: string; text?: string }) => p.type === "text" ? p.text ?? "" : "").join("").trim()
            : "";

        if (hasCheckedIn) {
          actionLabel = "View Progress";
          actionRoute = "/trends";
        }
      } catch {
        message = hasCheckedIn
          ? `Great job checking in today, ${firstName}! Keep the momentum going.`
          : `${firstName}, your daily check-in takes 60 seconds — start your wellness day!`;
      }

      if (!message) continue;

      await db.insert(smartNudges).values({
        userId: user.id,
        type: nudgeType,
        message,
        actionLabel,
        actionRoute,
        triggeredAt: new Date(),
      });

      nudgesGenerated++;
    } catch (err) {
      console.warn(`[Scheduler] Smart nudge failed for user ${user.id}:`, err instanceof Error ? err.message : err);
    }
  }

  console.log(`[Scheduler] Smart nudges complete — ${nudgesGenerated} nudge(s) generated.`);
}

// ─── Scheduler registration ───────────────────────────────────────────────────

export function startScheduler() {
  // Daily device sync at 06:00 UTC
  cron.schedule("0 0 6 * * *", () => {
    runDailyDeviceSync().catch(err => {
      console.error("[Scheduler] Unhandled error in daily device sync:", err);
    });
  }, { timezone: "UTC" });

  // Smart nudges at 09:00 UTC (morning motivation)
  cron.schedule("0 0 9 * * *", () => {
    runSmartNudges().catch(err => {
      console.error("[Scheduler] Unhandled error in smart nudges:", err);
    });
  }, { timezone: "UTC" });

  // Daily check-in reminder at 20:00 UTC (8 PM UTC)
  cron.schedule("0 0 20 * * *", () => {
    runCheckInReminder().catch(err => {
      console.error("[Scheduler] Unhandled error in check-in reminder:", err);
    });
  }, { timezone: "UTC" });

  console.log("[Scheduler] Daily device sync scheduled at 06:00 UTC");
  console.log("[Scheduler] Smart nudges scheduled at 09:00 UTC");
  console.log("[Scheduler] Daily check-in reminder scheduled at 20:00 UTC");
}
