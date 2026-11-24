import CropMarks from "@/components/crop-marks";
import Ribbon from "@/components/ribbon";
import SheetIndex from "@/components/sheet-index";
import Sticker from "@/components/sticker";
import { cn } from "@/lib/utils";

/**
 * The first poster. Bone-cream paper, the red tube behind the name, stickers
 * in the margins. The display word is the subject of the page; the tagline
 * and the actions are whatever the route passes as children.
 *
 * `lg` is for a single short word (Work, Lab, Notes). Two-line names stay on
 * the display step so they still fit the frame.
 *
 * The ribbon and two stickers hang off the headline itself, so they track the
 * word rather than the viewport and never land on the eyebrow or the tagline.
 * The contents card anchors the empty lower-right corner of the sheet.
 */

const leading = { display: 0.8, lg: 0.76 } as const;

export default function Hero({
  eyebrow,
  lines,
  size = "display",
  children,
  className,
}: {
  eyebrow: string;
  lines: string[];
  size?: "display" | "lg";
  children?: React.ReactNode;
  className?: string;
}) {
  const sizeClass = size === "lg" ? "text-display-lg" : "text-display";
  const multiLine = lines.length > 1;

  return (
    <section
      className={cn(
        "relative flex min-h-[calc(100svh-var(--chrome-offset))] w-full flex-col justify-center overflow-hidden bg-bone-cream text-void-black",
        className
      )}
    >
      {/* Above the ribbon's stacking context, so a sticker that crosses the
          red tube is still a sticker stuck on top of the poster. */}
      <div aria-hidden className='pointer-events-none absolute inset-0 z-20'>
        <Sticker
          kind='coin'
          fill='taupe'
          rotate={8}
          className='top-[14%] right-[7%] hidden md:flex'
        />
        <Sticker
          kind='wallet'
          fill='black'
          rotate={-8}
          className='top-[34%] right-[4%] hidden md:flex'
        />
      </div>

      <div className='page-frame relative z-10 py-48 md:py-80'>
        <div className='relative'>
          <CropMarks className='-inset-8' />
          <p
            className='intro-rise eyebrow'
            style={{ "--intro-delay": "140ms" } as React.CSSProperties}
          >
            {eyebrow}
          </p>

          <div
            className='intro-rise relative mt-16 w-fit'
            style={{ "--intro-delay": "200ms" } as React.CSSProperties}
          >
            <Ribbon band={lines.length * leading[size]} className={sizeClass} />
            <h1
              className={cn(
                "display-type relative max-w-[12ch] text-void-black",
                sizeClass
              )}
              // Bowlby's caps overrun the line box. Two stacked words collide
              // at 0.8; the leading token gives them room without losing the
              // crush.
              style={
                multiLine
                  ? { lineHeight: "var(--display-stack-leading)" }
                  : undefined
              }
            >
              {lines.map((line) => (
                <span key={line} className='block'>
                  {line}
                </span>
              ))}
            </h1>
            <Sticker
              kind='rocket'
              fill='red'
              rotate={-12}
              className='-top-24 -right-56 md:-right-48'
            />
            <Sticker
              kind='check'
              fill='cream'
              rotate={10}
              className={cn(
                "-right-80 -bottom-8 hidden",
                // A one-line word is too short for two stickers stacked
                // beside it until the display step has grown.
                lines.length > 1 ? "md:flex" : "xl:flex"
              )}
            />
          </div>

          {children ? (
            <div
              className='intro-rise mt-24 max-w-[40rem]'
              style={{ "--intro-delay": "280ms" } as React.CSSProperties}
            >
              {children}
            </div>
          ) : null}
        </div>
      </div>

      <SheetIndex />
    </section>
  );
}
