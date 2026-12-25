import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "404 · Not Found",
  description: "Nothing is pinned at this address.",
  robots: { index: false, follow: false },
};

/**
 * Catch-all fallback for unmatched routes outside `/demos/*`.
 * Required because the app uses multiple root layouts (`(portfolio)` and `(demos)`),
 * which otherwise causes Next.js to fall back to its default unstyled `/_not-found`.
 */
export default function PortfolioCatchAllNotFound() {
  notFound();
}
