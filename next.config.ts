import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,

  serverExternalPackages: ["pdf-parse"],

  outputFileTracingIncludes: {
    "/api/*": [
      "./node_modules/onnxruntime-node/bin/napi-v3/linux/x64/**/*",
    ],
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