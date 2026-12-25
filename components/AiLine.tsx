'use client';
// 오늘의 AI 분석 문장. 문장은 이미 만들어져 있지만, AI가 쓰는 느낌을 주려고
// 처음에 잠깐 생성 중 스켈레톤을 보여준 뒤 한 글자씩 타이핑하듯 드러낸다.
// 아직 안 나온 부분도 투명 글자로 DOM에 있어서 검색엔진·스크린리더는 전체 문장을 읽고, 높이도 흔들리지 않는다.
import { useEffect, useState } from 'react';

const THINK_MS = 1200; // 생성 중 스켈레톤
const CHAR_MS = 28; // 한 글자 타이핑 간격

export function AiLine({ text, disc }: { text: string; disc: string }) {
  const [phase, setPhase] = useState<'think' | 'type' | 'done'>('think');
  const [n, setN] = useState(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setPhase('done'); return; }
    const t = setTimeout(() => setPhase('type'), THINK_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (phase !== 'type') return;
    if (n >= text.length) { setPhase('done'); return; }
    const t = setTimeout(() => setN((v) => v + 1), CHAR_MS);
    return () => clearTimeout(t);
  }, [phase, n, text.length]);

  const shown = phase === 'done' ? text : phase === 'type' ? text.slice(0, n) : '';
  return (
    <div className={`lede ai-${phase}`}>
      <p className="txt">
        {shown}
        {phase === 'type' && <i className="ai-caret" aria-hidden="true" />}
        {phase !== 'done' && <span className="ai-rest">{text.slice(shown.length)}</span>}
        {phase === 'think' && (
          <span className="ai-skel" aria-hidden="true"><b /><b /></span>
        )}
      </p>
      <p className="disc">{disc}</p>
    </div>
  );
}
