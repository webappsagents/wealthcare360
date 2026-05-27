/**
 * WealthCare 360 — Devices Router
 * Handles Fitbit and Oura Ring OAuth2 connections, token refresh, data sync,
 * and admin visibility into all user device connections.
 *
 * OAuth flow:
 *   1. Client calls getAuthUrl({ provider, redirectUri }) → gets provider auth URL
 *   2. User is redirected to provider, authorises, provider redirects back with ?code=
 *   3. Client calls handleCallback({ provider, code, redirectUri }) → stores tokens
 *   4. Client calls syncData({ provider }) → fetches latest metrics and stores in device_data
 */

import { z } from "zod";
import { eq, and, desc, sql } from "drizzle-orm";
import { getDb } from "../db";
import { deviceConnections, deviceData, users } from "../../drizzle/schema";
import { protectedProcedure, router } from "../_core/trpc";
import { TRPCError } from "@trpc/server";

// ─── Provider configs ─────────────────────────────────────────────────────────
const FITBIT_AUTH_URL = "https://www.fitbit.com/oauth2/authorize";
const FITBIT_TOKEN_URL = "https://api.fitbit.com/oauth2/token";
const FITBIT_API_BASE = "https://api.fitbit.com/1";
const FITBIT_SCOPES = "activity heartrate sleep weight profile";

const OURA_AUTH_URL = "https://cloud.ouraring.com/oauth/authorize";
const OURA_TOKEN_URL = "https://api.ouraring.com/oauth/token";
const OURA_API_BASE = "https://api.ouraring.com/v2";
const OURA_SCOPES = "personal daily heartrate workout session";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

function daysAgoStr(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split("T")[0];
}

function requireDb(db: Awaited<ReturnType<typeof getDb>>) {
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable." });
  return db;
}

