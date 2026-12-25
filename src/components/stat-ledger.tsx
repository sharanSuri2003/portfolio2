"use client";

import { useEffect, useRef, useState } from "react";
import type { Stat } from "@/lib/content";

/**
 * Four numbers as retro scoreboard cartridge cards. Figures use the Jersey 10
 * pixel display face at scoreboard scale and roll from zero when the strip
 * first enters view. SSR renders the final value so JS-less and reduced-motion
 * readers always see exact numbers.
 */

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
    Number.parseFloat(styles.getPropertyValue("--dur-count")) || 1400;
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
      className='grid grid-cols-1 gap-16 sm:grid-cols-2 xl:grid-cols-4'
    >
      {stats.map((stat, index) => (
        <li key={stat.label} className='sticker-card flex flex-col'>
          <div className='flex items-start justify-between gap-8'>
            <p className='pixel-figure text-[clamp(52px,4.5vw,72px)]'>
              <AnimatedFigure stat={stat} start={start} />
            </p>
            <p className='eyebrow border-2 border-void-black px-8 py-4'>
              {String(index + 1).padStart(2, "0")}
            </p>
          </div>
          <div aria-hidden className='pixel-rule my-12 w-full' />
          <p className='eyebrow'>{stat.label}</p>
          <p className='mt-8 text-caption'>{stat.note}</p>
        </li>
      ))}
    </ul>
  );
}
