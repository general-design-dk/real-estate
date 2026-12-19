type Icon = 'ai' | 'trend' | 'heat' | 'map' | 'apt' | 'signal';

/** 아이콘이 붙은 섹션 제목. 아이콘 파일은 public/icons (원본은 Figma 112×112 프레임) */
export const Title = ({ icon, children }: { icon: Icon; children: React.ReactNode }) => (
  <h2 className="title-ic">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={`/icons/${icon}.svg`} alt="" width={28} height={28} />
    {children}
  </h2>
);
