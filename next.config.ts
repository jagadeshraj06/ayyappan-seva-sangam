import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Private CRM needs fresh DB data every request; Cache Components is not a fit.
  cacheComponents: false,
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