/** Exchange or refresh tokens with Fitbit */
async function fitbitTokenRequest(
  params: Record<string, string>,
  clientId: string,
  clientSecret: string
) {
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch(FITBIT_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${basic}`,
    },
    body: new URLSearchParams(params).toString(),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new TRPCError({ code: "BAD_REQUEST", message: `Fitbit token error: ${err}` });
  }
  return res.json() as Promise<{
    access_token: string;
    refresh_token: string;
    expires_in: number;
    user_id: string;
    scope: string;
  }>;
}

/** Exchange or refresh tokens with Oura */
async function ouraTokenRequest(
  params: Record<string, string>,
  clientId: string,
  clientSecret: string
) {
  const res = await fetch(OURA_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ ...params, client_id: clientId, client_secret: clientSecret }).toString(),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new TRPCError({ code: "BAD_REQUEST", message: `Oura token error: ${err}` });
  }
  return res.json() as Promise<{
    access_token: string;
    refresh_token: string;
    expires_in: number;
    token_type: string;
  }>;
}

/** Ensure access token is fresh; refresh if within 5 minutes of expiry */
async function ensureFreshToken(
  conn: typeof deviceConnections.$inferSelect,
  clientId: string,
  clientSecret: string
): Promise<string> {
  const fiveMinFromNow = new Date(Date.now() + 5 * 60 * 1000);
  if (conn.tokenExpiresAt && conn.tokenExpiresAt > fiveMinFromNow) {
    return conn.accessToken;
  }
  if (!conn.refreshToken) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "No refresh token — please reconnect your device." });
  }

  const db = requireDb(await getDb());

  if (conn.provider === "fitbit") {
    const tokens = await fitbitTokenRequest(
      { grant_type: "refresh_token", refresh_token: conn.refreshToken },
      clientId, clientSecret
    );
    const expiresAt = new Date(Date.now() + tokens.expires_in * 1000);
    await db.update(deviceConnections)
      .set({ accessToken: tokens.access_token, refreshToken: tokens.refresh_token, tokenExpiresAt: expiresAt, updatedAt: new Date() })
      .where(eq(deviceConnections.id, conn.id));
    return tokens.access_token;
  } else {
    const tokens = await ouraTokenRequest(
      { grant_type: "refresh_token", refresh_token: conn.refreshToken },
      clientId, clientSecret
    );
    const expiresAt = new Date(Date.now() + tokens.expires_in * 1000);
    await db.update(deviceConnections)
      .set({ accessToken: tokens.access_token, refreshToken: tokens.refresh_token, tokenExpiresAt: expiresAt, updatedAt: new Date() })
      .where(eq(deviceConnections.id, conn.id));
    return tokens.access_token;
  }
}

/** Fetch Fitbit data for today and upsert into device_data */
async function syncFitbitData(userId: number, conn: typeof deviceConnections.$inferSelect, clientId: string, clientSecret: string) {
  const db = requireDb(await getDb());
  const token = await ensureFreshToken(conn, clientId, clientSecret);
  const endDate = todayStr();

  const [actRes, sleepRes, hrRes, hrvRes] = await Promise.all([
    fetch(`${FITBIT_API_BASE}/user/-/activities/date/${endDate}.json`, { headers: { Authorization: `Bearer ${token}` } }),
    fetch(`${FITBIT_API_BASE}/user/-/sleep/date/${endDate}.json`, { headers: { Authorization: `Bearer ${token}` } }),
    fetch(`${FITBIT_API_BASE}/user/-/activities/heart/date/${endDate}/1d.json`, { headers: { Authorization: `Bearer ${token}` } }),
    fetch(`${FITBIT_API_BASE}/user/-/hrv/date/${endDate}.json`, { headers: { Authorization: `Bearer ${token}` } }),
  ]);

  const actData = actRes.ok ? await actRes.json() : null;
  const sleepData = sleepRes.ok ? await sleepRes.json() : null;
  const hrData = hrRes.ok ? await hrRes.json() : null;
  const hrvData = hrvRes.ok ? await hrvRes.json() : null;

  const summary = actData?.summary ?? {};
  const sleepSummary = sleepData?.summary ?? {};
  const heartRateDay = hrData?.["activities-heart"]?.[0]?.value ?? {};
  const hrv = hrvData?.hrv?.[0]?.value?.dailyRmssd ?? null;

  const steps = summary.steps ?? null;
  const activeMinutes = ((summary.fairlyActiveMinutes ?? 0) + (summary.veryActiveMinutes ?? 0)) || null;
  const caloriesBurned = summary.caloriesOut ?? null;
  const distanceKm = summary.distances?.find((d: { activity: string }) => d.activity === "total")?.distance ?? null;
  const restingHR = heartRateDay.restingHeartRate ?? null;
  const sleepDurationMin = sleepSummary.totalMinutesAsleep ?? null;
  const sleepDeepMin = sleepSummary.stages?.deep ?? null;
  const sleepRemMin = sleepSummary.stages?.rem ?? null;
  const sleepLightMin = sleepSummary.stages?.light ?? null;
  const sleepAwakeMin = sleepSummary.stages?.wake ?? null;

  const existing = await db.select().from(deviceData)
    .where(and(eq(deviceData.userId, userId), eq(deviceData.provider, "fitbit"), eq(deviceData.date, endDate)))
    .limit(1);

  const record = {
    userId,
    provider: "fitbit" as const,
    date: endDate,
    steps,
    activeMinutes,
    caloriesBurned,
    distanceKm,
    restingHeartRate: restingHR,
    hrv,
    sleepDurationMin,
    sleepDeepMin,
    sleepRemMin,
    sleepLightMin,
    sleepAwakeMin,
    rawJson: { activity: actData, sleep: sleepData, heartRate: hrData, hrv: hrvData },
    syncedAt: new Date(),
    updatedAt: new Date(),
  };

  if (existing.length > 0) {
    await db.update(deviceData).set(record).where(eq(deviceData.id, existing[0].id));
  } else {
    await db.insert(deviceData).values(record);
  }

  await db.update(deviceConnections).set({ lastSyncedAt: new Date(), updatedAt: new Date() }).where(eq(deviceConnections.id, conn.id));

  return { synced: true, date: endDate, steps, sleepDurationMin, restingHR, hrv };
}

/** Fetch Oura data and upsert into device_data */
async function syncOuraData(userId: number, conn: typeof deviceConnections.$inferSelect, clientId: string, clientSecret: string) {
  const db = requireDb(await getDb());
  const token = await ensureFreshToken(conn, clientId, clientSecret);
  const startDate = daysAgoStr(7);
  const endDate = todayStr();

  const [readinessRes, sleepRes, actRes, hrRes] = await Promise.all([
    fetch(`${OURA_API_BASE}/usercollection/daily_readiness?start_date=${startDate}&end_date=${endDate}`, { headers: { Authorization: `Bearer ${token}` } }),
    fetch(`${OURA_API_BASE}/usercollection/daily_sleep?start_date=${startDate}&end_date=${endDate}`, { headers: { Authorization: `Bearer ${token}` } }),
    fetch(`${OURA_API_BASE}/usercollection/daily_activity?start_date=${startDate}&end_date=${endDate}`, { headers: { Authorization: `Bearer ${token}` } }),
    fetch(`${OURA_API_BASE}/usercollection/heartrate?start_datetime=${startDate}T00:00:00&end_datetime=${endDate}T23:59:59`, { headers: { Authorization: `Bearer ${token}` } }),
  ]);

  const readinessData = readinessRes.ok ? await readinessRes.json() : null;
  const sleepData = sleepRes.ok ? await sleepRes.json() : null;
  const actData = actRes.ok ? await actRes.json() : null;
  const hrData = hrRes.ok ? await hrRes.json() : null;

  const todayReadiness = readinessData?.data?.find((d: { day: string }) => d.day === endDate);
  const todaySleep = sleepData?.data?.find((d: { day: string }) => d.day === endDate);
  const todayActivity = actData?.data?.find((d: { day: string }) => d.day === endDate);

  const readinessScore = todayReadiness?.score ?? null;
  const sleepScore = todaySleep?.score ?? null;
  const sleepDurationMin = todaySleep ? Math.round((todaySleep.total_sleep_duration ?? 0) / 60) : null;
  const sleepDeepMin = todaySleep ? Math.round((todaySleep.deep_sleep_duration ?? 0) / 60) : null;
  const sleepRemMin = todaySleep ? Math.round((todaySleep.rem_sleep_duration ?? 0) / 60) : null;
  const sleepLightMin = todaySleep ? Math.round((todaySleep.light_sleep_duration ?? 0) / 60) : null;
  const steps = todayActivity?.steps ?? null;
  const caloriesBurned = todayActivity?.total_calories ?? null;

  const todayHrReadings = hrData?.data?.filter((h: { timestamp: string }) => h.timestamp?.startsWith(endDate)) ?? [];
  const restingHR = todayHrReadings.length > 0
    ? Math.round(todayHrReadings.reduce((s: number, h: { bpm: number }) => s + h.bpm, 0) / todayHrReadings.length)
    : null;

  const existing = await db.select().from(deviceData)
    .where(and(eq(deviceData.userId, userId), eq(deviceData.provider, "oura"), eq(deviceData.date, endDate)))
    .limit(1);

  const record = {
    userId,
    provider: "oura" as const,
    date: endDate,
    steps,
    caloriesBurned,
    restingHeartRate: restingHR,
    sleepDurationMin,
    sleepScore,
    sleepDeepMin,
    sleepRemMin,
    sleepLightMin,
    readinessScore,
    rawJson: { readiness: readinessData, sleep: sleepData, activity: actData, heartRate: hrData },
    syncedAt: new Date(),
    updatedAt: new Date(),
  };

  if (existing.length > 0) {
    await db.update(deviceData).set(record).where(eq(deviceData.id, existing[0].id));
  } else {
    await db.insert(deviceData).values(record);
  }

  await db.update(deviceConnections).set({ lastSyncedAt: new Date(), updatedAt: new Date() }).where(eq(deviceConnections.id, conn.id));

  return { synced: true, date: endDate, steps, sleepDurationMin, sleepScore, readinessScore, restingHR };
}

// ─── Router ───────────────────────────────────────────────────────────────────
export const devicesRouter = router({

  /** Get all active device connections for the current user */
  getConnections: protectedProcedure.query(async ({ ctx }) => {
    const db = requireDb(await getDb());
    return db.select({
      id: deviceConnections.id,
      provider: deviceConnections.provider,
      providerUserId: deviceConnections.providerUserId,
      displayName: deviceConnections.displayName,
      avatarUrl: deviceConnections.avatarUrl,
      isActive: deviceConnections.isActive,
      lastSyncedAt: deviceConnections.lastSyncedAt,
      connectedAt: deviceConnections.connectedAt,
      scopes: deviceConnections.scopes,
    }).from(deviceConnections)
      .where(and(eq(deviceConnections.userId, ctx.user.id), eq(deviceConnections.isActive, true)));
  }),

  /** Generate the OAuth authorization URL for a provider */
  getAuthUrl: protectedProcedure
    .input(z.object({
      provider: z.enum(["fitbit", "oura"]),
      redirectUri: z.string().url(),
    }))
    .mutation(async ({ input, ctx }) => {
      const clientId = input.provider === "fitbit"
        ? process.env.FITBIT_CLIENT_ID
        : process.env.OURA_CLIENT_ID;

      if (!clientId) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: `${input.provider === "fitbit" ? "Fitbit" : "Oura"} client ID is not configured. Please add it in Settings → Secrets.`,
        });
      }

      const state = Buffer.from(JSON.stringify({ userId: ctx.user.id, provider: input.provider })).toString("base64url");

      if (input.provider === "fitbit") {
        const params = new URLSearchParams({
          response_type: "code",
          client_id: clientId,
          redirect_uri: input.redirectUri,
          scope: FITBIT_SCOPES,
          state,
          expires_in: "604800",
        });
        return { url: `${FITBIT_AUTH_URL}?${params}` };
      } else {
        const params = new URLSearchParams({
          response_type: "code",
          client_id: clientId,
          redirect_uri: input.redirectUri,
          scope: OURA_SCOPES,
          state,
        });
        return { url: `${OURA_AUTH_URL}?${params}` };
      }
    }),

  /** Handle OAuth callback: exchange code for tokens, store connection */
  handleCallback: protectedProcedure
    .input(z.object({
      provider: z.enum(["fitbit", "oura"]),
      code: z.string(),
      redirectUri: z.string().url(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = requireDb(await getDb());
      const clientId = input.provider === "fitbit"
        ? process.env.FITBIT_CLIENT_ID
        : process.env.OURA_CLIENT_ID;
      const clientSecret = input.provider === "fitbit"
        ? process.env.FITBIT_CLIENT_SECRET
        : process.env.OURA_CLIENT_SECRET;

      if (!clientId || !clientSecret) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Provider credentials not configured." });
      }

      let accessToken: string;
      let refreshToken: string | undefined;
      let expiresIn: number;
      let providerUserId: string | undefined;
      let displayName: string | undefined;
      let avatarUrl: string | undefined;
      let scopes: string | undefined;

      if (input.provider === "fitbit") {
        const tokens = await fitbitTokenRequest(
          { grant_type: "authorization_code", code: input.code, redirect_uri: input.redirectUri },
          clientId, clientSecret
        );
        accessToken = tokens.access_token;
        refreshToken = tokens.refresh_token;
        expiresIn = tokens.expires_in;
        providerUserId = tokens.user_id;
        scopes = tokens.scope;

        const profileRes = await fetch(`${FITBIT_API_BASE}/user/-/profile.json`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (profileRes.ok) {
          const profile = await profileRes.json();
          displayName = profile.user?.displayName ?? profile.user?.fullName;
          avatarUrl = profile.user?.avatar150 ?? profile.user?.avatar;
        }
      } else {
        const tokens = await ouraTokenRequest(
          { grant_type: "authorization_code", code: input.code, redirect_uri: input.redirectUri },
          clientId, clientSecret
        );
        accessToken = tokens.access_token;
        refreshToken = tokens.refresh_token;
        expiresIn = tokens.expires_in;

        const infoRes = await fetch(`${OURA_API_BASE}/usercollection/personal_info`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (infoRes.ok) {
          const info = await infoRes.json();
          providerUserId = info.id;
          displayName = info.email ?? "Oura User";
        }
      }

      const tokenExpiresAt = new Date(Date.now() + expiresIn * 1000);

      const existing = await db.select().from(deviceConnections)
        .where(and(eq(deviceConnections.userId, ctx.user.id), eq(deviceConnections.provider, input.provider)))
        .limit(1);

      if (existing.length > 0) {
        await db.update(deviceConnections).set({
          accessToken,
          refreshToken: refreshToken ?? existing[0].refreshToken,
          tokenExpiresAt,
          providerUserId: providerUserId ?? existing[0].providerUserId,
          displayName: displayName ?? existing[0].displayName,
          avatarUrl: avatarUrl ?? existing[0].avatarUrl,
          scopes: scopes ?? existing[0].scopes,
          isActive: true,
          updatedAt: new Date(),
        }).where(eq(deviceConnections.id, existing[0].id));
      } else {
        await db.insert(deviceConnections).values({
          userId: ctx.user.id,
          provider: input.provider,
          accessToken,
          refreshToken,
          tokenExpiresAt,
          providerUserId,
          displayName,
          avatarUrl,
          scopes,
          isActive: true,
          connectedAt: new Date(),
          updatedAt: new Date(),
        });
      }

      return { success: true, provider: input.provider, displayName };
    }),

  /** Disconnect a device */
  disconnect: protectedProcedure
    .input(z.object({ provider: z.enum(["fitbit", "oura"]) }))
    .mutation(async ({ input, ctx }) => {
      const db = requireDb(await getDb());
      await db.update(deviceConnections)
        .set({ isActive: false, updatedAt: new Date() })
        .where(and(eq(deviceConnections.userId, ctx.user.id), eq(deviceConnections.provider, input.provider)));
      return { success: true };
    }),

  /** Sync latest data from a connected device */
  syncData: protectedProcedure
    .input(z.object({ provider: z.enum(["fitbit", "oura"]) }))
    .mutation(async ({ input, ctx }) => {
      const db = requireDb(await getDb());
      const clientId = input.provider === "fitbit"
        ? process.env.FITBIT_CLIENT_ID
        : process.env.OURA_CLIENT_ID;
      const clientSecret = input.provider === "fitbit"
        ? process.env.FITBIT_CLIENT_SECRET
        : process.env.OURA_CLIENT_SECRET;

      if (!clientId || !clientSecret) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Provider credentials not configured." });
      }

      const [conn] = await db.select().from(deviceConnections)
        .where(and(eq(deviceConnections.userId, ctx.user.id), eq(deviceConnections.provider, input.provider), eq(deviceConnections.isActive, true)))
        .limit(1);

      if (!conn) {
        throw new TRPCError({ code: "NOT_FOUND", message: `No active ${input.provider} connection found.` });
      }

      if (input.provider === "fitbit") {
        return syncFitbitData(ctx.user.id, conn, clientId, clientSecret);
      } else {
        return syncOuraData(ctx.user.id, conn, clientId, clientSecret);
      }
    }),

  /** Get latest device data for the current user (most recent record per provider) */
  getLatestData: protectedProcedure.query(async ({ ctx }) => {
    const db = requireDb(await getDb());
    const rows = await db.select().from(deviceData)
      .where(eq(deviceData.userId, ctx.user.id))
      .orderBy(desc(deviceData.date))
      .limit(20);

    const result: Record<string, typeof deviceData.$inferSelect> = {};
    for (const row of rows) {
      if (!result[row.provider]) result[row.provider] = row;
    }
    return result;
  }),

  /** Get device data history for the current user */
  getHistory: protectedProcedure
    .input(z.object({
      provider: z.enum(["fitbit", "oura"]),
      days: z.number().min(1).max(90).default(30),
    }))
    .query(async ({ input, ctx }) => {
      const db = requireDb(await getDb());
      const startDate = daysAgoStr(input.days);
      return db.select().from(deviceData)
        .where(and(
          eq(deviceData.userId, ctx.user.id),
          eq(deviceData.provider, input.provider),
          sql`${deviceData.date} >= ${startDate}`
        ))
        .orderBy(desc(deviceData.date))
        .limit(input.days);
    }),

  // ─── Admin procedures ───────────────────────────────────────────────────────

  /** Admin: get all device connections across all users */
  adminGetAllConnections: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.user.role !== "admin") {
      throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required." });
    }
    const db = requireDb(await getDb());
    return db
      .select({
        connectionId: deviceConnections.id,
        userId: deviceConnections.userId,
        userName: users.name,
        userEmail: users.email,
        provider: deviceConnections.provider,
        providerUserId: deviceConnections.providerUserId,
        displayName: deviceConnections.displayName,
        isActive: deviceConnections.isActive,
        lastSyncedAt: deviceConnections.lastSyncedAt,
        connectedAt: deviceConnections.connectedAt,
        scopes: deviceConnections.scopes,
      })
      .from(deviceConnections)
      .leftJoin(users, eq(deviceConnections.userId, users.id))
      .orderBy(desc(deviceConnections.connectedAt));
  }),

  /** Admin: get device data for a specific user */
  adminGetUserDeviceData: protectedProcedure
    .input(z.object({ userId: z.number(), days: z.number().min(1).max(90).default(30) }))
    .query(async ({ input, ctx }) => {
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required." });
      }
      const db = requireDb(await getDb());
      const startDate = daysAgoStr(input.days);
      return db.select().from(deviceData)
        .where(and(
          eq(deviceData.userId, input.userId),
          sql`${deviceData.date} >= ${startDate}`
        ))
        .orderBy(desc(deviceData.date))
        .limit(input.days * 2);
    }),

  /** Admin: sync all active device connections (used by heartbeat job) */
  adminSyncAllDevices: protectedProcedure.mutation(async ({ ctx }) => {
    if (ctx.user.role !== "admin") {
      throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required." });
    }
    const db = requireDb(await getDb());

    const fitbitClientId = process.env.FITBIT_CLIENT_ID;
    const fitbitClientSecret = process.env.FITBIT_CLIENT_SECRET;
    const ouraClientId = process.env.OURA_CLIENT_ID;
    const ouraClientSecret = process.env.OURA_CLIENT_SECRET;

    // Fetch all active connections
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
          await syncFitbitData(conn.userId, conn, fitbitClientId, fitbitClientSecret);
        } else if (conn.provider === "oura") {
          if (!ouraClientId || !ouraClientSecret) {
            results.push({ userId: conn.userId, provider: "oura", success: false, error: "Oura credentials not configured" });
            continue;
          }
          await syncOuraData(conn.userId, conn, ouraClientId, ouraClientSecret);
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

    const successCount = results.filter(r => r.success).length;
    const failCount = results.filter(r => !r.success).length;
    return { total: connections.length, synced: successCount, failed: failCount, results };
  }),

  /** Get a computed Physical wellness score (0-100) from the user's latest device data */
  getPhysicalScore: protectedProcedure.query(async ({ ctx }) => {
    const db = requireDb(await getDb());
    // Get the most recent device data row across all providers
    const rows = await db.select().from(deviceData)
      .where(eq(deviceData.userId, ctx.user.id))
      .orderBy(desc(deviceData.date))
      .limit(10);

    if (rows.length === 0) return null;

    // Prefer Oura readiness score if available (already 0-100)
    const ouraRow = rows.find(r => r.provider === "oura" && r.readinessScore != null);
    if (ouraRow?.readinessScore != null) {
      return { score: ouraRow.readinessScore, source: "oura", date: ouraRow.date };
    }

    // Otherwise compute from Fitbit: steps (40%), sleep (35%), resting HR (25%)
    const fitbitRow = rows.find(r => r.provider === "fitbit");
    if (!fitbitRow) return null;

    let stepsScore = 50; // default if no data
    if (fitbitRow.steps != null) {
      // 10,000 steps = 100%, scale linearly, cap at 100
      stepsScore = Math.min(100, Math.round((fitbitRow.steps / 10000) * 100));
    }

    let sleepScore = 50;
    if (fitbitRow.sleepDurationMin != null) {
      // 480 min (8h) = 100%, 360 min (6h) = 75%, scale between 300-540 min
      const mins = fitbitRow.sleepDurationMin;
      sleepScore = Math.min(100, Math.max(0, Math.round(((mins - 300) / (540 - 300)) * 100)));
    }

    let hrScore = 50;
    if (fitbitRow.restingHeartRate != null) {
      // Lower resting HR = better fitness. 50 bpm = 100, 80 bpm = 0, linear
      const hr = fitbitRow.restingHeartRate;
      hrScore = Math.min(100, Math.max(0, Math.round(((80 - hr) / (80 - 50)) * 100)));
    }

    const score = Math.round(stepsScore * 0.40 + sleepScore * 0.35 + hrScore * 0.25);
    return { score, source: "fitbit", date: fitbitRow.date, stepsScore, sleepScore, hrScore };
  }),

  /** Get 7-day history of device data for sparkline charts */
  getDeviceHistory: protectedProcedure
    .input(z.object({
      provider: z.enum(["fitbit", "oura"]).optional(),
      days: z.number().min(1).max(30).default(7),
    }))
    .query(async ({ ctx, input }) => {
      const db = requireDb(await getDb());

      // Build date range: last N days
      const rows = await db.select().from(deviceData)
        .where(eq(deviceData.userId, ctx.user.id))
        .orderBy(desc(deviceData.date))
        .limit(input.days * 3); // fetch extra to cover multiple providers

      // Filter by provider if specified
      const filtered = input.provider
        ? rows.filter(r => r.provider === input.provider)
        : rows;

      // Return last N unique dates
      const seen = new Set<string>();
      const result = [];
      for (const row of filtered) {
        if (!seen.has(row.date)) {
          seen.add(row.date);
          result.push({
            date: row.date,
            provider: row.provider,
            steps: row.steps,
            sleepDurationMin: row.sleepDurationMin,
            sleepScore: row.sleepScore,
            readinessScore: row.readinessScore,
            restingHeartRate: row.restingHeartRate,
            caloriesBurned: row.caloriesBurned,
            activeMinutes: row.activeMinutes,
            hrv: row.hrv,
          });
          if (result.length >= input.days) break;
        }
      }

      // Return in ascending date order for charts
      return result.reverse();
    }),

  /** Admin: summary stats across all connected devices */
  adminGetStats: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.user.role !== "admin") {
      throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required." });
    }
    const db = requireDb(await getDb());
    const [totalRes, fitbitRes, ouraRes, syncedRes] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(deviceConnections).where(eq(deviceConnections.isActive, true)),
      db.select({ count: sql<number>`count(*)` }).from(deviceConnections).where(and(eq(deviceConnections.provider, "fitbit"), eq(deviceConnections.isActive, true))),
      db.select({ count: sql<number>`count(*)` }).from(deviceConnections).where(and(eq(deviceConnections.provider, "oura"), eq(deviceConnections.isActive, true))),
      db.select({ count: sql<number>`count(*)` }).from(deviceConnections).where(and(eq(deviceConnections.isActive, true), sql`DATE(${deviceConnections.lastSyncedAt}) = CURDATE()`)),
    ]);

    return {
      totalConnections: Number(totalRes[0]?.count ?? 0),
      fitbitCount: Number(fitbitRes[0]?.count ?? 0),
      ouraCount: Number(ouraRes[0]?.count ?? 0),
      syncedToday: Number(syncedRes[0]?.count ?? 0),
    };
  }),
});
