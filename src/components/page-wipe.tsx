"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * A flat Void Black sheet that pulls away to the right whenever the route
 * changes. Keying on the pathname remounts the node, which replays the CSS
 * curtain. The first document gets a longer pull so it reads as a load-in,
 * later navigations get the short, snappy turn.
 */
export default function PageWipe() {
  const pathname = usePathname();
  const isFirst = useRef(true);

  useEffect(() => {
    isFirst.current = false;
  }, []);

  return (
    <div
      key={pathname}
      aria-hidden
      data-first={isFirst.current ? "true" : "false"}
      className='page-wipe'
    />
  );
}
