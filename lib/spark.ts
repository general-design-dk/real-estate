import type { N } from './types';

/** 작은 추이선의 모양. x·y 모두 0~1, zero는 0% 기준선의 높이 */
export type Shape = { pts: [number, number][]; zero: number };

export function sparkShape(values: N[], zero = true): Shape {
  const v = values.filter((x): x is number => x != null && Number.isFinite(x));
  let lo = Math.min(...v), hi = Math.max(...v);
  if (zero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
  const r = hi - lo || 1, n = Math.max(1, values.length - 1);
  return { pts: values.flatMap((x, i): [number, number][] => (x == null || !Number.isFinite(x) ? [] : [[i / n, (x - lo) / r]])), zero: (0 - lo) / r };
}

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** xs(오름차순) 위치마다 선 위의 높이 */
function sample(pts: [number, number][], xs: number[]) {
  let k = 0;
  return xs.map((x) => {
    while (k < pts.length - 2 && pts[k + 1][0] < x) k++;
    const [x0, y0] = pts[k], [x1, y1] = pts[Math.min(k + 1, pts.length - 1)];
    return x1 === x0 ? y0 : lerp(y0, y1, Math.max(0, Math.min(1, (x - x0) / (x1 - x0))));
  });
}

/** 점 개수가 다른 두 모양 사이의 중간 모양. 더 촘촘한 쪽의 x에 맞춘다 */
export function mixShape(a: Shape, b: Shape, p: number): Shape {
  if (p === 1 || !a.pts.length || !b.pts.length) return b;
  const xs = (a.pts.length > b.pts.length ? a : b).pts.map((q) => q[0]);
  const ya = sample(a.pts, xs), yb = sample(b.pts, xs);
  return { pts: xs.map((x, i) => [x, lerp(ya[i], yb[i], p)]), zero: lerp(a.zero, b.zero, p) };
}

export const easeOut = (p: number) => 1 - (1 - p) ** 3;
/** 목표를 아주 살짝 넘었다가 돌아와 안착 */
export const settle = (p: number) => { const c = 0.9; return 1 + (c + 1) * (p - 1) ** 3 + c * (p - 1) ** 2; };
