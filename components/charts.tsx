'use client';
// 가벼운 SVG 그래프 (작은 추이선, 축이 있는 선 그래프). 색은 토큰·별칭 변수만 쓴다.
import { useEffect, useRef, useState, useId } from 'react';
import { easeOut, mixShape, settle, sparkShape, type Shape } from '@/lib/spark';
import { useTween } from '@/lib/useTween';
import type { N } from '@/lib/types';

const clean = (v: N[]) => v.filter((x): x is number => x != null && Number.isFinite(x));

/** 마지막 값의 점과 은은하게 번지는 원. 가로로 늘어나는 SVG에서 circle은 찌그러지므로, 길이 0인 선의 둥근 끝으로 그린다 */
function EndDot({ at, color }: { at: string; color: string }) {
  const p = { d: `M${at}h0.001`, fill: 'none', stroke: color, strokeLinecap: 'round', vectorEffect: 'non-scaling-stroke' } as const;
  return (
    <>
      <path className="pulse" {...p} strokeWidth="7" />
      <path {...p} strokeWidth="7" />
    </>
  );
}

export function Spark({ values, color = 'currentColor', zero = true, className = '', area = false, shape }: { values: N[]; color?: string; zero?: boolean; className?: string; area?: boolean; /** 모션 중간 모양. 없으면 values 그대로 */ shape?: Shape }) {
  const gid = useId();
  if (clean(values).length < 2) return <svg className={`spark ${className}`} aria-hidden />;
  const sh = shape ?? sparkShape(values, zero);
  const y = (f: number) => (30 - f * 28).toFixed(2);
  const pts = sh.pts.map(([x, f]) => `${(x * 100).toFixed(2)},${y(f)}`).join(' ');
  const poly = `${pts.split(' ')[0].split(',')[0]},32 ${pts} ${pts.split(' ').at(-1)!.split(',')[0]},32`;
  return (
    <svg className={`spark ${className}`} viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden>
      {zero && <line x1="0" x2="100" y1={y(sh.zero)} y2={y(sh.zero)} stroke="var(--border-default)" vectorEffect="non-scaling-stroke" />}
      {area && (
        <>
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.22" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
            {/* 모바일 변동률 카드용: 왼쪽에서 오른쪽으로 진해짐 (CSS로 둘 중 하나만 보임) */}
            <linearGradient id={`${gid}h`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={color} stopOpacity="0" />
              <stop offset="100%" stopColor={color} stopOpacity="0.22" />
            </linearGradient>
          </defs>
          {/* 선 아래를 바닥까지 채우는 영역 */}
          <polygon className="area-v" points={poly} fill={`url(#${gid})`} />
          <polygon className="area-h" points={poly} fill={`url(#${gid}h)`} />
        </>
      )}
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
      <EndDot at={pts.split(' ').at(-1)!.replace(',', ' ')} color={color} />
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

/** 선 그래프의 그려지는 상태: 세로 범위와 선마다의 점 [가로 0~1, 값] */
type Frame = { lo: number; hi: number; lines: [number, number][][] };
const mixFrame = (a: Frame, b: Frame, p: number): Frame => {
  const e = easeOut(p), q = settle(p);
  return {
    lo: a.lo + (b.lo - a.lo) * e,
    hi: a.hi + (b.hi - a.hi) * e,
    lines: b.lines.map((l, i) => (a.lines[i] ? mixShape({ pts: a.lines[i], zero: 0 }, { pts: l, zero: 0 }, q).pts : l)),
  };
};

/** 축이 있는 선 그래프. 값이 바뀌면 보이던 선과 눈금에서 이어 움직인다 */
export function LineChart({ series, labels, zero = true, dec = 2, height = 190, label }: { series: Line[]; labels: string[]; zero?: boolean; dec?: number; height?: number; label?: string }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const H = height;
  const all = series.flatMap((s) => clean(s.values));
  let lo0 = Math.min(...all), hi0 = Math.max(...all);
  if (zero) { lo0 = Math.min(lo0, 0); hi0 = Math.max(hi0, 0); }
  const pd0 = (hi0 - lo0) * 0.15 || 0.05;
  const target: Frame = {
    lo: lo0 - pd0,
    hi: hi0 + pd0,
    lines: series.map((s) => s.values.flatMap((v, i): [number, number][] => (v == null || !Number.isFinite(v) ? [] : [[i / Math.max(1, s.values.length - 1), v]]))),
  };
  const { lo, hi, lines } = useTween(series.map((s) => s.values.join()).join('|'), target, mixFrame);
  let body = null;
  if (W && all.length && labels.length > 1) {
    const P = { l: dec < 1 ? 46 : 40, r: 8, t: 8, b: 20 };
    const pd = (hi - lo) * (0.15 / 1.3);
    const n = labels.length;
    const fx = (f: number) => P.l + (W - P.l - P.r) * f;
    const x = (i: number) => fx(i / (n - 1));
    const y = (v: number) => P.t + ((H - P.t - P.b) * (hi - v)) / (hi - lo);
    const f = (v: number) => (dec < 1 ? Math.round(v).toLocaleString('ko-KR') : v.toFixed(dec));
    const step = Math.ceil(n / (W < 420 ? 3 : 5));
    const xt: number[] = [];
    for (let i = n - 1; i >= 0; i -= step) xt.push(i);
    const end = lines[0]?.at(-1);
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
            points={lines[k].map(([px, v]) => `${fx(px).toFixed(1)},${y(v).toFixed(1)}`).join(' ')} />
        ))}
        {end && <EndDot at={`${fx(end[0])} ${y(end[1])}`} color={series[0].color} />}
      </>
    );
  }
  return (
    <div className="fig" ref={ref} style={{ height: H }} role="img" aria-label={label}>
      <svg>{body}</svg>
    </div>
  );
}
