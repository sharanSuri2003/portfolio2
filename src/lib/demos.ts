import type { Metadata, Viewport } from "next";

/**
 * Single source of truth for standalone client demos hosted at /demos/<slug>.
 *
 * Privacy & SEO defaults:
 * - New demos should use `visibility: "unlisted"` and omit `indexable` (or set
 *   it to `false`). That keeps them out of main portfolio nav, /demos, and
 *   sitemap.xml, and emits `noindex, nofollow` robots metadata.
 * - Set `visibility: "public"` on an `"active"` demo to opt into /demos
 *   listing, sitemap.xml inclusion, and search-engine indexing (unless
 *   `indexable: false` is also set).
 * - Draft and archived demos are never indexed or publicly listed.
 */

export const SITE_URL = "https://sharansuri.in";
export const DEMOS_BASE_PATH = "/demos";

export type DemoKind = "react" | "static";
export type DemoStatus = "draft" | "active" | "archived";
export type DemoVisibility = "unlisted" | "public";

export type DemoMeta = {
  /** URL segment under /demos/<slug> (lowercase kebab-case). */
  slug: string;
  /** Document title shown in browser tabs and share cards. */
  title: string;
  /** Client or organization name. */
  client: string;
  /** Concise summary for metadata and internal tracking. */
  description: string;
  /** Native Next.js/React route or static HTML/CSS/JS bundle framed at /demos/<slug>. */
  kind: DemoKind;
  /** Lifecycle state. "archived" swaps the live preview for a neutral archived screen. */
  status: DemoStatus;
  /**
   * "unlisted" (default): excluded from /demos listing and sitemap.xml.
   * "public": shown on /demos and eligible for sitemap.xml when active.
   */
  visibility: DemoVisibility;
  /**
   * Explicit search-engine indexing override for active demos.
   * Defaults to `false` when unlisted and `true` when public.
   * Draft and archived demos are always `noindex, nofollow`.
   */
  indexable?: boolean;
  /** ISO date string (YYYY-MM-DD). */
  createdAt: string;
  /** ISO date string (YYYY-MM-DD). */
  updatedAt: string;
  /** Entry HTML path under public/, e.g. "/demo-bundles/<slug>/index.html" (required for kind: "static"). */
  bundlePath?: string;
  /** Optional custom OpenGraph image path, e.g. "/demos/<slug>/og.png". */
  ogImage?: string;
  /** Optional custom favicon path, e.g. "/demos/<slug>/favicon.ico". */
  favicon?: string;
  /** Optional browser themeColor override. */
  themeColor?: string;
  /** Optional colorScheme hint ("light" | "dark" | "normal"). */
  colorScheme?: Viewport["colorScheme"];
  /** Optional internal tags (not exposed on unlisted demos). */
  tags?: string[];
};

/**
 * Registered client demos.
 * Keep the marker comment above the closing bracket so `npm run new-demo`
 * can append new entries cleanly.
 */
export const demos: DemoMeta[] = [
  {
    slug: "kanso-studio",
    title: "Kanso Studio — Architectural Interiors",
    client: "Kanso Architectural Studio",
    description:
      "Interactive dark-mode editorial concept for an architectural interiors practice with lighting mood presets and project previews.",
    kind: "react",
    status: "active",
    visibility: "unlisted",
    createdAt: "2026-12-25",
    updatedAt: "2026-12-25",
    themeColor: "#0c0f0e",
    colorScheme: "dark",
    tags: ["example", "architecture", "react"],
  },
  {
    slug: "verve-static",
    title: "Verve Roasters — Seasonal Subscription Preview",
    client: "Verve Coffee Roasters",
    description:
      "Self-contained static HTML/CSS/JS landing page demo with an interactive roast cadence calculator.",
    kind: "static",
    status: "active",
    visibility: "unlisted",
    createdAt: "2026-12-25",
    updatedAt: "2026-12-25",
    bundlePath: "/demo-bundles/verve-static/index.html",
    themeColor: "#fbf8f3",
    colorScheme: "light",
    tags: ["example", "static-bundle", "ecommerce"],
  },
  {
    slug: "harmony-chocolates",
    title: "Harmony Chocolates — Storefront Concept",
    client: "Harmony Chocolates",
    description:
      "Interactive storefront revamp concept for Harmony Chocolates by Aayush Sapra featuring an auto-cycling flavour stage, custom 3-slot hamper builder, makhana pairings, and animated cart drawer.",
    kind: "react",
    status: "active",
    visibility: "unlisted",
    createdAt: "2026-12-25",
    updatedAt: "2026-12-25",
    themeColor: "#241418",
    colorScheme: "dark",
    tags: ["storefront", "food-and-beverage", "ecommerce"],
  },
  // __NEW_DEMO_ENTRY__
];

