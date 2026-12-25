import { NextResponse } from "next/server";

import { getCurrentAdminSession } from "@/lib/server/auth";
import {
  createManagedDemo,
  DemoValidationError,
  listManagedDemos,
  type CreateManagedDemoInput,
} from "@/lib/server/demos-store";
import {
  assertSameOrigin,
  NO_STORE_PRIVATE_HEADERS,
} from "@/lib/server/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getCurrentAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }

  const data = listManagedDemos();
  return NextResponse.json(data, {
    status: 200,
    headers: NO_STORE_PRIVATE_HEADERS,
  });
}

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
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }

  let body: CreateManagedDemoInput;
  try {
    body = (await request.json()) as CreateManagedDemoInput;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }

  try {
    const demo = createManagedDemo(body);
    return NextResponse.json(
      { demo },
      { status: 201, headers: NO_STORE_PRIVATE_HEADERS }
    );
  } catch (error) {
    if (error instanceof DemoValidationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: NO_STORE_PRIVATE_HEADERS }
      );
    }
    console.error("[api/admin/demos POST]", error);
    return NextResponse.json(
      { error: "Failed to create managed demo." },
      { status: 500, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }
}
