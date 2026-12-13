'use client';
// F4 선행 신호: 위 금리 카드 2개 → 가운데 지역별 신호표 → 아래 전국 카드 2개
import { useState } from 'react';
import { LineChart, Spark } from './charts';
import { comma, dateDot, sgn } from '@/lib/format';
import type { AxisKey, Indicator, N, Sig } from '@/lib/types';

const SIG_LAB = { up: '상승 우호', neutral: '중립', down: '하락 우호' } as const;
const SIG_COLOR = { up: 'var(--signal-up)', neutral: 'var(--signal-neutral)', down: 'var(--signal-down)' } as const;
const AX: [AxisKey, string][] = [['seoul', '서울'], ['gyeonggi', '경기'], ['nation', '전국']];

const last = (a: N[]) => [...a].reverse().find((v) => v != null) ?? null;
const lastI = (a: N[]) => a.map((v, i) => (v == null ? -1 : i)).filter((i) => i >= 0).at(-1) ?? -1;

function fmt(o: Indicator, v: number | null) {
  if (v == null) return '–';
  const s = o.dec === 0 ? comma(v) : v.toFixed(o.dec);
  return `${o.unit === '조원' && v > 0 ? '+' : ''}${s}${o.unit && o.unit !== '조원' ? o.unit : o.unit === '조원' ? '조' : ''}`;
}
function delta(o: Indicator, a: N[]) {
  const i = lastI(a);
  if (i < 1 || a[i - 1] == null) return '';
  if (o.id === 'base') return '';
  if (o.id === 'vol') return `${sgn(a[i]! - a[i - 1]!)}${Math.abs((a[i]! / a[i - 1]! - 1) * 100).toFixed(0)}%`;
  if (o.id === 'mort' || o.id === 'jr') { const j = Math.max(0, i - 3); const x = a[i]! - (a[j] ?? a[i]!); return `3개월 ${x > 0 ? '+' : ''}${x.toFixed(o.dec)}%p`; }
  if (o.id === 'hhl') return `전월 ${a[i - 1]!.toFixed(1)}조`;
  if (o.id === 'permit') return `12개월 ${a.reduce<number>((s, x) => s + (x ?? 0), 0).toFixed(0)}천호`;
  const x = a[i]! - a[i - 1]!;
  return `${sgn(x)}${o.dec === 0 ? comma(Math.abs(x)) : Math.abs(x).toFixed(o.dec)}`;
}
const asOf = (o: Indicator) => `${dateDot(o.asOf)} 기준 · ${o.src}`;
const Dot = ({ s }: { s?: Sig }) => <i className={`dot ${s?.c ?? 'neutral'}`} title={s ? `${SIG_LAB[s.c]} · ${s.why}` : undefined} />;

export function Signals({ list }: { list: Indicator[] }) {
  const [open, setOpen] = useState<Set<string>>(new Set());
  const toggle = (id: string) => setOpen((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const rate = list.filter((o) => o.place === 'rate'), table = list.filter((o) => o.place === 'table'), bottom = list.filter((o) => o.place === 'bottom');

  return (
    <>
      {rate.length > 0 && (
        <div className="cards rate-cards">
          {rate.map((o) => {
            const a = o.nat ?? [];
            const lo = Math.min(...a.filter((x): x is number => x != null));
            return (
              <div className="card" key={o.id}>
                <div className="row"><h3>{o.name}</h3><span className="badge">{o.cycle}</span></div>
                <div className="row" style={{ alignItems: 'flex-end' }}>
                  <div className="big">{fmt(o, last(a))}</div>
                  <div className="meta">{o.id === 'base' ? o.natSig?.why : delta(o, a)}</div>
                </div>
                <Spark values={a.map((v) => (v == null ? null : v - lo))} color="var(--content-high)" zero={false} />
                <div className="meta">최근 12개월 · 전국 공통</div>
                <div className="sig"><Dot s={o.natSig} /><span><b>{o.natSig ? SIG_LAB[o.natSig.c] : '–'}</b> · {o.natSig?.why}</span></div>
                <div className="meta">{asOf(o)} {o.delayed && <span className="badge delay">갱신 지연</span>}</div>
              </div>
            );
          })}
        </div>
      )}

      <div className="sigl">
        {table.map((o) => {
          const isOpen = open.has(o.id);
          return (
            <div className="srow" key={o.id} data-open={isOpen}>
              <button type="button" className="top" aria-expanded={isOpen} onClick={() => toggle(o.id)}>
                <div className="nm">
                  <b>{o.name}</b> <span className="badge">{o.cycle}</span>
                  <div className="src">{asOf(o)} {o.delayed && <span className="badge delay">갱신 지연</span>}</div>
                </div>
                {AX.map(([k, l]) => {
                  const a = o.reg?.[k] ?? [];
                  return (
                    <div key={k}>
                      <div className="meta" style={{ marginBottom: 2 }}>{l}</div>
                      <div className="cell"><Dot s={o.regSig?.[k]} /><div><span className="v">{fmt(o, last(a))}</span><div className="d">{delta(o, a)}</div></div></div>
                    </div>
                  );
                })}
                <span className="chev" aria-hidden />
              </button>
              {isOpen && (
                <div className="det">
                  <div className="mini">
                    {AX.map(([k, l]) => (
                      <div key={k}>
                        <div className="meta">{l} · 최근 12{o.cycle === '주간' ? '주' : '개월'} · {o.regSig?.[k] ? `${SIG_LAB[o.regSig[k].c]}: ${o.regSig[k].why}` : ''}</div>
                        <LineChart height={130} series={[{ values: o.reg?.[k] ?? [], color: SIG_COLOR[o.regSig?.[k]?.c ?? 'neutral'] }]} labels={o.labels} zero={false} dec={o.dec} label={`${l} ${o.name} 추이`} />
                      </div>
                    ))}
                  </div>
                  <p className="meta" style={{ marginTop: 8 }}>규칙: {o.rule}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {bottom.length > 0 && (
        <div className="scards">
          {bottom.map((o) => {
            const a = o.nat ?? [];
            const lo = Math.min(...a.filter((x): x is number => x != null));
            return (
              <div className="scard" key={o.id}>
                <div>
                  <div className="meta">{o.name} · {o.cycle} · 전국</div>
                  <div className="sv">{fmt(o, last(a))} <span className="meta">{delta(o, a)}</span></div>
                </div>
                <Spark values={a.map((v) => (v == null ? null : v - lo))} color="var(--content-high)" zero={false} />
                <div className="sig full"><Dot s={o.natSig} /><span>{o.natSig ? SIG_LAB[o.natSig.c] : '–'} · {o.natSig?.why}</span></div>
                <div className="meta full">{asOf(o)}</div>
              </div>
            );
          })}
        </div>
      )}

      <div className="legend2">
        <span><i className="dot up" />상승 우호</span><span><i className="dot neutral" />중립</span><span><i className="dot down" />하락 우호</span>
        <span>신호는 공개 규칙으로 붙이며 종합 판단은 하지 않아요</span>
      </div>
    </>
  );
}
