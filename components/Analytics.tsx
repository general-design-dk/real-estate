// Google Analytics 4. 측정 ID(NEXT_PUBLIC_GA_ID)가 있을 때만 붙는다. 없으면 아무것도 그리지 않는다
import Script from 'next/script';

export const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? '';

export function Analytics() {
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

/** 화면 안 행동 이벤트. GA가 없으면 조용히 넘어간다 */
export function track(name: string, params: Record<string, string | number | boolean> = {}) {
  if (typeof window === 'undefined') return;
  (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag?.('event', name, params);
}
