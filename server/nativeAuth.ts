/**
 * Native Email/Password Authentication Routes
 *
 * Replaces Manus OAuth for users who sign up with email + password.
 * All routes live under /api/auth/* and use the same JWT session cookie
 * as the existing social auth flow so the rest of the app is unaffected.
 *
 * POST /api/auth/register  — create account, set session cookie
 * POST /api/auth/login     — verify password, set session cookie
 * POST /api/auth/logout    — clear session cookie
 * GET  /api/auth/me        — return current user from JWT
 */
import type { Express, Request, Response } from "express";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import {
  getUserByEmail,
  getUserByOpenId,
  upsertUser,
  seedProfileOnFirstLogin,
  setPasswordHash,
} from "./db";
import { sdk } from "./_core/sdk";
import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

const BCRYPT_ROUNDS = 12;

function setSessionCookie(res: Response, token: string) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: ONE_YEAR_MS,
    path: "/",
  });
}

function clearSessionCookie(res: Response) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}

export function registerNativeAuthRoutes(app: Express) {
  // ── POST /api/auth/register ──────────────────────────────────────────────
  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      const { email, password, name, phone, birthday, incomeRange } = req.body as {
        email?: string;
        password?: string;
        name?: string;
        phone?: string;
        birthday?: string;
        incomeRange?: string;
      };

      if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required." });
      }

      const emailLower = email.trim().toLowerCase();

      if (password.length < 8) {
        return res.status(400).json({ error: "Password must be at least 8 characters." });
      }

      // Check for existing account
      const existing = await getUserByEmail(emailLower);
      if (existing) {
        return res.status(409).json({ error: "An account with this email already exists." });
      }

      // Hash password
      const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);

      // Create a stable openId for native users (email-based)
      const openId = `native:${randomUUID()}`;

      // Upsert user row
      await upsertUser({
        openId,
        name: name?.trim() || null,
        email: emailLower,
        loginMethod: "email",
        lastSignedIn: new Date(),
      });

      // Store password hash
      await setPasswordHash(openId, hash);

      // Seed profile (with optional extra fields)
      await seedProfileOnFirstLogin(openId, { displayName: name?.trim() || null });

      // Persist extra profile fields if provided
      if (phone || birthday || incomeRange) {
        const { getDb } = await import("./db");
        const { userProfiles, users } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (db) {
          const userRow = await getUserByEmail(emailLower);
          if (userRow) {
            const updateFields: Record<string, unknown> = {};
            if (phone) updateFields.phone = phone.trim();
            if (birthday) updateFields.birthday = birthday.trim();
            if (incomeRange) updateFields.incomeRange = incomeRange;
            if (Object.keys(updateFields).length > 0) {
              await db
                .update(userProfiles)
                .set(updateFields as any)
                .where(eq(userProfiles.userId, userRow.id));
            }
          }
        }
      }

      // Sign session
      const token = await sdk.createSessionToken(openId, { name: name?.trim() || "" });
      setSessionCookie(res, token);

      return res.status(201).json({ ok: true, redirect: "/onboarding-setup" });
    } catch (err) {
      console.error("[NativeAuth] Register error:", err);
      return res.status(500).json({ error: "Registration failed. Please try again." });
    }
  });

  // ── POST /api/auth/login ─────────────────────────────────────────────────
  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body as {
        email?: string;
        password?: string;
      };

      if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required." });
      }

      const emailLower = email.trim().toLowerCase();
      const user = await getUserByEmail(emailLower);

      if (!user) {
        // Generic message to prevent user enumeration
        return res.status(401).json({ error: "Invalid email or password." });
      }

      // Users who signed up via Google/Apple have no passwordHash
      if (!user.passwordHash) {
        return res.status(401).json({
          error: "This account uses social sign-in. Please use Google or Apple to log in.",
        });
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ error: "Invalid email or password." });
      }

      // Update last signed in
      await upsertUser({ openId: user.openId, lastSignedIn: new Date() });

      // Sign session
      const token = await sdk.createSessionToken(user.openId, { name: user.name || "" });
      setSessionCookie(res, token);

      return res.json({ ok: true, redirect: "/dashboard" });
    } catch (err) {
      console.error("[NativeAuth] Login error:", err);
      return res.status(500).json({ error: "Login failed. Please try again." });
    }
  });

  // ── POST /api/auth/logout ────────────────────────────────────────────────
  app.post("/api/auth/logout", (_req: Request, res: Response) => {
    clearSessionCookie(res);
    return res.json({ ok: true });
  });

  // ── GET /api/auth/me ─────────────────────────────────────────────────────
  app.get("/api/auth/me", async (req: Request, res: Response) => {
    try {
      const user = await sdk.authenticateRequest(req);
      return res.json({
        id: user.id,
        openId: user.openId,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
        loginMethod: user.loginMethod,
      });
    } catch {
      return res.status(401).json({ error: "Not authenticated." });
    }
  });
}
