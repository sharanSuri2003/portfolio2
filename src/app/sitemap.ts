import type { MetadataRoute } from "next";

import { getDemoUrl, getSitemapDemos, SITE_URL } from "@/lib/demos";

export const dynamic = "force-static";

const PORTFOLIO_ROUTES = ["", "/work", "/projects", "/blog"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const portfolioEntries: MetadataRoute.Sitemap = PORTFOLIO_ROUTES.map(
    (route) => ({
      url: `${SITE_URL}${route}`,
    })
  );

  const demoEntries: MetadataRoute.Sitemap = getSitemapDemos().map((demo) => ({
    url: getDemoUrl(demo.slug),
    lastModified: demo.updatedAt,
  }));

  return [...portfolioEntries, ...demoEntries];
}
