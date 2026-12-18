import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Do not generate AGENTS.md on `next dev`; CLAUDE.md is the agent doc.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
