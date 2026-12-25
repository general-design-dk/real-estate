// 파이프라인 공통: 환경변수, HTTP, Supabase(service role) 읽기·쓰기, 수집 상태 기록
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { gunzipSync } from 'node:zlib';

export const env = (k: string, required = true): string => {
  const v = process.env[k]?.trim() ?? '';
  if (!v && required) throw new Error(`환경변수 ${k}가 비어 있어요 (.env.local 또는 GitHub Secrets)`);
  return v;
};
export const has = (k: string) => !!process.env[k]?.trim();

/** SITE_URL을 https://…/ 형태로 맞춘다 (변수에 budongsan.app처럼 주소만 넣어도 동작하게) */
export const siteUrl = () => { const u = env('SITE_URL').replace(/\/$/, ''); return /^https?:\/\//.test(u) ? u : `https://${u}`; };

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// GitHub 서버에서 국내 기관으로 가는 연결이 간헐적으로 끊긴다 → 점점 길게 쉬며 다시 시도한다
const BACKOFF = [2000, 5000, 10000, 20000];

// 국내 공공 API는 해외(GitHub) 서버에서 막혀서, USE_KR_RELAY=1이면 사이트의 서울 리전 중계 함수(/api/relay)를 거친다
const RELAY_HOSTS = new Set(['www.reb.or.kr', 'kosis.kr', 'apis.data.go.kr', 'ecos.bok.or.kr']);
const useRelay = (url: string) => process.env.USE_KR_RELAY === '1' && has('SITE_URL') && has('REVALIDATE_TOKEN') && RELAY_HOSTS.has(new URL(url).hostname);

async function fetchText(url: string, timeout: number): Promise<string> {
  if (!useRelay(url)) {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeout) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  }
  const relay = `${siteUrl()}/api/relay?u=${encodeURIComponent(url)}`;
  const res = await fetch(relay, { headers: { authorization: `Bearer ${env('REVALIDATE_TOKEN')}` }, signal: AbortSignal.timeout(Math.max(timeout, 60000)) });
  const buf = Buffer.from(await res.arrayBuffer());
  const text = res.headers.get('x-relay-gzip') === '1' ? gunzipSync(buf).toString('utf8') : buf.toString('utf8');
  if (!res.ok) throw new Error(`중계 HTTP ${res.status}${res.headers.get('x-relay-status') ? ` (원 응답 ${res.headers.get('x-relay-status')})` : ''}: ${text.slice(0, 120)}`);
  return text;
}

/** 타임아웃·재시도 붙인 fetch. 키가 들어간 URL은 로그에 남기지 않는다. */
export async function get(url: string, { tries = BACKOFF.length + 1, timeout = 30000, label = '' } = {}): Promise<string> {
  let last: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      return await fetchText(url, timeout);
    } catch (e) {
      last = e;
      if (i < tries - 1) await sleep(BACKOFF[Math.min(i, BACKOFF.length - 1)]);
    }
  }
  // 'fetch failed'만으로는 원인을 알 수 없어 오류 코드(예: UND_ERR_CONNECT_TIMEOUT)를 함께 남긴다
  const err = last as Error & { cause?: { code?: string } };
  throw new Error(`${label || '요청'} 실패: ${err?.message ?? last}${err?.cause?.code ? ` (${err.cause.code})` : ''}`);
}
export const getJson = async <T = any>(url: string, o?: Parameters<typeof get>[1]): Promise<T> => JSON.parse(await get(url, o));

let _db: SupabaseClient | null = null;
export function db(): SupabaseClient {
  if (!_db) _db = createClient(env('NEXT_PUBLIC_SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
  return _db;
}

export type Row = { metric: string; region: string; period: string; value: number | null };

export async function upsertSeries(rows: Row[]) {
  const uniq = new Map<string, Row>();
  for (const r of rows) uniq.set(`${r.metric}|${r.region}|${r.period}`, r);
  const all = [...uniq.values()].map((r) => ({ ...r, updated_at: new Date().toISOString() }));
  for (let i = 0; i < all.length; i += 1000) {
    const { error } = await db().from('series').upsert(all.slice(i, i + 1000));
    if (error) throw new Error(`series 저장 실패: ${error.message}`);
  }
  return all.length;
}

/** metric의 시계열 전체를 읽는다 (1000줄씩 나눠 읽기). */
export async function readSeries(metric: string, regionLike?: string): Promise<Row[]> {
  const out: Row[] = [];
  for (let from = 0; ; from += 1000) {
    let q = db().from('series').select('metric,region,period,value').eq('metric', metric).order('period').range(from, from + 999);
    if (regionLike) q = q.like('region', regionLike);
    const { data, error } = await q;
    if (error) throw new Error(`series 읽기 실패: ${error.message}`);
    out.push(...(data as Row[]));
    if (!data || data.length < 1000) break;
  }
  return out;
}

export async function latestPeriod(metric: string): Promise<string | null> {
  const { data } = await db().from('series').select('period').eq('metric', metric).order('period', { ascending: false }).limit(1);
  return data?.[0]?.period ?? null;
}

export async function setStatus(source: string, label: string, ok: boolean, message: string, latest?: string | null) {
  const now = new Date().toISOString();
  const row: Record<string, unknown> = { source, label, last_run_at: now, ok, message };
  if (ok) row.last_success_at = now;
  if (latest !== undefined) row.latest_period = latest;
  const { error } = await db().from('collect_status').upsert(row);
  if (error) console.warn(`상태 기록 실패(${source}): ${error.message}`);
}

/** 한국 시간 기준 오늘 YYYY-MM-DD */
export const todayKST = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
export const addDays = (d: string, n: number) => new Date(Date.parse(d + 'T00:00:00Z') + n * 86400e3).toISOString().slice(0, 10);
export const ym = (d: string) => d.slice(0, 7);
export const addMonths = (m: string, n: number) => {
  const [y, mo] = m.split('-').map(Number);
  const t = new Date(Date.UTC(y, mo - 1 + n, 1));
  return t.toISOString().slice(0, 7);
};
