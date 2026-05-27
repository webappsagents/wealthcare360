/**
 * WealthCare 360 — Heartbeat Device Sync Route
 *
 * Registered at POST /api/heartbeat/device-sync
 * Protected by a shared secret (HEARTBEAT_SECRET env var).
 *
 * The Manus schedule fires this endpoint daily at 06:00 UTC.
 * It iterates every active device connection, refreshes tokens if needed,
 * and syncs the latest health data from Fitbit and Oura Ring.
 */

import { type Express } from "express";
import { getDb } from "./db";
import { deviceConnections, deviceData } from "../drizzle/schema";
import { eq, desc } from "drizzle-orm";

// ─── Token helpers (duplicated here to avoid circular import from devices router) ─

const FITBIT_TOKEN_URL = "https://api.fitbit.com/oauth2/token";
const FITBIT_API_BASE = "https://api.fitbit.com/1";
const OURA_TOKEN_URL = "https://api.ouraring.com/oauth/token";
const OURA_API_BASE = "https://api.ouraring.com/v2";

function todayStr() {
  return new Date().toISOString().split("T")[0];
}
function daysAgoStr(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split("T")[0];
}

async function refreshFitbitToken(conn: typeof deviceConnections.$inferSelect, clientId: string, clientSecret: string) {
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch(FITBIT_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: `Basic ${basic}` },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: conn.refreshToken ?? "" }).toString(),
  });
  if (!res.ok) throw new Error(`Fitbit token refresh failed: ${await res.text()}`);
  return res.json() as Promise<{ access_token: string; refresh_token: string; expires_in: number }>;
}

async function refreshOuraToken(conn: typeof deviceConnections.$inferSelect, clientId: string, clientSecret: string) {
  const res = await fetch(OURA_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: conn.refreshToken ?? "", client_id: clientId, client_secret: clientSecret }).toString(),
  });
  if (!res.ok) throw new Error(`Oura token refresh failed: ${await res.text()}`);
  return res.json() as Promise<{ access_token: string; refresh_token: string; expires_in: number }>;
}

async function getValidToken(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, conn: typeof deviceConnections.$inferSelect, clientId: string, clientSecret: string): Promise<string> {
  const fiveMin = new Date(Date.now() + 5 * 60 * 1000);
  if (conn.tokenExpiresAt && conn.tokenExpiresAt > fiveMin) return conn.accessToken;
  if (!conn.refreshToken) throw new Error("No refresh token available");

  if (conn.provider === "fitbit") {
    const tokens = await refreshFitbitToken(conn, clientId, clientSecret);
    await db.update(deviceConnections).set({ accessToken: tokens.access_token, refreshToken: tokens.refresh_token, tokenExpiresAt: new Date(Date.now() + tokens.expires_in * 1000), updatedAt: new Date() }).where(eq(deviceConnections.id, conn.id));
    return tokens.access_token;
  } else {
    const tokens = await refreshOuraToken(conn, clientId, clientSecret);
    await db.update(deviceConnections).set({ accessToken: tokens.access_token, refreshToken: tokens.refresh_token, tokenExpiresAt: new Date(Date.now() + tokens.expires_in * 1000), updatedAt: new Date() }).where(eq(deviceConnections.id, conn.id));
    return tokens.access_token;
  }
}

async function syncFitbit(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, conn: typeof deviceConnections.$inferSelect, clientId: string, clientSecret: string) {
  const token = await getValidToken(db, conn, clientId, clientSecret);
  const today = todayStr();

  const [actRes, sleepRes, hrRes] = await Promise.all([
    fetch(`${FITBIT_API_BASE}/user/-/activities/date/${today}.json`, { headers: { Authorization: `Bearer ${token}` } }),
    fetch(`${FITBIT_API_BASE}/user/-/sleep/date/${today}.json`, { headers: { Authorization: `Bearer ${token}` } }),
    fetch(`${FITBIT_API_BASE}/user/-/activities/heart/date/${today}/1d.json`, { headers: { Authorization: `Bearer ${token}` } }),
  ]);

  const actData = actRes.ok ? await actRes.json() : null;
  const sleepData = sleepRes.ok ? await sleepRes.json() : null;
  const hrData = hrRes.ok ? await hrRes.json() : null;

  const summary = actData?.summary ?? {};
  const sleepSummary = sleepData?.summary ?? {};
  const heartRateDay = hrData?.["activities-heart"]?.[0]?.value ?? {};

  const record = {
    userId: conn.userId,
    provider: "fitbit" as const,
    date: today,
    steps: summary.steps ?? null,
    activeMinutes: ((summary.fairlyActiveMinutes ?? 0) + (summary.veryActiveMinutes ?? 0)) || null,
    caloriesBurned: summary.caloriesOut ?? null,
    distanceKm: summary.distances?.find((d: { activity: string }) => d.activity === "total")?.distance ?? null,
    restingHeartRate: heartRateDay.restingHeartRate ?? null,
    sleepDurationMin: sleepSummary.totalMinutesAsleep ?? null,
    sleepDeepMin: sleepSummary.stages?.deep ?? null,
    sleepRemMin: sleepSummary.stages?.rem ?? null,
    sleepLightMin: sleepSummary.stages?.light ?? null,
    sleepAwakeMin: sleepSummary.stages?.wake ?? null,
    rawJson: { activity: actData, sleep: sleepData, heartRate: hrData },
    syncedAt: new Date(),
    updatedAt: new Date(),
  };

  const existing = await db.select({ id: deviceData.id }).from(deviceData)
    .where(eq(deviceData.userId, conn.userId))
    .limit(1);

  if (existing.length > 0) {
    await db.update(deviceData).set(record).where(eq(deviceData.id, existing[0].id));
  } else {
    await db.insert(deviceData).values(record);
  }
  await db.update(deviceConnections).set({ lastSyncedAt: new Date(), updatedAt: new Date() }).where(eq(deviceConnections.id, conn.id));
}

