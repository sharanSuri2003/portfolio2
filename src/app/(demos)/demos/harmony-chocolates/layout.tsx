import type { ReactNode } from "react";
import { Instrument_Sans, Pixelify_Sans, Shrikhand } from "next/font/google";

import "./harmony.css";

const shrikhand = Shrikhand({
  variable: "--font-hc-display",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  variable: "--font-hc-body",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

const pixelifySans = Pixelify_Sans({
  variable: "--font-hc-pixel",
  subsets: ["latin"],
  weight: ["500", "700"],
  display: "swap",
});

/**
 * Demo-scoped layout for Harmony Chocolates (/demos/harmony-chocolates).
 * Loads Shrikhand, Instrument Sans, and Pixelify Sans cleanly via next/font
 * and keeps all custom styling strictly scoped to this client concept.
 */
export default function HarmonyChocolatesLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div
      className={`${shrikhand.variable} ${instrumentSans.variable} ${pixelifySans.variable}`}
    >
      {children}
    </div>
  );
}
