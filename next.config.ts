import type { NextConfig } from 'next';

const config: NextConfig = {
  turbopack: { root: __dirname },
  // 파이프라인 코드는 웹 번들에 넣지 않는다
  outputFileTracingExcludes: { '*': ['pipeline/**', 'prototype/**', 'docs/**'] },
  agentRules: false,
  experimental: { agentUpgrade: false },
} as NextConfig;
export default config;
