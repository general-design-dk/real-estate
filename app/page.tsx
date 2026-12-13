import { getDashboard } from '@/lib/data';
import { dateDot } from '@/lib/format';
import { RateSummary } from '@/components/RateSummary';
import { TempCards } from '@/components/TempCards';
import { RegionMap } from '@/components/RegionMap';
import { TopTable } from '@/components/TopTable';
import { Signals } from '@/components/Signals';

export const revalidate = 3600; // 파이프라인이 재검증을 요청하면 즉시, 아니면 1시간마다

export default async function Page() {
  const { data: d, error } = await getDashboard();
  if (!d) return <main className="wrap"><p className="empty">{error}</p></main>;
  return (
    <>
      {d.sample && <div className="sample-bar">개발용 샘플 데이터예요. 숫자와 단지명은 실제가 아니에요.</div>}
      <main className="wrap">
        <section className="section">
          <div className="sh"><h2>오늘의 AI 분석</h2><i className="badge ai">AI</i></div>
          {d.ai ? (
            <div className="lede">
              <p className="txt">{d.ai.text}</p>
              <p className="disc">공개 통계를 바탕으로 AI가 작성한 요약입니다 · 투자 조언이 아닙니다</p>
            </div>
          ) : <p className="empty-inline">아직 분석 문장이 없어요.</p>}
          <p className="meta" style={{ margin: '8px 0 24px' }}>
            {d.ai ? `${d.ai.src ? `${d.ai.asOf ? `${dateDot(d.ai.asOf)} 기준 · ` : ''}${d.ai.src} · ` : ''}${dateDot(d.ai.createdAt)} 작성${d.ai.fallback ? ' (규칙 문장)' : ''}` : ''}
          </p>
          {d.weekly ? <RateSummary w={d.weekly} /> : <p className="empty-inline">주간 가격 데이터 수집 전이에요.</p>}
        </section>

        <section className="section">
          <div className="sh">
            <h2>공포·과열 지수</h2>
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
          {d.map ? <RegionMap m={d.map} /> : <><div className="sh"><h2>지역별 변동률</h2></div><p className="empty-inline">시군구 데이터 수집 전이에요.</p></>}
        </section>

        <section className="section">
          <div className="sh"><h2>이번 주 국평 최고가 TOP 10</h2></div>
          {d.top ? <TopTable t={d.top} /> : <p className="empty-inline">실거래 데이터 수집 전이에요.</p>}
        </section>

        <section className="section">
          <div className="sh"><h2>선행 신호</h2><span className="sub">가격보다 먼저 움직이는 지표. 항목을 누르면 지역별 추이와 신호 규칙이 보여요</span></div>
          {d.signals.length ? <Signals list={d.signals} /> : <p className="empty-inline">지표 수집 전이에요.</p>}
        </section>
      </main>
    </>
  );
}
