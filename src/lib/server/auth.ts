import { cookies } from "next/headers";

import {
  hashSecret,
  hmacHex,
  randomTokenHex,
  sha256Hex,
  signValue,
  timingSafeEqualStrings,
  verifySecret,
  verifySignedValue,
} from "./crypto";
import { getDatabasePath, getDb } from "./db";
import { isSecureRequest } from "./security";

export const ADMIN_SESSION_COOKIE = "ss_admin_session";
export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
export const DEMO_UNLOCK_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX_IP_ATTEMPTS = 8;
const RATE_LIMIT_MAX_GLOBAL_ATTEMPTS = 40;
const SESSION_TOUCH_INTERVAL_MS = 5 * 60 * 1000;

let warnedFallbackSecret = false;

export interface AuthConfigStatus {
  configured: boolean;
  mode: "hash" | "plaintext-dev" | "unconfigured";
  hasSessionSecret: boolean;
}

const ADMIN_PASSWORD_SETTING_KEY = "admin_password_hash";

export function getStoredAdminPasswordHash(): string | null {
  try {
    const db = getDb();
    const row = db
      .prepare("SELECT value FROM admin_settings WHERE key = ?")
      .get(ADMIN_PASSWORD_SETTING_KEY) as { value?: unknown } | undefined;
    const val = typeof row?.value === "string" ? row.value.trim() : "";
    return val || null;
  } catch {
    return null;
  }
}

export function getAuthConfigStatus(): AuthConfigStatus {
  const dbHash = getStoredAdminPasswordHash();
  const hash = process.env.ADMIN_PASSWORD_HASH?.trim();
  const plain = process.env.ADMIN_PASSWORD?.trim();
  const hasSessionSecret = Boolean(process.env.SESSION_SECRET?.trim());

  if (dbHash || hash) {
    return { configured: true, mode: "hash", hasSessionSecret };
  }
  if (plain) {
    return { configured: true, mode: "plaintext-dev", hasSessionSecret };
  }
  return { configured: false, mode: "unconfigured", hasSessionSecret };
}

export function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured) {
    return configured;
  }

  if (!warnedFallbackSecret) {
    warnedFallbackSecret = true;
    console.warn(
      "[admin-auth] SESSION_SECRET is not set. Falling back to a derived secret — configure a dedicated SESSION_SECRET in production."
    );
  }

  const seed =
    process.env.ADMIN_PASSWORD_HASH?.trim() ||
    process.env.ADMIN_PASSWORD?.trim() ||
    "sharansuri-dev-fallback";
  return sha256Hex(`sharansuri-session-fallback:${getDatabasePath()}:${seed}`);
}

export function verifyAdminPassword(candidate: string): boolean {
  if (!candidate || candidate.length > 512) return false;

  const dbHash = getStoredAdminPasswordHash();
  if (dbHash) {
    return verifySecret(candidate, dbHash);
  }

  const hash = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (hash) {
    return verifySecret(candidate, hash);
  }

  const plain = process.env.ADMIN_PASSWORD?.trim();
  if (plain) {
    return timingSafeEqualStrings(candidate, plain);
  }

  return false;
}

export function updateAdminPassword(
  newPassword: string,
  keepSessionId?: string
): void {
  const db = getDb();
  const nextHash = hashSecret(newPassword);
  const nowIso = new Date().toISOString();

  db.prepare(
    `INSERT INTO admin_settings (key, value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET
       value = excluded.value,
       updated_at = excluded.updated_at`
  ).run(ADMIN_PASSWORD_SETTING_KEY, nextHash, nowIso);

  if (keepSessionId) {
    db.prepare("DELETE FROM sessions WHERE id != ?").run(keepSessionId);
  } else {
    db.prepare("DELETE FROM sessions").run();
  }
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
}

export function checkAuthRateLimit(
  ipKey: string,
  options?: { maxAttempts?: number; includeGlobalCap?: boolean }
): RateLimitResult {
  const db = getDb();
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const maxAttempts = options?.maxAttempts ?? RATE_LIMIT_MAX_IP_ATTEMPTS;

  const ipRow = db
    .prepare(
      `SELECT COUNT(*) AS count, MIN(attempted_at) AS oldest
       FROM login_attempts
       WHERE ip_key = ? AND succeeded = 0 AND attempted_at >= ?`
    )
    .get(ipKey, windowStart) as
    | { count?: number | bigint; oldest?: number | bigint | null }
    | undefined;

  const ipFailures = Number(ipRow?.count ?? 0);
  if (ipFailures >= maxAttempts) {
    const oldest = Number(ipRow?.oldest ?? now);
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000)
    );
    return { allowed: false, retryAfterSeconds, remaining: 0 };
  }

  if (options?.includeGlobalCap) {
    const globalRow = db
      .prepare(
        `SELECT COUNT(*) AS count, MIN(attempted_at) AS oldest
         FROM login_attempts
         WHERE ip_key LIKE 'admin:%' AND succeeded = 0 AND attempted_at >= ?`
      )
      .get(windowStart) as
      | { count?: number | bigint; oldest?: number | bigint | null }
      | undefined;

    const globalFailures = Number(globalRow?.count ?? 0);
    if (globalFailures >= RATE_LIMIT_MAX_GLOBAL_ATTEMPTS) {
      const oldest = Number(globalRow?.oldest ?? now);
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000)
      );
      return { allowed: false, retryAfterSeconds, remaining: 0 };
    }
  }

  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(0, maxAttempts - ipFailures),
  };
}

