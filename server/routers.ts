import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { coachRouter } from "./routers/coach";
import { documentsRouter } from "./routers/documents";
import { transactionsRouter } from "./routers/transactions";
import { plaidRouter } from "./routers/plaid";
import { wellnessRouter } from "./routers/wellness";
import { devicesRouter } from "./routers/devices";
import { profileRouter } from "./routers/profile";
import { goalsRouter } from "./routers/goals";
import { nudgesRouter } from "./routers/nudges";
import { insightsRouter } from "./routers/insights";
import { adminRouter } from "./routers/admin";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => {
      if (!opts.ctx.user) return null;
      // Strip sensitive fields before sending to client
      const { passwordHash: _ph, ...safeUser } = opts.ctx.user as any;
      return safeUser;
    }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  coach: coachRouter,
  documents: documentsRouter,
  transactions: transactionsRouter,
  plaid: plaidRouter,
  wellness: wellnessRouter,
  devices: devicesRouter,
  profile: profileRouter,
  goals: goalsRouter,
  nudges: nudgesRouter,
  insights: insightsRouter,
  admin: adminRouter,
});

export type AppRouter = typeof appRouter;
