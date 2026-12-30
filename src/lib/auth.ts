import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { getDb } from "./db";
import type { User } from "@/types";

const SESSION_COOKIE = "cp_session";
const ACCOUNT_COOKIE = "cp_acct";
const AUTH_SECRET = process.env.AUTH_SECRET || "careerpulse-dev-secret-change-in-production-32chars";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

export function hasSupabaseConfig(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_KEY);
}

export async function supabaseFetch<T>(
  table: string,
  options: { method?: string; query?: string; body?: unknown; prefer?: string } = {}
): Promise<T | null> {
  if (!hasSupabaseConfig()) return null;
  try {
    const url = `${SUPABASE_URL.replace(/\/$/, "")}/rest/v1/${table}${options.query || ""}`;
    const res = await fetch(url, {
      method: options.method || "GET",
      headers: {
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
        "Content-Type": "application/json",
        ...(options.prefer ? { Prefer: options.prefer } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const text = await res.text();
    return text ? (JSON.parse(text) as T) : null;
  } catch {
    return null;
  }
}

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

interface AccountBackupItem {
  id: string;
  email: string;
  name: string;
  password_hash: string;
}

interface AccountBackupPayload {
  accounts: AccountBackupItem[];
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

export async function setAccountBackupCookie(acct: AccountBackupItem) {
  const cookieStore = await cookies();
  const existingToken = cookieStore.get(ACCOUNT_COOKIE)?.value;
  const existing = existingToken ? verifyPayload<AccountBackupPayload>(existingToken) : null;
  const prevAccounts = Array.isArray(existing?.accounts) ? existing.accounts : [];
  const merged = [acct, ...prevAccounts.filter((a) => a.email !== acct.email)].slice(0, 5);

  const token = signPayload<AccountBackupPayload>({
    accounts: merged,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 90,
  });
  const secure = await isHttpsRequest();
  cookieStore.set(ACCOUNT_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure,
    maxAge: 60 * 60 * 24 * 90,
  });
}

export async function getAccountBackupFromCookie(email: string): Promise<AccountBackupItem | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCOUNT_COOKIE)?.value;
  if (!token) return null;
  const parsed = verifyPayload<AccountBackupPayload>(token);
  if (!parsed || !Array.isArray(parsed.accounts)) return null;
  return parsed.accounts.find((a) => a.email === email) || null;
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSessionUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const payload = token ? verifyPayload<SessionPayload>(token) : null;

  const userId = payload?.userId || "usr_workspace";
  const email = payload?.email || "workspace@careerpulse.local";
  const fallbackName = payload?.name || "CareerPulse User";
  const provider = payload?.auth_provider || "guest";

  const db = getDb();
  let row = db
    .prepare("SELECT id, email, name, auth_provider, created_at FROM users WHERE id = ?")
    .get(userId) as User | undefined;

  if (!row) {
    const now = new Date().toISOString();
    db.prepare(
      "INSERT OR IGNORE INTO users (id, email, name, password_hash, auth_provider, created_at) VALUES (?, ?, ?, '', ?, ?)"
    ).run(userId, email, fallbackName, provider, now);
    db.prepare(
      "INSERT OR IGNORE INTO user_profiles (user_id, target_role, experience_level, updated_at) VALUES (?, '', 'fresher', ?)"
    ).run(userId, now);

    row = db
      .prepare("SELECT id, email, name, auth_provider, created_at FROM users WHERE id = ?")
      .get(userId) as User | undefined;
  }

  return (
    row ?? {
      id: userId,
      email,
      name: fallbackName,
      auth_provider: provider,
      created_at: new Date().toISOString(),
    }
  );
}

export function createId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
}
