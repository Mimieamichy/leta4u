import type { NextConfig } from "next";

const PRIVATE_PATHS = [
  "/journal/:path*",
  "/shared",
  "/photos",
  "/voice-notes",
  "/settings",
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return PRIVATE_PATHS.map((source) => ({
      source,
      headers: [
        {
          key: "Cache-Control",
          value: "no-store, no-cache, must-revalidate, private",
        },
        {
          key: "X-Robots-Tag",
          value: "noindex, nofollow, noarchive",
        },
      ],
    }));
  },
};

export default nextConfig;
