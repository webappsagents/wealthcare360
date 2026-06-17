import { eq, sql } from "drizzle-orm";
import { db } from "@workspace/db";
import {
  users,
  userProfiles,
  type InsertUser,
  type User,
} from "@workspace/db";
import { ENV } from "./env.js";

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");

  const values: InsertUser = {
    openId: user.openId,
    updatedAt: new Date(),
  };

  if (user.name !== undefined) values.name = user.name;
  if (user.email !== undefined) values.email = user.email;
  if (user.loginMethod !== undefined) values.loginMethod = user.loginMethod;
  if (user.lastSignedIn !== undefined) values.lastSignedIn = user.lastSignedIn;
  if (user.role !== undefined) {
    values.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
  }

  if (!values.lastSignedIn) values.lastSignedIn = new Date();

  await db
    .insert(users)
    .values(values)
    .onConflictDoUpdate({
      target: users.openId,
      set: {
        name: values.name,
        email: values.email,
        loginMethod: values.loginMethod,
        lastSignedIn: values.lastSignedIn ?? new Date(),
        role: values.role,
        updatedAt: new Date(),
      },
    });
}

export async function getUserByOpenId(openId: string): Promise<User | undefined> {
  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);
  return result[0];
}

export async function getUserByEmail(email: string): Promise<User | undefined> {
  const result = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  return result[0];
}

export async function setPasswordHash(openId: string, hash: string): Promise<void> {
  await db
    .update(users)
    .set({ passwordHash: hash, updatedAt: new Date() })
    .where(eq(users.openId, openId));
}

export async function seedProfileOnFirstLogin(
  openId: string,
  seed: { displayName?: string | null }
): Promise<void> {
  const userRows = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);

  if (!userRows.length) return;
  const userId = userRows[0].id;

  await db.execute(
    sql`INSERT INTO user_profiles ("userId", "displayName", "createdAt", "updatedAt")
        VALUES (${userId}, ${seed.displayName ?? null}, NOW(), NOW())
        ON CONFLICT ("userId") DO NOTHING`
  );
}
