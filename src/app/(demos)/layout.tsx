import type { Metadata } from "next";

import { NOINDEX_ROBOTS, SITE_URL } from "@/lib/demos";
import "./demos.css";

// Always render client demo routes dynamically so live /admin overrides
// (archive, expiry, passcode gate, visibility, visit tracking) apply instantly
// without rebuilding.
export const dynamic = "force-dynamic";

/**
 * Isolated root layout for standalone client demos under /demos/*.
 *
 * Intentionally carries NONE of the portfolio's chrome, fonts, PageWipe,
 * RevealObserver, or DESIGN.md CSS variables. Default robots metadata is
 * `noindex, nofollow` as a safety net even if a demo forgets to set its own.
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Client Preview",
    template: "%s",
  },
  robots: NOINDEX_ROBOTS,
};

export default function DemosRootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang='en'>
      <body className='min-h-dvh antialiased'>{children}</body>
    </html>
  );
}
