import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  // For parallel `next dev` only; never set NEXT_DIST_DIR for `next build`.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  // `next dev` would otherwise write an AGENTS.md into the repo root.
  agentRules: false,
  devIndicators: false,
  experimental: { agentUpgrade: false },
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
