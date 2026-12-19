// 한국부동산원 R-ONE Open API
// 문서: https://www.reb.or.kr/r-one/portal/openapi/openApiDevPage.do
// 통계표 ID는 2025-07 개편 이후 바뀔 수 있어, 이름으로 찾고(RONE_TABLES의 pattern) 환경변수로 고정할 수 있게 둔다.
import { env, getJson, upsertSeries, setStatus, latestPeriod, type Row } from '../lib';

const BASE = 'https://www.reb.or.kr/r-one/openapi';

export type RoneTable = {
  metric: string; // series.metric
  label: string;
  cycle: 'WK' | 'MM';
  envKey: string; // 통계표 ID 고정용 환경변수
  pattern: RegExp; // 통계표 이름으로 찾기
  item?: RegExp; // 항목(ITM_NM) 고르기
  required: boolean;
};

export const RONE_TABLES: RoneTable[] = [
  { metric: 'rone.sale_index.w', label: '주간 아파트 매매가격지수', cycle: 'WK', envKey: 'RONE_TBL_SALE_W', pattern: /^\(주\)\s*매매가격지수$/, item: /지수/, required: true },
  { metric: 'rone.jeonse_index.w', label: '주간 아파트 전세가격지수', cycle: 'WK', envKey: 'RONE_TBL_JEONSE_W', pattern: /^\(주\)\s*전세가격지수$/, item: /지수/, required: false },
  { metric: 'rone.supply.w', label: '주간 아파트 매매수급지수', cycle: 'WK', envKey: 'RONE_TBL_SUPPLY_W', pattern: /^\(주\)\s*매매수급동향$/, item: /수급/, required: false },
  { metric: 'rone.volume.m', label: '월간 아파트 매매거래량', cycle: 'MM', envKey: 'RONE_TBL_VOLUME_M', pattern: /^\(월\).*아파트.*매매.*거래(현황|량)/, item: /동\(호\)수|호수|건수|거래량/, required: false },
];

type TblRow = { STATBL_ID: string; STATBL_NM: string; DTACYCLE_CD: string; DATA_END_YY: string };
let tableList: TblRow[] | null = null;

export async function listTables(): Promise<TblRow[]> {
  if (tableList) return tableList;
  const key = env('RONE_API_KEY');
  const out: TblRow[] = [];
  for (let p = 1; p <= 20; p++) {
    const j = await getJson(`${BASE}/SttsApiTbl.do?KEY=${key}&Type=json&pIndex=${p}&pSize=100`, { label: 'R-ONE 통계표 목록' });
    const rows: TblRow[] = j?.SttsApiTbl?.[1]?.row ?? [];
    out.push(...rows);
    if (rows.length < 100) break;
  }
  return (tableList = out);
}

export async function resolveTable(t: RoneTable): Promise<string | null> {
  if (process.env[t.envKey]) return process.env[t.envKey]!.trim();
  const hits = (await listTables()).filter((r) => r.DTACYCLE_CD === t.cycle && t.pattern.test(r.STATBL_NM));
  hits.sort((a, b) => +b.DATA_END_YY - +a.DATA_END_YY);
  return hits[0]?.STATBL_ID ?? null;
}

type ItmRow = { ITM_TAG: string; ITM_ID: number; ITM_NM: string; ITM_FULLNM: string; PAR_ITM_ID: number };
async function items(tbl: string): Promise<ItmRow[]> {
  const key = env('RONE_API_KEY');
  const out: ItmRow[] = [];
  for (let p = 1; p <= 30; p++) {
    const j = await getJson(`${BASE}/SttsApiTblItm.do?KEY=${key}&Type=json&STATBL_ID=${tbl}&pIndex=${p}&pSize=1000`, { label: 'R-ONE 항목' });
    const rows: ItmRow[] = j?.SttsApiTblItm?.[1]?.row ?? [];
    out.push(...rows);
    if (rows.length < 1000) break;
  }
  return out;
}

/** 우리가 쓰는 지역만 남긴다: 전국·서울·경기·인천과 그 아래 시군구 */
const keepRegion = (full: string | null) => {
  if (!full) return false;
  const seg = full.split('>');
  if (seg.at(-1) === '전국' || seg.length === 1) return ['전국', '서울', '경기', '인천', '수도권'].includes(seg.at(-1)!);
  return seg.some((s) => s === '서울' || s === '경기' || s === '인천');
};
const isTop = (full: string) => ['전국', '서울', '경기', '인천'].includes(full.split('>').at(-1)!);

/** 시점 ID → 정렬 가능한 문자열 (주간 YYYY-MM-DD, 월간 YYYY-MM) */
export function normPeriod(id: string, desc: string, cycle: 'WK' | 'MM'): string {
  const s = String(id).replace(/\s+/g, '');
  if (/^\d{8}$/.test(s)) return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
  if (cycle === 'MM' && /^\d{6}$/.test(s)) return `${s.slice(0, 4)}-${s.slice(4, 6)}`;
  const m = desc?.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  if (cycle === 'WK' && /^\d{6}$/.test(s)) {
    // YYYYWW → 그 주 월요일
    const y = +s.slice(0, 4), w = +s.slice(4);
    const jan4 = new Date(Date.UTC(y, 0, 4));
    const mon = new Date(jan4.getTime() - ((jan4.getUTCDay() + 6) % 7) * 86400e3 + (w - 1) * 7 * 86400e3);
    return mon.toISOString().slice(0, 10);
  }
  return s;
}

