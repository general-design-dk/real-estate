// 한국은행 ECOS Open API: 기준금리, 주담대 금리(예금은행 신규취급액), 가계대출 잔액
import { env, getJson, upsertSeries, setStatus, type Row } from '../lib';

const BASE = 'https://ecos.bok.or.kr/api';

const SERIES = [
  { metric: 'ecos.base_rate.m', stat: '722Y001', item: '0101000', label: '기준금리' },
  { metric: 'ecos.mortgage_rate.m', stat: '121Y006', itemName: '주택담보대출', label: '주담대 금리' },
  { metric: 'ecos.household_loan.m', stat: '151Y005', item: '1110000', label: '가계대출 잔액(예금취급기관)' },
] as const;

async function itemCode(key: string, stat: string, name: string): Promise<string> {
  const j = await getJson(`${BASE}/StatisticItemList/${key}/json/kr/1/200/${stat}`, { label: 'ECOS 항목' });
  const hit = (j?.StatisticItemList?.row ?? []).find((r: any) => r.ITEM_NAME === name && r.CYCLE === 'M');
  if (!hit) throw new Error(`ECOS ${stat}에서 '${name}' 항목을 못 찾음`);
  return hit.ITEM_CODE;
}

export async function collectEcos(backfill: boolean) {
  const key = env('ECOS_API_KEY');
  const now = new Date();
  const to = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const from = backfill ? '200801' : `${now.getFullYear() - 2}01`;
  const rows: Row[] = [];
  const done: string[] = [];
  try {
    for (const s of SERIES) {
      const item = 'item' in s ? s.item : await itemCode(key, s.stat, s.itemName);
      const j = await getJson(`${BASE}/StatisticSearch/${key}/json/kr/1/1000/${s.stat}/M/${from}/${to}/${item}`, { label: `ECOS ${s.label}` });
      if (j?.RESULT && !j.StatisticSearch) throw new Error(`ECOS ${s.label}: ${j.RESULT.MESSAGE}`);
      const list = j?.StatisticSearch?.row ?? [];
      for (const r of list) rows.push({ metric: s.metric, region: '전국', period: `${r.TIME.slice(0, 4)}-${r.TIME.slice(4, 6)}`, value: r.DATA_VALUE === '' ? null : +r.DATA_VALUE });
      done.push(`${s.label} ${list.length}건 (최신 ${list.at(-1)?.TIME ?? '-'})`);
    }
    await upsertSeries(rows);
    const latest = rows.filter((r) => r.metric === 'ecos.mortgage_rate.m').at(-1)?.period ?? null;
    await setStatus('ecos', '한국은행 ECOS', true, done.join(' · '), latest);
  } catch (e) {
    await setStatus('ecos', '한국은행 ECOS', false, (e as Error).message);
    throw e;
  }
  return done;
}
