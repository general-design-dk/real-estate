// 계산: 저장된 원천 데이터 → 화면용 결과(Dashboard). 웹은 이 결과만 읽는다.
import { db, readSeries, todayKST, addDays, type Row } from './lib';
import { band } from '../lib/format';
import type { AxisKey, Dashboard, Indicator, MapData, MapRegion, N, Sig, Status, Temp, TempComp, Top, Trade, Weekly } from '../lib/types';

const AXES: { key: AxisKey; name: string }[] = [
  { key: 'seoul', name: '서울' },
  { key: 'gyeonggi', name: '경기' },
  { key: 'nation', name: '전국' },
];
const leaf = (p: string) => p.split('>').at(-1)!.trim();
const r2 = (v: number, d = 2) => Math.round(v * 10 ** d) / 10 ** d;

type Tab = Map<string, Map<string, number | null>>; // region → period → value
function table(rows: Row[]): Tab {
  const t: Tab = new Map();
  for (const r of rows) {
    if (!t.has(r.region)) t.set(r.region, new Map());
    t.get(r.region)!.set(r.period, r.value);
  }
  return t;
}
/** 상위 지역(서울·경기·전국) 찾기. 경로 끝 이름이 같은 것 중 가장 짧은 경로 */
function topRegion(t: Tab, name: string): Map<string, number | null> | null {
  const keys = [...t.keys()].filter((k) => leaf(k) === name || (name === '전국' && k === '계')).sort((a, b) => a.length - b.length);
  return keys.length ? t.get(keys[0])! : null;
}
const align = (m: Map<string, number | null> | null, periods: string[]): N[] => periods.map((p) => (m?.get(p) ?? null));
const chgOf = (idx: N[]): N[] => idx.map((v, i) => (i && v != null && idx[i - 1] != null ? r2((v / idx[i - 1]! - 1) * 100) : null));
const periodsOf = (t: Tab) => [...new Set([...t.values()].flatMap((m) => [...m.keys()]))].sort();

/** 값이 과거 분포에서 몇 번째 백분위인지 (0~100) */
function pctile(v: number | null, hist: (number | null)[]): number | null {
  const h = hist.filter((x): x is number => x != null && Number.isFinite(x));
  if (v == null || h.length < 12) return null;
  return Math.round((h.filter((x) => x <= v).length / h.length) * 100);
}
const lastVal = (a: N[]) => [...a].reverse().find((v) => v != null) ?? null;

// ───────── F1 주간 ─────────
function buildWeekly(sale: Tab, jeonse: Tab | null): Weekly | null {
  const nat = topRegion(sale, '전국');
  if (!nat) return null;
  const weeks = [...nat.keys()].filter((p) => p.length === 10).sort();
  const mk = (t: Tab) =>
    Object.fromEntries(AXES.map((a) => {
      const idx = align(topRegion(t, a.name), weeks);
      return [a.key, { idx, chg: chgOf(idx) }];
    })) as Weekly['sale'];
  return { asOf: weeks.at(-1)!, weeks, sale: mk(sale), jeonse: jeonse && topRegion(jeonse, '전국') ? mk(jeonse) : null };
}

// ───────── F2 지도 ─────────
function buildMap(sale: Tab, weeks: string[]): MapData {
  const w = weeks.slice(-60);
  const seen = new Set<string>();
  const seoul: MapRegion[] = [], gi: MapRegion[] = [];
  for (const [path, m] of sale) {
    const seg = path.split('>').map((s) => s.trim());
    const lf = seg.at(-1)!, parent = seg.at(-2) ?? '';
    let name = '', group: MapRegion['group'] | null = null;
    if (seg.includes('서울') && lf !== '서울' && /구$/.test(lf)) { name = lf.replace(/구$/, ''); group = '서울'; }
    else if (seg.includes('인천') && lf !== '인천' && /[구군]$/.test(lf)) { name = `인천 ${lf.replace(/구$/, '')}`; group = '인천'; }
    else if (seg.includes('경기') && lf !== '경기' && /[시군]$/.test(lf) && !/시$/.test(parent)) { name = lf.replace(/[시군]$/, ''); group = '경기'; }
    if (!group || seen.has(group + name)) continue;
    seen.add(group + name);
    const idx = align(m, w);
    if (idx.filter((v) => v != null).length < 2) continue;
    (group === '서울' ? seoul : gi).push({ name, group, idx, chg: chgOf(idx) });
  }
  return { asOf: w.at(-1)!, weeks: w, seoul, gi };
}

