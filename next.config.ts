import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produces a self-contained Node.js server in .next/standalone for VPS deploys.
  output: "standalone",
  // Nginx handles gzip compression at the reverse proxy layer.
  compress: false,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  // The dev-tools badge paints a stray dark disc into gauntlet captures — off.
  devIndicators: false,
  async headers() {
    const privateAdminHeaders = [
      {
        key: "X-Robots-Tag",
        value: "noindex, nofollow, noarchive",
      },
      {
        key: "Cache-Control",
        value: "no-store, no-cache, must-revalidate",
      },
      {
        key: "Referrer-Policy",
        value: "no-referrer",
      },
      {
        key: "X-Frame-Options",
        value: "DENY",
      },
    ];

    return [
      { source: "/login", headers: privateAdminHeaders },
      { source: "/admin", headers: privateAdminHeaders },
      { source: "/admin/:path*", headers: privateAdminHeaders },
      { source: "/api/admin/:path*", headers: privateAdminHeaders },
      { source: "/api/auth/:path*", headers: privateAdminHeaders },
    ];
  },
};

export default nextConfig;
