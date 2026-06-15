import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, userProfiles, users } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

/**
 * Seed user_profiles on first OAuth login.
 * Uses INSERT IGNORE so it only runs once — subsequent logins are no-ops.
 * This ensures the profile page always has real data (name from OAuth)
 * from the very first session, never showing empty defaults.
 */
export async function seedProfileOnFirstLogin(
  openId: string,
  seed: { displayName?: string | null }
): Promise<void> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot seed profile: database not available");
    return;
  }

  try {
    // Get the internal user id from openId
    const userRows = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.openId, openId))
      .limit(1);

    if (!userRows.length) {
      console.warn("[Database] seedProfileOnFirstLogin: user not found for openId", openId);
      return;
    }

    const userId = userRows[0].id;

    // INSERT IGNORE — only inserts if no row exists yet (idempotent)
    await db.execute(
      sql`INSERT IGNORE INTO user_profiles (userId, displayName, createdAt, updatedAt)
          VALUES (${userId}, ${seed.displayName ?? null}, NOW(), NOW())`
    );
  } catch (error) {
    // Non-fatal: profile will be auto-created by getProfile procedure if this fails
    console.error("[Database] Failed to seed profile on first login:", error);
  }
}

export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function setPasswordHash(openId: string, hash: string): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(users).set({ passwordHash: hash } as any).where(eq(users.openId, openId));
}

// TODO: add feature queries here as your schema grows.