// ───────── 지역별 국평 중위가 ─────────
const MED_DAYS = 90, MED_MIN = 5; // 최근 3개월, 5건 미만이면 표시하지 않는다
/** 실거래 지역명 → 지도 칸 이름 (지도와 같은 규칙: 서울은 '구', 인천은 끝의 '구'를 뗀다. 경기는 시·군 단위로 묶는다) */
export function tileName(region: string): string | null {
  const [g, a] = region.split(' ');
  if (!a) return null;
  if (g === '서울') return a.replace(/구$/, '');
  if (g === '인천') return `인천 ${a.replace(/구$/, '')}`;
  if (g === '경기') return a.replace(/[시군]$/, '');
  return null;
}
async function addMedians(map: MapData) {
  const to = todayKST(), from = addDays(to, -MED_DAYS);
  const rows: { region: string; amount: number }[] = [];
  for (let f = 0; ; f += 1000) {
    const { data, error } = await db().from('trades').select('region,amount').eq('canceled', false).gte('deal_date', from).order('id').range(f, f + 999);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  const by = new Map<string, number[]>();
  for (const r of rows) { const n = tileName(r.region); if (n) (by.get(n) ?? by.set(n, []).get(n)!).push(r.amount); }
  const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };
  for (const reg of [...map.seoul, ...map.gi]) {
    const a = by.get(reg.name) ?? [];
    reg.medN = a.length;
    reg.med = a.length >= MED_MIN ? median(a) : null;
  }
  map.med = { from, to, min: MED_MIN };
}

// ───────── F10 공포·과열 지수 v0 ─────────
const COMP_NAMES: Record<string, string> = { momentum: '가격 모멘텀', supply: '매수 심리', volume: '거래량', mortgage: '대출 금리 부담', unsold: '미분양' };

function buildTemp(weekly: Weekly, supply: Tab, volume: Tab, mortgage: Tab, unsold: Tab): Temp | null {
  const W = weekly.weeks;
  const regions = AXES.map((a) => {
    const idx = weekly.sale[a.key].idx;
    const mom: N[] = idx.map((v, i) => (i >= 4 && v != null && idx[i - 4] != null ? v / idx[i - 4]! - 1 : null));
    const sup = align(topRegion(supply, a.name), W);
    const volM = topRegion(volume, a.name), morM = topRegion(mortgage, '전국'), unsM = topRegion(unsold, a.name);
    const monthly = (m: Map<string, number | null> | null, cutoffMonth: string) => {
      if (!m) return { v: null as number | null, hist: [] as N[], asOf: null as string | null };
      const ps = [...m.keys()].filter((p) => p < cutoffMonth).sort().slice(-120);
      return { v: ps.length ? m.get(ps.at(-1)!) ?? null : null, hist: ps.map((p) => m.get(p) ?? null), asOf: ps.at(-1) ?? null };
    };
    const at = (i: number) => {
      const lo = Math.max(0, i - 520);
      const cut = W[i].slice(0, 7); // 그 주가 속한 달 이전까지 발표된 월간 값
      const vol = monthly(volM, cut), mor = monthly(morM, cut), uns = monthly(unsM, cut);
      const comps: TempComp[] = [
        { key: 'momentum', name: COMP_NAMES.momentum, score: pctile(mom[i], mom.slice(lo, i + 1)), asOf: W[i] },
        { key: 'supply', name: COMP_NAMES.supply, score: pctile(sup[i], sup.slice(lo, i + 1)), asOf: sup[i] != null ? W[i] : null },
        { key: 'volume', name: COMP_NAMES.volume, score: pctile(vol.v, vol.hist), asOf: vol.asOf },
        { key: 'mortgage', name: COMP_NAMES.mortgage, score: ((p) => (p == null ? null : 100 - p))(pctile(mor.v, mor.hist)), asOf: mor.asOf },
        { key: 'unsold', name: COMP_NAMES.unsold, score: ((p) => (p == null ? null : 100 - p))(pctile(uns.v, uns.hist)), asOf: uns.asOf },
      ];
      const s = comps.map((c) => c.score).filter((x): x is number => x != null);
      return { value: s.length ? Math.round(s.reduce((a, b) => a + b, 0) / s.length) : null, comps };
    };
    const last = W.length - 1;
    const now = at(last);
    if (now.value == null) return null;
    const history = W.slice(-52).map((d, k) => ({ d, v: at(W.length - 52 + k).value })).filter((h): h is { d: string; v: number } => h.v != null);
    return { key: a.key, name: a.name, value: now.value, comps: now.comps, history };
  }).filter((x): x is NonNullable<typeof x> => !!x);
  return regions.length ? { asOf: weekly.asOf, regions } : null;
}

