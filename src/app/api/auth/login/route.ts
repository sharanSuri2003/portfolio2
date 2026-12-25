import { NextResponse } from "next/server";

import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_TTL_SECONDS,
  buildCookieOptions,
  checkAuthRateLimit,
  createAdminSession,
  getAuthConfigStatus,
  recordAuthAttempt,
  verifyAdminPassword,
} from "@/lib/server/auth";
import {
  assertSameOrigin,
  getClientIp,
  NO_STORE_PRIVATE_HEADERS,
} from "@/lib/server/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const originCheck = assertSameOrigin(request);
  if (!originCheck.ok) {
    return NextResponse.json(
      { error: originCheck.reason },
      { status: 403, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }

  const config = getAuthConfigStatus();
  if (!config.configured) {
    return NextResponse.json(
      {
        error:
          "Admin authentication is not configured. Set ADMIN_PASSWORD_HASH (or ADMIN_PASSWORD for local dev) in the environment.",
      },
      { status: 503, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }

  const ip = getClientIp(request.headers);
  const rateKey = `admin:${ip}`;
  const rateLimit = checkAuthRateLimit(rateKey, {
    maxAttempts: 8,
    includeGlobalCap: true,
  });

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: `Too many failed sign-in attempts. Try again in ${rateLimit.retryAfterSeconds}s.`,
        retryAfterSeconds: rateLimit.retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          ...NO_STORE_PRIVATE_HEADERS,
          "Retry-After": String(rateLimit.retryAfterSeconds),
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }

  const password =
    typeof (body as { password?: unknown })?.password === "string"
      ? (body as { password: string }).password
      : "";

  if (!password) {
    return NextResponse.json(
      { error: "Password is required." },
      { status: 400, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }

  if (!verifyAdminPassword(password)) {
    recordAuthAttempt(rateKey, false);
    return NextResponse.json(
      { error: "Invalid credentials." },
      { status: 401, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }

  recordAuthAttempt(rateKey, true);

  const session = createAdminSession({
    ipAddress: ip,
    userAgent: request.headers.get("user-agent") ?? "",
  });

  const response = NextResponse.json(
    { ok: true, expiresAt: session.expiresAt },
    { status: 200, headers: NO_STORE_PRIVATE_HEADERS }
  );

  response.cookies.set(
    ADMIN_SESSION_COOKIE,
    session.cookieValue,
    buildCookieOptions(request, ADMIN_SESSION_TTL_SECONDS)
  );

  return response;
}
