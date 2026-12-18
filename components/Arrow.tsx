// 상승·하락 화살표(모서리를 살짝 둥글린 삼각형). 크기는 쓰는 곳의 CSS에서 정한다
export function Arrow({ d }: { d: string }) {
  if (!d) return null;
  return (
    <svg className="arrow" viewBox="0 0 12 10" aria-hidden>
      <path d={d === 'up' ? 'M6 1.5 L10.5 8.5 H1.5 Z' : 'M6 8.5 L10.5 1.5 H1.5 Z'} fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}
