import Link from "next/link";

import CropMarks from "@/components/crop-marks";
import Sticker from "@/components/sticker";
import { nav, site } from "@/lib/content";

/**
 * The album's contents card: a dark sticker pinned to the lower-right of the
 * hero, replacing what used to be empty paper. It is a real table of contents
 * rather than decoration, and it carries the same folio language as the band
 * headers. The die-cut cream outline and the red sticker overlapping its corner
 * keep it inside the collage.
 */
export default function SheetIndex() {
  return (
    <aside
      className='intro-fade band-black sticker-card sticker-card-ink sticker-card-elevated absolute right-[3%] bottom-[8%] z-20 hidden w-[320px] rotate-[-2deg] lg:block'
      style={{ "--intro-delay": "340ms" } as React.CSSProperties}
    >
      <CropMarks className='inset-12' />

      <div className='flex items-center justify-between gap-8'>
        <p className='eyebrow flex items-center gap-8'>
          <span className='inline-block size-[8px] flex-none rounded-pills bg-bone-cream' />
          {site.status}
        </p>
        <p className='eyebrow'>Vol. 01</p>
      </div>

      <p className='mt-16 text-heading-sm font-bold tracking-[-0.01em]'>
        Contents
      </p>

      <ol className='mt-16'>
        {nav.map((item, index) => (
          <li key={item.href} className='border-t border-bone-cream'>
            <Link
              href={item.href}
              className='sheet-row flex items-center gap-12 px-8 py-8 text-body'
            >
              <span className='eyebrow'>{String(index + 1).padStart(2, "0")}</span>
              <span className='link-underline'>{item.label}</span>
              <span className='ml-auto' aria-hidden>
                ↗
              </span>
            </Link>
          </li>
        ))}
      </ol>

      <p className='mt-16 text-caption'>
        {site.role} · {site.location}
      </p>

      <Sticker
        kind='rocket'
        fill='red'
        rotate={-12}
        className='-bottom-24 -right-24'
      />
    </aside>
  );
}
