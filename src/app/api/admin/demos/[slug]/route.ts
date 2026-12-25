import { NextResponse } from "next/server";

import { getCurrentAdminSession } from "@/lib/server/auth";
import {
  deleteManagedDemo,
  DemoValidationError,
  getManagedDemoDetail,
  updateManagedDemo,
  type UpdateManagedDemoInput,
} from "@/lib/server/demos-store";
import {
  assertSameOrigin,
  NO_STORE_PRIVATE_HEADERS,
} from "@/lib/server/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const session = await getCurrentAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }

  const { slug } = await context.params;
  const demo = getManagedDemoDetail(slug);
  if (!demo) {
    return NextResponse.json(
      { error: `Demo "${slug}" not found.` },
      { status: 404, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }

  return NextResponse.json(
    { demo },
    { status: 200, headers: NO_STORE_PRIVATE_HEADERS }
  );
}

export async function PATCH(request: Request, context: RouteContext) {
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

  let body: UpdateManagedDemoInput;
  try {
    body = (await request.json()) as UpdateManagedDemoInput;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }

  const { slug } = await context.params;
  try {
    const demo = updateManagedDemo(slug, body);
    const detail = getManagedDemoDetail(slug);
    return NextResponse.json(
      { demo: detail ?? demo },
      { status: 200, headers: NO_STORE_PRIVATE_HEADERS }
    );
  } catch (error) {
    if (error instanceof DemoValidationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: NO_STORE_PRIVATE_HEADERS }
      );
    }
    console.error(`[api/admin/demos/${slug} PATCH]`, error);
    return NextResponse.json(
      { error: "Failed to update demo." },
      { status: 500, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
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

  const { slug } = await context.params;
  try {
    deleteManagedDemo(slug);
    return NextResponse.json(
      { ok: true, slug },
      { status: 200, headers: NO_STORE_PRIVATE_HEADERS }
    );
  } catch (error) {
    if (error instanceof DemoValidationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: NO_STORE_PRIVATE_HEADERS }
      );
    }
    console.error(`[api/admin/demos/${slug} DELETE]`, error);
    return NextResponse.json(
      { error: "Failed to delete demo." },
      { status: 500, headers: NO_STORE_PRIVATE_HEADERS }
    );
  }
}
