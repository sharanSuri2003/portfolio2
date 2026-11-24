"use client";

import { useEffect, useRef, useState } from "react";
import type { Stat } from "@/lib/content";

/**
 * Four numbers as sticker cards, not a ticker. The figure uses the heading
 * step — the display face is reserved for the section word beside them.
 * Each card carries its ledger index.
 *
 * When the strip first comes into view, each figure rolls from zero to its
 * value on --ease-count over --dur-count. Both are read from CSS so the count
 * stays in step with the rest of the motion system. The final value is what
 * SSR renders, so the page is still correct without JS; reduced-motion
 * readers keep the static figure.
 */

/** Cubic-bezier solver: bisect on x, then evaluate y. Generic so the easing
 *  curve can come from a CSS token rather than being hard-coded twice. */
function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  return (t: number) => {
    let lo = 0;
    let hi = 1;
    let u = t;
    for (let i = 0; i < 18; i += 1) {
      u = (lo + hi) / 2;
      const x =
        3 * x1 * u * (1 - u) ** 2 + 3 * x2 * u ** 2 * (1 - u) + u ** 3;
      if (x < t) lo = u;
      else hi = u;
    }
    return 3 * y1 * u * (1 - u) ** 2 + 3 * y2 * u ** 2 * (1 - u) + u ** 3;
  };
}

function countTiming() {
  const styles = getComputedStyle(document.documentElement);
  const duration =
    Number.parseFloat(styles.getPropertyValue("--dur-count")) || 1600;
  const match = styles
    .getPropertyValue("--ease-count")
    .match(/cubic-bezier\(([^)]+)\)/);
  const parts = match
    ? match[1].split(",").map((n) => Number.parseFloat(n.trim()))
    : [0.25, 0.46, 0.45, 0.94];
  return {
    duration,
    ease: cubicBezier(parts[0], parts[1], parts[2], parts[3]),
  };
}

function AnimatedFigure({ stat, start }: { stat: Stat; start: boolean }) {
  const [value, setValue] = useState(stat.value);

  useEffect(() => {
    if (!start) return;
    if (
      document.visibilityState === "hidden" ||
      (typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    ) {
      setValue(stat.value);
      return;
    }

    const { duration, ease } = countTiming();
    const began = performance.now();
    let frame = 0;
    let sawFrame = false;

    // The figure is never seeded with 0 up front: SSR's final value stays on
    // screen until the first frame actually arrives. If frames are throttled
    // (a background tab), the safety timeout lands on the final value instead
    // of leaving the ledger stranded mid-roll.
    const tick = (now: number) => {
      sawFrame = true;
      const t = Math.min(1, (now - began) / duration);
      setValue(stat.value * ease(t));
      if (t < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    const safety = window.setTimeout(
      () => {
        if (!sawFrame) cancelAnimationFrame(frame);
        setValue(stat.value);
      },
      duration + 250
    );

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(safety);
    };
  }, [start, stat.value]);

  const digits =
    stat.decimals != null
      ? value.toFixed(stat.decimals)
      : String(Math.round(value));
  return <>{`${stat.prefix ?? ""}${digits}${stat.suffix ?? ""}`}</>;
}

export default function StatLedger({ stats }: { stats: Stat[] }) {
  const ledger = useRef<HTMLUListElement>(null);
  const [start, setStart] = useState(false);

  useEffect(() => {
    const el = ledger.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setStart(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setStart(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <ul
      ref={ledger}
      className='grid grid-cols-1 gap-12 sm:grid-cols-2 xl:grid-cols-4'
    >
      {stats.map((stat, index) => (
        <li key={stat.label} className='sticker-card'>
          <div className='flex items-start justify-between gap-8'>
            <p className='text-heading font-bold tracking-[-0.01em] tabular-nums'>
              <AnimatedFigure stat={stat} start={start} />
            </p>
            <p className='eyebrow pt-8'>{String(index + 1).padStart(2, "0")}</p>
          </div>
          <p className='eyebrow mt-12'>{stat.label}</p>
          <p className='mt-8 text-caption'>{stat.note}</p>
        </li>
      ))}
    </ul>
  );
}
