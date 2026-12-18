'use client';
import { useEffect, useRef, useState } from 'react';
import { easeOut, mixShape, settle, type Shape } from './spark';

type View = { num: number; shape: Shape };
/** p: null = JS가 붙기 전(서버 HTML에는 최종 값), 0~1 = 진행 */
type Anim = { key: string; from: View; to: View; p: number | null };

const ENTER = 1100, CHANGE = 700;

const view = (a: Anim): View => (a.p == null || a.p === 1 ? a.to : { num: a.from.num + (a.to.num - a.from.num) * easeOut(a.p), shape: mixShape(a.from.shape, a.to.shape, settle(a.p)) });

/**
 * 숫자와 그래프 모양을 함께 움직인다.
 * 처음 화면에 보일 때는 0과 납작한 모양에서, key가 바뀌면 그 순간 보이던 값에서 이어진다.
 */
export function useMorph<T extends HTMLElement>(key: string, to: View) {
  const ref = useRef<T>(null);
  const raf = useRef(0);
  const io = useRef<IntersectionObserver | null>(null);
  const first = useRef(key);
  const [anim, setAnim] = useState<Anim>(() => ({ key, to, p: null, from: { num: 0, shape: { pts: to.shape.pts.map(([x, y]) => [x, y * 0.25]), zero: to.shape.zero * 0.25 } } }));

  let cur = anim;
  if (anim.key !== key) {
    cur = { key, from: view(anim), to, p: 0 };
    setAnim(cur);
  }

  const run = (ms: number) => {
    cancelAnimationFrame(raf.current);
    let t0 = 0;
    const step = (now: number) => {
      t0 ||= now;
      const p = Math.min(1, (now - t0) / ms);
      setAnim((a) => ({ ...a, p }));
      if (p < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  };
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const set = (p: number) => setAnim((a) => ({ ...a, p }));

  useEffect(() => {
    if (!ref.current || still()) { set(1); return; }
    set(0);
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); run(ENTER); } }, { threshold: 0.4 });
    o.observe(ref.current);
    io.current = o;
    return () => { o.disconnect(); cancelAnimationFrame(raf.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (first.current === key) return;
    first.current = '';
    io.current?.disconnect();
    if (still()) set(1); else run(CHANGE);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { ref, ready: cur.p != null, ...view(cur) };
}
