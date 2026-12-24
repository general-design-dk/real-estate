import { getDashboard } from '@/lib/data';
import { dateDot, md } from '@/lib/format';
import { RateSummary } from '@/components/RateSummary';
import { TempCards } from '@/components/TempCards';
import { RegionMap } from '@/components/RegionMap';
import { TopTable } from '@/components/TopTable';
import { Signals } from '@/components/Signals';
import { Title } from '@/components/Title';
import { SITE } from '@/lib/site';

export const revalidate = 3600; // 파이프라인이 재검증을 요청하면 즉시, 아니면 1시간마다

// 저장 시각은 UTC라 한국 날짜로 바꿔 보여준다 (매일 06:00 작성 = UTC로는 전날)
const kstDate = (iso: string) => dateDot(new Date(Date.parse(iso) + 9 * 3600e3).toISOString());

// 검색엔진용 구조화 데이터: 사이트 정보 + 이 페이지가 보여주는 공개 통계 묶음
function jsonLd(modified: string, asOf?: string) {
  const g = [
    { '@type': 'WebSite', name: SITE.name, url: SITE.url, inLanguage: 'ko-KR', publisher: { '@type': 'Organization', name: SITE.owner } },
    {
      '@type': 'Dataset',
      name: '서울·경기·전국 아파트값 주간 흐름',
      description: '아파트 매매·전세 주간 변동률, 공포·과열 지수, 서울·경기·인천 시군구별 국평(전용 84㎡) 중위가와 변동률, 국평 실거래 최고가',
      url: SITE.url,
      inLanguage: 'ko-KR',
      isAccessibleForFree: true,
      dateModified: modified,
      ...(asOf ? { temporalCoverage: `2012-01-01/${asOf}` } : {}),
      spatialCoverage: { '@type': 'Place', name: '대한민국 서울특별시·경기도·인천광역시' },
      creator: { '@type': 'Organization', name: SITE.owner },
      isBasedOn: ['한국부동산원 R-ONE 부동산통계', '국토교통부 아파트 매매 실거래가', '한국은행 ECOS', '국가통계포털 KOSIS'],
    },
  ];
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': g }).replace(/</g, '\\u003c');
}

export default async function Page() {
  const { data: d, error } = await getDashboard();
  if (!d) return <main className="wrap"><p className="empty">{error}</p></main>;
  return (
    <>
      {d.sample && <div className="sample-bar">개발용 샘플 데이터예요. 숫자와 단지명은 실제가 아니에요.</div>}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(d.generatedAt, d.weekly?.asOf) }} />
      <main className="wrap">
        <h1 className="sr-only">이번 주 서울·경기·전국 아파트값 흐름</h1>
        <section className="section">
          <div className="sh inline">
            <Title icon="ai">오늘의 AI 분석</Title>
            {d.ai && <span className="sub">{kstDate(d.ai.createdAt)}</span>}
          </div>
          {d.ai ? (
            <div className="lede">
              <p className="txt">{d.ai.text}</p>
              <p className="disc">{d.ai.fallback ? '공개 통계로 자동 작성한 문장입니다' : `${d.ai.src?.includes('뉴스') ? '공개 통계와 뉴스를' : '공개 통계를'} 종합해 AI가 쓴 의견입니다`}</p>
            </div>
          ) : <p className="empty-inline">아직 분석 문장이 없어요.</p>}
        </section>

        <section className="section">
          {d.weekly ? <RateSummary w={d.weekly} /> : <p className="empty-inline">주간 가격 데이터 수집 전이에요.</p>}
        </section>

        <section className="section">
          <div className="sh">
            <Title icon="heat">공포·과열 지수</Title>
            <span className="sub">지금 시장이 과거 10년 중 어느 쪽에 가까운지(공포 0 ~ 과열 100). 현재 상태이며 예측이 아니에요</span>
          </div>
          {d.temp ? <TempCards t={d.temp} /> : <p className="empty-inline">계산에 필요한 데이터가 아직 부족해요.</p>}
          <details className="how">
            <summary>계산 방법 보기 (v0.1)</summary>
            <p className="meta" style={{ marginTop: 8 }}>
              각 요소의 현재 값이 과거 10년 값 중 몇 번째 백분위인지(0~100) 구해 평균해요. 금리·미분양은 높을수록 시장을 식히므로 뒤집어서 넣어요.
              요소: 가격 모멘텀(최근 4주 누적 변동률) · 매수 심리(매매수급지수) · 거래량 · 대출 금리 부담(주담대 금리) · 미분양. 데이터가 없는 요소는 빼고 평균해요.
              구간: 0~15 극단적 공포 · 15~30 공포 · 30~45 약한 공포 · 45~55 중립 · 55~70 약한 과열 · 70~85 과열 · 85~100 극단적 과열.
            </p>
          </details>
        </section>

        <section className="section">
          {d.map ? <RegionMap m={d.map} /> : <><div className="sh"><Title icon="map">지역별 변동률</Title></div><p className="empty-inline">시군구 데이터 수집 전이에요.</p></>}
        </section>

        <section className="section">
          <div className="sh">
            <Title icon="apt">이번 주 국평 최고가 TOP 10</Title>
            {d.top && <span className="sub">전용 83~86㎡ · 단지별 최고가 1건 · 최근 30일({md(d.top.from)}~{md(d.top.to)}) 계약 · 해제 거래 제외 · 국토교통부 실거래가</span>}
          </div>
          {d.top ? <TopTable t={d.top} /> : <p className="empty-inline">실거래 데이터 수집 전이에요.</p>}
        </section>

        <section className="section">
          <div className="sh">
            <Title icon="signal">선행 신호</Title>
            <span className="sub">가격보다 먼저 움직이는 지표. 항목을 누르면 지역별 추이가 보여요</span>
          </div>
          {d.signals.length ? <Signals list={d.signals} /> : <p className="empty-inline">지표 수집 전이에요.</p>}
        </section>
      </main>
    </>
  );
}
