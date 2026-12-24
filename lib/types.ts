// 파이프라인(계산)과 웹(화면) 사이의 약속. results 테이블 key='dashboard'의 data 모양.
export type N = number | null;
export type AxisKey = 'seoul' | 'gyeonggi' | 'nation';
export type SigColor = 'up' | 'neutral' | 'down'; // 상승 우호 / 중립 / 하락 우호
export type Sig = { c: SigColor; why: string };

export type RateSeries = { idx: N[]; chg: N[] }; // 지수, 주간 변동률(%)

export type Weekly = {
  asOf: string; // 마지막 주 기준일 YYYY-MM-DD
  weeks: string[]; // 전체 주 (오래된 → 최신)
  sale: Record<AxisKey, RateSeries>;
  jeonse: Record<AxisKey, RateSeries> | null;
};

export type TempComp = { key: string; name: string; score: N; asOf: string | null };
export type TempRegion = {
  key: AxisKey;
  name: string;
  value: number;
  comps: TempComp[];
  history: { d: string; v: number }[]; // 최근 1년 주별 지수
};
export type Temp = { asOf: string; regions: TempRegion[] };

/** med: 최근 3개월 국평(전용 83~86㎡) 실거래 중위가(만원). 거래가 적으면 null */
export type MapRegion = { name: string; group: '서울' | '경기' | '인천'; idx: N[]; chg: N[]; med?: number | null; medN?: number };
export type MapData = { asOf: string; weeks: string[]; seoul: MapRegion[]; gi: MapRegion[]; med?: { from: string; to: string; min: number } };

export type Trade = {
  apt: string;
  region: string;
  umd: string | null;
  area: number;
  floor: number | null;
  amount: number; // 만원
  dealDate: string;
  firstSeen: string;
  newHigh: boolean | null; // null = 비교할 과거 데이터 부족
};
export type Top = { from: string; to: string; seoul: Trade[]; gyeonggi: Trade[]; historyFrom: string | null };

export type Indicator = {
  id: string;
  name: string;
  cycle: '주간' | '월간' | '수시';
  place: 'rate' | 'table' | 'bottom';
  asOf: string | null;
  src: string;
  kind: 'api' | 'calc';
  rule: string;
  unit: string; // 표시 단위: %, 건, 호, 조원, 천호, 지수
  dec: number;
  labels: string[];
  provisionalLast?: boolean; // 마지막 값이 잠정(거래량)
  delayed?: boolean;
  nat?: N[];
  natSig?: Sig;
  reg?: Record<AxisKey, N[]>;
  regSig?: Record<AxisKey, Sig>;
  note?: string;
};

export type Status = {
  source: string;
  label: string;
  lastRunAt: string | null;
  lastSuccessAt: string | null;
  ok: boolean | null;
  message: string | null;
  latestPeriod: string | null;
};

export type Ai = {
  text: string;
  createdAt: string;
  fallback: boolean;
  passed: boolean;
  model: string | null;
  /** 문장이 다룬 후보의 출처와 기준 시점 */
  src?: string | null;
  asOf?: string | null;
};

export type Dashboard = {
  generatedAt: string;
  sample?: boolean; // 개발용 샘플 데이터
  ai: Ai | null;
  weekly: Weekly | null;
  temp: Temp | null;
  map: MapData | null;
  top: Top | null;
  signals: Indicator[];
  status: Status[];
};