// ───────── F4 선행 신호 ─────────
const run = (v: N[], n: number, dir: 1 | -1) => {
  if (v.length < n + 1) return false;
  for (let i = v.length - n; i < v.length; i++) if (v[i] == null || v[i - 1] == null || dir * (v[i]! - v[i - 1]!) <= 0) return false;
  return true;
};
const fmtM = (p: string) => `${p.slice(2, 4)}.${p.slice(5, 7)}`;
const fmtW = (p: string) => `${+p.slice(5, 7)}.${p.slice(8, 10)}`;

function monthlyReg(t: Tab, n = 12) {
  const ps = periodsOf(t).filter((p) => p.length === 7).slice(-n);
  const reg = Object.fromEntries(AXES.map((a) => [a.key, align(topRegion(t, a.name), ps)])) as Record<AxisKey, N[]>;
  return { ps, reg };
}

function buildSignals(o: { weekly: Weekly | null; supply: Tab; volume: Tab; jratio: Tab; unsold: Tab; base: Tab; mortgage: Tab; hhl: Tab; permit: Tab; stale: Set<string> }): Indicator[] {
  const out: Indicator[] = [];
  const nat = (t: Tab, n = 12) => {
    const m = topRegion(t, '전국');
    const ps = m ? [...m.keys()].sort().slice(-n) : [];
    return { ps, v: align(m, ps) };
  };

  // 금리 카드
  {
    const { ps, v } = nat(o.base, 13);
    if (v.length) {
      const x = v.slice(1), p = ps.slice(1);
      let lastChange = -1;
      for (let i = v.length - 1; i > 0; i--) if (v[i] != null && v[i - 1] != null && v[i] !== v[i - 1]) { lastChange = i; break; }
      const months = lastChange < 0 ? 99 : v.length - 1 - lastChange;
      const natSig: Sig = months < 6 ? (v[lastChange]! < v[lastChange - 1]! ? { c: 'up', why: `최근 6개월 안에 인하 (${fmtM(ps[lastChange])})` } : { c: 'down', why: `최근 6개월 안에 인상 (${fmtM(ps[lastChange])})` }) : { c: 'neutral', why: '최근 6개월 동결' };
      out.push({ id: 'base', name: '기준금리', cycle: '수시', place: 'rate', asOf: p.at(-1) ?? null, src: '한국은행 ECOS 722Y001', kind: 'api', rule: '최근 6개월 안에 인하했으면 상승 우호, 인상했으면 하락 우호, 동결이면 중립.', unit: '%', dec: 2, labels: p.map(fmtM), nat: x, natSig, delayed: o.stale.has('ecos') });
    }
  }
  {
    const { ps, v } = nat(o.mortgage, 12);
    if (v.length >= 4) {
      const d = v.at(-1)! - v.at(-4)!;
      const natSig: Sig = d >= 0.1 ? { c: 'down', why: `3개월 새 ${d.toFixed(2)}%p 상승, 대출 부담 증가` } : d <= -0.1 ? { c: 'up', why: `3개월 새 ${Math.abs(d).toFixed(2)}%p 하락` } : { c: 'neutral', why: '3개월 변화 ±0.1%p 안' };
      out.push({ id: 'mort', name: '주담대 금리', cycle: '월간', place: 'rate', asOf: ps.at(-1)!, src: '한국은행 ECOS 예금은행 신규취급액', kind: 'api', rule: '3개월 전보다 0.1%p 이상 오르면 하락 우호, 내리면 상승 우호.', unit: '%', dec: 2, labels: ps.map(fmtM), nat: v, natSig, delayed: o.stale.has('ecos') });
    }
  }

  // 지역별 신호표
  if (o.weekly) {
    const W = o.weekly.weeks.slice(-12);
    const reg = Object.fromEntries(AXES.map((a) => [a.key, align(topRegion(o.supply, a.name), W)])) as Record<AxisKey, N[]>;
    if (Object.values(reg).some((a) => a.some((v) => v != null))) {
      const sig = (a: N[]): Sig => run(a, 4, 1) ? { c: 'up', why: `4주 연속 상승${(lastVal(a) ?? 0) >= 100 ? ', 100 이상(사려는 쪽 우위)' : ''}` } : run(a, 4, -1) ? { c: 'down', why: '4주 연속 하락' } : { c: 'neutral', why: `4주 연속 아님 · 100 ${(lastVal(a) ?? 0) >= 100 ? '이상' : '미만'}` };
      out.push({ id: 'supply', name: '매매수급지수', cycle: '주간', place: 'table', asOf: W.at(-1)!, src: '한국부동산원 R-ONE', kind: 'api', rule: '100 = 사려는 사람과 팔려는 사람이 같음. 4주 연속 상승이면 상승 우호, 4주 연속 하락이면 하락 우호.', unit: '', dec: 1, labels: W.map(fmtW), reg, regSig: mapSig(reg, sig) });
    }
  }
  {
    const { ps, reg } = monthlyReg(o.volume);
    if (ps.length >= 4) {
      const sig = (a: N[]): Sig => run(a, 3, 1) ? { c: 'up', why: '3개월 연속 증가' } : run(a, 3, -1) ? { c: 'down', why: '3개월 연속 감소' } : { c: 'neutral', why: '3개월 연속 증감 아님' };
      out.push({ id: 'vol', name: '아파트 매매 거래량', cycle: '월간', place: 'table', asOf: ps.at(-1)!, src: '한국부동산원 R-ONE 거래현황', kind: 'api', rule: '3개월 연속 증가하면 상승 우호, 3개월 연속 감소하면 하락 우호.', unit: '건', dec: 0, labels: ps.map(fmtM), reg, regSig: mapSig(reg, sig) });
    }
  }
  {
    const { ps, reg } = monthlyReg(o.unsold);
    if (ps.length >= 2) {
      const sig = (a: N[]): Sig => { const d = (a.at(-1) ?? 0) - (a.at(-2) ?? 0); return d < 0 ? { c: 'up', why: '전월보다 감소' } : d > 0 ? { c: 'down', why: '전월보다 증가' } : { c: 'neutral', why: '전월과 같음' }; };
      out.push({ id: 'uns', name: '미분양 주택', cycle: '월간', place: 'table', asOf: ps.at(-1)!, src: '국토교통부 미분양주택현황 (KOSIS)', kind: 'api', rule: '전월보다 줄면 상승 우호, 늘면 하락 우호.', unit: '호', dec: 0, labels: ps.map(fmtM), reg, regSig: mapSig(reg, sig), delayed: o.stale.has('kosis') });
    }
  }
  {
    const { ps, reg } = monthlyReg(o.jratio);
    if (ps.length >= 4) {
      const sig = (a: N[]): Sig => { const d = (a.at(-1) ?? 0) - (a.at(-4) ?? 0); return d >= 0.5 ? { c: 'up', why: `3개월 새 ${d.toFixed(1)}%p 상승, 매매·전세 격차 축소` } : d <= -0.5 ? { c: 'down', why: `3개월 새 ${Math.abs(d).toFixed(1)}%p 하락` } : { c: 'neutral', why: '3개월 변화 ±0.5%p 안' }; };
      out.push({ id: 'jr', name: '전세가율', cycle: '월간', place: 'table', asOf: ps.at(-1)!, src: '한국부동산원 R-ONE', kind: 'api', rule: '3개월 전보다 0.5%p 이상 오르면 상승 우호, 내리면 하락 우호.', unit: '%', dec: 1, labels: ps.map(fmtM), reg, regSig: mapSig(reg, sig) });
    }
  }

  // 아래 카드
  {
    const { ps, v } = nat(o.hhl, 19);
    if (v.length >= 8) {
      const inc = v.map((x, i) => (i && x != null && v[i - 1] != null ? r2((x - v[i - 1]!) / 1000, 1) : null)).slice(1); // 십억원 → 조원
      const p = ps.slice(1);
      const a = inc.slice(-12), l = avg(a.slice(-3)), pr = avg(a.slice(-6, -3));
      const natSig: Sig = l > pr ? { c: 'up', why: `3개월 평균 ${l.toFixed(1)}조, 직전 3개월보다 큼` } : { c: 'down', why: `3개월 평균 ${l.toFixed(1)}조, 직전 3개월(${pr.toFixed(1)}조)보다 작음` };
      out.push({ id: 'hhl', name: '가계대출 증감', cycle: '월간', place: 'bottom', asOf: p.at(-1)!, src: '한국은행 ECOS 151Y005 (잔액 전월 차이)', kind: 'calc', rule: '최근 3개월 평균 증가폭이 직전 3개월보다 크면 상승 우호, 작으면 하락 우호.', unit: '조원', dec: 1, labels: p.slice(-12).map(fmtM), nat: a, natSig });
    }
  }
  {
    const { ps, v } = nat(o.permit, 24);
    if (v.length >= 24) {
      const a = v.map((x) => (x == null ? null : r2(x / 1000, 1)));
      const cur = avg(a.slice(-12)) * 12, prev = avg(a.slice(0, 12)) * 12;
      const natSig: Sig = cur < prev ? { c: 'up', why: '12개월 합계가 전년보다 적음 · 2~3년 뒤 입주 감소(중장기)' } : { c: 'down', why: '12개월 합계가 전년보다 많음 · 2~3년 뒤 입주 증가(중장기)' };
      out.push({ id: 'permit', name: '주택 인허가', cycle: '월간', place: 'bottom', asOf: ps.at(-1)!, src: '국토교통부 주택건설실적 (KOSIS)', kind: 'api', rule: '최근 12개월 합계가 전년 같은 기간보다 적으면 상승 우호(중장기 참고).', unit: '천호', dec: 1, labels: ps.slice(-12).map(fmtM), nat: a.slice(-12), natSig });
    }
  }
  return out;
}
const avg = (a: N[]) => { const x = a.filter((v): v is number => v != null); return x.length ? x.reduce((s, v) => s + v, 0) / x.length : 0; };
const mapSig = (reg: Record<AxisKey, N[]>, f: (a: N[]) => Sig) => Object.fromEntries(Object.entries(reg).map(([k, a]) => [k, f(a)])) as Record<AxisKey, Sig>;

