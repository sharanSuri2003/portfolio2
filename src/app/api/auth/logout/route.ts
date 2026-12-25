import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import {
  ADMIN_SESSION_COOKIE,
  buildCookieOptions,
  revokeAdminSessionCookie,
} from "@/lib/server/auth";
import {
  assertSameOrigin,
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

  const cookieStore = await cookies();
  const existing = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  revokeAdminSessionCookie(existing);

  const response = NextResponse.json(
    { ok: true },
    { status: 200, headers: NO_STORE_PRIVATE_HEADERS }
  );
  response.cookies.set(ADMIN_SESSION_COOKIE, "", buildCookieOptions(request, 0));
  return response;
}
