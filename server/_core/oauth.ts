import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import type { Express, Request, Response } from "express";
import * as db from "../db";
import { getSessionCookieOptions } from "./cookies";
import { sdk } from "./sdk";

function getQueryParam(req: Request, key: string): string | undefined {
  const value = req.query[key];
  return typeof value === "string" ? value : undefined;
}

/**
 * Decode the OAuth state param — supports both:
 *  - Old format: plain base64-encoded redirectUri string
 *  - New format: base64-encoded JSON { redirectUri, returnPath }
 */
function parseState(state: string): { redirectUri: string; returnPath: string } {
  try {
    const decoded = Buffer.from(state, "base64").toString("utf-8");
    const parsed = JSON.parse(decoded);
    if (parsed && typeof parsed.redirectUri === "string") {
      return { redirectUri: parsed.redirectUri, returnPath: parsed.returnPath ?? "/" };
    }
    return { redirectUri: decoded, returnPath: "/" };
  } catch {
    return { redirectUri: Buffer.from(state, "base64").toString("utf-8"), returnPath: "/" };
  }
}

export function registerOAuthRoutes(app: Express) {
  app.get("/api/oauth/callback", async (req: Request, res: Response) => {
    const code = getQueryParam(req, "code");
    const state = getQueryParam(req, "state");

    if (!code || !state) {
      res.status(400).json({ error: "code and state are required" });
      return;
    }

    try {
      const tokenResponse = await sdk.exchangeCodeForToken(code, state);
      const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);

      if (!userInfo.openId) {
        res.status(400).json({ error: "openId missing from user info" });
        return;
      }

      // Upsert the core users row with OAuth-provided identity data
      await db.upsertUser({
        openId: userInfo.openId,
        name: userInfo.name || null,
        email: userInfo.email ?? null,
        loginMethod: userInfo.loginMethod ?? userInfo.platform ?? null,
        lastSignedIn: new Date(),
      });

      // Seed user_profiles on first login so the profile is never empty.
      // This creates the profile row with the OAuth name/email so the
      // Profile page always has real data from day one.
      await db.seedProfileOnFirstLogin(userInfo.openId, {
        displayName: userInfo.name || null,
      });

      const sessionToken = await sdk.createSessionToken(userInfo.openId, {
        name: userInfo.name || "",
        expiresInMs: ONE_YEAR_MS,
      });

      const { returnPath } = parseState(state);
      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });

      // Redirect to returnPath if provided, otherwise to onboarding-setup for new users
      const redirectTo = returnPath && returnPath !== "/" ? returnPath : "/";
      res.redirect(302, redirectTo);
    } catch (error) {
      console.error("[OAuth] Callback failed", error);
      res.status(500).json({ error: "OAuth callback failed" });
    }
  });
}
