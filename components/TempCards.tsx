'use client';
// F10 공포·과열 지수 v0
import { useState } from 'react';
import { Spark } from './charts';
import { band, dateDot } from '@/lib/format';
import type { Temp } from '@/lib/types';

export function TempCards({ t }: { t: Temp }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="cards">
      {t.regions.map((r) => {
        const sc = r.comps.filter((c) => c.score != null) as { name: string; score: number }[];
        const mx = sc.reduce((a, b) => (b.score > a.score ? b : a), sc[0]);
        const mn = sc.reduce((a, b) => (b.score < a.score ? b : a), sc[0]);
        return (
          <div className="card tcard" key={r.key}>
            <h3>{r.name}</h3>
            <div className="big">{r.value}<small>{band(r.value)}</small></div>
            <div className="gauge" aria-hidden><i style={{ left: `${r.value}%` }} /></div>
            <div className="ticks"><span>공포 0</span><span>중립 50</span><span>과열 100</span></div>
            {open && (
              <div className="more-body">
                {mx && <div className="meta" style={{ color: 'var(--content-high)' }}>가장 끌어올린 요소 <b>{mx.name} {mx.score}</b> · 가장 끌어내린 요소 <b>{mn.name} {mn.score}</b></div>}
                {r.comps.map((c) => (
                  <div className="comp" key={c.key} title={c.asOf ? `${dateDot(c.asOf)} 기준` : '데이터 없음'}>
                    <span>{c.name}</span>
                    <div className="bar"><i style={{ width: `${c.score ?? 0}%` }} /></div>
                    <span>{c.score ?? '–'}</span>
                  </div>
                ))}
                <div style={{ marginTop: 8 }}><Spark values={r.history.map((h) => h.v - 50)} color="var(--content-high)" /></div>
                <div className="meta">최근 1년 지수 (가운데 선 = 50)</div>
              </div>
            )}
            <button type="button" className="more-btn" aria-expanded={open} aria-label={open ? '요소별 점수 접기' : '요소별 점수 펼치기'} onClick={() => setOpen(!open)} />
          </div>
        );
      })}
    </div>
  );
}
