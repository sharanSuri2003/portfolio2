import { NextResponse } from "next/server";

import {
  getAuthConfigStatus,
  getCurrentAdminSession,
} from "@/lib/server/auth";
import { NO_STORE_PRIVATE_HEADERS } from "@/lib/server/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getCurrentAdminSession();
  const config = getAuthConfigStatus();

  if (!session) {
    return NextResponse.json(
      { authenticated: false, configured: config.configured },
      { status: 200, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }

  return NextResponse.json(
    {
      authenticated: true,
      configured: config.configured,
      expiresAt: session.expiresAt,
    },
    { status: 200, headers: NO_STORE_PRIVATE_HEADERS }
  );
}
