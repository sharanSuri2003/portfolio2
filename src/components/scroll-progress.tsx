"use client";

import { useEffect, useState } from "react";

/**
 * Segmented 4px pixel-block reading progress bar pinned along the top edge
 * of the black marquee strip. Tracks scroll 1:1 and hides under reduced motion.
 */
export default function ScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div
      aria-hidden
      className='scroll-progress pointer-events-none absolute inset-x-0 top-0 z-10 h-[4px]'
    >
      <div
        className='h-full'
        style={{
          width: `${progress * 100}%`,
          backgroundImage:
            "repeating-linear-gradient(to right, var(--color-bone-cream) 0 6px, transparent 6px 8px)",
        }}
      />
    </div>
  );
}
