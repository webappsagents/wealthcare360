import { router } from "./trpc.js";
import { goalsRouter } from "./routers/goals.js";
import { wellnessRouter } from "./routers/wellness.js";
import { profileRouter } from "./routers/profile.js";
import { transactionsRouter } from "./routers/transactions.js";
import { nudgesRouter } from "./routers/nudges.js";
import { documentsRouter } from "./routers/documents.js";
import { insightsRouter } from "./routers/insights.js";
import { adminRouter } from "./routers/admin.js";
import { coachRouter } from "./routers/coach.js";
import { plaidRouter } from "./routers/plaid.js";
import { devicesRouter } from "./routers/devices.js";
import { authRouter } from "./routers/auth.js";

export const appRouter = router({
  auth: authRouter,
  goals: goalsRouter,
  wellness: wellnessRouter,
  profile: profileRouter,
  transactions: transactionsRouter,
  nudges: nudgesRouter,
  documents: documentsRouter,
  insights: insightsRouter,
  admin: adminRouter,
  coach: coachRouter,
  plaid: plaidRouter,
  devices: devicesRouter,
});

export type AppRouter = typeof appRouter;
