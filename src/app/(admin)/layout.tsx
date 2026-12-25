import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";

import { NOINDEX_ROBOTS, SITE_URL } from "@/lib/demos";
import "./admin.css";

const inter = Inter({
  variable: "--font-admin-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-admin-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Admin Console",
    template: "%s · Admin Console",
  },
  description: "Private administration console.",
  robots: NOINDEX_ROBOTS,
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  colorScheme: "dark",
};

export default function AdminRootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang='en' className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className='min-h-dvh bg-zinc-950 text-zinc-100 antialiased selection:bg-zinc-200 selection:text-zinc-950'>
        {children}
      </body>
    </html>
  );
}
