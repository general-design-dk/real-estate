// 파이프라인이 결과를 저장한 뒤 호출 → 페이지 캐시를 즉시 갱신
import { revalidatePath } from 'next/cache';

export async function POST(req: Request) {
  const token = process.env.REVALIDATE_TOKEN;
  if (!token || req.headers.get('authorization') !== `Bearer ${token}`) return new Response('unauthorized', { status: 401 });
  revalidatePath('/');
  revalidatePath('/ops');
  return Response.json({ ok: true, at: new Date().toISOString() });
}
