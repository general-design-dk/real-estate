// 화면·파이프라인 공용 표시 규칙
import type { N } from './types';

/** 공포·과열 지수 구간 (PRD F10) */
export const band = (v: number) =>
  v < 15 ? '극단적 공포' : v < 30 ? '공포' : v < 45 ? '약한 공포' : v < 55 ? '중립' : v < 70 ? '약한 과열' : v < 85 ? '과열' : '극단적 과열';

export const sgn = (v: number) => (v > 0 ? '▲' : v < 0 ? '▼' : '–');
export const dir = (v: N | undefined, d = 2) => (v == null ? '' : +v.toFixed(d) > 0 ? 'up' : +v.toFixed(d) < 0 ? 'down' : '');
export const pct = (v: N | undefined, d = 2) => {
  if (v == null) return '–';
  const r = +v.toFixed(d);
  return `${sgn(r)}${Math.abs(r).toFixed(d)}%`;
};
export const comma = (n: number) => Math.round(n).toLocaleString('ko-KR');
export const eok = (man: number) => {
  const e = Math.floor(man / 10000), r = man % 10000;
  return e ? `${e}억${r ? ' ' + comma(r) : ''}` : `${comma(r)}만`;
};
/** 지수로 누적 변동률 계산 (이번 지수 ÷ 기준 지수 − 1) */
export const cumFromIdx = (idx: N[], k: number): number | null => {
  const a = idx.at(-1), b = idx.at(-1 - k);
  return a == null || b == null ? null : Math.round((a / b - 1) * 10000) / 100;
};
/** 기준 주 대비 누적 경로 (그래프용) */
export const cumPath = (idx: N[], k: number): N[] => {
  const s = idx.slice(-(k + 1));
  const b = s[0];
  return b == null ? s.map(() => null) : s.map((v) => (v == null ? null : Math.round((v / b - 1) * 10000) / 100));
};
export const dateDot = (iso: string | null | undefined) => (iso ? iso.replace(/^(\d{4})-(\d{2})-(\d{2}).*$/, '$1.$2.$3').replace(/^(\d{4})-(\d{2})$/, '$1.$2') : '–');
export const md = (iso: string) => `${+iso.slice(5, 7)}.${iso.slice(8, 10)}`;
