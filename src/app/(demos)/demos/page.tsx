import type { Metadata } from "next";
import Link from "next/link";

import { NOINDEX_ROBOTS } from "@/lib/demos";
import { getLivePublicDemos } from "@/lib/server/demos-store";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const publicDemos = getLivePublicDemos();

  if (publicDemos.length > 0) {
    return {
      title: "Public Demos",
      description: "Selected interactive web demos and client showcases.",
      robots: { index: true, follow: true },
    };
  }

  return {
    title: "Client Previews",
    description: "Private client previews are accessible by direct link.",
    robots: NOINDEX_ROBOTS,
  };
}

/**
 * Privacy-safe live index for `/demos`.
 *
 * Unlisted, draft, expired, and archived client demos are NEVER exposed here.
 * Only demos explicitly active, non-expired, and marked `visibility: "public"`
 * appear in the showcase list.
 */
export default function DemosIndexPage() {
  const publicDemos = getLivePublicDemos();

  if (publicDemos.length === 0) {
    return (
      <main className='flex min-h-dvh items-center justify-center bg-neutral-950 px-6 text-neutral-100'>
        <div className='w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-900/60 p-8 text-center'>
          <p className='text-xs font-medium tracking-[0.18em] text-neutral-400 uppercase'>
            Direct Link Required
          </p>
          <h1 className='mt-3 text-xl font-semibold tracking-tight text-white'>
            Private Client Previews
          </h1>
          <p className='mt-3 text-sm leading-relaxed text-neutral-400'>
            Client demos hosted here are unlisted by default. Open the direct
            preview URL shared with you to view a project.
          </p>
          <div className='mt-6'>
            <a
              href='/'
              className='inline-flex items-center rounded-full border border-neutral-700 px-4 py-2 text-xs font-medium text-neutral-200 transition hover:border-neutral-400 hover:text-white'
            >
              Visit sharansuri.in
            </a>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className='min-h-dvh bg-neutral-950 px-6 py-16 text-neutral-100'>
      <div className='mx-auto max-w-4xl'>
        <div className='flex items-center justify-between gap-4 border-b border-neutral-800 pb-6'>
          <div>
            <p className='text-xs font-medium tracking-[0.18em] text-neutral-400 uppercase'>
              Public Showcase
            </p>
            <h1 className='mt-2 text-3xl font-semibold tracking-tight text-white'>
              Selected Demos
            </h1>
          </div>
          <a
            href='/'
            className='rounded-full border border-neutral-800 px-4 py-2 text-xs font-medium text-neutral-300 transition hover:border-neutral-500 hover:text-white'
          >
            sharansuri.in
          </a>
        </div>

        <ul className='mt-10 grid gap-5 sm:grid-cols-2'>
          {publicDemos.map((demo) => (
            <li key={demo.slug}>
              <Link
                href={demo.sharePath}
                className='group flex h-full flex-col rounded-2xl border border-neutral-800 bg-neutral-900/50 p-6 transition hover:border-neutral-600 hover:bg-neutral-900'
              >
                <p className='text-xs font-medium tracking-[0.14em] text-neutral-400 uppercase'>
                  {demo.client}
                </p>
                <h2 className='mt-2 text-lg font-semibold text-white group-hover:text-neutral-100'>
                  {demo.title}
                </h2>
                <p className='mt-2 text-sm leading-relaxed text-neutral-400'>
                  {demo.description}
                </p>
                <span className='mt-auto pt-5 text-xs font-medium text-neutral-300 group-hover:text-white'>
                  Open preview →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
