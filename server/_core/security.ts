/**
 * server/_core/security.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Centralised security middleware stack for WealthCare 360.
 *
 * Layers applied (in order):
 *   1. Morgan structured request logging (PII-scrubbed)
 *   2. Helmet — HTTP security headers + strict CSP
 *   3. CORS  — allowlist includes Capacitor native origins
 *   4. Rate limiting — tiered (global / auth / API)
 *   5. Request size guard (belt-and-suspenders over express.json limit)
 *
 * Capacitor origins supported:
 *   capacitor://localhost          (iOS WKWebView)
 *   http://localhost               (Android WebView / dev)
 *   https://localhost              (Android WebView HTTPS)
 *   ionic://localhost              (Ionic Capacitor variant)
 *   https://*.manus.space          (hosted preview)
 *   https://wealthcare360.live     (production)
 *   https://www.wealthcare360.live (production www)
 */

import type { Application, Request, Response, NextFunction } from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import morgan from "morgan";

// ─── Allowed origins ──────────────────────────────────────────────────────────

const CAPACITOR_ORIGINS = [
  // Capacitor native WebView origins
  "capacitor://localhost",
  "ionic://localhost",
  "http://localhost",
  "https://localhost",
  // Local dev ports
  "http://localhost:3000",
  "http://localhost:5173",
  "http://localhost:4173",
  "http://127.0.0.1:3000",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:4173",
  // Hosted preview (manus.space subdomain wildcard handled below)
  "https://wealthcare360.live",
  "https://www.wealthcare360.live",
];

function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return true; // same-origin or non-browser (curl, server-to-server)
  if (CAPACITOR_ORIGINS.includes(origin)) return true;
  // Allow any *.manus.space subdomain (Manus hosted preview URLs)
  if (/^https:\/\/[a-z0-9-]+\.manus\.space$/.test(origin)) return true;
  // Allow any *.manus.computer subdomain (dev sandbox URLs, including port-encoded subdomains)
  // e.g. https://3000-ixk1eqc9aofzjf5alru49-2fff495c.us2.manus.computer
  if (/^https:\/\/[a-z0-9-]+(\.us[0-9]+)?\.manus\.computer$/.test(origin)) return true;
  // Allow wealthcare360.live with or without www
  if (origin === "https://wealthcare360.live" || origin === "https://www.wealthcare360.live") return true;
  return false;
}

// ─── Morgan logger (PII-scrubbed) ────────────────────────────────────────────

const PII_PATHS = /\/(password|token|secret|key|auth|oauth|callback)/i;

function createLogger() {
  // Custom token: scrub Authorization header value
  morgan.token("safe-auth", (req: Request) => {
    const auth = req.headers["authorization"];
    if (!auth) return "-";
    return auth.startsWith("Bearer ") ? "Bearer [REDACTED]" : "[REDACTED]";
  });

  return morgan((tokens, req: Request, res: Response) => {
    const url = tokens.url(req, res) ?? "";
    // Skip logging full URL for sensitive paths — only log method + status
    const safeUrl = PII_PATHS.test(url) ? url.replace(/=[^&?]*/g, "=[REDACTED]") : url;
    return [
      tokens.method(req, res),
      safeUrl,
      tokens.status(req, res),
      tokens["response-time"](req, res), "ms",
      "-", tokens["remote-addr"](req, res),
    ].join(" ");
  });
}

// ─── Helmet (HTTP security headers + CSP) ────────────────────────────────────

function createHelmet() {
  const isProd = process.env.NODE_ENV === "production";

  return helmet({
    // Strict Transport Security — only in production (HTTPS)
    hsts: isProd
      ? { maxAge: 31_536_000, includeSubDomains: true, preload: true }
      : false,

    // Prevent MIME-type sniffing
    noSniff: true,

    // Block iframe embedding (clickjacking)
    frameguard: { action: "deny" },

    // Disable X-Powered-By
    hidePoweredBy: true,

    // XSS filter (legacy browsers)
    xssFilter: true,

    // Referrer policy — don't leak URL to third parties
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },

    // Permissions policy — disable unneeded browser features
    permittedCrossDomainPolicies: { permittedPolicies: "none" },

    // Content Security Policy
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          // Vite HMR in dev
          ...(isProd ? [] : ["'unsafe-inline'", "'unsafe-eval'"]),
        ],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: [
          "'self'",
          "data:",
          "blob:",
          // CDN for uploaded assets
          "https://*.cloudfront.net",
          "https://*.amazonaws.com",
          // Plaid hosted images
          "https://plaid.com",
          "https://*.plaid.com",
        ],
        connectSrc: [
          "'self'",
          // tRPC API
          "https://*.manus.space",
          "https://*.manus.computer",
          "https://wealthcare360.live",
          "https://www.wealthcare360.live",
          // Plaid
          "https://sandbox.plaid.com",
          "https://development.plaid.com",
          "https://production.plaid.com",
          // Fitbit
          "https://api.fitbit.com",
          "https://www.fitbit.com",
          // Oura
          "https://api.ouraring.com",
          "https://cloud.ouraring.com",
          // WebSocket for Vite HMR in dev
          ...(isProd ? [] : ["ws://localhost:*", "wss://localhost:*"]),
        ],
        frameSrc: [
          // Plaid Link iframe
          "https://cdn.plaid.com",
          "https://*.plaid.com",
        ],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        upgradeInsecureRequests: isProd ? [] : null,
      } as Record<string, string[] | null>,
    },
  });
}

