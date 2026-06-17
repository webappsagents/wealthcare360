import { eq, and, desc, gte } from "drizzle-orm";
import { db } from "@workspace/db";
import { deviceConnections, deviceData, users } from "@workspace/db";
import { router, protectedProcedure, adminProcedure } from "../trpc.js";
import { z } from "zod";
import { ENV } from "../env.js";

const providerEnum = z.enum(["fitbit", "oura"]);

async function exchangeFitbitCode(
  code: string,
  redirectUri: string
): Promise<{ accessToken: string; refreshToken: string; userId: string; expiresIn: number }> {
  const { default: axios } = await import("axios");
  const credentials = Buffer.from(`${ENV.fitbitClientId}:${ENV.fitbitClientSecret}`).toString("base64");
  const resp = await axios.post(
    "https://api.fitbit.com/oauth2/token",
    new URLSearchParams({ code, grant_type: "authorization_code", redirect_uri: redirectUri }),
    { headers: { Authorization: `Basic ${credentials}`, "Content-Type": "application/x-www-form-urlencoded" } }
  );
  const data = resp.data as { access_token: string; refresh_token: string; user_id: string; expires_in: number };
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    userId: data.user_id,
    expiresIn: data.expires_in,
  };
}

async function exchangeOuraCode(
  code: string,
  redirectUri: string
): Promise<{ accessToken: string; refreshToken: string }> {
  const { default: axios } = await import("axios");
  const resp = await axios.post(
    "https://api.ouraring.com/oauth/token",
    { code, grant_type: "authorization_code", redirect_uri: redirectUri, client_id: ENV.ouraClientId, client_secret: ENV.ouraClientSecret }
  );
  const data = resp.data as { access_token: string; refresh_token: string };
  return { accessToken: data.access_token, refreshToken: data.refresh_token };
}

