'use client';
// F3 이번 주 국평 최고가 TOP 10
import { useState } from 'react';
import { Seg } from './Seg';
import { eok, md } from '@/lib/format';
import type { Top } from '@/lib/types';

export function TopTable({ t }: { t: Top }) {
  const [ax, setAx] = useState<'seoul' | 'gyeonggi'>('seoul');
  const rows = t[ax];
  return (
    <>
      <div className="row" style={{ marginBottom: 8 }}>
        <Seg label="지역" value={ax} onChange={setAx} options={[{ v: 'seoul', l: '서울' }, { v: 'gyeonggi', l: '경기' }]} />
        <span className="meta">전용 83~86㎡ · 단지별 최고가 1건 · 최근 30일({md(t.from)}~{md(t.to)}) 계약 · 해제 거래 제외 · 국토교통부 실거래가</span>
      </div>
      {rows.length === 0 ? (
        <p className="empty-inline">최근 30일 안에 공개된 거래가 없어요.</p>
      ) : (
        <div className="scroll">
          <table className="stack">
            <thead><tr><th>#</th><th>단지</th><th>지역</th><th>층</th><th style={{ textAlign: 'right' }}>거래금액</th><th>계약일</th><th>공개일</th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td data-l="#">{i + 1}</td>
                  <td data-l="단지">{r.apt}{r.newHigh && <span className="badge new">신고가</span>}</td>
                  <td data-l="지역">{r.region}{r.umd ? ` ${r.umd}` : ''}</td>
                  <td data-l="층">{r.floor ?? '–'}층</td>
                  <td data-l="거래금액" className="n">{eok(r.amount)}</td>
                  <td data-l="계약일">{md(r.dealDate)}</td>
                  <td data-l="공개일">{md(r.firstSeen)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="meta" style={{ marginTop: 8 }}>신고가: 같은 단지 국평 거래 중 이전 최고가를 넘은 거래{t.historyFrom ? ` (${t.historyFrom.slice(0, 7).replace('-', '.')} 이후 저장분과 비교)` : ''}</p>
    </>
  );
}
