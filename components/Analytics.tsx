// 방문 분석. GA4를 바로 붙인다(측정 ID는 SITE.ga, NEXT_PUBLIC_GA_ID가 있으면 우선).
// 구글 태그 관리자로 옮길 때는 NEXT_PUBLIC_GTM_ID를 넣으면 GTM 컨테이너를 대신 붙인다. 개발 서버(npm run dev)에서는 붙이지 않는다
import Script from 'next/script';
import { SITE } from '@/lib/site';

const PROD = process.env.NODE_ENV === 'production';
export const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID ?? '';
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID || SITE.ga;

export function Analytics() {
  if (!PROD) return null;
  if (GTM_ID) {
    return (
      <>
        <Script src={`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`} strategy="afterInteractive" />
        <Script id="gtm-init" strategy="afterInteractive">
          {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());`}
        </Script>
      </>
    );
  }
  if (!GA_ID) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
      <Script id="ga-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`}
      </Script>
    </>
  );
}

/** 화면 안 행동 이벤트. 분석 태그가 없으면 조용히 넘어간다 */
export function track(name: string, params: Record<string, string | number | boolean> = {}) {
  if (typeof window === 'undefined') return;
  (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag?.('event', name, params);
}
