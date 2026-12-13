'use client';
// F1 이번 주 변동률·추이: 서울·경기·전국 3개 카드, 매매/전세, 12주/1년/3년/2012~
import { useState } from 'react';
import { Spark } from './charts';
import { Seg } from './Seg';
import { cumFromIdx, cumPath, dir, pct, dateDot } from '@/lib/format';
import type { Weekly } from '@/lib/types';

type Per = '12' | '52' | '156' | 'all';

export function RateSummary({ w }: { w: Weekly }) {
  const [kind, setKind] = useState<'sale' | 'jeonse'>('sale');
  const [per, setPer] = useState<Per>('12');
  const d = (kind === 'jeonse' && w.jeonse) || w.sale;
  const firstIdx = (idx: (number | null)[]) => idx.findIndex((v) => v != null);
  const perLab = per === '12' ? '이번 주' : per === 'all' ? `${w.weeks[firstIdx(d.nation.idx)]?.slice(0, 7).replace('-', '.')} 이후 누적` : per === '52' ? '1년 누적' : '3년 누적';
  const vizLab = per === '12' ? '최근 12주 주간 변동률' : `${per === 'all' ? '전체 기간' : per === '52' ? '최근 1년' : '최근 3년'} 누적 변동률 (지수 기준)`;

  const block = (name: string, a: (typeof d)['seoul'], sub?: string) => {
    const k = per === 'all' ? a.idx.length - 1 - firstIdx(a.idx) : +per;
    const big = per === '12' ? a.chg.at(-1) ?? null : cumFromIdx(a.idx, k);
    const viz = per === '12' ? a.chg.slice(-12) : cumPath(a.idx, k);
    return (
      <div className="card" key={name}>
        <h3>{name}</h3>
        <div className="meta">{sub ?? ' '}</div>
        <div className="meta">{perLab}</div>
        <div className={`big ${dir(big)}`}>{pct(big, per === '12' ? 2 : 1)}</div>
        <Spark values={viz} color="var(--content-high)" />
      </div>
    );
  };

  return (
    <>
      <div className="sh" style={{ marginBottom: 2 }}>
        <h2>{perLab} 변동률·추이</h2>
      </div>
      <p className="sub" style={{ marginBottom: 12 }}>{vizLab} · {dateDot(w.asOf)} 기준 · 한국부동산원</p>
      <div className="row" style={{ marginBottom: 12 }}>
        <Seg label="매매·전세" value={kind} onChange={setKind} options={[{ v: 'sale', l: '매매' }, { v: 'jeonse', l: '전세', disabled: !w.jeonse, title: w.jeonse ? undefined : '전세 데이터 수집 전' }]} />
        <Seg label="기간" value={per} onChange={setPer} options={[{ v: '12', l: '12주' }, { v: '52', l: '1년' }, { v: '156', l: '3년' }, { v: 'all', l: '2012~' }]} />
      </div>
      <div className="cards">
        {block('서울', d.seoul)}
        {block('경기', d.gyeonggi, '* 인천 데이터 미반영')}
        {block('전국', d.nation)}
      </div>
    </>
  );
}
