import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/demos";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Keep raw static demo bundle folders and private admin/auth routes
      // out of search indexes. Individual /demos/<slug> pages control indexing
      // dynamically via meta robots tags.
      disallow: [
        "/demo-bundles/",
        "/login",
        "/admin",
        "/admin/",
        "/api/admin/",
        "/api/auth/",
        "/api/demos/",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
