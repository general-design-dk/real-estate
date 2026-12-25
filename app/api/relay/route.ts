// 국내 공공 API 중계. GitHub Actions(해외 서버)에서는 R-ONE·KOSIS·국토부 API 연결이 막혀서,
// 파이프라인이 이 함수를 거쳐 서울 리전(icn1)에서 대신 호출한다.
// 정해진 기관 주소만 받고, 토큰(REVALIDATE_TOKEN)이 맞아야 한다. 응답은 gzip으로 줄여 돌려준다(함수 응답 4.5MB 제한).
import { gzipSync } from 'node:zlib';

export const runtime = 'nodejs';
export const preferredRegion = 'icn1';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const ALLOW = new Set(['www.reb.or.kr', 'kosis.kr', 'apis.data.go.kr', 'ecos.bok.or.kr']);

export async function GET(req: Request) {
  const token = process.env.REVALIDATE_TOKEN;
  if (!token || req.headers.get('authorization') !== `Bearer ${token}`) return new Response('unauthorized', { status: 401 });
  const u = new URL(req.url).searchParams.get('u') ?? '';
  let target: URL;
  try { target = new URL(u); } catch { return new Response('bad url', { status: 400 }); }
  if (target.protocol !== 'https:' || !ALLOW.has(target.hostname)) return new Response('host not allowed', { status: 403 });

  const region = process.env.VERCEL_REGION ?? 'local';
  try {
    const res = await fetch(target, { signal: AbortSignal.timeout(55000), cache: 'no-store' });
    const body = gzipSync(Buffer.from(await res.arrayBuffer()));
    return new Response(body, {
      status: res.ok ? 200 : 502,
      headers: { 'content-type': 'application/octet-stream', 'x-relay-gzip': '1', 'x-relay-status': String(res.status), 'x-relay-region': region, 'cache-control': 'no-store' },
    });
  } catch (e) {
    const err = e as Error & { cause?: { code?: string } };
    // 주소에 API 키가 있어 오류 메시지에 주소는 넣지 않는다
    return new Response(`upstream 실패: ${err.message}${err.cause?.code ? ` (${err.cause.code})` : ''}`, { status: 504, headers: { 'x-relay-region': region } });
  }
}
