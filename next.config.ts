import type { NextConfig } from 'next';

const config: NextConfig = {
  turbopack: { root: __dirname },
  // 파이프라인 코드는 웹 번들에 넣지 않는다
  outputFileTracingExcludes: { '*': ['pipeline/**', 'prototype/**', 'docs/**'] },
  // SNS용 짧은 주소 → UTM이 붙은 홈으로 이동 (GA4에서 유입 경로 구분용)
  // permanent: false(307)라 나중에 목적지를 바꿔도 브라우저 캐시에 남지 않는다
  async redirects() {
    const utm = (source: string) =>
      `/?utm_source=${source}&utm_medium=social&utm_campaign=weekly_card`;
    return [
      { source: '/ig', destination: utm('instagram'), permanent: false },
      { source: '/th', destination: utm('threads'), permanent: false },
    ];
  },
  agentRules: false,
  experimental: { agentUpgrade: false },
} as NextConfig;
export default config;
