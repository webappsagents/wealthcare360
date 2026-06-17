import { Router } from "express";
import bcrypt from "bcryptjs";
import { COOKIE_NAME, SESSION_MS } from "@workspace/shared";
import { createSessionToken } from "@workspace/trpc-router";
import * as db from "../lib/dbHelpers.js";
import { nanoid } from "nanoid";
import { logger } from "../lib/logger.js";

const router = Router();

// ─── Native email/password auth ───────────────────────────────────────────────
router.post("/register", async (req, res) => {
  try {
    const { email, password, name } = req.body as {
      email?: string;
      password?: string;
      name?: string;
    };

    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required" });
      return;
    }

    const existing = await db.getUserByEmail(email);
    if (existing) {
      res.status(409).json({ error: "Email already registered" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const openId = `native_${nanoid(16)}`;

    await db.upsertUser({
      openId,
      email,
      name: name ?? email.split("@")[0],
      loginMethod: "native",
      passwordHash,
    });

    await db.seedProfileOnFirstLogin(openId, {
      displayName: name ?? email.split("@")[0],
    });

    const token = await createSessionToken(openId, {
      expiresInMs: SESSION_MS,
      name: name ?? "",
    });

    res.cookie(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: SESSION_MS,
    });

    res.json({ success: true });
  } catch (err) {
    logger.error({ err }, "Register error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body as {
      email?: string;
      password?: string;
    };

    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required" });
      return;
    }

    const user = await db.getUserByEmail(email);
    if (!user || !user.passwordHash) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    await db.upsertUser({ openId: user.openId, lastSignedIn: new Date() });

    const token = await createSessionToken(user.openId, {
      expiresInMs: SESSION_MS,
      name: user.name ?? "",
    });

    res.cookie(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: SESSION_MS,
    });

    res.json({ success: true });
  } catch (err) {
    logger.error({ err }, "Login error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/logout", (_req, res) => {
  res.clearCookie(COOKIE_NAME);
  res.json({ success: true });
});

// ─── Google Social Login ───────────────────────────────────────────────────────
router.post("/social/google", async (req, res) => {
  try {
    const { idToken } = req.body as { idToken?: string };
    if (!idToken) {
      res.status(400).json({ error: "idToken is required" });
      return;
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      res.status(503).json({ error: "Google Sign-In not configured" });
      return;
    }

    const { OAuth2Client } = await import("google-auth-library");
    const client = new OAuth2Client(clientId);
    const ticket = await client.verifyIdToken({ idToken, audience: clientId });
    const payload = ticket.getPayload();

    if (!payload?.sub) {
      res.status(401).json({ error: "Invalid Google token" });
      return;
    }

    const openId = `google_${payload.sub}`;
    await db.upsertUser({
      openId,
      email: payload.email,
      name: payload.name ?? payload.email,
      loginMethod: "google",
      lastSignedIn: new Date(),
    });
    await db.seedProfileOnFirstLogin(openId, {
      displayName: payload.name ?? null,
    });

    const token = await createSessionToken(openId, {
      expiresInMs: SESSION_MS,
      name: payload.name ?? "",
    });

    res.cookie(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: SESSION_MS,
    });

    res.json({ success: true });
  } catch (err) {
    logger.error({ err }, "Google auth error");
    res.status(401).json({ error: "Google authentication failed" });
  }
});

// ─── Apple Sign-In ─────────────────────────────────────────────────────────────
router.post("/social/apple", async (req, res) => {
  try {
    const { identityToken, firstName, lastName } = req.body as {
      identityToken?: string;
      firstName?: string;
      lastName?: string;
    };

    if (!identityToken) {
      res.status(400).json({ error: "identityToken is required" });
      return;
    }

    if (!process.env.APPLE_CLIENT_ID) {
      res.status(503).json({ error: "Apple Sign-In not configured" });
      return;
    }

    const appleSignin = await import("apple-signin-auth");
    const payload = await appleSignin.default.verifyIdToken(identityToken, {
      audience: process.env.APPLE_CLIENT_ID,
      ignoreExpiration: false,
    });

    const openId = `apple_${payload.sub}`;
    const name = [firstName, lastName].filter(Boolean).join(" ") || payload.email || "Apple User";

    await db.upsertUser({
      openId,
      email: payload.email,
      name,
      loginMethod: "apple",
      lastSignedIn: new Date(),
    });
    await db.seedProfileOnFirstLogin(openId, { displayName: name });

    const token = await createSessionToken(openId, {
      expiresInMs: SESSION_MS,
      name,
    });

    res.cookie(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: SESSION_MS,
    });

    res.json({ success: true });
  } catch (err) {
    logger.error({ err }, "Apple auth error");
    res.status(401).json({ error: "Apple authentication failed" });
  }
});

// ─── Session check ─────────────────────────────────────────────────────────────
router.get("/me", async (req, res) => {
  try {
    const { verifySession } = await import("@workspace/trpc-router");
    const cookieValue = (req.cookies as Record<string, string>)[COOKIE_NAME];
    const session = await verifySession(cookieValue);
    if (!session) {
      res.status(401).json({ error: "Not authenticated" });
      return;
    }
    const user = await db.getUserByOpenId(session.openId);
    if (!user) {
      res.status(401).json({ error: "User not found" });
      return;
    }
    res.json({
      id: user.id,
      openId: user.openId,
      name: user.name,
      email: user.email,
      role: user.role,
      avatarUrl: user.avatarUrl,
    });
  } catch (err) {
    logger.error({ err }, "Session check error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
