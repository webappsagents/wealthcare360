/**
 * server/fitbit.ts
 * ──────────────────────────────────────────────────────────────────────────────
 * Fitbit Webhook (Subscriber) Integration
 *
 * Fitbit sends a POST to /api/fitbit/webhook whenever new data is available
 * for a subscribed user (activities, sleep, heart rate, body).
 *
 * Verification flow (Fitbit requirement):
 *   1. GET /api/fitbit/webhook?verify=<code>  → respond 204 if code matches
 *      FITBIT_SUBSCRIBER_VERIFICATION_CODE, else 404
 *   2. POST /api/fitbit/webhook               → validate X-Fitbit-Signature,
 *      then trigger incremental data sync for each affected user
 *
 * Docs: https://dev.fitbit.com/build/reference/web-api/subscriptions/
 */

import crypto from "crypto";
import type { Express, Request, Response } from "express";
import { eq, and } from "drizzle-orm";
import { getDb } from "./db";
import { deviceConnections, deviceData, smartNudges, userProfiles } from "../drizzle/schema";
import { invokeLLM } from "./_core/llm";

// ─── Types ────────────────────────────────────────────────────────────────────

interface FitbitNotification {
  collectionType: string; // "activities" | "sleep" | "body" | "foods" | "userRevokedAccess"
  date: string;           // YYYY-MM-DD
  ownerId: string;        // Fitbit user ID
  ownerType: string;      // "user"
  subscriptionId: string; // our subscription ID (we use the DB device_connection id)
}

// ─── Fitbit API helper ────────────────────────────────────────────────────────

const FITBIT_API_BASE = "https://api.fitbit.com/1";
const FITBIT_TOKEN_URL = "https://api.fitbit.com/oauth2/token";

async function refreshFitbitToken(
  refreshToken: string,
  clientId: string,
  clientSecret: string
): Promise<{ accessToken: string; refreshToken: string; expiresAt: Date }> {
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch(FITBIT_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${basic}`,
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }).toString(),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Fitbit token refresh failed: ${err}`);
  }
  const data = await res.json() as { access_token: string; refresh_token: string; expires_in: number };
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: new Date(Date.now() + data.expires_in * 1000),
  };
}

// ─── Core sync function (called from webhook) ─────────────────────────────────

