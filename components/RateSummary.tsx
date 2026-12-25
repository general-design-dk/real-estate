'use client';
// F1 이번 주 변동률·추이: 서울·경기·전국 3개 카드, 매매/전세, 12주/1년/3년/2012~
import { Arrow } from './Arrow';
import { useState } from 'react';
import { Spark } from './charts';
import { Seg } from './Seg';
import { cumFromIdx, cumPath, dir, pct, dateDot } from '@/lib/format';
import { sparkShape } from '@/lib/spark';
import { useMorph } from '@/lib/useMorph';
import type { RateSeries, Weekly } from '@/lib/types';
import { Title } from '@/components/Title';

type Per = '12' | '52' | '156' | 'all';

// 기간 변동이 상승이면 빨강, 하락이면 파랑, 보합이면 회색
const dirColor = (d: string) => (d === 'up' ? 'var(--price-up)' : d === 'down' ? 'var(--price-down)' : 'var(--price-flat)');

/** 지역 카드. 처음 보일 때와 필터를 바꿀 때 숫자와 그래프가 이어서 움직인다 (useMorph) */
function RateCard({ name, a, kind, per, perLab, sub }: { name: string; a: RateSeries; kind: string; per: Per; perLab: string; sub?: string }) {
  const k = per === 'all' ? a.idx.length - 1 - a.idx.findIndex((v) => v != null) : +per;
  const big = per === '12' ? a.chg.at(-1) ?? null : cumFromIdx(a.idx, k);
  const viz = per === '12' ? a.chg.slice(-12) : cumPath(a.idx, k);
  const dec = per === '12' ? 2 : 1, d = dir(big, dec);
  const { ref, ready, num, shape } = useMorph<HTMLDivElement>(`${kind}|${per}`, { num: big ?? 0, shape: sparkShape(viz) });
  return (
    <div className={`card rcard ${ready ? '' : 'enter-pre'}`} ref={ref}>
      <div className="card-h">
        <h3>{name}</h3>
        {sub && <span className="meta">{sub}</span>}
      </div>
      <div className="rate-head">
        <div className="meta">{perLab}</div>
        <div className={`big rate ${d}`} role="img" aria-label={pct(big, dec)}>
          <Arrow d={d} />
          {big == null ? '–' : `${Math.abs(num).toFixed(dec)}%`}
        </div>
      </div>
      <Spark area className="spark-lg" values={viz} color={dirColor(d)} shape={shape} />
    </div>
  );
}

export function RateSummary({ w }: { w: Weekly }) {
  const [kind, setKind] = useState<'sale' | 'jeonse'>('sale');
  const [per, setPer] = useState<Per>('12');
  const d = (kind === 'jeonse' && w.jeonse) || w.sale;
  const firstIdx = (idx: (number | null)[]) => idx.findIndex((v) => v != null);
  const perLab = per === '12' ? '이번 주' : per === 'all' ? `${w.weeks[firstIdx(d.nation.idx)]?.slice(0, 7).replace('-', '.')} 이후 누적` : per === '52' ? '1년 누적' : '3년 누적';
  const vizLab = per === '12' ? '최근 12주 주간 변동률' : `${per === 'all' ? '전체 기간' : per === '52' ? '최근 1년' : '최근 3년'} 누적 변동률 (지수 기준)`;

  return (
    <>
      <div className="sh">
        <Title icon="trend">{perLab} 변동률·추이</Title>
        <span className="sub">{vizLab} · {dateDot(w.asOf)} 기준 · 한국부동산원</span>
      </div>
      <div className="row seg-fill" style={{ marginBottom: 12 }}>
        <Seg label="매매·전세" value={kind} onChange={setKind} options={[{ v: 'sale', l: '매매' }, { v: 'jeonse', l: '전세', disabled: !w.jeonse, title: w.jeonse ? undefined : '전세 데이터 수집 전' }]} />
        <Seg label="기간" value={per} onChange={setPer} options={[{ v: '12', l: '12주' }, { v: '52', l: '1년' }, { v: '156', l: '3년' }, { v: 'all', l: '2012~' }]} />
      </div>
      <div className="cards">
        <RateCard name="서울" a={d.seoul} kind={kind} per={per} perLab={perLab} />
        <RateCard name="경기" a={d.gyeonggi} kind={kind} per={per} perLab={perLab} sub="인천 데이터 미반영" />
        <RateCard name="전국" a={d.nation} kind={kind} per={per} perLab={perLab} />
      </div>
    </>
  );
}
