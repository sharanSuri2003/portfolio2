import { cn } from "@/lib/utils";

/**
 * Hand-crafted 16x16 pixel-art cartridge stamp tiles.
 * Kept strictly orthogonal to the pixel grid (0deg) so every SVG pixel edge
 * stays razor sharp; `rotate` still seeds deterministic desynchronised stepped
 * sprite bobbing so the stickers never bounce in unison.
 */

export type StickerKind = "rocket" | "coin" | "wallet" | "check";
export type StickerFill = "red" | "cream" | "taupe" | "black";

const fillClass: Record<StickerFill, string> = {
  red: "bg-alarm-red text-void-black border-void-black shadow-[4px_4px_0_#000000]",
  cream: "bg-bone-cream text-void-black border-void-black shadow-[4px_4px_0_#000000]",
  taupe: "bg-ash-taupe text-void-black border-void-black shadow-[4px_4px_0_#000000]",
  black: "bg-void-black text-bone-cream border-bone-cream shadow-[4px_4px_0_#c3bdb3]",
};

function Glyph({ kind }: { kind: StickerKind }) {
  if (kind === "rocket") {
    return (
      <svg
        viewBox='0 0 16 16'
        className='pixel-crisp h-[62%] w-[62%]'
        shapeRendering='crispEdges'
        fill='currentColor'
        aria-hidden
      >
        <rect x='7' y='0' width='2' height='1' />
        <rect x='6' y='1' width='4' height='1' />
        <rect x='5' y='2' width='6' height='2' />
        <rect x='4' y='4' width='8' height='1' />
        {/* Hollow 2x2 pixel porthole */}
        <rect x='4' y='5' width='3' height='2' />
        <rect x='9' y='5' width='3' height='2' />
        <rect x='4' y='7' width='8' height='1' />
        <rect x='3' y='8' width='10' height='1' />
        {/* Swept pixel fins + core */}
        <rect x='2' y='9' width='3' height='1' />
        <rect x='6' y='9' width='4' height='4' />
        <rect x='11' y='9' width='3' height='1' />
        <rect x='2' y='10' width='2' height='1' />
        <rect x='12' y='10' width='2' height='1' />
        <rect x='2' y='11' width='1' height='1' />
        <rect x='13' y='11' width='1' height='1' />
        {/* Pixel thruster exhaust */}
        <rect x='5' y='13' width='1' height='1' />
        <rect x='7' y='13' width='2' height='1' />
        <rect x='10' y='13' width='1' height='1' />
        <rect x='6' y='14' width='1' height='1' />
        <rect x='9' y='14' width='1' height='1' />
        <rect x='7' y='15' width='2' height='1' />
      </svg>
    );
  }

  if (kind === "coin") {
    return (
      <svg
        viewBox='0 0 16 16'
        className='pixel-crisp h-[64%] w-[64%]'
        shapeRendering='crispEdges'
        fill='currentColor'
        aria-hidden
      >
        {/* Stepped octagonal coin outer rim */}
        <rect x='5' y='0' width='6' height='1' />
        <rect x='3' y='1' width='2' height='1' />
        <rect x='11' y='1' width='2' height='1' />
        <rect x='2' y='2' width='1' height='1' />
        <rect x='13' y='2' width='1' height='1' />
        <rect x='1' y='3' width='1' height='2' />
        <rect x='14' y='3' width='1' height='2' />
        <rect x='0' y='5' width='1' height='6' />
        <rect x='15' y='5' width='1' height='6' />
        <rect x='1' y='11' width='1' height='2' />
        <rect x='14' y='11' width='1' height='2' />
        <rect x='2' y='13' width='1' height='1' />
        <rect x='13' y='13' width='1' height='1' />
        <rect x='3' y='14' width='2' height='1' />
        <rect x='11' y='14' width='2' height='1' />
        <rect x='5' y='15' width='6' height='1' />
        {/* Inner coin bevel */}
        <rect x='5' y='2' width='6' height='1' />
        <rect x='3' y='3' width='2' height='1' />
        <rect x='11' y='3' width='2' height='1' />
        <rect x='2' y='4' width='1' height='8' />
        <rect x='13' y='4' width='1' height='8' />
        <rect x='3' y='12' width='2' height='1' />
        <rect x='11' y='12' width='2' height='1' />
        <rect x='5' y='13' width='6' height='1' />
        {/* Crisp pixel $ emblem */}
        <rect x='7' y='4' width='2' height='1' />
        <rect x='6' y='5' width='4' height='1' />
        <rect x='6' y='6' width='2' height='1' />
        <rect x='6' y='7' width='4' height='1' />
        <rect x='8' y='8' width='2' height='1' />
        <rect x='6' y='9' width='4' height='1' />
        <rect x='7' y='10' width='2' height='1' />
      </svg>
    );
  }

  if (kind === "wallet") {
    return (
      <svg
        viewBox='0 0 16 16'
        className='pixel-crisp h-[64%] w-[64%]'
        shapeRendering='crispEdges'
        fill='currentColor'
        aria-hidden
      >
        <rect x='2' y='2' width='12' height='1' />
        <rect x='1' y='3' width='1' height='10' />
        <rect x='14' y='3' width='1' height='10' />
        <rect x='2' y='4' width='12' height='1' />
        {/* Side clasp pocket */}
        <rect x='10' y='6' width='4' height='1' />
        <rect x='9' y='7' width='1' height='3' />
        <rect x='11' y='8' width='2' height='1' />
        <rect x='10' y='10' width='4' height='1' />
        {/* Pixel stitching */}
        <rect x='3' y='11' width='2' height='1' />
        <rect x='6' y='11' width='2' height='1' />
        <rect x='9' y='11' width='2' height='1' />
        <rect x='2' y='13' width='12' height='1' />
      </svg>
    );
  }

  return (
    <svg
      viewBox='0 0 16 16'
      className='pixel-crisp h-[62%] w-[62%]'
      shapeRendering='crispEdges'
      fill='currentColor'
      aria-hidden
    >
      <rect x='13' y='2' width='2' height='1' />
      <rect x='12' y='3' width='3' height='1' />
      <rect x='11' y='4' width='3' height='1' />
      <rect x='10' y='5' width='3' height='1' />
      <rect x='9' y='6' width='3' height='1' />
      <rect x='1' y='7' width='2' height='1' />
      <rect x='8' y='7' width='3' height='1' />
      <rect x='1' y='8' width='3' height='1' />
      <rect x='7' y='8' width='3' height='1' />
      <rect x='2' y='9' width='3' height='1' />
      <rect x='6' y='9' width='3' height='1' />
      <rect x='3' y='10' width='5' height='1' />
      <rect x='4' y='11' width='3' height='1' />
      <rect x='5' y='12' width='1' height='1' />
    </svg>
  );
}

