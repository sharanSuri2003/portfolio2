import { NextResponse } from "next/server";

import {
  buildCookieOptions,
  checkAuthRateLimit,
  createDemoUnlockCookieValue,
  DEMO_UNLOCK_TTL_SECONDS,
  getDemoUnlockCookieName,
  recordAuthAttempt,
} from "@/lib/server/auth";
import { verifyDemoPasscode } from "@/lib/server/demos-store";
import {
  assertSameOrigin,
  getClientIp,
  NO_STORE_PRIVATE_HEADERS,
} from "@/lib/server/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const originCheck = assertSameOrigin(request);
  if (!originCheck.ok) {
    return NextResponse.json(
      { error: originCheck.reason },
      { status: 403, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }

  const { slug } = await context.params;
  const ip = getClientIp(request.headers);
  const rateKey = `demo:${slug}:${ip}`;
  const rate = checkAuthRateLimit(rateKey, { maxAttempts: 10 });
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Too many passcode attempts. Try again in ${rate.retryAfterSeconds}s.`,
        retryAfterSeconds: rate.retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          ...NO_STORE_PRIVATE_HEADERS,
          "Retry-After": String(rate.retryAfterSeconds),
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

  const passcode =
    typeof (body as { passcode?: unknown })?.passcode === "string"
      ? (body as { passcode: string }).passcode.trim()
      : "";

  if (!passcode) {
    return NextResponse.json(
      { error: "Passcode is required." },
      { status: 400, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }

  const result = verifyDemoPasscode(slug, passcode);
  if (!result.found) {
    return NextResponse.json(
      { error: "Preview not found." },
      { status: 404, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }

  if (!result.valid) {
    recordAuthAttempt(rateKey, false);
    return NextResponse.json(
      { error: "Incorrect passcode. Check with the sender and try again." },
      { status: 401, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }

  recordAuthAttempt(rateKey, true);

  const response = NextResponse.json(
    { ok: true },
    { status: 200, headers: NO_STORE_PRIVATE_HEADERS }
  );

  response.cookies.set(
    getDemoUnlockCookieName(slug),
    createDemoUnlockCookieValue(slug, result.passcodeVersion),
    buildCookieOptions(request, DEMO_UNLOCK_TTL_SECONDS)
  );

  return response;
}