export function recordAuthAttempt(ipKey: string, succeeded: boolean): void {
  const db = getDb();
  const now = Date.now();

  if (succeeded) {
    db.prepare(
      "DELETE FROM login_attempts WHERE ip_key = ? AND succeeded = 0"
    ).run(ipKey);
  } else {
    db.prepare(
      "INSERT INTO login_attempts (ip_key, attempted_at, succeeded) VALUES (?, ?, 0)"
    ).run(ipKey, now);
  }

  // Prune stale attempts older than 24 hours.
  const cutoff = now - 24 * 60 * 60 * 1000;
  db.prepare("DELETE FROM login_attempts WHERE attempted_at < ?").run(cutoff);
}

export interface AdminSession {
  id: string;
  createdAt: string;
  expiresAt: string;
  lastSeenAt: string;
}

export function createAdminSession(meta: {
  ipAddress: string;
  userAgent: string;
}): { cookieValue: string; expiresAt: string } {
  const db = getDb();
  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + ADMIN_SESSION_TTL_SECONDS * 1000
  ).toISOString();
  const nowIso = now.toISOString();

  const rawSessionId = randomTokenHex(32);
  const hashedId = sha256Hex(rawSessionId);

  // Clean up expired sessions while inserting the new one.
  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(nowIso);
  db.prepare(
    `INSERT INTO sessions (id, created_at, expires_at, last_seen_at, ip_address, user_agent)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    hashedId,
    nowIso,
    expiresAt,
    nowIso,
    meta.ipAddress.slice(0, 128),
    meta.userAgent.slice(0, 300)
  );

  const cookieValue = signValue(rawSessionId, getSessionSecret());
  return { cookieValue, expiresAt };
}

export function verifyAdminSessionCookie(
  cookieValue: string | undefined
): AdminSession | null {
  if (!cookieValue) return null;

  const rawSessionId = verifySignedValue(cookieValue, getSessionSecret());
  if (!rawSessionId) return null;

  const hashedId = sha256Hex(rawSessionId);
  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, created_at, expires_at, last_seen_at
       FROM sessions
       WHERE id = ?`
    )
    .get(hashedId) as
    | {
        id: string;
        created_at: string;
        expires_at: string;
        last_seen_at: string;
      }
    | undefined;

  if (!row) return null;

  const nowMs = Date.now();
  const expiresMs = Date.parse(row.expires_at);
  if (!Number.isFinite(expiresMs) || expiresMs <= nowMs) {
    db.prepare("DELETE FROM sessions WHERE id = ?").run(hashedId);
    return null;
  }

  const lastSeenMs = Date.parse(row.last_seen_at);
  const nowIso = new Date(nowMs).toISOString();
  if (!Number.isFinite(lastSeenMs) || nowMs - lastSeenMs >= SESSION_TOUCH_INTERVAL_MS) {
    try {
      db.prepare("UPDATE sessions SET last_seen_at = ? WHERE id = ?").run(
        nowIso,
        hashedId
      );
    } catch {
      // Non-fatal if DB is briefly busy during a read.
    }
  }

  return {
    id: String(row.id),
    createdAt: String(row.created_at),
    expiresAt: String(row.expires_at),
    lastSeenAt: String(row.last_seen_at),
  };
}

export function revokeAdminSessionCookie(cookieValue: string | undefined): void {
  if (!cookieValue) return;
  const rawSessionId = verifySignedValue(cookieValue, getSessionSecret());
  if (!rawSessionId) return;

  const hashedId = sha256Hex(rawSessionId);
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE id = ?").run(hashedId);
}

export async function getCurrentAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return verifyAdminSessionCookie(raw);
}

export function buildCookieOptions(request: Request, maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isSecureRequest(request),
    path: "/",
    maxAge,
  };
}

export function getDemoUnlockCookieName(slug: string): string {
  return `ss_demo_unlock_${slug}`;
}

export function createDemoUnlockCookieValue(
  slug: string,
  passcodeVersion: number
): string {
  const expiresAtSec = Math.floor(Date.now() / 1000) + DEMO_UNLOCK_TTL_SECONDS;
  const payload = Buffer.from(
    JSON.stringify({ v: 1, s: slug, pv: passcodeVersion, exp: expiresAtSec }),
    "utf8"
  ).toString("base64url");
  return signValue(payload, getSessionSecret());
}

export function verifyDemoUnlockCookieValue(
  cookieValue: string | undefined,
  slug: string,
  passcodeVersion: number
): boolean {
  if (!cookieValue) return false;
  const payload = verifySignedValue(cookieValue, getSessionSecret());
  if (!payload) return false;

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { v?: unknown; s?: unknown; pv?: unknown; exp?: unknown };

    if (parsed.v !== 1) return false;
    if (parsed.s !== slug) return false;
    if (Number(parsed.pv) !== passcodeVersion) return false;

    const expiresAtSec = Number(parsed.exp);
    if (
      !Number.isFinite(expiresAtSec) ||
      expiresAtSec <= Math.floor(Date.now() / 1000)
    ) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

export function hashVisitorIp(ip: string): string {
  const utcDay = new Date().toISOString().slice(0, 10);
  return hmacHex(`${utcDay}:${ip}`, getSessionSecret()).slice(0, 16);
}
