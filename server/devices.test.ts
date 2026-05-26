/**
 * WealthCare 360 — Devices Router Tests
 * Validates that device procedures enforce authentication and admin guards.
 */

import { describe, it, expect } from "vitest";
import { appRouter } from "./routers";

type Role = "user" | "admin";

function makeCtx(role: Role = "user", id = 1) {
  return {
    user: {
      id,
      openId: `open-id-${id}`,
      name: "Test User",
      email: "test@example.com",
      role,
      avatarUrl: null,
      loginMethod: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: {} as Request,
    res: { clearCookie: () => {} } as unknown as Response,
  };
}

const anonCtx = {
  user: null,
  req: {} as Request,
  res: { clearCookie: () => {} } as unknown as Response,
};

describe("devices router — auth guards", () => {
  it("getConnections rejects unauthenticated callers", async () => {
    const caller = appRouter.createCaller(anonCtx as Parameters<typeof appRouter.createCaller>[0]);
    await expect(caller.devices.getConnections()).rejects.toThrow();
  });

  it("getAuthUrl rejects unauthenticated callers", async () => {
    const caller = appRouter.createCaller(anonCtx as Parameters<typeof appRouter.createCaller>[0]);
    await expect(
      caller.devices.getAuthUrl({ provider: "fitbit", redirectUri: "https://example.com/callback" })
    ).rejects.toThrow();
  });

  it("disconnect rejects unauthenticated callers", async () => {
    const caller = appRouter.createCaller(anonCtx as Parameters<typeof appRouter.createCaller>[0]);
    await expect(caller.devices.disconnect({ provider: "fitbit" })).rejects.toThrow();
  });

  it("syncData rejects unauthenticated callers", async () => {
    const caller = appRouter.createCaller(anonCtx as Parameters<typeof appRouter.createCaller>[0]);
    await expect(caller.devices.syncData({ provider: "oura" })).rejects.toThrow();
  });

  it("getAuthUrl rejects when Fitbit credentials are missing (env not set)", async () => {
    const caller = appRouter.createCaller(makeCtx("user") as Parameters<typeof appRouter.createCaller>[0]);
    await expect(
      caller.devices.getAuthUrl({ provider: "fitbit", redirectUri: "https://example.com/callback" })
    ).rejects.toThrow("Fitbit client ID is not configured");
  });

  it("getAuthUrl rejects when Oura credentials are missing (env not set)", async () => {
    const caller = appRouter.createCaller(makeCtx("user") as Parameters<typeof appRouter.createCaller>[0]);
    await expect(
      caller.devices.getAuthUrl({ provider: "oura", redirectUri: "https://example.com/callback" })
    ).rejects.toThrow("Oura client ID is not configured");
  });
});

describe("devices router — admin guards", () => {
  it("adminGetStats rejects non-admin users", async () => {
    const caller = appRouter.createCaller(makeCtx("user") as Parameters<typeof appRouter.createCaller>[0]);
    await expect(caller.devices.adminGetStats()).rejects.toThrow("Admin access required");
  });

  it("adminGetAllConnections rejects non-admin users", async () => {
    const caller = appRouter.createCaller(makeCtx("user") as Parameters<typeof appRouter.createCaller>[0]);
    await expect(caller.devices.adminGetAllConnections()).rejects.toThrow("Admin access required");
  });

  it("adminGetUserDeviceData rejects non-admin users", async () => {
    const caller = appRouter.createCaller(makeCtx("user") as Parameters<typeof appRouter.createCaller>[0]);
    await expect(
      caller.devices.adminGetUserDeviceData({ userId: 1, days: 7 })
    ).rejects.toThrow("Admin access required");
  });
});