// ─── CORS ─────────────────────────────────────────────────────────────────────

function createCors() {
  return cors({
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS: origin '${origin}' not allowed`));
      }
    },
    credentials: true,                   // Allow cookies (session)
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
      "X-CSRF-Token",
      "X-Plaid-Verification",
    ],
    exposedHeaders: ["X-RateLimit-Limit", "X-RateLimit-Remaining", "X-RateLimit-Reset"],
    maxAge: 86_400,                       // Cache preflight for 24 h
  });
}

// ─── Rate limiters ────────────────────────────────────────────────────────────

/**
 * Global limiter: 500 requests per 15 minutes per IP.
 * Skips:
 *   - /api/trpc  → has its own dedicated limiter
 *   - Vite HMR / static asset paths (/@, /src, /node_modules, /__manus__)
 *     These are dev-only internal paths that fire dozens of requests on
 *     page load and must never be rate-limited.
 *   - /.well-known  → must be freely accessible for App Links verification
 */
const SKIP_RATE_LIMIT = /^(\/api\/trpc|\/@|\/@vite|\/@react-refresh|\/src\/|\/node_modules\/|\/__manus__|\/\.well-known)/;

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1_000,
  max: 500,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many requests. Please try again later." },
  skip: (req) => SKIP_RATE_LIMIT.test(req.path),
});

/** Auth limiter: 10 attempts per 15 minutes per IP (brute-force protection) */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1_000,
  max: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many authentication attempts. Please wait 15 minutes." },
});

/** tRPC API limiter: 200 requests per 15 minutes per IP */
export const trpcLimiter = rateLimit({
  windowMs: 15 * 60 * 1_000,
  max: 200,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "API rate limit exceeded. Please slow down." },
  // Use default IP-based key generator (handles IPv4 + IPv6 correctly)
});

// ─── Request size guard ───────────────────────────────────────────────────────

function requestSizeGuard(req: Request, res: Response, next: NextFunction) {
  const contentLength = parseInt(req.headers["content-length"] ?? "0", 10);
  const MAX_BYTES = 10 * 1024 * 1024; // 10 MB (file uploads go via S3 presigned URLs)
  if (contentLength > MAX_BYTES) {
    res.status(413).json({ error: "Request entity too large. Maximum size is 10 MB." });
    return;
  }
  next();
}

// ─── Security headers for Capacitor ──────────────────────────────────────────

/**
 * Additional headers required for Capacitor WebView compatibility.
 * Capacitor on iOS uses WKWebView which requires specific CORS and cache headers.
 */
function capacitorHeaders(req: Request, res: Response, next: NextFunction) {
  const origin = req.headers.origin ?? "";

  // For Capacitor native origins, set permissive cache control on API responses
  if (origin.startsWith("capacitor://") || origin.startsWith("ionic://")) {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Vary", "Origin");
  }

  // Security headers for all responses
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Download-Options", "noopen");
  res.setHeader("X-Permitted-Cross-Domain-Policies", "none");

  next();
}

// ─── Apply all middleware ─────────────────────────────────────────────────────

export function applySecurityMiddleware(app: Application) {
  // 1. Request logging (first so all requests are captured)
  app.use(createLogger());

  // 2. Security headers
  app.use(createHelmet());

  // 3. CORS (before routes so preflight OPTIONS is handled)
  app.use(createCors());
  app.options("*", createCors()); // Explicit OPTIONS handler for preflight

  // 4. Capacitor-specific headers
  app.use(capacitorHeaders);

  // 5. Global rate limiter (non-tRPC routes)
  app.use(globalLimiter);

  // 6. Request size guard
  app.use(requestSizeGuard);

  console.log("[Security] Middleware stack applied (Helmet + CORS + Rate Limiting + Morgan)");
}
