import type { User } from "@workspace/db";
import { authenticateRequest } from "./sdk.js";

/** Minimal req surface needed by tRPC routers — avoids a direct @types/express dep in the lib */
export interface TrpcRequest {
  headers: Record<string, string | string[] | undefined>;
  cookies: Record<string, string | undefined>;
  ip?: string;
}

/** Minimal res surface needed by tRPC routers */
export interface TrpcResponse {
  clearCookie(name: string, options?: Record<string, unknown>): void;
  cookie(name: string, value: string, options?: Record<string, unknown>): void;
}

export type TrpcContext = {
  req: TrpcRequest;
  res: TrpcResponse;
  user: User | null;
};

export async function createContext(opts: {
  // Express Request/Response are structural supertypes of TrpcRequest/TrpcResponse —
  // the `as any` cast below keeps the lib free of @types/express.
  req: TrpcRequest;
  res: TrpcResponse;
}): Promise<TrpcContext> {
  let user: User | null = null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    user = await authenticateRequest(opts.req as any);
  } catch {
    user = null;
  }
  return { req: opts.req, res: opts.res, user };
}
