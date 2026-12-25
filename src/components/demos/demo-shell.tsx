import { cookies, headers } from "next/headers";
import type { ReactNode } from "react";

import type { DemoMeta } from "@/lib/demos";
import {
  ADMIN_SESSION_COOKIE,
  getDemoUnlockCookieName,
  verifyAdminSessionCookie,
  verifyDemoUnlockCookieValue,
} from "@/lib/server/auth";
import {
  getManagedDemoBySlug,
  recordDemoVisit,
} from "@/lib/server/demos-store";
import { getClientIp, isBotOrPrefetch } from "@/lib/server/security";

import DemoPasscodeGate from "./demo-passcode-gate";

/**
 * Live-enforced pass-through wrapper for client demos.
 *
 * - Reads live overrides (status, expiration, passcode gate, title/client)
 *   from SQLite on each request so `/admin` changes take effect immediately
 *   without rebuilding — including for code-registered demos in `src/lib/demos.ts`.
 * - For `active` and `draft` demos that are not expired and are unlocked,
 *   records a privacy-friendly visit (skipping bots, prefetches, and
 *   authenticated owner previews) and renders `{children}` directly with zero
 *   added DOM elements or styles so the demo owns 100% of the viewport.
 */
export default async function DemoShell({
  demo,
  children,
  requestPath,
}: {
  demo: DemoMeta;
  children: ReactNode;
  requestPath?: string;
}) {
  const live = getManagedDemoBySlug(demo.slug);
  const status = live?.status ?? demo.status;
  const title = live?.title ?? demo.title;
  const client = live?.client ?? demo.client;
  const isExpired = live?.isExpired ?? false;
  const hasPasscode = live?.hasPasscode ?? false;
  const passcodeVersion = live?.passcodeVersion ?? 0;

  if (status === "archived") {
    return (
      <main className='flex min-h-dvh items-center justify-center bg-neutral-950 px-6 text-neutral-100'>
        <div className='w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-900/70 p-8 text-center'>
          <p className='text-xs font-medium tracking-[0.18em] text-neutral-400 uppercase'>
            Preview Archived
          </p>
          <h1 className='mt-3 text-xl font-semibold tracking-tight text-neutral-50'>
            {title}
          </h1>
          <p className='mt-3 text-sm leading-relaxed text-neutral-400'>
            This client preview link is no longer active. Reach out if you need
            the preview reopened.
          </p>
        </div>
      </main>
    );
  }

  if (isExpired) {
    return (
      <main className='flex min-h-dvh items-center justify-center bg-neutral-950 px-6 text-neutral-100'>
        <div className='w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-900/70 p-8 text-center'>
          <p className='text-xs font-medium tracking-[0.18em] text-amber-400/90 uppercase'>
            Preview Expired
          </p>
          <h1 className='mt-3 text-xl font-semibold tracking-tight text-neutral-50'>
            {title}
          </h1>
          <p className='mt-3 text-sm leading-relaxed text-neutral-400'>
            This share link has passed its expiration date. Contact {client}{" "}
            or the studio if you need fresh access.
          </p>
        </div>
      </main>
    );
  }

  const cookieStore = await cookies();

  if (hasPasscode) {
    const unlockCookie = cookieStore.get(
      getDemoUnlockCookieName(demo.slug)
    )?.value;
    const isUnlocked = verifyDemoUnlockCookieValue(
      unlockCookie,
      demo.slug,
      passcodeVersion
    );

    if (!isUnlocked) {
      return (
        <DemoPasscodeGate slug={demo.slug} title={title} client={client} />
      );
    }
  }

  const requestHeaders = await headers();
  const isOwnerPreview = Boolean(
    verifyAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)
  );

  if (!isOwnerPreview && !isBotOrPrefetch(requestHeaders)) {
    recordDemoVisit(demo.slug, {
      ip: getClientIp(requestHeaders),
      userAgent: requestHeaders.get("user-agent") ?? "",
      referer: requestHeaders.get("referer") ?? "",
      path: requestPath ?? live?.sharePath ?? `/demos/${demo.slug}`,
    });
  }

  return <>{children}</>;
}
