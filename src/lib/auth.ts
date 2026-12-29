import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { getDb } from "./db";
import type { User } from "@/types";

const SESSION_COOKIE = "cp_session";
const ACCOUNT_COOKIE = "cp_acct";
const AUTH_SECRET = process.env.AUTH_SECRET || "careerpulse-dev-secret-change-in-production-32chars";

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

interface SessionPayload {
  userId: string;
  email: string;
  name?: string;
  auth_provider?: string;
  exp: number;
}

interface AccountBackupPayload {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  exp: number;
}

function signPayload<T extends object>(payload: T): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", AUTH_SECRET).update(data).digest("base64url");
  return `${data}.${sig}`;
}

function verifyPayload<T extends { exp: number }>(token: string): T | null {
  try {
    const [data, sig] = token.split(".");
    if (!data || !sig) return null;
    const expected = crypto.createHmac("sha256", AUTH_SECRET).update(data).digest("base64url");
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf-8")) as T;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function isHttpsRequest(): Promise<boolean> {
  if (process.env.VERCEL) return true;
  try {
    const h = await headers();
    return h.get("x-forwarded-proto") === "https";
  } catch {
    return false;
  }
}

export async function setSessionCookie(
  userId: string,
  email: string,
  name?: string,
  auth_provider = "email"
) {
  const token = signPayload<SessionPayload>({
    userId,
    email,
    name,
    auth_provider,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  });
  const cookieStore = await cookies();
  const secure = await isHttpsRequest();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure,
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function setAccountBackupCookie(acct: Omit<AccountBackupPayload, "exp">) {
  const token = signPayload<AccountBackupPayload>({
    ...acct,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 30,
  });
  const cookieStore = await cookies();
  const secure = await isHttpsRequest();
  cookieStore.set(ACCOUNT_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure,
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function getAccountBackupFromCookie(email: string): Promise<AccountBackupPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCOUNT_COOKIE)?.value;
  if (!token) return null;
  const parsed = verifyPayload<AccountBackupPayload>(token);
  if (!parsed || parsed.email !== email) return null;
  return parsed;
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSessionUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = verifyPayload<SessionPayload>(token);
  if (!payload) return null;

  const db = getDb();
  let row = db
    .prepare("SELECT id, email, name, auth_provider, created_at FROM users WHERE id = ?")
    .get(payload.userId) as User | undefined;

  // Ensure user exists in ephemeral serverless SQLite instances (e.g. Vercel /tmp)
  if (!row) {
    const now = new Date().toISOString();
    const fallbackName = payload.name || payload.email.split("@")[0];
    const provider = payload.auth_provider || "email";
    db.prepare(
      "INSERT OR IGNORE INTO users (id, email, name, password_hash, auth_provider, created_at) VALUES (?, ?, ?, '', ?, ?)"
    ).run(payload.userId, payload.email, fallbackName, provider, now);
    db.prepare(
      "INSERT OR IGNORE INTO user_profiles (user_id, target_role, experience_level, updated_at) VALUES (?, '', 'fresher', ?)"
    ).run(payload.userId, now);

    row = db
      .prepare("SELECT id, email, name, auth_provider, created_at FROM users WHERE id = ?")
      .get(payload.userId) as User | undefined;
  }

  return row ?? null;
}

export function createId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
}
