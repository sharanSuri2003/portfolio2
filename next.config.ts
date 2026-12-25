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
};

export default nextConfig;
