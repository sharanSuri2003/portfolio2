import { cn } from "@/lib/utils";

/**
 * Pixel-art registration corner brackets. Drawn in currentColor on a strict
 * integer SVG pixel grid (2px arms + a nested 2px corner pixel) so they read
 * as crisp drafting reticles on Bone Cream, Ash Taupe, and Void Black bands.
 */
function Corner({
  position,
  flipX = false,
  flipY = false,
}: {
  position: string;
  flipX?: boolean;
  flipY?: boolean;
}) {
  return (
    <svg
      viewBox='0 0 14 14'
      width={14}
      height={14}
      shapeRendering='crispEdges'
      fill='currentColor'
      className={cn("pixel-crisp absolute", position)}
      style={{
        transform: `scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})`,
      }}
    >
      <rect x='0' y='0' width='12' height='2' />
      <rect x='0' y='0' width='2' height='12' />
      <rect x='4' y='4' width='2' height='2' />
    </svg>
  );
}

export default function CropMarks({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("pointer-events-none absolute z-0", className)}
    >
      <Corner position='top-0 left-0' />
      <Corner position='top-0 right-0' flipX />
      <Corner position='bottom-0 left-0' flipY />
      <Corner position='bottom-0 right-0' flipX flipY />
    </span>
  );
}
