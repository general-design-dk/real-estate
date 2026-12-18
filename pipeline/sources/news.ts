// 부동산 뉴스(네이버 뉴스 검색 API): 오늘의 AI 분석에 맥락으로만 쓴다. 본문은 가져오지 않고 제목·요약만 받는다.
import { env, has, setStatus, sleep } from '../lib';

export type News = { title: string; desc: string; link: string; at: string };

const QUERIES = ['아파트값', '부동산 대책', '전세 시장', '주택담보대출', '주택 공급'];
const LABEL = '부동산 뉴스 (네이버 검색)';
const HOURS = 48, MAX = 20;

const clean = (s: string) =>
  s.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&lt;/g, '〈').replace(/&gt;/g, '〉').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

async function search(q: string): Promise<News[]> {
  const url = `https://openapi.naver.com/v1/search/news.json?query=${encodeURIComponent(q)}&display=30&sort=date`;
  let last = '';
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'X-Naver-Client-Id': env('NAVER_CLIENT_ID'), 'X-Naver-Client-Secret': env('NAVER_CLIENT_SECRET') },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      return (j.items ?? []).map((r: any) => ({ title: clean(r.title ?? ''), desc: clean(r.description ?? '').slice(0, 160), link: r.originallink || r.link, at: new Date(r.pubDate).toISOString() }));
    } catch (e) {
      last = (e as Error).message;
      await sleep(800 * (i + 1));
    }
  }
  throw new Error(`네이버 뉴스 '${q}' 실패: ${last}`);
}

/** 최근 48시간 뉴스 최대 20건. 키가 없으면 빈 목록, 실패해도 AI 분석은 통계만으로 진행한다. */
export async function fetchNews(): Promise<News[]> {
  if (!has('NAVER_CLIENT_ID') || !has('NAVER_CLIENT_SECRET')) return [];
  try {
    const since = Date.now() - HOURS * 3600e3;
    const lists = (await Promise.all(QUERIES.map(search))).map((l) => l.filter((n) => Date.parse(n.at) >= since));
    // 검색어별로 번갈아 뽑아 한 주제에 쏠리지 않게 한다. 제목 앞부분이 같으면 같은 기사로 본다
    const seen = new Set<string>(), out: News[] = [];
    for (let i = 0; out.length < MAX && lists.some((l) => i < l.length); i++)
      for (const l of lists) {
        const n = l[i];
        if (!n || out.length >= MAX) continue;
        const k = n.title.replace(/[^가-힣A-Za-z0-9]/g, '').slice(0, 14);
        if (seen.has(k)) continue;
        seen.add(k);
        out.push(n);
      }
    await setStatus('news', LABEL, true, `최근 ${HOURS}시간 ${out.length}건`, out[0]?.at.slice(0, 10) ?? null);
    return out;
  } catch (e) {
    await setStatus('news', LABEL, false, (e as Error).message);
    return [];
  }
}