type DataRow = { CLS_ID: number; CLS_FULLNM: string; ITM_ID: number; ITM_NM: string; WRTTIME_IDTFR_ID: string; WRTTIME_DESC: string; DTA_VAL: number | null };

async function fetchData(tbl: string, cycle: string, q: Record<string, string>): Promise<DataRow[]> {
  const key = env('RONE_API_KEY');
  const qs = new URLSearchParams({ STATBL_ID: tbl, DTACYCLE_CD: cycle, Type: 'json', pSize: '1000', ...q }).toString();
  const out: DataRow[] = [];
  for (let p = 1; p <= 400; p++) {
    const j = await getJson(`${BASE}/SttsApiTblData.do?KEY=${key}&${qs}&pIndex=${p}`, { label: `R-ONE ${tbl}` });
    if (j?.RESULT && j.RESULT.CODE !== 'INFO-000') {
      if (j.RESULT.CODE === 'INFO-200') break; // 데이터 없음
      throw new Error(`R-ONE ${tbl}: ${j.RESULT.MESSAGE}`);
    }
    const rows: DataRow[] = j?.SttsApiTblData?.[1]?.row ?? [];
    out.push(...rows);
    if (rows.length < 1000) break;
  }
  return out;
}

const collected = new Set<string>(); // 이번 실행에서 이미 받은 통계 (마지막 재시도 때 건너뛴다)

/**
 * 수집. backfill이면 상위 지역(전국·서울·경기·인천)은 처음부터, 시군구는 최근 3년.
 * 평소에는 마지막 저장 시점 몇 주 전부터 다시 받아 덮어쓴다(수정 발표 반영).
 */
export async function collectRone(backfill: boolean) {
  const done: string[] = [];
  const notes: string[] = [];
  for (const t of RONE_TABLES) {
    if (collected.has(t.metric)) continue;
    try {
      const tbl = await resolveTable(t);
      if (!tbl) {
        if (t.required) throw new Error(`${t.label} 통계표를 찾지 못함 (npm run pipeline:discover로 확인)`);
        notes.push(`${t.label}: 통계표 없음`);
        continue;
      }
      const its = await items(tbl);
      const valueItems = its.filter((i) => i.ITM_TAG !== '분류');
      const item = (t.item && valueItems.find((i) => t.item!.test(i.ITM_NM))) || valueItems[0];
      const classes = its.filter((i) => i.ITM_TAG === '분류');

      const last = await latestPeriod(t.metric);
      const y = new Date().getFullYear();
      // 시점 ID: 주간 YYYYWW(예: 202650), 월간 YYYYMM
      const startRecent = `${t.cycle === 'WK' ? (backfill || !last ? y - 3 : y - 1) : backfill || !last ? y - 11 : y - 1}01`;
      const rows: Row[] = [];
      const push = (d: DataRow[]) => {
        for (const r of d) {
          if (item && r.ITM_ID !== item.ITM_ID) continue;
          if (!keepRegion(r.CLS_FULLNM)) continue;
          rows.push({ metric: t.metric, region: r.CLS_FULLNM, period: normPeriod(r.WRTTIME_IDTFR_ID, r.WRTTIME_DESC, t.cycle), value: r.DTA_VAL == null ? null : +r.DTA_VAL });
        }
      };
      const itm: Record<string, string> = item ? { ITM_ID: String(item.ITM_ID) } : {};
      if (backfill || !last) {
        // 상위 지역 전체 기간
        for (const c of classes.filter((c) => isTop(c.ITM_FULLNM))) push(await fetchData(tbl, t.cycle, { CLS_ID: String(c.ITM_ID), ...itm }));
      }
      push(await fetchData(tbl, t.cycle, { START_WRTTIME: startRecent, ...itm }));
      const n = await upsertSeries(rows);
      const latest = rows.reduce((m, r) => (r.period > m ? r.period : m), '');
      collected.add(t.metric);
      done.push(`${t.label} ${n}건 (최신 ${latest})`);
      if (t.metric === 'rone.sale_index.w') await setStatus('rone', '한국부동산원 R-ONE', true, `통계표 ${tbl}`, latest);
    } catch (e) {
      const msg = (e as Error).message;
      notes.push(`${t.label}: ${msg}`);
      if (t.required) {
        await setStatus('rone', '한국부동산원 R-ONE', false, msg);
        throw e;
      }
    }
  }
  if (notes.length) await setStatus('rone_extra', 'R-ONE 보조 통계(전세·수급·거래량)', false, notes.join(' / '));
  else await setStatus('rone_extra', 'R-ONE 보조 통계(전세·수급·거래량)', true, '성공');
  return done;
}
