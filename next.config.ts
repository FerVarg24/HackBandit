import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false, // uak owns AGENTS.md (word budget)
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
