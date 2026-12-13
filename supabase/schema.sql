-- 쇼미더부동산 DB 스키마 (Supabase SQL Editor에 그대로 붙여 넣어 한 번 실행)
-- 원칙: 파이프라인(service role 키)만 쓴다. 웹(anon 키)은 결과 테이블만 읽는다. (docs/04_tech.md 6장)

-- 1. 원천: 시계열 지표 (주간·월간 공통)
create table if not exists series (
  metric       text not null,              -- 예: rone.sale_index.w, ecos.base_rate.m
  region       text not null,              -- 예: 전국, 서울, 서울>강남구, 경기>수원시
  period       text not null,              -- 정렬 가능한 시점. 주간 YYYY-MM-DD, 월간 YYYY-MM
  value        double precision,
  updated_at   timestamptz not null default now(),
  primary key (metric, region, period)
);
create index if not exists series_metric_period on series (metric, period);

-- 2. 원천: 아파트 매매 실거래 (서울·경기)
create table if not exists trades (
  id           text primary key,           -- 시군구·단지·동·층·면적·계약일·금액으로 만든 키
  lawd_cd      text not null,
  region       text not null,              -- 예: 서울 서초구
  umd          text,
  apt          text not null,
  area         double precision not null,  -- 전용면적 ㎡
  floor        int,
  amount       int not null,               -- 만원
  deal_date    date not null,
  canceled     boolean not null default false,
  first_seen   date not null default current_date,
  updated_at   timestamptz not null default now()
);
create index if not exists trades_deal_date on trades (deal_date);
create index if not exists trades_apt on trades (lawd_cd, apt);

-- 3. 결과: 웹이 읽는 계산 결과 (key = 'dashboard' 한 줄)
create table if not exists results (
  key          text primary key,
  data         jsonb not null,
  updated_at   timestamptz not null default now()
);

-- 4. 오늘의 AI 분석 이력 (F1, F7)
create table if not exists ai_lines (
  id           bigint generated always as identity primary key,
  created_at   timestamptz not null default now(),
  text         text not null,
  candidates   jsonb not null,
  candidates_hash text not null,
  model        text,
  passed       boolean not null,             -- 검사 통과 여부
  fallback     boolean not null,             -- 규칙 문장으로 대체했는지
  note         text
);

-- 5. 수집 상태 (F7)
create table if not exists collect_status (
  source          text primary key,          -- 예: rone, molit, ecos, kosis, ai
  label           text not null,
  last_run_at     timestamptz,
  last_success_at timestamptz,
  ok              boolean,
  message         text,
  latest_period   text
);

-- 6. 이벤트 (운영자가 Supabase 대시보드에서 직접 등록: 정책 발표 등)
create table if not exists events (
  id           bigint generated always as identity primary key,
  date         date not null,
  kind         text not null default 'policy', -- policy | bok
  title        text not null,
  detail       text,
  created_at   timestamptz not null default now()
);

-- 권한: 모든 테이블 RLS 켜기. anon은 결과·AI 문장·수집 상태·이벤트만 읽는다.
alter table series enable row level security;
alter table trades enable row level security;
alter table results enable row level security;
alter table ai_lines enable row level security;
alter table collect_status enable row level security;
alter table events enable row level security;

drop policy if exists "anon read results" on results;
create policy "anon read results" on results for select to anon using (true);
drop policy if exists "anon read ai_lines" on ai_lines;
create policy "anon read ai_lines" on ai_lines for select to anon using (true);
drop policy if exists "anon read collect_status" on collect_status;
create policy "anon read collect_status" on collect_status for select to anon using (true);
drop policy if exists "anon read events" on events;
create policy "anon read events" on events for select to anon using (true);
