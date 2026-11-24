"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Adds `is-visible` to each `.reveal` band as it enters the viewport. The
 * hidden starting state is gated on `@media (scripting: enabled)`, so an
 * export viewed without JS shows every band. A scroll/resize listener rather
 * than an IntersectionObserver keeps this dependency-free and means there is
 * no timeout that could pre-reveal a band the reader hasn't reached yet.
 */
export default function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const check = () => {
      document
        .querySelectorAll<HTMLElement>(".reveal:not(.is-visible)")
        .forEach((el) => {
          const rect = el.getBoundingClientRect();
          // Monotonic: once a band's top has entered (or passed) the viewport
          // it is revealed for good, so a fast jump can't strand one hidden.
          if (rect.top < window.innerHeight - 40) {
            el.classList.add("is-visible");
          }
        });
    };

    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [pathname]);

  return null;
}
