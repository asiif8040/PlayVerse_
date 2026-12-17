import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@playverse/shared-types",
    "@playverse/game-registry",
    "@playverse/game-core",
    "@playverse/game-utils",
  ],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
