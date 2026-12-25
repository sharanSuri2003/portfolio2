import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import {
  getDemoUnlockCookieName,
  verifyDemoUnlockCookieValue,
} from "@/lib/server/auth";
import { getManagedDemoHtmlContent } from "@/lib/server/demos-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const { slug } = await context.params;
  const record = getManagedDemoHtmlContent(slug);

  if (!record) {
    return new NextResponse("Not Found", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  const { demo, htmlContent } = record;
  if (demo.status === "archived" || demo.isExpired) {
    return new NextResponse("Preview Unavailable", {
      status: 410,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  if (demo.hasPasscode) {
    const cookieStore = await cookies();
    const unlockCookie = cookieStore.get(
      getDemoUnlockCookieName(demo.slug)
    )?.value;
    if (
      !verifyDemoUnlockCookieValue(
        unlockCookie,
        demo.slug,
        demo.passcodeVersion
      )
    ) {
      return new NextResponse("Passcode Required", {
        status: 403,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex, nofollow",
        },
      });
    }
  }

  const headers: Record<string, string> = {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "private, no-store, no-cache, must-revalidate",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "frame-ancestors 'self'",
    "Referrer-Policy": "no-referrer",
  };

  if (!demo.effectiveIndexable) {
    headers["X-Robots-Tag"] = "noindex, nofollow, noarchive";
  }

  return new NextResponse(htmlContent, { status: 200, headers });
}
