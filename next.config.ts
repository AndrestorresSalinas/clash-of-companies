import type { NextConfig } from "next";

// GitHub Pages build: a fully static site served from /<repo-name>/
const isStatic = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  ...(isStatic ? { output: "export" as const, basePath, trailingSlash: true, images: { unoptimized: true } } : { cacheComponents: true, partialPrefetching: true }),
  allowedDevOrigins: ["127.0.0.1"],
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