export async function syncFitbitForUser(
  userId: number,
  connId: number,
  accessToken: string,
  refreshToken: string,
  tokenExpiresAt: Date | null,
  date: string
): Promise<{ steps: number | null; sleepMin: number | null; restingHR: number | null }> {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");

  const clientId     = process.env.FITBIT_CLIENT_ID ?? "";
  const clientSecret = process.env.FITBIT_CLIENT_SECRET ?? "";

  // Refresh token if within 5 minutes of expiry
  let token = accessToken;
  if (!tokenExpiresAt || tokenExpiresAt <= new Date(Date.now() + 5 * 60 * 1000)) {
    const fresh = await refreshFitbitToken(refreshToken, clientId, clientSecret);
    token = fresh.accessToken;
    await db.update(deviceConnections).set({
      accessToken: fresh.accessToken,
      refreshToken: fresh.refreshToken,
      tokenExpiresAt: fresh.expiresAt,
      updatedAt: new Date(),
    }).where(eq(deviceConnections.id, connId));
  }

  const headers = { Authorization: `Bearer ${token}` };

  const [actRes, sleepRes, hrRes, hrvRes] = await Promise.all([
    fetch(`${FITBIT_API_BASE}/user/-/activities/date/${date}.json`, { headers }),
    fetch(`${FITBIT_API_BASE}/user/-/sleep/date/${date}.json`, { headers }),
    fetch(`${FITBIT_API_BASE}/user/-/activities/heart/date/${date}/1d.json`, { headers }),
    fetch(`${FITBIT_API_BASE}/user/-/hrv/date/${date}.json`, { headers }),
  ]);

  const actData   = actRes.ok   ? await actRes.json()   : null;
  const sleepData = sleepRes.ok ? await sleepRes.json() : null;
  const hrData    = hrRes.ok    ? await hrRes.json()    : null;
  const hrvData   = hrvRes.ok   ? await hrvRes.json()   : null;

  const summary      = actData?.summary ?? {};
  const sleepSummary = sleepData?.summary ?? {};
  const heartRateDay = hrData?.["activities-heart"]?.[0]?.value ?? {};
  const hrv          = hrvData?.hrv?.[0]?.value?.dailyRmssd ?? null;

  const steps           = summary.steps ?? null;
  const activeMinutes   = ((summary.fairlyActiveMinutes ?? 0) + (summary.veryActiveMinutes ?? 0)) || null;
  const caloriesBurned  = summary.caloriesOut ?? null;
  const distanceKm      = summary.distances?.find((d: { activity: string }) => d.activity === "total")?.distance ?? null;
  const restingHR       = heartRateDay.restingHeartRate ?? null;
  const sleepDurationMin = sleepSummary.totalMinutesAsleep ?? null;
  const sleepDeepMin    = sleepSummary.stages?.deep ?? null;
  const sleepRemMin     = sleepSummary.stages?.rem ?? null;
  const sleepLightMin   = sleepSummary.stages?.light ?? null;
  const sleepAwakeMin   = sleepSummary.stages?.wake ?? null;

  const record = {
    userId,
    provider: "fitbit" as const,
    date,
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

  const existing = await db.select({ id: deviceData.id })
    .from(deviceData)
    .where(and(eq(deviceData.userId, userId), eq(deviceData.provider, "fitbit"), eq(deviceData.date, date)))
    .limit(1);

  if (existing.length > 0) {
    await db.update(deviceData).set(record).where(eq(deviceData.id, existing[0].id));
  } else {
    await db.insert(deviceData).values(record);
  }

  return { steps, sleepMin: sleepDurationMin, restingHR };
}

// ─── Smart nudge generator (called after webhook sync) ────────────────────────

async function generateFitbitNudge(
  userId: number,
  steps: number | null,
  sleepMin: number | null,
  date: string
): Promise<void> {
  const db = await getDb();
  if (!db) return;

  const hour = new Date().getUTCHours();

  // Only nudge for meaningful thresholds
  const lowSteps = steps !== null && steps < 5000 && hour >= 15; // after 3 PM
  const lowSleep = sleepMin !== null && sleepMin < 360;           // under 6 hours

  if (!lowSteps && !lowSleep) return;

  // Fetch user profile for personalization
  const [profile] = await db.select({ primaryGoal: userProfiles.primaryGoal, displayName: userProfiles.displayName })
    .from(userProfiles)
    .where(eq(userProfiles.userId, userId))
    .limit(1);

  const context = lowSleep
    ? `User slept only ${Math.round((sleepMin ?? 0) / 60 * 10) / 10} hours last night.`
    : `User has only ${steps?.toLocaleString()} steps so far today (goal: 10,000).`;

  const goalContext = profile?.primaryGoal ? ` Their primary wellness goal is: ${profile.primaryGoal}.` : "";

  let message = "";
  let actionLabel = "View Activity";
  let actionRoute = "/devices";
  let nudgeType = lowSleep ? "physical_drop" : "physical_drop";

  try {
    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content:
            "You are a caring wellness coach for WealthCare 360. " +
            "Write a single short, warm, motivating nudge (max 20 words) based on the user's Fitbit data. " +
            "Be specific, encouraging, and actionable. Return plain text only.",
        },
        {
          role: "user",
          content: `${context}${goalContext} Write a nudge for ${profile?.displayName ?? "the user"}.`,
        },
      ],
    });

    const raw = response.choices?.[0]?.message?.content;
    message = typeof raw === "string"
      ? raw.trim()
      : Array.isArray(raw)
        ? raw.map((p: { type: string; text?: string }) => p.type === "text" ? p.text ?? "" : "").join("").trim()
        : "";

    if (lowSleep) {
      actionLabel = "Sleep Tips";
      actionRoute = "/wellness";
    } else {
      actionLabel = "Start Activity";
      actionRoute = "/devices";
    }
  } catch {
    message = lowSleep
      ? `You got ${Math.round((sleepMin ?? 0) / 60 * 10) / 10}h of sleep — try to rest more tonight.`
      : `You're at ${steps?.toLocaleString()} steps — a short walk could make a big difference!`;
  }

  if (!message) return;

  await db.insert(smartNudges).values({
    userId,
    type: nudgeType,
    message,
    actionLabel,
    actionRoute,
    triggeredAt: new Date(),
  });

  console.log(`[Fitbit Nudge] Generated nudge for user ${userId}: ${message}`);
}

// ─── Signature verification ───────────────────────────────────────────────────

