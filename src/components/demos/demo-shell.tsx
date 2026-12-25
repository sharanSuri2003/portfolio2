import type { ReactNode } from "react";

import type { DemoMeta } from "@/lib/demos";

/**
 * Pass-through wrapper for live client demos.
 *
 * - For `active` and `draft` demos, renders `{children}` directly with zero
 *   added DOM elements or styles so the demo owns 100% of the viewport.
 * - For `archived` demos, swaps the live UI for a neutral archived screen
 *   without requiring the demo's source code to be deleted.
 */
export default function DemoShell({
  demo,
  children,
}: {
  demo: DemoMeta;
  children: ReactNode;
}) {
  if (demo.status === "archived") {
    return (
      <main className='flex min-h-dvh items-center justify-center bg-neutral-950 px-6 text-neutral-100'>
        <div className='w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-900/70 p-8 text-center'>
          <p className='text-xs font-medium tracking-[0.18em] text-neutral-400 uppercase'>
            Preview Archived
          </p>
          <h1 className='mt-3 text-xl font-semibold tracking-tight text-neutral-50'>
            {demo.title}
          </h1>
          <p className='mt-3 text-sm leading-relaxed text-neutral-400'>
            This client preview link is no longer active. Reach out if you need
            the preview reopened.
          </p>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
