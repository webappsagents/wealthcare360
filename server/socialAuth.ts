/**
 * Social Authentication Routes
 * Handles Google OAuth 2.0 and Apple Sign In flows.
 *
 * Google: Standard OAuth 2.0 authorization code flow via google-auth-library.
 * Apple: Sign In with Apple using apple-signin-auth (JWT-based).
 *
 * Both flows:
 *  1. Redirect user to provider's auth page
 *  2. Receive callback with authorization code
 *  3. Exchange code for user info (name, email, sub/openId)
 *  4. Upsert user row in DB
 *  5. Seed user_profiles on first login
 *  6. Set JWT session cookie
 *  7. Redirect to /onboarding-setup (new user) or /dashboard (returning user)
 */
import type { Express, Request, Response } from "express";
import { OAuth2Client } from "google-auth-library";
import appleSignin from "apple-signin-auth";
import { upsertUser, getUserByOpenId, seedProfileOnFirstLogin } from "./db";
import { sdk } from "./_core/sdk";
import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

// ── Helpers ────────────────────────────────────────────────────────────────

function getGoogleClient() {
  return new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    `${process.env.APP_BASE_URL ?? "https://wealthcare360.live"}/api/auth/google/callback`
  );
}

function isConfigured(provider: "google" | "apple"): boolean {
  if (provider === "google") {
    return !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  }
  return !!(
    process.env.APPLE_CLIENT_ID &&
    process.env.APPLE_TEAM_ID &&
    process.env.APPLE_KEY_ID &&
    process.env.APPLE_PRIVATE_KEY
  );
}

function setSessionCookie(res: Response, token: string) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: ONE_YEAR_MS,
    path: "/",
  });
}

async function finishSocialLogin(
  res: Response,
  params: {
    openId: string;
    name: string | null;
    email: string | null;
    loginMethod: string;
    returnTo?: string;
  }
) {
  const { openId, name, email, loginMethod, returnTo } = params;

  // Upsert user row
  await upsertUser({
    openId,
    name: name ?? null,
    email: email ?? null,
    loginMethod,
    lastSignedIn: new Date(),
  });

  // Seed profile on first login (INSERT IGNORE — idempotent)
  await seedProfileOnFirstLogin(openId, { displayName: name });

  // Check if this is a returning user (has a profile row already)
  const existingUser = await getUserByOpenId(openId);
  const isNewUser = !existingUser || !existingUser.lastSignedIn;

  // Sign JWT session cookie
  const token = await sdk.createSessionToken(openId, { name: name ?? "" });
  setSessionCookie(res, token);

  // Redirect
  const destination = returnTo ?? (isNewUser ? "/onboarding-setup" : "/dashboard");
  res.redirect(destination);
}

// ── Google OAuth ───────────────────────────────────────────────────────────

function registerGoogleRoutes(app: Express) {
  // Step 1: Redirect to Google
  app.get("/api/auth/google", (req: Request, res: Response) => {
    if (!isConfigured("google")) {
      return res.status(503).json({
        error: "Google Sign In is not configured. Please contact support.",
      });
    }

    const client = getGoogleClient();
    const returnTo = (req.query.returnTo as string) ?? "/dashboard";

    const url = client.generateAuthUrl({
      access_type: "offline",
      scope: ["profile", "email"],
      state: Buffer.from(JSON.stringify({ returnTo })).toString("base64"),
      prompt: "select_account",
    });

    res.redirect(url);
  });

  // Step 2: Handle Google callback
  app.get("/api/auth/google/callback", async (req: Request, res: Response) => {
    const { code, state, error } = req.query as Record<string, string>;

    if (error || !code) {
      console.error("[Google Auth] Callback error:", error);
      return res.redirect("/signin?error=google_cancelled");
    }

    let returnTo = "/dashboard";
    try {
      const decoded = JSON.parse(Buffer.from(state ?? "", "base64").toString());
      returnTo = decoded.returnTo ?? "/dashboard";
    } catch {
      // ignore malformed state
    }

    try {
      const client = getGoogleClient();
      const { tokens } = await client.getToken(code);
      client.setCredentials(tokens);

      // Decode id_token to get user info (no extra API call needed)
      const ticket = await client.verifyIdToken({
        idToken: tokens.id_token!,
        audience: process.env.GOOGLE_CLIENT_ID,
      });

      const payload = ticket.getPayload();
      if (!payload?.sub) {
        throw new Error("Google token payload missing sub");
      }

      await finishSocialLogin(res, {
        openId: `google:${payload.sub}`,
        name: payload.name ?? null,
        email: payload.email ?? null,
        loginMethod: "google",
        returnTo,
      });
    } catch (err) {
      console.error("[Google Auth] Token exchange failed:", err);
      res.redirect("/signin?error=google_failed");
    }
  });
}

