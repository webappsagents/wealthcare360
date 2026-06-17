import { createTRPCReact } from "@trpc/react-query";
import type { AppRouter } from "@workspace/trpc-router";

export const trpc = createTRPCReact<AppRouter>();
