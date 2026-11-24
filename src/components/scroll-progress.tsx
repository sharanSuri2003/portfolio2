"use client";

import { useEffect, useState } from "react";

/**
 * A reading-progress hairline pinned to the top edge of the chrome, drawn in
 * Bone Cream on the black marquee. It is scroll-linked — direct manipulation,
 * not a loop and not a reveal: nothing is hidden or translated. Hidden
 * entirely under prefers-reduced-motion.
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
      className='scroll-progress pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px]'
    >
      <div
        className='h-full bg-bone-cream'
        style={{ width: `${progress * 100}%` }}
      />
    </div>
  );
}
