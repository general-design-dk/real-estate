import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: '페이지를 찾을 수 없어요', robots: { index: false, follow: false } };

/** 없는 주소. 로고 집 모양에 물음표를 얹은 회색 아이콘 + 안내 문구 + 홈 버튼 */
export default function NotFound() {
  return (
    <main className="wrap">
      <section className="nf">
        <svg className="nf-ic" viewBox="2.17 2.18 40 40" aria-hidden="true">
          <path d="M22.1455 2.68555C22.4121 2.79528 25.0406 5.14278 25.5146 5.55176L36.2734 14.7275L39.4893 17.4795C39.9671 17.8869 40.5751 18.4714 41.0742 18.8105L41.0674 41.6338C38.8845 41.6777 36.5982 41.6427 34.4053 41.6426L22.1025 41.6436L3.28223 41.6494L3.2666 18.8193C3.72155 18.4813 4.41445 17.8427 4.86621 17.457L8.43262 14.4014C13.011 10.5153 17.5441 6.53655 22.1455 2.68555Z" fill="currentColor" />
          <text x="22.17" y="34" textAnchor="middle" className="nf-q">?</text>
        </svg>
        <h1>페이지를 찾을 수 없어요</h1>
        <p>주소가 바뀌었거나 없는 페이지예요.<br />홈에서 이번 주 흐름을 확인해 보세요.</p>
        <Link href="/" className="nf-btn">홈으로</Link>
      </section>
    </main>
  );
}
