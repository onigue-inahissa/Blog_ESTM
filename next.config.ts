import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the project's concise pedagogical AGENTS.md under explicit control.
  agentRules: false,
  cacheComponents: false,
  partialPrefetching: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
