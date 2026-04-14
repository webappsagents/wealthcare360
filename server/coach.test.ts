import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// ─── Mock DB ─────────────────────────────────────────────────────────────────
vi.mock("./db", () => ({
  getDb: vi.fn().mockResolvedValue(null),
  upsertUser: vi.fn(),
  getUserByOpenId: vi.fn(),
}));

// ─── Context factories ────────────────────────────────────────────────────────
function makeCtx(role: "user" | "coach" | "admin" = "user"): TrpcContext {
  return {
    user: {
      id: role === "coach" ? 10 : role === "admin" ? 1 : 99,
      openId: `${role}-openid`,
      email: `${role}@example.com`,
      name: `Test ${role}`,
      loginMethod: "manus",
      role,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

// ─── Coach access guard ───────────────────────────────────────────────────────
describe("coach router — access guard", () => {
  it("throws FORBIDDEN for regular users on getClients", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(caller.coach.getClients()).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it("throws FORBIDDEN for regular users on getSessions", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(caller.coach.getSessions()).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it("throws FORBIDDEN for regular users on generateInviteLink", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(caller.coach.generateInviteLink({})).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });
});

// ─── promoteToCoach — admin guard ────────────────────────────────────────────
describe("coach router — promoteToCoach", () => {
  it("throws FORBIDDEN when called by a non-admin", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(caller.coach.promoteToCoach({ userId: 5 })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });
});

// ─── Auth — logout still works ───────────────────────────────────────────────
describe("auth.logout", () => {
  it("returns success and clears cookie", async () => {
    const clearedCookies: string[] = [];
    const ctx: TrpcContext = {
      ...makeCtx("user"),
      res: {
        clearCookie: (name: string) => clearedCookies.push(name),
      } as unknown as TrpcContext["res"],
    };
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.logout();
    expect(result).toEqual({ success: true });
    expect(clearedCookies).toHaveLength(1);
  });
});

// ─── Input validation ─────────────────────────────────────────────────────────
describe("coach router — input validation", () => {
  it("rejects addGoal with empty title", async () => {
    const caller = appRouter.createCaller(makeCtx("coach"));
    await expect(
      caller.coach.addGoal({
        clientId: 1,
        dimension: "physical",
        title: "",
      })
    ).rejects.toBeDefined();
  });

  it("rejects scheduleSession with missing required fields", async () => {
    const caller = appRouter.createCaller(makeCtx("coach"));
    await expect(
      caller.coach.scheduleSession({
        clientId: 0,
        scheduledAt: "",
        durationMinutes: 60,
        sessionType: "video",
      })
    ).rejects.toBeDefined();
  });

  it("rejects sendMessage with empty content", async () => {
    const caller = appRouter.createCaller(makeCtx("coach"));
    await expect(
      caller.coach.sendMessage({ receiverId: 1, content: "" })
    ).rejects.toBeDefined();
  });
});
