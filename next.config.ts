import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false, // uak owns AGENTS.md (word budget)
  // El host abre un lobby en un efecto; el doble montaje de Strict Mode (solo dev) abría dos.
  reactStrictMode: false,
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
