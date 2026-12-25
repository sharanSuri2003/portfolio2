import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
} as const;

export function GET() {
  return NextResponse.json(
    {
      status: "ok",
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
    },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}

export function HEAD() {
  return new NextResponse(null, { status: 200, headers: NO_STORE_HEADERS });
}
