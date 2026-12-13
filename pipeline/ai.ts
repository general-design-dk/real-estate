// 오늘의 AI 분석 (PRD F1, 04_tech.md 5장)
// 1) 코드가 "말할 거리" 후보를 만든다 → 2) 어제와 같으면 이전 문장 유지 → 3) Claude가 하나 골라 한 줄로 쓴다
// → 4) 숫자·금지어·길이 검사 → 5) 1회 재시도 후 실패하면 규칙 문장 → 6) 이력 저장
import { createHash } from 'node:crypto';
import Anthropic from '@anthropic-ai/sdk';
import { db, has, todayKST, addDays, setStatus } from './lib';
import { band, pct } from '../lib/format';
import type { Ai, Dashboard, N } from '../lib/types';

const MODEL = process.env.AI_MODEL?.trim() || 'claude-sonnet-5-5';
const BANNED = ['전망', '오를 것', '내릴 것', '오를 전망', '하락할 것', '상승할 것', '매수', '매도', '사야', '팔아야', '투자하', '추천', '기회', '타이밍', '반드시', '확실'];

type Cand = { id: string; type: '이벤트' | '흐름 변화' | '구간 변화'; fact: string; nums: string[]; rule: string; src: string; asOf: string; picked?: boolean };

const AX = [['seoul', '서울'], ['gyeonggi', '경기'], ['nation', '전국']] as const;
const lastN = (a: N[]) => a.filter((v): v is number => v != null);

function streak(c: number[], sign: 1 | -1) {
  let n = 0;
  for (let i = c.length - 1; i >= 0 && sign * c[i] > 0; i--) n++;
  return n;
}

