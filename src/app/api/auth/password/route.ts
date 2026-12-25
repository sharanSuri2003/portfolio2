import { NextResponse } from "next/server";

import {
  getCurrentAdminSession,
  updateAdminPassword,
  verifyAdminPassword,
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

  const session = await getCurrentAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized." },
      { status: 401, headers: NO_STORE_PRIVATE_HEADERS }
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

  const currentPassword =
    typeof (body as { currentPassword?: unknown })?.currentPassword === "string"
      ? (body as { currentPassword: string }).currentPassword
      : "";
  const newPassword =
    typeof (body as { newPassword?: unknown })?.newPassword === "string"
      ? (body as { newPassword: string }).newPassword
      : "";

  if (!currentPassword || !newPassword) {
    return NextResponse.json(
      { error: "Current password and new password are required." },
      { status: 400, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }

  if (newPassword.length < 8 || newPassword.length > 512) {
    return NextResponse.json(
      { error: "New password must be between 8 and 512 characters." },
      { status: 400, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }

  if (!verifyAdminPassword(currentPassword)) {
    return NextResponse.json(
      { error: "Current password is incorrect." },
      { status: 401, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }

  if (currentPassword === newPassword) {
    return NextResponse.json(
      { error: "New password must be different from the current password." },
      { status: 400, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }

  updateAdminPassword(newPassword, session.id);

  return NextResponse.json(
    { ok: true },
    { status: 200, headers: NO_STORE_PRIVATE_HEADERS }
  );
}
