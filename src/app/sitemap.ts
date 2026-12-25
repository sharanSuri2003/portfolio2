import type { MetadataRoute } from "next";

import { getDemoUrl, SITE_URL } from "@/lib/demos";
import { getLiveSitemapDemos } from "@/lib/server/demos-store";

export const dynamic = "force-dynamic";

const PORTFOLIO_ROUTES = ["", "/work", "/projects", "/blog"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const portfolioEntries: MetadataRoute.Sitemap = PORTFOLIO_ROUTES.map(
    (route) => ({
      url: `${SITE_URL}${route}`,
    })
  );

  const demoEntries: MetadataRoute.Sitemap = getLiveSitemapDemos().map(
    (demo) => ({
      url: getDemoUrl(demo.slug),
      lastModified: demo.updatedAt,
    })
  );

  return [...portfolioEntries, ...demoEntries];
}
