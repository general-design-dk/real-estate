// 일일 파이프라인: 수집 → 계산 → AI 분석 → 결과 저장 → 웹 재검증 (docs/04_tech.md 3장)
// 단계마다 독립적으로 실패할 수 있다. 수집 하나가 실패해도 나머지와 계산은 진행하고, 실패한 소스는 지난 값을 쓴다.
// 사용: npm run pipeline            (평소)
//       npm run pipeline:backfill   (처음 한 번: 과거 데이터 채우기)
//       npm run pipeline -- --only=rone,ecos   (일부만)
//       npm run pipeline -- --only=none --ai-force   (오늘의 AI 분석만 다시 쓰기)
import { db, has, sleep } from './lib';
import { collectRone } from './sources/rone';
import { collectEcos } from './sources/ecos';
import { collectKosis } from './sources/kosis';
import { collectMolit } from './sources/molit';
import { compute, saveDashboard } from './compute';
import { aiLine } from './ai';

const args = process.argv.slice(2);
const backfill = args.includes('--backfill');
const only = args.find((a) => a.startsWith('--only='))?.slice(7).split(',');

const STEPS: { name: string; key: string; fn: (b: boolean) => Promise<string[]> }[] = [
  { name: 'rone', key: 'RONE_API_KEY', fn: collectRone },
  { name: 'ecos', key: 'ECOS_API_KEY', fn: collectEcos },
  { name: 'kosis', key: 'KOSIS_API_KEY', fn: collectKosis },
  { name: 'molit', key: 'DATA_GO_KR_API_KEY', fn: collectMolit },
];

async function main() {
  const t0 = Date.now();
  let failed = 0;
  const steps = STEPS.filter((s) => {
    if (only && !only.includes(s.name)) return false;
    if (!has(s.key)) console.log(`· ${s.name}: ${s.key} 없음 → 건너뜀`);
    return has(s.key);
  });
  const runStep = async (s: (typeof STEPS)[number]): Promise<boolean> => {
    const since = new Date().toISOString();
    try {
      const r = await s.fn(backfill);
      // 일부만 실패하면 예외 없이 상태에만 남는다 (예: 부동산원 보조 통계)
      const { data } = await db().from('collect_status').select('message').like('source', `${s.name}%`).eq('ok', false).gte('last_run_at', since);
      if (r.length) console.log(`✓ ${s.name}: ${r.join(' · ')}`);
      for (const x of data ?? []) console.error(`✗ ${s.name} 일부: ${x.message}`);
      return !data?.length;
    } catch (e) {
      console.error(`✗ ${s.name}: ${(e as Error).message}`);
      return false;
    }
  };
  const retry: typeof STEPS = [];
  for (const s of steps) if (!(await runStep(s))) retry.push(s);
  if (retry.length) {
    console.log(`↻ 1분 뒤 실패한 기관만 한 번 더: ${retry.map((s) => s.name).join(', ')}`);
    await sleep(60000);
    for (const s of retry) if (!(await runStep(s))) failed++;
  }

  const dash = await compute();
  try {
    dash.ai = await aiLine(dash, args.includes('--ai-force'));
    console.log(`✓ ai: ${dash.ai?.text ?? '(없음)'}${dash.ai?.fallback ? ' [규칙 문장]' : ''}`);
  } catch (e) {
    failed++;
    console.error(`✗ ai: ${(e as Error).message}`);
  }
  await saveDashboard(dash);
  console.log(`✓ results 저장 (주간 기준 ${dash.weekly?.asOf ?? '-'}, 신호 ${dash.signals.length}개)`);

  if (has('SITE_URL') && has('REVALIDATE_TOKEN')) {
    const res = await fetch(`${process.env.SITE_URL!.replace(/\/$/, '')}/api/revalidate`, { method: 'POST', headers: { authorization: `Bearer ${process.env.REVALIDATE_TOKEN}` } }).catch((e) => e);
    console.log(res instanceof Response && res.ok ? '✓ 웹 재검증 요청' : `✗ 웹 재검증 실패: ${res?.status ?? res?.message}`);
  }
  // 알림: 실패가 하나라도 있으면 결과는 저장한 뒤 작업을 실패로 끝낸다 → GitHub가 실패 메일을 보낸다
  const problems: string[] = [];
  const { data: st } = await db().from('collect_status').select('label,message,ok');
  for (const r of st ?? []) if (r.ok === false) problems.push(`${r.label}: ${r.message}`);
  if (dash.weekly) {
    const days = (Date.now() - Date.parse(dash.weekly.asOf)) / 864e5;
    if (days > 12) problems.push(`주간 가격 데이터가 ${Math.floor(days)}일째 갱신되지 않음 (기준 ${dash.weekly.asOf})`);
  }
  if (failed && !problems.length) problems.push(`단계 ${failed}개 실패 (로그 확인)`);
  for (const p of problems) console.log(`::error title=쇼미더부동산 파이프라인::${p.replace(/\n/g, ' ')}`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    const { appendFileSync } = await import('node:fs');
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## 쇼미더부동산 일일 작업\n\n${problems.length ? problems.map((p) => `- ❌ ${p}`).join('\n') : '- ✅ 모두 성공'}\n\n- 주간 기준 ${dash.weekly?.asOf ?? '-'} · AI: ${dash.ai?.text ?? '-'}\n`);
  }
  console.log(`끝 (${Math.round((Date.now() - t0) / 1000)}초, 문제 ${problems.length})`);
  // 사이트는 이미 지난 값으로 갱신됐다. 실패 처리는 알림 메일을 받기 위한 것
  if (problems.length) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
