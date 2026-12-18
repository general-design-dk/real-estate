'use client';
import { useEffect, useRef, useState } from 'react';

type Anim<V> = { key: string; from: V; to: V; p: number };

/** key가 바뀌면 그 순간 보이던 값에서 새 값으로 이어 움직인다. mix는 진행(0~1)을 받아 중간 값을 만든다 */
export function useTween<V>(key: string, to: V, mix: (a: V, b: V, p: number) => V, ms = 700): V {
  const raf = useRef(0);
  const first = useRef<string | null>(key);
  const [anim, setAnim] = useState<Anim<V>>({ key, from: to, to, p: 1 });
  const view = (a: Anim<V>) => (a.p === 1 ? a.to : mix(a.from, a.to, a.p));

  let cur = anim;
  if (anim.key !== key) {
    cur = { key, from: view(anim), to, p: 0 };
    setAnim(cur);
  }

  useEffect(() => {
    if (first.current === key) return;
    first.current = null;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setAnim((a) => ({ ...a, p: 1 })); return; }
    let t0 = 0;
    const step = (now: number) => {
      t0 ||= now;
      const p = Math.min(1, (now - t0) / ms);
      setAnim((a) => ({ ...a, p }));
      if (p < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [key, ms]);

  return view(cur);
}