export function getDemoPath(slug: string): string {
  return `${DEMOS_BASE_PATH}/${slug}`;
}

export function getDemoUrl(slug: string): string {
  return `${SITE_URL}${getDemoPath(slug)}`;
}

export function getDemoBySlug(slug: string): DemoMeta | undefined {
  return demos.find((demo) => demo.slug === slug);
}

export function getDemoBySlugOrThrow(slug: string): DemoMeta {
  const demo = getDemoBySlug(slug);
  if (!demo) {
    throw new Error(
      `Demo "${slug}" is not registered in src/lib/demos.ts. Add a DemoMeta entry before rendering this route.`
    );
  }
  return demo;
}

export function isDemoIndexable(demo: DemoMeta): boolean {
  if (demo.status !== "active") {
    return false;
  }
  if (typeof demo.indexable === "boolean") {
    return demo.indexable;
  }
  return demo.visibility === "public";
}

export function isDemoPubliclyListed(demo: DemoMeta): boolean {
  return demo.status === "active" && demo.visibility === "public";
}

export function isDemoInSitemap(demo: DemoMeta): boolean {
  return isDemoPubliclyListed(demo) && isDemoIndexable(demo);
}

export function getPublicDemos(): DemoMeta[] {
  return demos.filter(isDemoPubliclyListed);
}

export function getSitemapDemos(): DemoMeta[] {
  return demos.filter(isDemoInSitemap);
}

export const NOINDEX_ROBOTS: NonNullable<Metadata["robots"]> = {
  index: false,
  follow: false,
  nocache: true,
  googleBot: {
    index: false,
    follow: false,
    noimageindex: true,
  },
};

export function buildDemoMetadata(
  demoOrSlug: DemoMeta | string,
  overrides?: Partial<Metadata>
): Metadata {
  const demo =
    typeof demoOrSlug === "string"
      ? getDemoBySlugOrThrow(demoOrSlug)
      : demoOrSlug;
  const indexable = isDemoIndexable(demo);
  const path = getDemoPath(demo.slug);
  const url = getDemoUrl(demo.slug);
  const archivedTitle =
    demo.status === "archived" ? `${demo.title} (Archived)` : demo.title;

  return {
    title: archivedTitle,
    description: demo.description,
    alternates: indexable ? { canonical: path } : undefined,
    icons: demo.favicon ? { icon: demo.favicon } : undefined,
    openGraph: {
      type: "website",
      url,
      title: archivedTitle,
      description: demo.description,
      ...(demo.ogImage ? { images: [{ url: demo.ogImage }] } : {}),
    },
    twitter: {
      card: demo.ogImage ? "summary_large_image" : "summary",
      title: archivedTitle,
      description: demo.description,
      ...(demo.ogImage ? { images: [demo.ogImage] } : {}),
    },
    robots: indexable ? { index: true, follow: true } : NOINDEX_ROBOTS,
    ...overrides,
  };
}

export function buildDemoViewport(
  demoOrSlug: DemoMeta | string,
  overrides?: Partial<Viewport>
): Viewport {
  const demo =
    typeof demoOrSlug === "string"
      ? getDemoBySlugOrThrow(demoOrSlug)
      : demoOrSlug;

  return {
    ...(demo.themeColor ? { themeColor: demo.themeColor } : {}),
    ...(demo.colorScheme ? { colorScheme: demo.colorScheme } : {}),
    ...overrides,
  };
}
