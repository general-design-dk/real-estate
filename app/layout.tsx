import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Analytics } from '@/components/Analytics';
import { Footer } from '@/components/Footer';
import { Logo } from '@/components/Logo';
import { SITE } from '@/lib/site';
import './globals.css';

const title = '쇼미더부동산 · 이번 주 서울·경기·전국 아파트값 흐름';
const description = '서울·경기·전국 아파트값 주간 변동률과 공포·과열 지수, 서울·경기·인천 지역별 국평 중위가, 국평 실거래 최고가를 매주 한 페이지에. 한국부동산원·국토교통부 공개 통계 기반.';

// 공유 이미지는 app/opengraph-image.jpg를 Next가 자동으로 붙인다
// 검색 소유 확인: 구글은 도메인 TXT 레코드로 확인했고, 네이버는 SITE.naverVerify(공개값)를 메타 태그로 넣는다
const verify = process.env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION || SITE.naverVerify;
export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: title, template: `%s · ${SITE.name}` },
  description,
  applicationName: SITE.name,
  keywords: ['아파트 주간 변동률', '서울 아파트값', '경기 아파트값', '국평 실거래가', '부동산 공포지수', '아파트 중위가격'],
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false },
  openGraph: { type: 'website', locale: 'ko_KR', siteName: SITE.name, url: '/', title, description },
  twitter: { card: 'summary_large_image', title, description },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
    ...(verify ? { other: { 'naver-site-verification': verify } } : {}),
  },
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
            <Link href="/" className="brand"><Logo className="logo" blink /><span>부동산 흐름을 한눈에</span></Link>
          </div>
        </header>
        {children}
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
