import { eq } from "drizzle-orm";
import { db } from "@workspace/db";
import { users } from "@workspace/db";
import { router, publicProcedure, protectedProcedure } from "../trpc.js";
import { COOKIE_NAME } from "@workspace/shared";

export const authRouter = router({
  me: publicProcedure.query(async ({ ctx }) => {
    if (!ctx.user) return null;
    return {
      id: ctx.user.id,
      openId: ctx.user.openId,
      name: ctx.user.name,
      email: ctx.user.email,
      role: ctx.user.role,
      avatarUrl: ctx.user.avatarUrl,
    };
  }),

  logout: protectedProcedure.mutation(async ({ ctx }) => {
    ctx.res.clearCookie(COOKIE_NAME);
    return { success: true };
  }),
});
