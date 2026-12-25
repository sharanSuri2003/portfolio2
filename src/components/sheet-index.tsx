import Link from "next/link";

import CropMarks from "@/components/crop-marks";
import Sticker from "@/components/sticker";
import { nav, site } from "@/lib/content";

/**
 * The cartridge table-of-contents menu pinned to the lower-right of the hero.
 * Styled as an orthogonal 1-bit RPG / Playdate menu window with a blinking
 * pixel status LED, pixel titlebar stripes, and a crisp pixel cursor arrow
 * on hover. Kept at 0deg so every pixel edge stays razor sharp.
 */
export default function SheetIndex() {
  return (
    <aside
      className='intro-fade band-black sticker-card sticker-card-ink sticker-card-elevated absolute right-[3%] bottom-[8%] z-20 hidden w-[328px] lg:block'
      style={{ "--intro-delay": "300ms" } as React.CSSProperties}
    >
      <CropMarks className='inset-12' />

      <div className='flex items-center justify-between gap-8'>
        <p className='eyebrow flex items-center gap-8'>
          <span
            aria-hidden
            className='pixel-blink inline-block size-[8px] flex-none bg-alarm-red'
          />
          {site.status}
        </p>
        <p className='eyebrow'>Vol. 01</p>
      </div>

      <div aria-hidden className='pixel-titlebar-stripes mt-12 w-full' />

      <p className='card-display mt-16 text-[34px]'>Contents</p>

      <ol className='mt-12 border-b-2 border-bone-cream'>
        {nav.map((item, index) => (
          <li key={item.href} className='border-t-2 border-bone-cream'>
            <Link
              href={item.href}
              className='sheet-row group flex items-center gap-12 px-8 py-8 text-body'
            >
              <span className='eyebrow'>
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className='pixel-label text-[12px] uppercase'>
                {item.label}
              </span>
              <span
                className='eyebrow ml-auto inline-flex items-center gap-4'
                aria-hidden
              >
                <span className='opacity-0 transition-opacity duration-75 group-hover:opacity-100'>
                  &gt;
                </span>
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
        className='-top-[60px] right-16 !border-void-black !shadow-[4px_4px_0_#000000]'
      />
    </aside>
  );
}
