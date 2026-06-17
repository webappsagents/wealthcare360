import { eq, sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { users, userProfiles, type InsertUser, type User } from "@workspace/db";

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("openId required");

  const values: InsertUser = {
    openId: user.openId,
    updatedAt: new Date(),
  };

  if (user.name !== undefined) values.name = user.name;
  if (user.email !== undefined) values.email = user.email;
  if (user.loginMethod !== undefined) values.loginMethod = user.loginMethod;
  if (user.passwordHash !== undefined) values.passwordHash = user.passwordHash;
  if (user.lastSignedIn !== undefined) values.lastSignedIn = user.lastSignedIn;
  if (user.role !== undefined) values.role = user.role;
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
        passwordHash: values.passwordHash,
        lastSignedIn: values.lastSignedIn ?? new Date(),
        role: values.role,
        updatedAt: new Date(),
      },
    });
}

export async function getUserByOpenId(openId: string): Promise<User | undefined> {
  const [user] = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return user;
}

export async function getUserByEmail(email: string): Promise<User | undefined> {
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return user;
}

export async function seedProfileOnFirstLogin(
  openId: string,
  seed: { displayName?: string | null }
): Promise<void> {
  const [row] = await db.select({ id: users.id }).from(users).where(eq(users.openId, openId)).limit(1);
  if (!row) return;

  await db.execute(
    sql`INSERT INTO user_profiles ("userId", "displayName", "createdAt", "updatedAt")
        VALUES (${row.id}, ${seed.displayName ?? null}, NOW(), NOW())
        ON CONFLICT ("userId") DO NOTHING`
  );
}
