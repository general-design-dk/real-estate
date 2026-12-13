// 개발용 샘플 데이터 (SAMPLE_DATA=1일 때만). 실제 서비스에서는 쓰지 않는다.
// 숫자는 화면 확인용 가짜 값이며, 화면 상단에 "샘플 데이터" 표시가 뜬다.
import type { AxisKey, Dashboard, Indicator, MapRegion, N, RateSeries } from './types';

let seed = 20261213;
const R = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const iso = (d: Date) => d.toISOString().slice(0, 10);

function weeks() { const out: string[] = []; for (let d = new Date(Date.UTC(2012, 4, 7)); d <= new Date(Date.UTC(2026, 11, 7)); d = new Date(d.getTime() + 7 * 864e5)) out.push(iso(d)); return out; }
const W = weeks();
const phase = (s: string) => { const y = +s.slice(0, 4) + +s.slice(5, 7) / 12; return y < 2013.6 ? 0 : y < 2018 ? 1 : y < 2021.9 ? 2 : y < 2023.3 ? 3 : y < 2024 ? 4 : y < 2025 ? 5 : 6; };
function series(tg: number[]): RateSeries {
  let p = 0, idx = 80; const chg: N[] = [], ix: N[] = [];
  for (const w of W) { p = p * 0.75 + tg[phase(w)] * 0.25 + (R() - 0.5) * 0.05; idx *= 1 + p / 100; ix.push(Math.round(idx * 100) / 100); }
  ix.forEach((v, i) => chg.push(i ? Math.round((v! / ix[i - 1]! - 1) * 10000) / 100 : null));
  return { idx: ix, chg };
}
const months = (n: number) => [...Array(n)].map((_, i) => { const d = new Date(Date.UTC(2026, 10 - (n - 1 - i), 1)); return `${String(d.getUTCFullYear()).slice(2)}.${String(d.getUTCMonth() + 1).padStart(2, '0')}`; });

