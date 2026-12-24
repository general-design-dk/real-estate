'use client';
// F2 지역별 변동률. 지금은 위치를 근사한 타일 지도 (실제 경계 지도는 이후 SGIS TopoJSON으로 교체)
import { useMemo, useState } from 'react';
import { LineChart } from './charts';
import { Arrow } from './Arrow';
import { Seg } from './Seg';
import { comma, cumFromIdx, cumPath, dateDot, md, pct, dir } from '@/lib/format';
import type { MapData, MapRegion, N } from '@/lib/types';
import { Title } from '@/components/Title';

// 타일 위치 (열, 행)
const POS: Record<string, [number, number]> = {
  강북: [4, 0], 도봉: [5, 0], 노원: [6, 0], 은평: [1, 1], 서대문: [2, 1], 종로: [3, 1], 성북: [4, 1], 동대문: [5, 1], 중랑: [6, 1], 강서: [0, 2], 마포: [1, 2], 용산: [2, 2], 중: [3, 2], 성동: [4, 2], 광진: [5, 2], 강동: [6, 2], 양천: [0, 3], 영등포: [1, 3], 동작: [2, 3], 서초: [3, 3], 강남: [4, 3], 송파: [5, 3], 구로: [0, 4], 금천: [1, 4], 관악: [2, 4],
  연천: [3, 0], 파주: [2, 0], 양주: [4, 0], 동두천: [5, 0], 포천: [6, 0], 가평: [7, 1], 김포: [1, 1], 고양: [3, 1], 의정부: [4, 1], 구리: [5, 1], 남양주: [6, 1], '인천 검단': [0, 1], '인천 서해': [1, 2], '인천 계양': [2, 2], 부천: [3, 2], 하남: [5, 2], 광주: [6, 2], 양평: [7, 2], '인천 영종': [0, 3], '인천 제물포': [1, 3], '인천 부평': [2, 3], 광명: [3, 3], 과천: [4, 3], 성남: [5, 3], 이천: [6, 3], '인천 미추홀': [1, 4], '인천 남동': [2, 4], 시흥: [3, 4], 안양: [4, 4], 용인: [5, 4], 여주: [6, 4], '인천 연수': [1, 5], 안산: [2, 5], 군포: [3, 5], 의왕: [4, 5], 수원: [5, 5], 안성: [6, 5], 화성: [3, 6], 오산: [4, 6], 평택: [5, 6],
};

type Span = 'w' | '4' | '13' | '26' | '52' | 'ytd';
const SPAN_LAB: Record<Span, string> = { w: '주간', '4': '최근 4주', '13': '최근 3개월', '26': '최근 6개월', '52': '최근 1년', ytd: '올해' };

function heat(v: number, m: number) {
  const t = Math.max(-1, Math.min(1, v / m));
  const base = t >= 0 ? 'var(--price-up)' : 'var(--price-down)';
  const a = Math.round(Math.abs(t) * 85) + 8;
  return { background: `color-mix(in srgb, ${base} ${a}%, var(--surface-default))`, color: a > 55 ? 'var(--static-white)' : 'var(--content-high)' };
}

/** 국평 중위가: 1억 이상은 소수 한 자리 억, 미만은 만 단위 */
const won = (man: number) => (man >= 10000 ? `${(man / 10000).toFixed(1)}억` : `${comma(Math.round(man / 100) * 100)}만`);

const rate = (v: N) => (
  <span className={dir(v)} role="img" aria-label={pct(v)}><Arrow d={dir(v)} />{v == null ? '–' : `${Math.abs(v).toFixed(2)}%`}</span>
);