export const devicesRouter = router({
  getConnections: protectedProcedure.query(async ({ ctx }) => {
    return db
      .select({
        id: deviceConnections.id,
        provider: deviceConnections.provider,
        displayName: deviceConnections.displayName,
        isActive: deviceConnections.isActive,
        lastSyncedAt: deviceConnections.lastSyncedAt,
        connectedAt: deviceConnections.connectedAt,
      })
      .from(deviceConnections)
      .where(
        and(
          eq(deviceConnections.userId, ctx.user.id),
          eq(deviceConnections.isActive, true)
        )
      );
  }),

  getAuthUrl: protectedProcedure
    .input(z.object({ provider: providerEnum, redirectUri: z.string().url() }))
    .mutation(async ({ input }) => {
      if (input.provider === "fitbit") {
        if (!ENV.fitbitClientId) throw new Error("Fitbit not configured");
        const scopes = ["activity", "heartrate", "sleep", "weight", "profile"].join(" ");
        const url = `https://www.fitbit.com/oauth2/authorize?response_type=code&client_id=${ENV.fitbitClientId}&redirect_uri=${encodeURIComponent(input.redirectUri)}&scope=${encodeURIComponent(scopes)}`;
        return { url };
      }

      if (input.provider === "oura") {
        if (!ENV.ouraClientId) throw new Error("Oura not configured");
        const scopes = ["personal","daily","heartrate","workout","session","sleep"].join("+");
        const url = `https://cloud.ouraring.com/oauth/authorize?response_type=code&client_id=${ENV.ouraClientId}&redirect_uri=${encodeURIComponent(input.redirectUri)}&scope=${scopes}`;
        return { url };
      }

      throw new Error("Unsupported provider");
    }),

  handleCallback: protectedProcedure
    .input(z.object({ provider: providerEnum, code: z.string(), redirectUri: z.string().url() }))
    .mutation(async ({ ctx, input }) => {
      if (input.provider === "fitbit") {
        const tokens = await exchangeFitbitCode(input.code, input.redirectUri);
        await db
          .insert(deviceConnections)
          .values({
            userId: ctx.user.id,
            provider: "fitbit",
            providerUserId: tokens.userId,
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
            tokenExpiresAt: new Date(Date.now() + tokens.expiresIn * 1000),
            scopes: "activity heartrate sleep weight profile",
            isActive: true,
          })
          .onConflictDoUpdate({
            target: [deviceConnections.userId, deviceConnections.provider],
            set: {
              accessToken: tokens.accessToken,
              refreshToken: tokens.refreshToken,
              tokenExpiresAt: new Date(Date.now() + tokens.expiresIn * 1000),
              isActive: true,
              updatedAt: new Date(),
            },
          });
        const [fitbitConn] = await db.select({ displayName: deviceConnections.displayName })
          .from(deviceConnections)
          .where(and(eq(deviceConnections.userId, ctx.user.id), eq(deviceConnections.provider, "fitbit")))
          .limit(1);
        return { success: true, provider: "fitbit" as const, displayName: fitbitConn?.displayName ?? null };
      }

      if (input.provider === "oura") {
        const tokens = await exchangeOuraCode(input.code, input.redirectUri);
        await db
          .insert(deviceConnections)
          .values({
            userId: ctx.user.id,
            provider: "oura",
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
            isActive: true,
          })
          .onConflictDoUpdate({
            target: [deviceConnections.userId, deviceConnections.provider],
            set: {
              accessToken: tokens.accessToken,
              refreshToken: tokens.refreshToken,
              isActive: true,
              updatedAt: new Date(),
            },
          });
        const [conn] = await db.select({
          displayName: deviceConnections.displayName,
        }).from(deviceConnections).where(
          and(eq(deviceConnections.userId, ctx.user.id), eq(deviceConnections.provider, "oura"))
        ).limit(1);
        return { success: true, provider: "oura" as const, displayName: conn?.displayName ?? null };
      }

      throw new Error("Unsupported provider");
    }),

  disconnect: protectedProcedure
    .input(z.object({ provider: providerEnum }))
    .mutation(async ({ ctx, input }) => {
      await db
        .update(deviceConnections)
        .set({ isActive: false, updatedAt: new Date() })
        .where(
          and(
            eq(deviceConnections.userId, ctx.user.id),
            eq(deviceConnections.provider, input.provider)
          )
        );
      return { success: true };
    }),

  getDeviceData: protectedProcedure
    .input(z.object({ limit: z.number().min(1).max(90).default(30) }))
    .query(async ({ ctx, input }) => {
      return db
        .select()
        .from(deviceData)
        .where(eq(deviceData.userId, ctx.user.id))
        .orderBy(desc(deviceData.date))
        .limit(input.limit);
    }),

  syncData: protectedProcedure
    .input(z.object({ provider: providerEnum }))
    .mutation(async ({ ctx, input }) => {
      const [conn] = await db
        .select()
        .from(deviceConnections)
        .where(
          and(
            eq(deviceConnections.userId, ctx.user.id),
            eq(deviceConnections.provider, input.provider),
            eq(deviceConnections.isActive, true)
          )
        )
        .limit(1);

      if (!conn) throw new Error("Device not connected");

      await db
        .update(deviceConnections)
        .set({ lastSyncedAt: new Date(), updatedAt: new Date() })
        .where(eq(deviceConnections.id, conn.id));

      // Try to fetch today's step count from device data if available
      const today = new Date().toISOString().slice(0, 10);
      const [todayData] = await db
        .select({ steps: deviceData.steps })
        .from(deviceData)
        .where(and(eq(deviceData.userId, ctx.user.id), eq(deviceData.date, today)))
        .limit(1);

      return { success: true, message: "Sync triggered. Data will appear shortly.", steps: todayData?.steps ?? 0 };
    }),

  getDeviceHistory: protectedProcedure
    .input(z.object({ days: z.number().min(1).max(90).default(7) }))
    .query(async ({ ctx, input }) => {
      const cutoff = new Date(Date.now() - input.days * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      return db
        .select({
          id: deviceData.id,
          date: deviceData.date,
          provider: deviceData.provider,
          steps: deviceData.steps,
          heartRateAvg: deviceData.heartRateAvg,
          sleepHours: deviceData.sleepDurationMin,
          caloriesBurned: deviceData.caloriesBurned,
          readinessScore: deviceData.readinessScore,
        })
        .from(deviceData)
        .where(and(eq(deviceData.userId, ctx.user.id), gte(deviceData.date, cutoff)))
        .orderBy(desc(deviceData.date));
    }),

  getLatestData: protectedProcedure.query(async ({ ctx }) => {
    const connections = await db
      .select({ id: deviceConnections.id, provider: deviceConnections.provider, isActive: deviceConnections.isActive })
      .from(deviceConnections)
      .where(and(eq(deviceConnections.userId, ctx.user.id), eq(deviceConnections.isActive, true)));

    const latestByProvider: Record<string, {
      date: string;
      steps: number | null;
      heartRate: number | null;
      sleepHours: number | null;
      calories: number | null;
      provider: string;
    } | null> = {};

    for (const conn of connections) {
      const [latest] = await db
        .select()
        .from(deviceData)
        .where(and(eq(deviceData.userId, ctx.user.id), eq(deviceData.provider, conn.provider)))
        .orderBy(desc(deviceData.date))
        .limit(1);
      latestByProvider[conn.provider] = latest
        ? { date: latest.date, steps: latest.steps ?? null, heartRate: latest.heartRateAvg ?? null, sleepHours: latest.sleepDurationMin != null ? latest.sleepDurationMin / 60 : null, calories: latest.caloriesBurned ?? null, provider: conn.provider }
        : null;
    }

    return latestByProvider;
  }),

  adminGetStats: adminProcedure.query(async () => {
    const allConns = await db.select({ provider: deviceConnections.provider }).from(deviceConnections).where(eq(deviceConnections.isActive, true));
    const fitbit = allConns.filter(c => c.provider === "fitbit").length;
    const oura = allConns.filter(c => c.provider === "oura").length;
    return { totalConnections: allConns.length, fitbit, oura };
  }),

  adminGetAllConnections: adminProcedure.query(async () => {
    const conns = await db
      .select({
        id: deviceConnections.id,
        userId: deviceConnections.userId,
        provider: deviceConnections.provider,
        displayName: deviceConnections.displayName,
        isActive: deviceConnections.isActive,
        scopes: deviceConnections.scopes,
      })
      .from(deviceConnections)
      .where(eq(deviceConnections.isActive, true));

    return Promise.all(conns.map(async (c) => {
      const [u] = await db.select({ id: users.id, name: users.name, email: users.email }).from(users).where(eq(users.id, c.userId)).limit(1);
      return { ...c, userName: u?.name ?? null, userEmail: u?.email ?? null };
    }));
  }),

  adminGetUserDeviceData: adminProcedure
    .input(z.object({ userId: z.number(), days: z.number().min(1).max(90).default(7) }))
    .query(async ({ input }) => {
      const cutoff = new Date(Date.now() - input.days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      return db
        .select()
        .from(deviceData)
        .where(and(eq(deviceData.userId, input.userId), gte(deviceData.date, cutoff)))
        .orderBy(desc(deviceData.date));
    }),
});