async function syncOura(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, conn: typeof deviceConnections.$inferSelect, clientId: string, clientSecret: string) {
  const token = await getValidToken(db, conn, clientId, clientSecret);
  const startDate = daysAgoStr(7);
  const today = todayStr();

  const [readRes, sleepRes, actRes] = await Promise.all([
    fetch(`${OURA_API_BASE}/usercollection/daily_readiness?start_date=${startDate}&end_date=${today}`, { headers: { Authorization: `Bearer ${token}` } }),
    fetch(`${OURA_API_BASE}/usercollection/daily_sleep?start_date=${startDate}&end_date=${today}`, { headers: { Authorization: `Bearer ${token}` } }),
    fetch(`${OURA_API_BASE}/usercollection/daily_activity?start_date=${startDate}&end_date=${today}`, { headers: { Authorization: `Bearer ${token}` } }),
  ]);

  const readinessData = readRes.ok ? await readRes.json() : null;
  const sleepData = sleepRes.ok ? await sleepRes.json() : null;
  const actData = actRes.ok ? await actRes.json() : null;

  const todayReadiness = readinessData?.data?.find((d: { day: string }) => d.day === today);
  const todaySleep = sleepData?.data?.find((d: { day: string }) => d.day === today);
  const todayActivity = actData?.data?.find((d: { day: string }) => d.day === today);

  const record = {
    userId: conn.userId,
    provider: "oura" as const,
    date: today,
    readinessScore: todayReadiness?.score ?? null,
    sleepScore: todaySleep?.score ?? null,
    sleepDurationMin: todaySleep ? Math.round((todaySleep.total_sleep_duration ?? 0) / 60) : null,
    sleepDeepMin: todaySleep ? Math.round((todaySleep.deep_sleep_duration ?? 0) / 60) : null,
    sleepRemMin: todaySleep ? Math.round((todaySleep.rem_sleep_duration ?? 0) / 60) : null,
    sleepLightMin: todaySleep ? Math.round((todaySleep.light_sleep_duration ?? 0) / 60) : null,
    steps: todayActivity?.steps ?? null,
    caloriesBurned: todayActivity?.total_calories ?? null,
    rawJson: { readiness: readinessData, sleep: sleepData, activity: actData },
    syncedAt: new Date(),
    updatedAt: new Date(),
  };

  const existing = await db.select({ id: deviceData.id }).from(deviceData)
    .where(eq(deviceData.userId, conn.userId))
    .limit(1);

  if (existing.length > 0) {
    await db.update(deviceData).set(record).where(eq(deviceData.id, existing[0].id));
  } else {
    await db.insert(deviceData).values(record);
  }
  await db.update(deviceConnections).set({ lastSyncedAt: new Date(), updatedAt: new Date() }).where(eq(deviceConnections.id, conn.id));
}

// ─── Route registration ───────────────────────────────────────────────────────

export function registerHeartbeatRoutes(app: Express) {
  app.post("/api/heartbeat/device-sync", async (req, res) => {
    // Validate shared secret
    const secret = process.env.HEARTBEAT_SECRET;
    const provided = req.headers["x-heartbeat-secret"] ?? req.body?.secret;
    if (!secret || provided !== secret) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Database unavailable" });

    const fitbitClientId = process.env.FITBIT_CLIENT_ID;
    const fitbitClientSecret = process.env.FITBIT_CLIENT_SECRET;
    const ouraClientId = process.env.OURA_CLIENT_ID;
    const ouraClientSecret = process.env.OURA_CLIENT_SECRET;

    const connections = await db.select().from(deviceConnections)
      .where(eq(deviceConnections.isActive, true));

    const results: { userId: number; provider: string; success: boolean; error?: string }[] = [];

    for (const conn of connections) {
      try {
        if (conn.provider === "fitbit") {
          if (!fitbitClientId || !fitbitClientSecret) {
            results.push({ userId: conn.userId, provider: "fitbit", success: false, error: "Fitbit credentials not configured" });
            continue;
          }
          await syncFitbit(db, conn, fitbitClientId, fitbitClientSecret);
        } else if (conn.provider === "oura") {
          if (!ouraClientId || !ouraClientSecret) {
            results.push({ userId: conn.userId, provider: "oura", success: false, error: "Oura credentials not configured" });
            continue;
          }
          await syncOura(db, conn, ouraClientId, ouraClientSecret);
        }
        results.push({ userId: conn.userId, provider: conn.provider, success: true });
      } catch (err) {
        results.push({
          userId: conn.userId,
          provider: conn.provider,
          success: false,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    const synced = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    console.log(`[Heartbeat] Device sync complete: ${synced} synced, ${failed} failed out of ${connections.length} connections`);
    return res.json({ ok: true, total: connections.length, synced, failed, results });
  });

  console.log("[Heartbeat] Device sync route registered at POST /api/heartbeat/device-sync");
}
