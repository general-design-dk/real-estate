// KOSIS(통계청) Open API: 국토교통부 미분양주택현황, 주택건설 인허가실적
// 통계표 ID는 discover 스크립트로 확인해 환경변수로 고정할 수 있다.
import { env, getJson, upsertSeries, setStatus, type Row } from '../lib';

const BASE = 'https://kosis.kr/openapi';

const TABLES = [
  // 규모별 미분양현황: 지역(C1) × 부문(C2) × 규모(C3). 부문·규모는 '총합'만 쓴다
  { metric: 'kosis.unsold.m', label: '미분양 주택', orgId: '116', envKey: 'KOSIS_TBL_UNSOLD', fallback: 'DT_MLTM_2080', valueItem: undefined as RegExp | undefined },
  // 주택 인허가(P2)는 통계표 호출 형식 확인 후 추가
];

const REGION: Record<string, string> = { 계: '전국', 전국: '전국', 합계: '전국', 서울: '서울', 서울특별시: '서울', 경기: '경기', 경기도: '경기' };
const TOTAL = /^(계|합계|총합|전체|총계)$/;

export async function collectKosis(backfill: boolean) {
  const key = env('KOSIS_API_KEY');
  const now = new Date();
  const to = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const from = backfill ? `${now.getFullYear() - 11}01` : `${now.getFullYear() - 2}01`;
  const done: string[] = [];
  const fails: string[] = [];
  for (const t of TABLES) {
    const tbl = process.env[t.envKey]?.trim() || t.fallback;
    if (!tbl) {
      fails.push(`${t.label}: 통계표 ID 미설정`);
      continue;
    }
    try {
      // 한 번에 4만 셀까지라 1년씩 나눠 받는다
      const j: any[] = [];
      for (let y = +from.slice(0, 4); y <= +to.slice(0, 4); y++) {
        const url = `${BASE}/Param/statisticsParameterData.do?method=getList&apiKey=${key}&itmId=ALL&objL1=ALL&objL2=ALL&objL3=ALL&format=json&jsonVD=Y&prdSe=M&startPrdDe=${y}01&endPrdDe=${y === +to.slice(0, 4) ? to : `${y}12`}&orgId=${t.orgId}&tblId=${tbl}`;
        const part = await getJson(url, { label: `KOSIS ${t.label}`, timeout: 60000 });
        if (!Array.isArray(part)) {
          if (part?.err === '30') continue; // 해당 기간 데이터 없음
          throw new Error(`KOSIS ${t.label}: ${part?.errMsg ?? JSON.stringify(part).slice(0, 120)}`);
        }
        j.push(...part);
      }
      const rows: Row[] = [];
      for (const r of j) {
        const region = REGION[String(r.C1_NM ?? '').trim()];
        if (!region) continue;
        // 지역 외 분류(규모·부문 등)는 '계'만 쓴다
        if ([r.C2_NM, r.C3_NM].some((x) => x != null && !TOTAL.test(String(x).trim()))) continue;
        if (t.valueItem && r.ITM_NM && !t.valueItem.test(r.ITM_NM)) continue;
        rows.push({ metric: t.metric, region, period: `${r.PRD_DE.slice(0, 4)}-${r.PRD_DE.slice(4, 6)}`, value: r.DT === '-' || r.DT === '' ? null : +r.DT });
      }
      if (!rows.length) throw new Error(`KOSIS ${t.label}: 쓸 수 있는 행이 없음 (분류 구조 확인 필요)`);
      await upsertSeries(rows);
      done.push(`${t.label} ${rows.length}건 (최신 ${rows.reduce((m, r) => (r.period > m ? r.period : m), '')})`);
    } catch (e) {
      fails.push((e as Error).message);
    }
  }
  const ok = fails.length === 0;
  await setStatus('kosis', '국토교통부 미분양 (KOSIS)', ok, [...done, ...fails].join(' · '));
  if (!done.length && fails.length) throw new Error(fails.join(' / '));
  return done;
}
