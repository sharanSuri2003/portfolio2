import CropMarks from "@/components/crop-marks";
import Ribbon from "@/components/ribbon";
import SheetIndex from "@/components/sheet-index";
import Sticker from "@/components/sticker";
import { cn } from "@/lib/utils";

/**
 * The opening cartridge sheet. Bone-cream pixel dot-matrix paper, stepped
 * Alarm Red pixel ribbon behind monumental Jersey 10 lettering, crisp 16x16
 * pixel-art sprites in the margins, and the RPG-style Contents index pinned
 * lower-right.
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
        "pixel-canvas-dots relative flex min-h-[calc(100svh-var(--chrome-offset))] w-full flex-col justify-center overflow-hidden bg-bone-cream text-void-black",
        className
      )}
    >
      {/* Above the ribbon's stacking context so pixel sprites stay crisp on top. */}
      <div aria-hidden className='pointer-events-none absolute inset-0 z-20'>
        <Sticker
          kind='coin'
          fill='taupe'
          rotate={8}
          className='top-[12%] right-[7%] hidden md:flex'
        />
        <Sticker
          kind='wallet'
          fill='black'
          rotate={-8}
          className='top-[31%] right-[4%] hidden md:flex'
        />
      </div>

      <div className='page-frame relative z-10 py-48 md:py-80'>
        <div className='relative'>
          <CropMarks className='-inset-8' />
          <p
            className='intro-rise eyebrow flex items-center gap-8'
            style={{ "--intro-delay": "120ms" } as React.CSSProperties}
          >
            <span
              aria-hidden
              className='inline-block size-[8px] flex-none bg-alarm-red'
            />
            {eyebrow}
          </p>

          <div
            className='intro-rise relative mt-16 w-fit'
            style={{ "--intro-delay": "180ms" } as React.CSSProperties}
          >
            <Ribbon band={lines.length * leading[size]} className={sizeClass} />
            <h1
              className={cn(
                "display-type display-pixel-lift relative max-w-[12ch] text-void-black",
                sizeClass
              )}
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
              className='-top-8 left-[calc(100%+16px)] sm:-top-16 sm:left-[calc(100%+20px)]'
            />
            <Sticker
              kind='check'
              fill='cream'
              rotate={10}
              className={cn(
                "bottom-4 left-[calc(100%+28px)] hidden",
                lines.length > 1 ? "md:flex" : "xl:flex"
              )}
            />
          </div>

          {children ? (
            <div
              className='intro-rise mt-24 max-w-[40rem]'
              style={{ "--intro-delay": "240ms" } as React.CSSProperties}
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
