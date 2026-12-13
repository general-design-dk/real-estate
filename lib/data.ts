// 웹이 읽는 곳은 results 테이블 한 줄뿐이다 (anon 키 + RLS 읽기 전용).
import type { Dashboard } from './types';

export async function getDashboard(): Promise<{ data: Dashboard | null; error: string | null }> {
  if (process.env.SAMPLE_DATA === '1') {
    const { sampleDashboard } = await import('./sample');
    return { data: sampleDashboard(), error: null };
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return { data: null, error: 'Supabase 주소·키가 설정되지 않았어요.' };
  try {
    const res = await fetch(`${url}/rest/v1/results?key=eq.dashboard&select=data`, {
      headers: { apikey: key, authorization: `Bearer ${key}` },
      next: { revalidate: 3600, tags: ['dashboard'] },
    });
    if (!res.ok) return { data: null, error: `데이터를 불러오지 못했어요 (HTTP ${res.status}).` };
    const rows = (await res.json()) as { data: Dashboard }[];
    return { data: rows[0]?.data ?? null, error: rows[0] ? null : '아직 수집된 데이터가 없어요.' };
  } catch (e) {
    return { data: null, error: `데이터를 불러오지 못했어요: ${(e as Error).message}` };
  }
}
