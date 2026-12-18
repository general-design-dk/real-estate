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
      <div className="row seg-fill" style={{ marginBottom: 12 }}>
        <Seg label="지역" value={ax} onChange={setAx} options={[{ v: 'seoul', l: '서울' }, { v: 'gyeonggi', l: '경기' }]} />
      </div>
      {rows.length === 0 ? (
        <p className="empty-inline panel">최근 30일 안에 공개된 거래가 없어요.</p>
      ) : (
        <div className="scroll panel">
          <table className="top10">
            <thead><tr><th>#</th><th>단지</th><th>지역</th><th>층</th><th style={{ textAlign: 'right' }}>거래금액</th><th>계약일</th><th>공개일</th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td className="rk">{i + 1}</td>
                  <td className="ap">{r.apt}{r.newHigh && <span className="badge new">신고가</span>}</td>
                  <td className="rg">{r.region}{r.umd ? ` ${r.umd}` : ''}</td>
                  <td className="fl">{r.floor ?? '–'}층</td>
                  <td className="n">{eok(r.amount)}</td>
                  <td className="dt">{md(r.dealDate)}</td>
                  <td className="op">{md(r.firstSeen)}</td>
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
