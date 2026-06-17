import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import * as trpcExpress from "@trpc/server/adapters/express";
import { appRouter, createContext } from "@workspace/trpc-router";
import authRouter from "./routes/auth.js";
import csvRouter from "./routes/csv.js";
import healthRouter from "./routes/health.js";
import { logger } from "./lib/logger.js";

const app: Express = express();
app.set("trust proxy", 1);

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 500,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.path === "/api/healthz",
  })
);

app.use(express.json({ limit: "12mb" }));
app.use(express.urlencoded({ extended: true, limit: "12mb" }));
app.use(cookieParser());

// REST routes
app.use("/api", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/transactions", csvRouter);

// tRPC handler
app.use(
  "/api/trpc",
  trpcExpress.createExpressMiddleware({
    router: appRouter,
    createContext,
    onError({ path, error }) {
      if (error.code !== "UNAUTHORIZED" && error.code !== "FORBIDDEN") {
        logger.error({ path, err: error }, "tRPC error");
      }
    },
  })
);

export default app;
