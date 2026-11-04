import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { getStudentFromRequest } from "../studentAuth";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
};

export async function createContext(opts: CreateExpressContextOptions): Promise<TrpcContext> {
  let user: User | null = null;
  try {
    user = await getStudentFromRequest(opts.req);
  } catch (error) {
    // Keep public pages usable when no session exists; private procedures still fail closed.
    console.warn("[Student session] Authentication lookup failed:", error instanceof Error ? error.message : "unknown error");
  }
  return { req: opts.req, res: opts.res, user };
}
