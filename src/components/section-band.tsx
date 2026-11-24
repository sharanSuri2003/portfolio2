import CropMarks from "@/components/crop-marks";
import { site } from "@/lib/content";
import { cn } from "@/lib/utils";

/**
 * A full-bleed ground, framed as one page of the sticker album. Bands stack
 * flush — the color change is the divider, so neighbours must differ:
 * cream → taupe → black, then repeat. The footer is taupe, so a page never
 * ends on a taupe band.
 *
 * `sheet` puts a hairline header rail across the top of the frame: a folio
 * on the left, sheet metadata on the right. Crop marks sit just outside the
 * frame so each band reads as a printed, trimmed sheet. `black` flips type,
 * hairlines and marks to cream; cards dropped inside stay cream unless they
 * opt into the ink variant.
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
      <div className='page-frame relative z-10 py-48 md:py-80'>
        <div className='reveal relative'>
          <CropMarks className='-inset-8' />
          {sheet ? (
            <div className='mb-48 flex flex-wrap items-center justify-between gap-8 border-b border-current pb-12 md:mb-60'>
              <p className='eyebrow'>{sheet}</p>
              <p className='eyebrow'>{meta ?? `${site.name} · Vol. 01`}</p>
            </div>
          ) : null}
          {children}
        </div>
      </div>
    </section>
  );
}
