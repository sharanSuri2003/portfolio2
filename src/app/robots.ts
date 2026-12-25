import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/demos";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Keep raw static demo bundle folders out of search indexes directly;
      // individual /demos/<slug> pages control indexing via meta robots tags.
      disallow: ["/demo-bundles/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
