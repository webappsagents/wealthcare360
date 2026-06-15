import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { registerPlaidWebhook } from "../plaid";
import { registerSocialAuthRoutes } from "../socialAuth";
import { registerFitbitWebhook } from "../fitbit";
import { registerHeartbeatRoutes } from "../heartbeat";
import { registerCsvImportRoute } from "../csvImport";
import { registerNativeAuthRoutes } from "../nativeAuth";
import { startScheduler } from "../scheduler";
import { applySecurityMiddleware, trpcLimiter, authLimiter } from "./security";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);

  // Trust the first proxy (required for accurate IP detection behind Manus reverse proxy)
  app.set("trust proxy", 1);

  // ── Security middleware (Helmet, CORS, Rate Limiting, Morgan) ──────────────
  applySecurityMiddleware(app);

  // Configure body parser with size limits
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ limit: "10mb", extended: true }));

  // OAuth callback under /api/oauth/callback (auth rate limiter applied)
  app.use("/api/oauth", authLimiter);
  registerOAuthRoutes(app);
  // Google and Apple social auth routes
  registerSocialAuthRoutes(app);
  // Plaid webhook (raw body needed before JSON parser for signature verification)
  registerPlaidWebhook(app);
  // Fitbit webhook (subscriber verification + push notifications)
  registerFitbitWebhook(app);
  // Heartbeat routes for scheduled jobs (device sync, etc.)
  registerHeartbeatRoutes(app);
  // CSV transaction import endpoint
  registerCsvImportRoute(app);
  // Native email/password auth (register, login, logout, me)
  registerNativeAuthRoutes(app);
  // Start in-process cron scheduler (daily device sync at 06:00 UTC)
  startScheduler();
  // ── Android App Links verification ─────────────────────────────────────────
  // Serves the Digital Asset Links JSON file required by Android to verify
  // that wealthcare360.live is associated with com.wealthcare360.app.
  // Replace SHA256_CERT_FINGERPRINT with your actual release keystore fingerprint:
  //   keytool -list -v -keystore release.keystore -alias wealthcare360
  app.get("/.well-known/assetlinks.json", (_req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.json([
      {
        relation: ["delegate_permission/common.handle_all_urls"],
        target: {
          namespace: "android_app",
          package_name: "com.wealthcare360.app",
          // Replace with your actual SHA-256 certificate fingerprint.
          // Get it by running:
          //   keytool -list -v -keystore release.keystore -alias wealthcare360
          // For Google Play App Signing, use the fingerprint from:
          //   Play Console → Setup → App Integrity → App signing key certificate
          sha256_cert_fingerprints: [
            process.env.ANDROID_SHA256_FINGERPRINT ??
              "00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00",
          ],
        },
      },
    ]);
  });

  // ── Apple App Site Association (Universal Links for iOS) ──────────────────
  // Serves the AASA file required by iOS to verify Universal Links.
  // Add your Team ID and Bundle ID to enable.
  app.get("/.well-known/apple-app-site-association", (_req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.json({
      applinks: {
        apps: [],
        details: [
          {
            // Replace TEAMID with your Apple Developer Team ID (10 chars)
            // Replace BUNDLEID with com.wealthcare360.app
            appID: `${process.env.APPLE_TEAM_ID ?? "TEAMID"}.com.wealthcare360.app`,
            paths: ["/oauth/*", "/dashboard*", "/profile*"],
          },
        ],
      },
      webcredentials: {
        apps: [
          `${process.env.APPLE_TEAM_ID ?? "TEAMID"}.com.wealthcare360.app`,
        ],
      },
    });
  });

  // tRPC API (with per-IP rate limiter)
  app.use(
    "/api/trpc",
    trpcLimiter,
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
