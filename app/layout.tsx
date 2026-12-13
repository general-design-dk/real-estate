import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Nav } from '@/components/Nav';
import './globals.css';

export const metadata: Metadata = {
  title: '쇼미더부동산 · 부동산 흐름을 한눈에',
  description: '흩어진 부동산 정보를 한눈에. 주간 변동률, 공포·과열 지수, 지역별 지도, 국평 최고가, 선행 신호를 한 페이지에서.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
      </head>
      <body>
        <header className="site-header">
          <div className="wrap">
            <Link href="/" className="brand"><b>쇼미더부동산</b><span>부동산 흐름을 한눈에</span></Link>
            <Nav />
          </div>
        </header>
        {children}
        <footer className="site-footer">
          <div className="wrap">
            출처: 한국부동산원 R-ONE, 국토교통부 실거래가(공공데이터포털), 한국은행 ECOS, 국토교통부 미분양·주택건설실적(KOSIS). 모든 항목에 기준일을 표시해요.
            <br />이 페이지는 공개 통계를 모아 보여줄 뿐 투자 조언이 아닙니다.
          </div>
        </footer>
      </body>
    </html>
  );
}