export function RegionMap({ m }: { m: MapData }) {
  const [axis, setAxis] = useState<'seoul' | 'gi'>('seoul');
  const [span, setSpan] = useState<Span>('w');
  const [sel, setSel] = useState<string>('');
  const list = axis === 'seoul' ? m.seoul : m.gi;
  const ytdK = m.weeks.filter((w) => w.slice(0, 4) === m.asOf.slice(0, 4)).length;
  const k = span === 'w' ? 1 : span === 'ytd' ? ytdK : +span;
  const val = (r: MapRegion): number | null => (span === 'w' ? r.chg.at(-1) ?? null : cumFromIdx(r.idx, k));
  const scale = ({ 1: 0.3, 4: 1, 13: 2.5, 26: 4.5, 52: 8 } as Record<number, number>)[k] ?? 7;

  const placed = list.filter((r) => POS[r.name]);
  const unplaced = list.filter((r) => !POS[r.name]);
  const cols = Math.max(...placed.map((r) => POS[r.name][0]), 0) + 1;
  const sorted = useMemo(() => [...list].filter((r) => val(r) != null).sort((a, b) => val(b)! - val(a)!), [list, span]);
  const cur = list.find((r) => r.name === sel) ?? sorted[0];
  const label = (r: MapRegion) => (r.group === '서울' ? `${r.name}구` : r.name);

  const avg = (fn: (r: MapRegion) => N[]) => { const arrs = list.map(fn); return arrs[0].map((_, i) => { const v = arrs.map((a) => a[i]).filter((x): x is number => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; }); };
  const weekly = span === 'w' || k < 12;
  // 추이선 색은 선택한 칸에 적힌 변동률의 방향을 따른다
  const curDir = cur ? dir(val(cur)) : '';
  const curColor = curDir === 'up' ? 'var(--price-up)' : curDir === 'down' ? 'var(--price-down)' : 'var(--price-flat)';
  const curSeries = cur ? (weekly ? cur.chg.slice(-12) : cumPath(cur.idx, k)) : [];
  const avgSeries = weekly ? avg((r) => r.chg.slice(-12)) : avg((r) => cumPath(r.idx, k));
  const labels = (weekly ? m.weeks.slice(-12) : m.weeks.slice(-(k + 1))).map(md);

  return (
    <>
      <div className="sh">
        <Title icon="map">지역별 국평 중위가격 &amp; 변동률</Title>
        <span className="sub">{span === 'w' ? `변동률 ${dateDot(m.asOf)} 기준 · 한국부동산원` : `변동률 ${SPAN_LAB[span]} 누적 · 매매가격지수로 계산`}{m.med && ` · 중위가 최근 3개월 전용 84㎡ 실거래(국토교통부)`}</span>
      </div>
      <div className="row seg-fill" style={{ marginBottom: 12 }}>
        <Seg label="지역" value={axis} onChange={(v) => { setAxis(v); setSel(''); }} options={[{ v: 'seoul', l: '서울' }, { v: 'gi', l: '경기·인천' }]} />
        <Seg label="기간" value={span} onChange={setSpan} options={(['w', '4', '13', '26', '52', 'ytd'] as Span[]).map((s) => ({ v: s, l: s === 'w' ? '주간' : s === 'ytd' ? '올해' : SPAN_LAB[s].replace('최근 ', '') }))} />
      </div>
      <div className="mapgrid panel">
        <div className="legend">하락<span className="steps" aria-hidden="true">{[-1, -0.6, -0.25, 0, 0.25, 0.6, 1].map((t) => <i key={t} style={{ background: t ? heat(t, 1).background : 'var(--surface-medium)' }} />)}</span>상승</div>
        <div className="mapbox">
          <div className="tiles" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {placed.map((r) => {
              const v = val(r);
              const [x, y] = POS[r.name];
              return (
                <button type="button" key={r.name} className={`tile ${v == null || v === 0 ? '' : v > 0 ? 'up' : 'down'}`} aria-pressed={cur?.name === r.name} onClick={() => setSel(r.name)} style={{ gridColumn: x + 1, gridRow: y + 1, ...(v == null ? {} : heat(v, scale)) }} title={`${label(r)}${r.med ? ` 국평 중위가 ${won(r.med)}` : ''} ${pct(v)}`}>
                  <span>{r.name.startsWith('인천 ') ? <><em>인천 </em>{r.name.slice(3)}</> : r.name}</span>
                  <span className="rate">
                    {m.med && <b>{r.med ? won(r.med) : '–'}</b>}
                    {m.med ? <small>{v == null ? '–' : `${v > 0 ? '+' : ''}${v.toFixed(2)}`}</small> : <b>{v == null ? '–' : `${v > 0 ? '+' : ''}${v.toFixed(2)}`}</b>}
                  </span>
                </button>
              );
            })}
            {axis === 'gi' && <div className="tile ph" style={{ gridColumn: 5, gridRow: 3 }}>서울</div>}
          </div>
          {unplaced.length > 0 && <div className="unmapped">타일에 없는 지역: {unplaced.map(label).join(', ')} (순위에는 포함)</div>}
        </div>
        <div className="mapside">
          {cur && (
            <div>
              <h3 style={{ font: 'var(--heading-h6)' }}>{label(cur)} 추이</h3>
              {m.med && <div className="meta">국평 중위가 {cur.med ? `${won(cur.med)} (최근 3개월 ${cur.medN}건)` : `거래가 ${m.med.min}건 미만이라 표시하지 않아요`}</div>}
              <div className="meta">{weekly ? '최근 12주 주간 변동률(%)' : `${SPAN_LAB[span]} 누적 변동률(%)`} · 점선은 {axis === 'seoul' ? '서울' : '경기·인천'} 평균</div>
              <LineChart series={[{ values: curSeries, color: curColor }, { values: avgSeries, color: 'var(--content-low)', dashed: true }]} labels={labels} label={`${label(cur)} 변동률 추이`} />
            </div>
          )}
          <div className="rank">
            <div><h3 className="up">상승 TOP 5</h3><ol>{sorted.slice(0, 5).map((r) => <li key={r.name}>{label(r)}{rate(val(r))}</li>)}</ol></div>
            <div><h3 className="down">하락 TOP 5</h3><ol>{sorted.slice(-5).reverse().map((r) => <li key={r.name}>{label(r)}{rate(val(r))}</li>)}</ol></div>
          </div>
        </div>
      </div>
    </>
  );
}
