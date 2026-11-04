import { createHash, randomBytes } from "node:crypto";
import type { Request, Response } from "express";
import { and, eq, gt } from "drizzle-orm";
import type { User } from "../drizzle/schema";
import { sessions, users } from "../drizzle/schema";
import { getDb } from "./db";

export const STUDENT_SESSION_COOKIE = "student_portfolio_session";
const SESSION_DAYS = 30;

function cookieValue(request: Request): string | null {
  const prefix = `${STUDENT_SESSION_COOKIE}=`;
  const entry = (request.headers.cookie ?? "").split(";").map(part => part.trim()).find(part => part.startsWith(prefix));
  if (!entry) return null;
  try {
    return decodeURIComponent(entry.slice(prefix.length)) || null;
  } catch {
    return null;
  }
}

function cookieOptions() {
  // Cloud Preview is HTTPS even when its upstream request is HTTP. Local HTTP is an
  // explicit opt-in via APP_COOKIE_SECURE=false; neither NODE_ENV nor req.secure is used.
  const secure = process.env.APP_COOKIE_SECURE?.toLowerCase() !== "false";
  return {
    httpOnly: true,
    path: "/",
    secure,
    sameSite: secure ? "none" as const : "lax" as const,
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
  };
}

function digest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createStudentSession(userId: number, response: Response) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available. Configure DATABASE_URL and run the migrations.");
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.insert(sessions).values({ userId, tokenHash: digest(token), expiresAt });
  response.cookie(STUDENT_SESSION_COOKIE, token, cookieOptions());
}

export async function getStudentFromRequest(request: Request): Promise<User | null> {
  const token = cookieValue(request);
  if (!token) return null;
  const db = await getDb();
  if (!db) return null;
  const rows = await db
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, digest(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return rows[0]?.user ?? null;
}

export async function destroyStudentSession(request: Request, response: Response) {
  const token = cookieValue(request);
  if (token) {
    const db = await getDb();
    if (db) await db.delete(sessions).where(eq(sessions.tokenHash, digest(token)));
  }
  const options = cookieOptions();
  response.clearCookie(STUDENT_SESSION_COOKIE, {
    httpOnly: options.httpOnly,
    path: options.path,
    secure: options.secure,
    sameSite: options.sameSite,
    maxAge: -1,
  });
}