export async function candidates(d: Dashboard): Promise<Cand[]> {
  const out: Cand[] = [];
  // 이벤트: 운영자 등록 이벤트(최근 7일), 기준금리 변경
  const { data: ev } = await db().from('events').select('*').gte('date', addDays(todayKST(), -7)).order('date');
  for (const e of ev ?? []) out.push({ id: `ev-${e.id}`, type: '이벤트', fact: `${e.date} ${e.title}${e.detail ? ` (${e.detail})` : ''}`, nums: (e.title + ' ' + (e.detail ?? '')).match(/\d+(\.\d+)?/g) ?? [], rule: e.title, src: '운영자 등록', asOf: e.date });
  const base = d.signals.find((s) => s.id === 'base');
  if (base?.nat) {
    const v = lastN(base.nat);
    if (v.length >= 2 && v.at(-1) !== v.at(-2)) {
      const a = v.at(-2)!.toFixed(2), b = v.at(-1)!.toFixed(2);
      out.push({ id: `base-${base.asOf}`, type: '이벤트', fact: `한국은행 기준금리 ${a}% → ${b}% ${+b < +a ? '인하' : '인상'} (${base.asOf})`, nums: [a, b], rule: `기준금리 ${b}%로 ${+b < +a ? '인하' : '인상'}`, src: '한국은행', asOf: base.asOf ?? '' });
    }
  }
  // 흐름 변화
  if (d.weekly) {
    const W = { src: '한국부동산원', asOf: d.weekly.asOf };
    for (const [k, name] of AX) {
      const c = lastN(d.weekly.sale[k].chg);
      if (c.length < 6) continue;
      const now = c.at(-1)!, prev = c.at(-2)!;
      const up = streak(c, 1), down = streak(c, -1);
      const nums = [now.toFixed(2), prev.toFixed(2)];
      if (now > 0 && prev <= 0) out.push({ id: `${k}-rebound`, type: '흐름 변화', fact: `${name} 주간 매매가격 ${prev.toFixed(2)}% → ${now.toFixed(2)}%, 하락·보합에서 상승으로 전환`, nums, rule: `${name} 상승 전환 (${pct(now)})`, ...W });
      else if (now <= 0 && prev > 0) out.push({ id: `${k}-stop`, type: '흐름 변화', fact: `${name} 주간 매매가격 ${prev.toFixed(2)}% → ${now.toFixed(2)}%, 연속 상승이 멈춤`, nums, rule: `${name} 연속 상승 멈춤 (${pct(now)})`, ...W });
      else if (up >= 2) {
        // 상승폭 확대·축소 연속
        let grow = 0, shrink = 0;
        for (let i = c.length - 1; i > 0 && c[i] > c[i - 1]; i--) grow++;
        for (let i = c.length - 1; i > 0 && c[i] < c[i - 1] && c[i] > 0; i--) shrink++;
        if (shrink >= 1) out.push({ id: `${k}-shrink-${shrink}`, type: '흐름 변화', fact: `${name} ${up}주 연속 상승, 상승폭은 ${shrink}주째 줄어듦 (${prev.toFixed(2)}% → ${now.toFixed(2)}%)`, nums: [...nums, String(up), String(shrink)], rule: `${name} ${up}주 연속 상승 · 상승폭 축소`, ...W });
        else if (grow >= 1) out.push({ id: `${k}-grow-${grow}`, type: '흐름 변화', fact: `${name} ${up}주 연속 상승, 상승폭은 ${grow}주째 커짐 (${prev.toFixed(2)}% → ${now.toFixed(2)}%)`, nums: [...nums, String(up), String(grow)], rule: `${name} ${up}주 연속 상승 · 상승폭 확대`, ...W });
      } else if (down >= 2) out.push({ id: `${k}-down-${down}`, type: '흐름 변화', fact: `${name} ${down}주 연속 하락 (이번 주 ${now.toFixed(2)}%)`, nums: [now.toFixed(2), String(down)], rule: `${name} ${down}주 연속 하락`, ...W });
    }
    // 지역 간 엇갈림
    const s = lastN(d.weekly.sale.seoul.chg).at(-1), g = lastN(d.weekly.sale.gyeonggi.chg).at(-1);
    if (s != null && g != null && Math.sign(s) !== Math.sign(g) && s !== 0 && g !== 0)
      out.push({ id: 'split', type: '흐름 변화', fact: `서울 ${s.toFixed(2)}%, 경기 ${g.toFixed(2)}%로 방향이 엇갈림`, nums: [s.toFixed(2), g.toFixed(2)], rule: `서울 ${pct(s)} · 경기 ${pct(g)} 엇갈림`, ...W });
  }
  // 구간 변화
  for (const t of d.temp?.regions ?? []) {
    const h = t.history;
    if (h.length < 2) continue;
    const a = h.at(-2)!.v, b = h.at(-1)!.v;
    if (band(a) !== band(b)) out.push({ id: `temp-${t.key}-${band(b)}`, type: '구간 변화', fact: `${t.name} 공포·과열 지수 ${a} → ${b} (${band(a)} → ${band(b)})`, nums: [String(a), String(b)], rule: `${t.name} 공포·과열 지수 ${band(a)} → ${band(b)}`, src: '쇼미더부동산 자체 산출', asOf: d.weekly?.asOf ?? '' });
  }
  return out;
}

const SYSTEM = `너는 부동산 통계 대시보드 '쇼미더부동산'의 맨 위 한 줄을 쓰는 사람이다.
- 아래 후보 중 오늘 사람들에게 가장 알려줄 만한 것 하나를 고른다. 이벤트 > 구간 변화 > 흐름 변화 순으로 무게를 두되, 의미가 큰 것을 고른다.
- 쉬운 말로 한 줄(최대 두 문장, 90자 안팎)로 쓴다. 존댓말 '~어요/~예요' 말투.
- 데이터를 나열하지 말고, 무엇이 달라졌는지와 그 뜻을 짚는다.
- 숫자는 후보에 있는 숫자만 그대로 쓴다. 새로 계산하거나 반올림하지 않는다. 숫자가 없어도 된다.
- 예측(전망, 오를 것, 내릴 것)과 권유(매수, 매도, 기회, 타이밍)는 절대 쓰지 않는다.
- 출력은 JSON 한 줄만: {"id":"고른 후보 id","text":"문장"}`;