// ───────── F3 국평 최고가 ─────────
async function buildTop(): Promise<Top | null> {
  const to = todayKST(), from = addDays(to, -30);
  const { data: first } = await db().from('trades').select('deal_date').order('deal_date').limit(1);
  const historyFrom: string | null = first?.[0]?.deal_date ?? null;
  const pick = async (prefix: string): Promise<Trade[]> => {
    const { data, error } = await db().from('trades').select('*').like('region', `${prefix}%`).eq('canceled', false).gte('deal_date', from).order('amount', { ascending: false }).limit(300);
    if (error) throw new Error(error.message);
    // 단지(시군구+단지명)별 최고가 1건만 남긴다. 금액순이라 처음 나온 것이 그 단지의 최고가
    const seen = new Set<string>();
    const best = (data ?? []).filter((r) => { const k = `${r.lawd_cd}|${r.apt}`; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 10);
    const out: Trade[] = [];
    for (const r of best) {
      let newHigh: boolean | null = null;
      if (historyFrom && historyFrom <= addDays(r.deal_date, -365)) {
        const { data: prev } = await db().from('trades').select('amount').eq('lawd_cd', r.lawd_cd).eq('apt', r.apt).eq('canceled', false).lt('deal_date', r.deal_date).order('amount', { ascending: false }).limit(1);
        newHigh = prev?.length ? r.amount > prev[0].amount : null;
      }
      out.push({ apt: r.apt, region: r.region.replace(/^(서울|경기) /, ''), umd: r.umd, area: r.area, floor: r.floor, amount: r.amount, dealDate: r.deal_date, firstSeen: r.first_seen, newHigh });
    }
    return out;
  };
  const seoul = await pick('서울'), gyeonggi = await pick('경기');
  if (!seoul.length && !gyeonggi.length) return null;
  return { from, to, seoul, gyeonggi, historyFrom };
}

async function readStatus(): Promise<Status[]> {
  const { data } = await db().from('collect_status').select('*').order('source');
  return (data ?? []).map((r: any) => ({ source: r.source, label: r.label, lastRunAt: r.last_run_at, lastSuccessAt: r.last_success_at, ok: r.ok, message: r.message, latestPeriod: r.latest_period }));
}

export async function compute(): Promise<Dashboard> {
  const [sale, jeonse, supply, volume, jratio, base, mortgage, hhl, unsold, permit] = await Promise.all([
    'rone.sale_index.w', 'rone.jeonse_index.w', 'rone.supply.w', 'rone.volume.m', 'rone.jeonse_ratio.m',
    'ecos.base_rate.m', 'ecos.mortgage_rate.m', 'ecos.household_loan.m', 'kosis.unsold.m', 'kosis.permit.m',
  ].map((m) => readSeries(m).then(table)));
  const status = await readStatus();
  const stale = new Set(status.filter((s) => s.ok === false).map((s) => s.source));

  const weekly = buildWeekly(sale, jeonse.size ? jeonse : null);
  const map = weekly ? buildMap(sale, weekly.weeks) : null;
  const temp = weekly ? buildTemp(weekly, supply, volume, mortgage, unsold) : null;
  const signals = buildSignals({ weekly, supply, volume, jratio, unsold, base, mortgage, hhl, permit, stale });
  const top = await buildTop().catch(() => null);
  if (map) await addMedians(map).catch((e) => console.error(`✗ 국평 중위가: ${(e as Error).message}`));
  return { generatedAt: new Date().toISOString(), ai: null, weekly, temp, map, top, signals, status };
}

export async function saveDashboard(d: Dashboard) {
  const { error } = await db().from('results').upsert({ key: 'dashboard', data: d, updated_at: new Date().toISOString() });
  if (error) throw new Error(`results 저장 실패: ${error.message}`);
}

export { band };
