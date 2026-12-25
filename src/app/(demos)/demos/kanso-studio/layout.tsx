import type { ReactNode } from "react";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";

import "./kanso.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-kanso-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-kanso-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

/**
 * Demo-scoped layout for Kanso Studio.
 * Loads its own Google Fonts and stylesheet completely independent of the
 * portfolio's fonts, colors, and chrome.
 */
export default function KansoLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${cormorant.variable} ${jakarta.variable}`}>
      {children}
    </div>
  );
}