// ── Apple Sign In ──────────────────────────────────────────────────────────

function registerAppleRoutes(app: Express) {
  const baseUrl = process.env.APP_BASE_URL ?? "https://wealthcare360.live";

  // Step 1: Redirect to Apple
  app.get("/api/auth/apple", (req: Request, res: Response) => {
    if (!isConfigured("apple")) {
      return res.status(503).json({
        error: "Apple Sign In is not configured. Please contact support.",
      });
    }

    const returnTo = (req.query.returnTo as string) ?? "/dashboard";
    const state = Buffer.from(JSON.stringify({ returnTo })).toString("base64");

    const appleAuthUrl = appleSignin.getAuthorizationUrl({
      clientID: process.env.APPLE_CLIENT_ID!,
      redirectUri: `${baseUrl}/api/auth/apple/callback`,
      state,
      scope: "name email",
      responseMode: "form_post",
    });

    res.redirect(appleAuthUrl);
  });

  // Step 2: Handle Apple callback (Apple uses POST form_post)
  app.post("/api/auth/apple/callback", async (req: Request, res: Response) => {
    const { code, state, error, user: userJson } = req.body as Record<string, string>;

    if (error || !code) {
      console.error("[Apple Auth] Callback error:", error);
      return res.redirect("/signin?error=apple_cancelled");
    }

    let returnTo = "/dashboard";
    try {
      const decoded = JSON.parse(Buffer.from(state ?? "", "base64").toString());
      returnTo = decoded.returnTo ?? "/dashboard";
    } catch {
      // ignore
    }

    // Apple only sends name on the FIRST sign-in — capture it from form body
    let firstName: string | null = null;
    let lastName: string | null = null;
    if (userJson) {
      try {
        const parsed = JSON.parse(userJson);
        firstName = parsed?.name?.firstName ?? null;
        lastName = parsed?.name?.lastName ?? null;
      } catch {
        // ignore
      }
    }

    try {
      const clientSecret = appleSignin.getClientSecret({
        clientID: process.env.APPLE_CLIENT_ID!,
        teamID: process.env.APPLE_TEAM_ID!,
        privateKey: (process.env.APPLE_PRIVATE_KEY ?? "").replace(/\\n/g, "\n"),
        keyIdentifier: process.env.APPLE_KEY_ID!,
        expAfter: 15777000, // 6 months
      });

      const tokenResponse = await appleSignin.getAuthorizationToken(code, {
        clientID: process.env.APPLE_CLIENT_ID!,
        redirectUri: `${baseUrl}/api/auth/apple/callback`,
        clientSecret,
      });

      if (!tokenResponse.id_token) {
        throw new Error("Apple token response missing id_token");
      }

      const idTokenClaims = await appleSignin.verifyIdToken(
        tokenResponse.id_token,
        {
          audience: process.env.APPLE_CLIENT_ID!,
          ignoreExpiration: false,
        }
      );

      const sub = idTokenClaims.sub;
      const email = (idTokenClaims as any).email ?? null;
      const fullName =
        firstName && lastName
          ? `${firstName} ${lastName}`
          : firstName ?? lastName ?? null;

      await finishSocialLogin(res, {
        openId: `apple:${sub}`,
        name: fullName,
        email,
        loginMethod: "apple",
        returnTo,
      });
    } catch (err) {
      console.error("[Apple Auth] Token exchange failed:", err);
      res.redirect("/signin?error=apple_failed");
    }
  });
}

// ── Register all social auth routes ───────────────────────────────────────

export function registerSocialAuthRoutes(app: Express) {
  registerGoogleRoutes(app);
  registerAppleRoutes(app);
}