export function sampleDashboard(): Dashboard {
  const sale = { seoul: series([-0.05, 0.06, 0.22, -0.3, 0.05, 0.08, 0.14]), gyeonggi: series([-0.04, 0.04, 0.24, -0.35, 0.03, 0.02, 0.04]), nation: series([-0.02, 0.04, 0.13, -0.25, 0.02, 0, 0.02]) };
  const jeonse = { seoul: series([0.15, 0.1, 0.12, -0.3, 0.1, 0.08, 0.08]), gyeonggi: series([0.14, 0.08, 0.13, -0.35, 0.09, 0.05, 0.05]), nation: series([0.1, 0.06, 0.08, -0.25, 0.06, 0.04, 0.04]) };
  const mw = W.slice(-60);
  const mk = (name: string, group: MapRegion['group'], b: number): MapRegion => { let idx = 100; const ix: N[] = []; for (let i = 0; i < 60; i++) { idx *= 1 + (b * (0.4 + 0.6 * i / 59) + (R() - 0.5) * 0.06) / 100; ix.push(Math.round(idx * 100) / 100); } return { name, group, idx: ix, chg: ix.map((v, i) => (i ? Math.round((v! / ix[i - 1]! - 1) * 10000) / 100 : null)) }; };
  const S: [string, number][] = [['강북', -0.01], ['도봉', -0.03], ['노원', 0.01], ['은평', 0.05], ['서대문', 0.1], ['종로', 0.09], ['성북', 0.06], ['동대문', 0.08], ['중랑', 0.03], ['강서', 0.07], ['마포', 0.19], ['용산', 0.21], ['중', 0.1], ['성동', 0.27], ['광진', 0.17], ['강동', 0.18], ['양천', 0.15], ['영등포', 0.14], ['동작', 0.16], ['서초', 0.2], ['강남', 0.22], ['송파', 0.25], ['구로', 0.04], ['금천', 0.02], ['관악', 0.05]];
  const G: [string, number][] = [['파주', -0.04], ['양주', -0.05], ['동두천', -0.08], ['포천', -0.06], ['김포', 0], ['고양', 0.03], ['의정부', -0.02], ['구리', 0.09], ['남양주', 0.01], ['인천 서', 0.14], ['인천 계양', 0.07], ['부천', 0.02], ['하남', 0.14], ['광주', 0.05], ['인천 중', 0.02], ['인천 동', -0.02], ['인천 부평', 0.09], ['광명', 0.18], ['과천', 0.32], ['성남', 0.24], ['이천', -0.04], ['인천 미추홀', 0.08], ['인천 남동', 0.1], ['시흥', -0.01], ['안양', 0.1], ['용인', 0.12], ['여주', -0.03], ['인천 연수', 0.18], ['안산', 0.02], ['군포', 0.03], ['의왕', 0.07], ['수원', 0.08], ['안성', -0.06], ['화성', 0.04], ['오산', -0.03], ['평택', -0.07]];
  const lab12w = W.slice(-12).map((w) => `${+w.slice(5, 7)}.${w.slice(8)}`);
  const reg = (a: number[], b: number[], c: number[]) => ({ seoul: a, gyeonggi: b, nation: c }) as Record<AxisKey, N[]>;
  const signals: Indicator[] = [
    { id: 'base', name: '기준금리', cycle: '수시', place: 'rate', asOf: '2026-11', src: '한국은행 ECOS 722Y001', kind: 'api', rule: '최근 6개월 안에 인하했으면 상승 우호, 인상했으면 하락 우호, 동결이면 중립.', unit: '%', dec: 2, labels: months(12), nat: [2.5, 2.5, 2.5, 2.5, 2.5, 2.25, 2.25, 2.25, 2.25, 2.25, 2.25, 2.25], natSig: { c: 'neutral', why: '최근 6개월 동결' } },
    { id: 'mort', name: '주담대 금리', cycle: '월간', place: 'rate', asOf: '2026-10', src: '한국은행 ECOS 예금은행 신규취급액', kind: 'api', rule: '3개월 전보다 0.1%p 이상 오르면 하락 우호, 내리면 상승 우호.', unit: '%', dec: 2, labels: months(12), nat: [4.25, 4.2, 4.12, 4.05, 3.98, 3.95, 3.92, 3.94, 3.96, 4.01, 4.05, 4.08], natSig: { c: 'down', why: '3개월 새 0.12%p 상승, 대출 부담 증가' } },
    { id: 'supply', name: '매매수급지수', cycle: '주간', place: 'table', asOf: W.at(-1)!, src: '한국부동산원 R-ONE', kind: 'api', rule: '100 = 사려는 사람과 팔려는 사람이 같음. 4주 연속 상승이면 상승 우호, 4주 연속 하락이면 하락 우호.', unit: '', dec: 1, labels: lab12w, reg: reg([96.1, 96.8, 97.5, 98, 98.9, 99.6, 100.2, 100.9, 101.3, 101.8, 102, 102.6], [92, 92.4, 92.9, 93.3, 93.8, 94.1, 94.6, 94, 94.4, 94.8, 95.2, 95.6], [89.5, 89.8, 90.2, 90.5, 90.9, 91.1, 91.4, 91.7, 91.9, 92.2, 92.4, 92.7]), regSig: { seoul: { c: 'up', why: '4주 연속 상승, 100 이상(사려는 쪽 우위)' }, gyeonggi: { c: 'up', why: '4주 연속 상승' }, nation: { c: 'up', why: '4주 연속 상승' } } },
    { id: 'vol', name: '아파트 매매 거래량', cycle: '월간', place: 'table', asOf: '2026-10', src: '한국부동산원 R-ONE 거래현황', kind: 'api', rule: '3개월 연속 증가하면 상승 우호, 3개월 연속 감소하면 하락 우호.', unit: '건', dec: 0, labels: months(12), reg: reg([4100, 4600, 5200, 5800, 6400, 7100, 6900, 6200, 6600, 7000, 7400, 7600], [9800, 10200, 11000, 11800, 12500, 13100, 12600, 12100, 11900, 11600, 11800, 11700], [38000, 39500, 42000, 45000, 47500, 49800, 48100, 46000, 45500, 46200, 47000, 47300]), regSig: { seoul: { c: 'up', why: '3개월 연속 증가' }, gyeonggi: { c: 'neutral', why: '3개월 연속 증감 아님' }, nation: { c: 'up', why: '3개월 연속 증가' } } },
    { id: 'uns', name: '미분양 주택', cycle: '월간', place: 'table', asOf: '2026-10', src: '국토교통부 미분양주택현황 (KOSIS)', kind: 'api', rule: '전월보다 줄면 상승 우호, 늘면 하락 우호.', unit: '호', dec: 0, labels: months(12), reg: reg([980, 1010, 1050, 1020, 990, 1100, 1080, 1040, 1000, 970, 950, 930], [10500, 11200, 11800, 12100, 11900, 11500, 11200, 10800, 10600, 10900, 11300, 11600], [69000, 70500, 71800, 72000, 71000, 69500, 68200, 67000, 66100, 65400, 64800, 64200]), regSig: { seoul: { c: 'up', why: '전월보다 감소' }, gyeonggi: { c: 'down', why: '전월보다 증가' }, nation: { c: 'up', why: '전월보다 감소' } }, delayed: true },
    { id: 'jr', name: '전세가율', cycle: '월간', place: 'table', asOf: '2026-10', src: '한국부동산원 R-ONE', kind: 'api', rule: '3개월 전보다 0.5%p 이상 오르면 상승 우호, 내리면 하락 우호.', unit: '%', dec: 1, labels: months(12), reg: reg([51.9, 51.8, 51.8, 51.7, 51.9, 52, 52.1, 52.3, 52.4, 52.5, 52.7, 52.9], [64.1, 64, 64.2, 64.3, 64.2, 64.4, 64.5, 64.5, 64.6, 64.8, 64.9, 65], [66, 66, 66.1, 66.1, 66.2, 66.2, 66.3, 66.3, 66.4, 66.4, 66.5, 66.6]), regSig: { seoul: { c: 'up', why: '3개월 새 0.5%p 상승' }, gyeonggi: { c: 'neutral', why: '3개월 변화 ±0.5%p 안' }, nation: { c: 'neutral', why: '3개월 변화 ±0.5%p 안' } } },
    { id: 'hhl', name: '가계대출 증감', cycle: '월간', place: 'bottom', asOf: '2026-10', src: '한국은행 ECOS 151Y005 (잔액 전월 차이)', kind: 'calc', rule: '최근 3개월 평균 증가폭이 직전 3개월보다 크면 상승 우호, 작으면 하락 우호.', unit: '조원', dec: 1, labels: months(12), nat: [3.1, 2.4, 1.8, 2.9, 4.2, 5, 6.1, 5.4, 4.8, 3.9, 3.5, 3.2], natSig: { c: 'down', why: '3개월 평균 3.5조, 직전 3개월(5.4조)보다 작음' } },
    { id: 'permit', name: '주택 인허가', cycle: '월간', place: 'bottom', asOf: '2026-10', src: '국토교통부 주택건설실적 (KOSIS)', kind: 'api', rule: '최근 12개월 합계가 전년 같은 기간보다 적으면 상승 우호(중장기 참고).', unit: '천호', dec: 1, labels: months(12), nat: [31, 28, 26, 30, 33, 29, 27, 25, 24, 26, 23, 22], natSig: { c: 'up', why: '12개월 합계가 전년보다 적음 · 2~3년 뒤 입주 감소(중장기)' } },
  ];
  const T = (name: string, key: AxisKey, c: number[]) => { const v = Math.round(c.reduce((s, x) => s + x, 0) / c.length); let p = v - 14; return { key, name, value: v, comps: ['가격 모멘텀', '매수 심리', '거래량', '대출 금리 부담', '미분양'].map((n, i) => ({ key: String(i), name: n, score: c[i], asOf: '2026-11' })), history: W.slice(-52).map((d, i) => { p += (v - p) * 0.06 + (R() - 0.5) * 3; return { d, v: i === 51 ? v : Math.round(p) }; }) }; };
  const tr = (apt: string, region: string, area: number, floor: number, amount: number, d: string, nh: boolean) => ({ apt, region, umd: null, area, floor, amount, dealDate: d, firstSeen: d, newHigh: nh });
  return {
    generatedAt: new Date().toISOString(),
    sample: true,
    ai: { text: '한국은행이 기준금리를 그대로 두면서 대출 부담은 달라진 게 없는데, 서울 아파트값은 오히려 오르는 속도를 높이고 있어요.', createdAt: new Date().toISOString(), fallback: false, passed: true, model: 'sample' },
    weekly: { asOf: W.at(-1)!, weeks: W, sale, jeonse },
    temp: { asOf: W.at(-1)!, regions: [T('서울', 'seoul', [78, 74, 66, 40, 72]), T('경기', 'gyeonggi', [54, 48, 57, 40, 43]), T('전국', 'nation', [49, 45, 52, 40, 55])] },
    map: { asOf: W.at(-1)!, weeks: mw, seoul: S.map(([n, b]) => mk(n, '서울', b)), gi: G.map(([n, b]) => mk(n, n.startsWith('인천') ? '인천' : '경기', b)) },
    top: { from: '2026-11-13', to: '2026-12-13', historyFrom: '2024-12-01', seoul: [tr('래미안원베일리', '서초구', 84.97, 27, 725000, '2026-11-18', true), tr('아크로리버파크', '서초구', 84.95, 19, 685000, '2026-11-22', false), tr('반포자이', '서초구', 84.94, 23, 565000, '2026-11-25', true), tr('래미안대치팰리스', '강남구', 84.97, 15, 520000, '2026-11-09', false), tr('잠실엘스', '송파구', 84.8, 21, 345000, '2026-11-20', true)], gyeonggi: [tr('과천푸르지오써밋', '과천시', 84.9, 18, 245000, '2026-11-21', true), tr('판교푸르지오월드마크', '성남시 분당구', 84.95, 11, 218000, '2026-11-17', false), tr('철산자이더헤리티지', '광명시', 84.93, 25, 148000, '2026-11-26', true)] },
    signals,
    status: [
      { source: 'rone', label: '한국부동산원 R-ONE', lastRunAt: new Date().toISOString(), lastSuccessAt: new Date().toISOString(), ok: true, message: '샘플', latestPeriod: W.at(-1)! },
      { source: 'kosis', label: '국토교통부 미분양·인허가 (KOSIS)', lastRunAt: new Date().toISOString(), lastSuccessAt: null, ok: false, message: '샘플: 실패 표시 확인용', latestPeriod: null },
    ],
  };
}