function check(text: string, allowed: Set<string>): string | null {
  if (!text || text.length > 140) return '길이';
  if ((text.match(/[.!?](\s|$)/g) ?? []).length > 2) return '문장 수';
  const bad = BANNED.find((w) => text.includes(w));
  if (bad) return `금지어 '${bad}'`;
  for (const n of text.match(/\d+(\.\d+)?/g) ?? []) if (!allowed.has(n) && !allowed.has(String(+n))) return `후보에 없는 숫자 ${n}`;
  return null;
}

export async function aiLine(d: Dashboard): Promise<Ai | null> {
  const cands = await candidates(d);
  const hash = createHash('sha1').update(JSON.stringify(cands.map((c) => c.fact))).digest('hex');
  const { data: lastRows } = await db().from('ai_lines').select('*').order('created_at', { ascending: false }).limit(1);
  const last = lastRows?.[0];
  const toAi = (r: any): Ai => {
    const p = (r.candidates as Cand[] | null)?.find((c) => c.picked);
    return { text: r.text, createdAt: r.created_at, fallback: r.fallback, passed: r.passed, model: r.model, src: p?.src ?? null, asOf: p?.asOf ?? null };
  };

  if (!cands.length) {
    await setStatus('ai', '오늘의 AI 분석 (Claude)', true, '말할 거리 후보 없음 · 이전 문장 유지');
    return last ? toAi(last) : null;
  }
  if (last && last.candidates_hash === hash) {
    await setStatus('ai', '오늘의 AI 분석 (Claude)', true, `새 후보 없음 · ${String(last.created_at).slice(0, 10)} 문장 유지`);
    return toAi(last);
  }

  const allowed = new Set(cands.flatMap((c) => c.nums.flatMap((n) => [n, String(+n)])));
  let text = '', passed = false, note = '', pickedId = '';
  if (has('ANTHROPIC_API_KEY')) {
    const client = new Anthropic();
    for (let attempt = 0; attempt < 2 && !passed; attempt++) {
      try {
        const msg = await client.messages.create({
          model: MODEL,
          max_tokens: 400,
          system: SYSTEM,
          messages: [{ role: 'user', content: `오늘 ${todayKST()}. 후보:\n${cands.map((c) => `- id=${c.id} [${c.type}] ${c.fact}`).join('\n')}${note ? `\n\n지난 답은 검사에 걸렸어: ${note}. 규칙을 지켜 다시 써.` : ''}` }],
        });
        const raw = msg.content.map((b) => (b.type === 'text' ? b.text : '')).join('').trim();
        const j = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
        text = String(j.text ?? '').trim();
        pickedId = String(j.id ?? '');
        const err = check(text, allowed);
        if (!cands.some((c) => c.id === pickedId)) note = `후보에 없는 id ${pickedId}`;
        else if (err) note = err;
        else passed = true;
      } catch (e) {
        note = `호출·형식 오류: ${(e as Error).message.slice(0, 120)}`;
      }
    }
  } else note = 'ANTHROPIC_API_KEY 없음';

  const fallback = !passed;
  if (fallback) {
    const pick = cands.find((c) => c.type === '이벤트') ?? cands.find((c) => c.type === '구간 변화') ?? cands[0];
    text = pick.rule;
    pickedId = pick.id;
  }
  const row = { text, candidates: cands.map((c) => (c.id === pickedId ? { ...c, picked: true } : c)), candidates_hash: hash, model: passed ? MODEL : null, passed, fallback, note: note || null };
  const { data, error } = await db().from('ai_lines').insert(row).select().single();
  if (error) throw new Error(`ai_lines 저장 실패: ${error.message}`);
  // 키가 없어서 대체한 건 의도된 상태(성공), 호출 오류(크레딧 부족·키 만료 등)나 검사 실패는 '실패'로 표시해 알림을 받는다
  const intended = note === 'ANTHROPIC_API_KEY 없음';
  const msg = fallback ? `규칙 문장으로 대체 (${/credit|balance|billing/i.test(note) ? 'Claude 크레딧 부족, 충전 필요' : note})` : `새 문장 생성 · 후보 ${cands.length}개`;
  await setStatus('ai', '오늘의 AI 분석 (Claude)', !fallback || intended, msg);
  return toAi(data);
}
