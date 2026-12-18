'use client';
// F4 선행 신호: 위 금리 카드 2개 → 가운데 지역별 지표 → 아래 전국 카드. 우호·중립 판단은 화면에 붙이지 않고 값과 방향만 보여준다
import { useState } from 'react';
import { Arrow } from './Arrow';
import { LineChart, Spark } from './charts';
import { comma, dateDot, sgn } from '@/lib/format';
import type { AxisKey, Indicator, N } from '@/lib/types';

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
/** 변화량. ▲▼로 시작하면 화살표 아이콘과 레드·블루로 */
function Delta({ text }: { text: string }) {
  const d = text.startsWith('▲') ? 'up' : text.startsWith('▼') ? 'down' : '';
  return <div className={`d ${d}`} role="img" aria-label={text}><Arrow d={d} />{d ? text.slice(1) : text}</div>;
}

// 그래프 색: 보이는 기간의 처음보다 끝이 높으면 레드, 낮으면 블루, 같으면 회색
const trendColor = (a: N[]) => {
  const v = a.filter((x): x is number => x != null), d = v.length ? v[v.length - 1] - v[0] : 0;
  return d > 0 ? 'var(--price-up)' : d < 0 ? 'var(--price-down)' : 'var(--price-flat)';
};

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
                <div className="big">{fmt(o, last(a))}</div>
                <Spark area values={a.map((v) => (v == null ? null : v - lo))} color={trendColor(a)} zero={false} />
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
                  <div className="tt"><b>{o.name}</b><span className="badge">{o.cycle}</span></div>
                  <div className="src">{asOf(o)} {o.delayed && <span className="badge delay">갱신 지연</span>}</div>
                </div>
                {AX.map(([k, l]) => {
                  const a = o.reg?.[k] ?? [];
                  return (
                    <div key={k}>
                      <div className="meta" style={{ marginBottom: 2 }}>{l}</div>
                      <div className="cell"><span className="v">{fmt(o, last(a))}</span><Delta text={delta(o, a)} /></div>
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
                        <div className="meta">{l} · 최근 12{o.cycle === '주간' ? '주' : '개월'}</div>
                        <LineChart height={130} series={[{ values: o.reg?.[k] ?? [], color: trendColor(o.reg?.[k] ?? []) }]} labels={o.labels} zero={false} dec={o.dec} label={`${l} ${o.name} 추이`} />
                      </div>
                    ))}
                  </div>
                  {o.id === 'supply' && <p className="meta" style={{ marginTop: 8 }}>100보다 높으면 사려는 사람이, 낮으면 팔려는 사람이 더 많다는 뜻이에요</p>}
                </div>
              )}
            </div>
          );
        })}
        {bottom.map((o) => {
          const a = o.nat ?? [];
          const lo = Math.min(...a.filter((x): x is number => x != null));
          return (
            <div className="srow" key={o.id}>
              <div className="top static">
                <div className="nm">
                  <div className="tt"><b>{o.name}</b><span className="badge">{o.cycle}</span></div>
                  <div className="src">{asOf(o)} {o.delayed && <span className="badge delay">갱신 지연</span>}</div>
                </div>
                <div>
                  <div className="meta" style={{ marginBottom: 2 }}>전국</div>
                  <div className="cell"><span className="v">{fmt(o, last(a))}</span><Delta text={delta(o, a)} /></div>
                </div>
                <div className="sp"><Spark area values={a.map((v) => (v == null ? null : v - lo))} color={trendColor(a)} zero={false} /></div>
              </div>
            </div>
          );
        })}
      </div>

    </>
  );
}
