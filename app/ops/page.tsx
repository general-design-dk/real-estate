import type { Metadata } from 'next';
import { getDashboard } from '@/lib/data';

// 운영자용 화면: 메뉴에 노출하지 않고 검색엔진에서도 뺀다
export const metadata: Metadata = { title: '운영 현황 · 쇼미더부동산', robots: { index: false, follow: false } };

export const revalidate = 3600;
const kst = (iso: string | null) => (iso ? new Date(iso).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '–');

export default async function Ops() {
  const { data: d, error } = await getDashboard();
  return (
    <main className="wrap">
      <section className="section">
        <div className="sh"><h2>운영 현황</h2>{d && <span className="sub">결과 계산 {kst(d.generatedAt)}</span>}</div>
        {!d ? <p className="empty">{error}</p> : (
          <>
            <div className="scroll">
              <table className="stack">
                <thead><tr><th>소스</th><th>마지막 실행</th><th>마지막 성공</th><th>상태</th><th>최신 시점</th><th>비고</th></tr></thead>
                <tbody>
                  {d.status.map((s) => (
                    <tr key={s.source}>
                      <td data-l="소스">{s.label}</td>
                      <td data-l="마지막 실행">{kst(s.lastRunAt)}</td>
                      <td data-l="마지막 성공">{kst(s.lastSuccessAt)}</td>
                      <td data-l="상태" className={s.ok ? 'ok' : s.ok === false ? 'fail' : ''}>{s.ok ? '성공' : s.ok === false ? '실패' : '–'}</td>
                      <td data-l="최신 시점">{s.latestPeriod ?? '–'}</td>
                      <td data-l="비고">{s.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {d.ai && <p className="meta" style={{ marginTop: 12 }}>오늘의 AI 분석: {kst(d.ai.createdAt)} 작성 · 검사 {d.ai.passed ? '통과' : '미통과'} · {d.ai.fallback ? '규칙 문장으로 대체' : `모델 ${d.ai.model}`}</p>}
            <p className="meta" style={{ marginTop: 8 }}>수집에 실패하면 해당 항목에 &lsquo;갱신 지연&rsquo;을 표시하고 마지막으로 성공한 데이터를 보여줘요.</p>
          </>
        )}
      </section>
    </main>
  );
}