export default function Sticker({
  kind,
  fill,
  rotate = 0,
  className,
}: {
  kind: StickerKind;
  fill: StickerFill;
  /** Seeds deterministic stepped-animation offset; tile stays pixel-aligned. */
  rotate?: number;
  className?: string;
}) {
  const seed = Math.abs(rotate) + kind.length * 3;
  const delay = (seed % 7) * 0.32;
  const duration = 2.4 + (seed % 4) * 0.45;

  return (
    <span
      aria-hidden
      className={cn(
        "sticker-float absolute z-0 flex size-[58px] items-center justify-center border-2 md:size-[76px]",
        fillClass[fill],
        "in-[.band-black]:border-bone-cream in-[.band-black]:shadow-[4px_4px_0_#c3bdb3]",
        className
      )}
      style={
        {
          "--sticker-rot": "0deg",
          "--float-delay": `${delay.toFixed(2)}s`,
          "--float-duration": `${duration.toFixed(2)}s`,
        } as React.CSSProperties
      }
    >
      {/* Subtle 2px solid inner corner pixel pips for authentic cartridge badge detail */}
      <span className='pointer-events-none absolute top-[4px] left-[4px] size-[2px] bg-current' />
      <span className='pointer-events-none absolute right-[4px] bottom-[4px] size-[2px] bg-current' />
      <Glyph kind={kind} />
    </span>
  );
}
