'use client';
// 가벼운 SVG 그래프 (작은 추이선, 축이 있는 선 그래프). 색은 토큰·별칭 변수만 쓴다.
import { useEffect, useRef, useState } from 'react';
import type { N } from '@/lib/types';

const clean = (v: N[]) => v.filter((x): x is number => x != null && Number.isFinite(x));

export function Spark({ values, color = 'currentColor', zero = true }: { values: N[]; color?: string; zero?: boolean }) {
  const v = clean(values);
  if (v.length < 2) return <svg className="spark" aria-hidden />;
  let lo = Math.min(...v), hi = Math.max(...v);
  if (zero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
  const r = hi - lo || 1;
  const y = (x: number) => 30 - ((x - lo) / r) * 28;
  const pts = values.map((x, i) => (x == null ? null : `${((i / (values.length - 1)) * 100).toFixed(2)},${y(x).toFixed(1)}`)).filter(Boolean).join(' ');
  return (
    <svg className="spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden>
      {zero && <line x1="0" x2="100" y1={y(0)} y2={y(0)} stroke="var(--border-medium)" vectorEffect="non-scaling-stroke" />}
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export type Line = { values: N[]; color: string; dashed?: boolean; width?: number };

export function LineChart({ series, labels, zero = true, dec = 2, height = 190, label }: { series: Line[]; labels: string[]; zero?: boolean; dec?: number; height?: number; label?: string }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const H = height;
  const all = series.flatMap((s) => clean(s.values));
  let body = null;
  if (W && all.length && labels.length > 1) {
    const P = { l: dec < 1 ? 46 : 40, r: 8, t: 8, b: 20 };
    let lo = Math.min(...all), hi = Math.max(...all);
    if (zero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
    const pd = (hi - lo) * 0.15 || 0.05;
    lo -= pd; hi += pd;
    const n = labels.length;
    const x = (i: number) => P.l + ((W - P.l - P.r) * i) / (n - 1);
    const y = (v: number) => P.t + ((H - P.t - P.b) * (hi - v)) / (hi - lo);
    const f = (v: number) => (dec < 1 ? Math.round(v).toLocaleString('ko-KR') : v.toFixed(dec));
    const step = Math.ceil(n / (W < 420 ? 3 : 5));
    const xt: number[] = [];
    for (let i = n - 1; i >= 0; i -= step) xt.push(i);
    const s0 = series[0];
    const lastI = s0.values.map((v, i) => (v == null ? -1 : i)).filter((i) => i >= 0).at(-1);
    body = (
      <>
        {[lo + pd, (lo + hi) / 2, hi - pd].map((t, i) => (
          <g key={i}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="var(--border-default)" />
            <text className="axis-text" x={P.l - 5} y={y(t) + 4} textAnchor="end">{f(t)}</text>
          </g>
        ))}
        {zero && <line x1={P.l} x2={W - P.r} y1={y(0)} y2={y(0)} stroke="var(--border-high)" strokeWidth={0.6} />}
        {xt.map((i) => <text key={i} className="axis-text" x={x(i)} y={H - 4} textAnchor={i === n - 1 ? 'end' : 'middle'}>{labels[i]}</text>)}
        {series.map((s, k) => (
          <polyline key={k} fill="none" stroke={s.color} strokeWidth={s.width ?? 2} strokeDasharray={s.dashed ? '4 4' : undefined}
            points={s.values.map((v, i) => (v == null ? '' : `${x(i).toFixed(1)},${y(v).toFixed(1)}`)).filter(Boolean).join(' ')} />
        ))}
        {lastI != null && <circle cx={x(lastI)} cy={y(s0.values[lastI]!)} r={3.5} fill={s0.color} />}
      </>
    );
  }
  return (
    <div className="fig" ref={ref} style={{ height: H }} role="img" aria-label={label}>
      <svg>{body}</svg>
    </div>
  );
}
