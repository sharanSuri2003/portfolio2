import { cn } from "@/lib/utils";

/**
 * The signature Alarm Red ribbon re-authored as a crisp stepped pixel-art
 * staircase banner with a 1-bit Bayer dither shadow edge.
 *
 * Measured in the headline's own `em`, so it tracks the display word at every
 * viewport width, stays strictly inside the headline band (never under the
 * eyebrow or tagline), and steps diagonally out the top-right corner.
 */

// ViewBox units per em (7.2em × 3em, centred at y = 300).
const U = 200;
const MID = 300;
const CELL = 24;

type PixelCol = {
  x: number;
  y: number;
  h: number;
  dither: boolean;
};

function buildSteppedRibbon(band: number): PixelCol[] {
  const bandHeight = band * U;
  // Cap thickness to 4 pixel rows (96 units) so multi-line display titles stay legible.
  const rows = Math.max(3, Math.min(4, Math.round((bandHeight * 0.45) / CELL)));
  const h = rows * CELL;
  const swing = Math.min(2, Math.max(1, Math.round(((bandHeight - h) * 0.25) / CELL)));

  const cols: PixelCol[] = [];
  const baseRow = Math.round((MID - h / 2) / CELL);

  // Single-word lg heroes have a wider em, so start the staircase climb
  // earlier in viewBox space so the diagonal exit stays visible on desktop.
  const isSingleLine = band <= 1.0;
  const climbStart = isSingleLine ? 24 : 38;
  const dipStart = isSingleLine ? 12 : 22;
  const plateauStart = isSingleLine ? 2 : 6;
  const riseStart = isSingleLine ? -4 : -6;

  // Span from far off-left (-1152) across the headline and climbing out top-right (+2160).
  for (let i = -48; i <= 90; i += 1) {
    const x = i * CELL;
    let rowOffset = 0;

    if (i < riseStart) {
      // Flat lead-in from the left bleed edge.
      rowOffset = swing;
    } else if (i < plateauStart) {
      // Gentle stepped rise across the first half of the headline.
      const progress = (i - riseStart) / (plateauStart - riseStart);
      rowOffset = Math.round(swing - progress * (swing * 2));
    } else if (i < dipStart) {
      // Crisp plateau behind the core word.
      rowOffset = -swing;
    } else if (i < climbStart - 4) {
      // Stepped dip toward the end of the headline.
      const progress = (i - dipStart) / (climbStart - 4 - dipStart);
      rowOffset = Math.round(-swing + progress * (swing * 2));
    } else if (i < climbStart) {
      // Short horizontal landing before the climb.
      rowOffset = swing;
    } else {
      // Classic 16-bit 2:1 staircase climb exiting top-right.
      const step = Math.floor((i - climbStart) * 0.9);
      rowOffset = swing - step;
    }

    cols.push({
      x,
      y: (baseRow + rowOffset) * CELL,
      h,
      dither: Math.abs(i) % 2 === 0,
    });
  }

  return cols;
}

export default function Ribbon({
  band,
  className,
}: {
  band: number;
  /** Must carry the headline's font-size class so `em` resolves to it. */
  className?: string;
}) {
  const cols = buildSteppedRibbon(band);

  return (
    <svg
      aria-hidden
      className={cn(
        "ribbon-drift pixel-crisp pointer-events-none absolute top-1/2 left-0 h-[3em] w-[7.2em] -translate-y-1/2 overflow-visible",
        className
      )}
      viewBox='0 0 1440 600'
      shapeRendering='crispEdges'
      fill='none'
    >
      {/* 1-bit Void Black dithered underside fringe */}
      <g fill='#000000'>
        {cols.map((col) => (
          <g key={`sh-${col.x}`}>
            <rect x={col.x} y={col.y + col.h} width={CELL + 1} height={6} />
            {col.dither ? (
              <rect x={col.x} y={col.y + col.h + 6} width={CELL} height={6} />
            ) : null}
          </g>
        ))}
      </g>

      {/* Main Alarm Red stepped pixel ribbon body */}
      <g fill='#ff4034'>
        {cols.map((col) => (
          <rect
            key={`rd-${col.x}`}
            x={col.x}
            y={col.y}
            width={CELL + 1}
            height={col.h}
          />
        ))}
      </g>

      {/* Subtle Bone Cream specular pixel pips along the top edge for retro cartridge depth */}
      <g fill='#ebe4d8'>
        {cols.map((col, idx) =>
          idx % 4 === 0 ? (
            <rect
              key={`hi-${col.x}`}
              x={col.x + 6}
              y={col.y + 6}
              width={10}
              height={6}
            />
          ) : null
        )}
      </g>
    </svg>
  );
}
