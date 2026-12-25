import type { Metadata } from 'next';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: '개인정보 처리방침',
  description: '쇼미더부동산이 방문 통계를 위해 수집하는 정보와 이용 목적, 보관 기간, 거부 방법을 안내합니다.',
  alternates: { canonical: '/privacy' },
};

// 항목 제목과 내용. 회원가입·입력 폼이 없어서 방문 통계(GA4)와 문의 메일만 다룬다
const P: [string, React.ReactNode][] = [
  ['수집하는 정보', <>회원가입이나 입력 양식이 없어 이름·연락처 같은 정보를 직접 받지 않습니다. 다만 방문 통계를 위해 Google 애널리틱스(GA4)가 쿠키로 다음 정보를 자동 수집합니다: 방문한 페이지와 머문 시간, 유입 경로, 기기·브라우저 종류, 대략적인 지역(시·도 수준).</>],
  ['이용 목적', '어떤 화면이 많이 이용되는지 파악해 서비스를 개선하는 데에만 사용합니다. 개인을 식별하거나 광고에 사용하지 않습니다.'],
  ['처리를 맡기는 곳', 'Google LLC (Google 애널리틱스). 수집된 통계는 Google 서버(국외)에 저장됩니다.'],
  ['보관 기간', 'Google 애널리틱스 설정에 따라 수집일로부터 최대 14개월 보관 후 자동 삭제됩니다.'],
  ['거부하는 방법', <>브라우저 설정에서 쿠키를 차단하거나, Google 애널리틱스 차단 부가기능(<a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer">tools.google.com/dlpage/gaoptout</a>)을 사용하면 수집되지 않습니다. 거부하더라도 서비스는 그대로 이용할 수 있습니다.</>],
  ['문의 메일', '개선 문의 메일을 보내시면 보낸 주소와 내용은 답변에만 사용하며, 답변 후 1년 이내에 삭제합니다.'],
  ['문의처', <>{SITE.owner} · <a href="mailto:general.design.dk@gmail.com">general.design.dk@gmail.com</a></>],
];

export default function Privacy() {
  return (
    <main className="wrap">
      <section className="section">
        <div className="sh"><h2>개인정보 처리방침</h2><span className="sub">시행일 2026.12.25</span></div>
        <dl className="panel doc">
          {P.map(([t, d]) => (
            <div key={t} className="doc-row"><dt>{t}</dt><dd>{d}</dd></div>
          ))}
        </dl>
      </section>
    </main>
  );
}
