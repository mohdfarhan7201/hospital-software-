import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.VERCEL ? ".next" : "build_next",
  // Bundle the MongoDB driver instead of linking to it: the link needs a junction,
  // which FAT32/exFAT drives (pen drives) cannot create.
  transpilePackages: ["mongodb"],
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
