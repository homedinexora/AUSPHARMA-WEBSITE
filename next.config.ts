import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // CoA / insert PDFs go through admin server actions; Vercel caps request bodies at 4.5 MB.
    serverActions: { bodySizeLimit: "4mb" },
  },
  // QR URLs are printed on packs and must keep working forever. A GTIN that was replaced redirects to its successor.
  async redirects() {
    return [
      // Telartan Beta moved to the 10's pack GTIN on 2026-12-03.
      { source: "/8906219880131", destination: "/8906219880322", permanent: true },
      { source: "/8906219880131/:batch", destination: "/8906219880322/:batch", permanent: true },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
