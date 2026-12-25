import Link from "next/link";

import Hero from "@/components/hero";
import SectionBand from "@/components/section-band";
import Sticker from "@/components/sticker";
import { Button } from "@/components/ui/button";
import { nav } from "@/lib/content";

const routeNotes: Record<string, string> = {
  "/": "Opening sheet, highlights, and stats.",
  "/work": "Roles at WebVeda, IGC, and 1M1B.",
  "/projects": "Selected builds and repositories.",
  "/blog": "Queued engineering notes.",
};

export default function NotFound() {
  return (
    <main>
      <title>404 · Sharan Suri</title>
      <Hero eyebrow='Sheet 404 / Missing' lines={["404"]} size='lg'>
        <p className='text-subheading'>
          Nothing is pinned at this address. Check the URL or jump back to a
          live sheet.
        </p>
        <div className='mt-24 flex flex-wrap gap-12'>
          <Button asChild>
            <Link href='/'>Back to index</Link>
          </Button>
          <Button asChild variant='outline'>
            <Link href='/work'>See work</Link>
          </Button>
        </div>
      </Hero>

      <SectionBand tone='black' sheet='01 / RECOVERY' meta='Four live sheets'>
        <div className='relative'>
          <Sticker
            kind='check'
            fill='cream'
            rotate={8}
            className='top-0 right-0 hidden md:flex'
          />
          <h2 className='display-type relative z-10 text-display'>Routes</h2>
          <p className='mt-16 max-w-[40rem] text-subheading'>
            Every sheet currently in print. Pick one to continue.
          </p>
        </div>

        <ol className='mt-32 grid grid-cols-1 gap-16 sm:grid-cols-2 lg:grid-cols-4'>
          {nav.map((item, index) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className='sticker-card sticker-card-link group flex h-full flex-col'
              >
                <div className='flex items-center justify-between gap-8'>
                  <p className='eyebrow'>
                    Sheet {String(index + 1).padStart(2, "0")}
                  </p>
                  <span className='eyebrow' aria-hidden>
                    ↗
                  </span>
                </div>
                <div aria-hidden className='pixel-rule my-12 w-full' />
                <h3 className='card-display text-[36px]'>{item.label}</h3>
                <p className='mt-12 text-body'>
                  {routeNotes[item.href] ?? "Open sheet."}
                </p>
              </Link>
            </li>
          ))}
        </ol>
      </SectionBand>
    </main>
  );
}
