import CropMarks from "@/components/crop-marks";
import { site } from "@/lib/content";
import { cn } from "@/lib/utils";

/**
 * A full-bleed ground, framed as one cartridge sheet. Bands stack flush and
 * open with a 3-row 4px-pixel ordered Bayer dither seam transitioning cleanly
 * from the band above. Neighbours always differ: cream → taupe → black.
 */
export default function SectionBand({
  tone = "cream",
  sheet,
  meta,
  children,
  className,
  id,
}: {
  tone?: "cream" | "taupe" | "black";
  /** Folio for the header rail, e.g. `01 / RECORD`. */
  sheet?: string;
  /** Right-hand metadata. Defaults to the album's running head. */
  meta?: string;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  const seamClass =
    tone === "cream"
      ? "dither-seam-cream"
      : tone === "taupe"
        ? "dither-seam-taupe"
        : "dither-seam-black";

  return (
    <section
      id={id}
      className={cn(
        "relative w-full",
        tone === "cream" && "bg-bone-cream text-void-black",
        tone === "taupe" && "bg-ash-taupe text-void-black",
        tone === "black" && "band-black bg-void-black text-bone-cream",
        className
      )}
    >
      <div aria-hidden className={cn("dither-seam", seamClass)} />
      <div className='page-frame relative z-10 py-48 md:py-80'>
        <div className='reveal relative'>
          <CropMarks className='-inset-8' />
          {sheet ? (
            <div className='mb-48 md:mb-60'>
              <div className='flex flex-wrap items-center justify-between gap-8 pb-12'>
                <p className='eyebrow flex items-center gap-8'>
                  <span
                    aria-hidden
                    className='inline-block size-[8px] flex-none bg-alarm-red'
                  />
                  {sheet}
                </p>
                <p className='eyebrow'>{meta ?? `${site.name} · Vol. 01`}</p>
              </div>
              <div aria-hidden className='pixel-rule w-full' />
            </div>
          ) : null}
          {children}
        </div>
      </div>
    </section>
  );
}
