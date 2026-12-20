import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: [
    "@ai-video-studio/shared-types",
    "@ai-video-studio/validation",
    "@ai-video-studio/studio-config",
    "@ai-video-studio/billing",
    "@ai-video-studio/database",
    "@ai-video-studio/ai-providers",
    "@ai-video-studio/ai-orchestrator",
    "@ai-video-studio/video-engine",
  ],
};

export default nextConfig;
