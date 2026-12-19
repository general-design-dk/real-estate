import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Footer } from '@/components/Footer';
import { Logo } from '@/components/Logo';
import './globals.css';

export const metadata: Metadata = {
  title: '쇼미더부동산 · 부동산 흐름을 한눈에',
  description: '흩어진 부동산 정보를 한눈에. 주간 변동률, 공포·과열 지수, 지역별 지도, 국평 최고가, 선행 신호를 한 페이지에서.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // 다크 모드는 아직 지원하지 않아 라이트로 고정한다. 지원할 때 data-theme을 지운다 (docs/design.md 2.5)
    <html lang="ko" data-theme="light">
      <head>
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
      </head>
      <body>
        <header className="site-header">
          <div className="wrap">
            <Link href="/" className="brand"><Logo className="logo" /><span>부동산 흐름을 한눈에</span></Link>
          </div>
        </header>
        {children}
        <Footer />
      </body>
    </html>
  );
}