function verifyFitbitSignature(
  rawBody: Buffer,
  signature: string,
  clientSecret: string
): boolean {
  // Fitbit signs with HMAC-SHA1 using the client secret + "&" (empty token)
  const key = `${clientSecret}&`;
  const expected = crypto
    .createHmac("sha1", key)
    .update(rawBody)
    .digest("base64");
  return crypto.timingSafeEqual(
    Buffer.from(expected),
    Buffer.from(signature)
  );
}

// ─── Express route registration ───────────────────────────────────────────────

export function registerFitbitWebhook(app: Express): void {
  // ── GET: Fitbit subscriber verification ──────────────────────────────────────
  // Fitbit calls this once when you register the subscription to verify ownership
  app.get("/api/fitbit/webhook", (req: Request, res: Response) => {
    const verifyCode = req.query.verify as string;
    const expected   = process.env.FITBIT_SUBSCRIBER_VERIFICATION_CODE ?? "";

    if (!expected) {
      console.warn("[Fitbit] FITBIT_SUBSCRIBER_VERIFICATION_CODE not set — verification will fail");
      res.status(404).send("Not configured");
      return;
    }

    if (verifyCode === expected) {
      res.status(204).send();
    } else {
      res.status(404).send("Verification failed");
    }
  });

  // ── POST: Receive Fitbit push notifications ───────────────────────────────────
  app.post("/api/fitbit/webhook", async (req: Request, res: Response) => {
    try {
      const clientSecret = process.env.FITBIT_CLIENT_SECRET ?? "";
      const signature    = (req.headers["x-fitbit-signature"] as string) ?? "";

      // Verify signature if secret is configured
      if (clientSecret && signature) {
        const rawBody = (req as Request & { rawBody?: Buffer }).rawBody ?? Buffer.from(JSON.stringify(req.body));
        if (!verifyFitbitSignature(rawBody, signature, clientSecret)) {
          console.warn("[Fitbit Webhook] Invalid signature — ignoring request");
          res.status(200).json({ ok: true }); // Always 200 to prevent Fitbit retries
          return;
        }
      }

      const notifications: FitbitNotification[] = Array.isArray(req.body) ? req.body : [];
      console.log(`[Fitbit Webhook] Received ${notifications.length} notification(s)`);

      const db = await getDb();
      if (!db || notifications.length === 0) {
        res.status(200).json({ ok: true });
        return;
      }

      // Process each notification asynchronously (don't block the response)
      Promise.all(
        notifications.map(async (notif) => {
          if (notif.collectionType === "userRevokedAccess") {
            // User disconnected Fitbit — mark connection inactive
            await db.update(deviceConnections)
              .set({ isActive: false, updatedAt: new Date() })
              .where(and(
                eq(deviceConnections.provider, "fitbit"),
              eq(deviceConnections.providerUserId, notif.ownerId)
            ))
            console.log(`[Fitbit Webhook] User ${notif.ownerId} revoked access — connection deactivated`);
            return;
          }

          if (notif.collectionType !== "activities" && notif.collectionType !== "sleep") return;

          // Find the device connection by Fitbit user ID
          const [conn] = await db.select()
            .from(deviceConnections)
            .where(and(
              eq(deviceConnections.provider, "fitbit"),
              eq(deviceConnections.providerUserId, notif.ownerId),
              eq(deviceConnections.isActive, true)
            ))
            .limit(1);

          if (!conn) {
            console.warn(`[Fitbit Webhook] No active connection for Fitbit user ${notif.ownerId}`);
            return;
          }

          // Sync the data for the notification date
          const { steps, sleepMin } = await syncFitbitForUser(
            conn.userId,
            conn.id,
            conn.accessToken,
            conn.refreshToken ?? "",
            conn.tokenExpiresAt,
            notif.date
          );

          console.log(`[Fitbit Webhook] Synced user ${conn.userId} for ${notif.date}: steps=${steps}, sleep=${sleepMin}min`);

          // Generate a smart nudge if thresholds are breached
          await generateFitbitNudge(conn.userId, steps, sleepMin, notif.date);
        })
      ).catch((err) => {
        console.error("[Fitbit Webhook] Async processing error:", err);
      });

      // Respond immediately — Fitbit requires a fast 200/204
      res.status(200).json({ ok: true });
    } catch (err) {
      console.error("[Fitbit Webhook Error]", err);
      res.status(200).json({ ok: true }); // Always 200 to prevent Fitbit retries
    }
  });

  console.log("[Fitbit] Webhook routes registered at GET+POST /api/fitbit/webhook");
}
