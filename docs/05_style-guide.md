# 스타일 가이드: 쇼미더부동산

> 사이드프로젝트 · 작성일 2026-12-07 · 버전 v0.1
> 원본 토큰: [design/variables.json](../design/variables.json) (Figma 변수 내보내기) · 관련 문서: [03_prd.md](03_prd.md), [04_tech.md](04_tech.md), [design.md](design.md)(구현된 화면 디자인)

이 문서는 화면을 만들 때 쓰는 **디자인 토큰(변수)의 이름과 쓰는 규칙**을 정리한다. 값(색·크기)은 서비스를 만들면서 계속 바뀐다. 그래서 이 문서가 지키려는 것은 값이 아니라 **이름과 쓰임새**다.

## 1. 원칙

1. **토큰 이름은 약속이고, 값은 바뀔 수 있다.** 코드에서는 항상 토큰을 쓰고, 값(`#7E54F4`, `14px` 등)을 직접 쓰지 않는다. 그래야 값을 바꿀 때 JSON만 고치면 화면 전체가 따라 바뀐다.
2. **특히 프라이머리 색(`accent/primary/*`)과 시스템 색(`system/*`)은 많이 바뀔 예정이다.** 컴포넌트가 "보라색"이라는 값에 기대지 않도록, 역할 이름(primary, 상승, 하락)으로만 참조한다.
3. **원본은 `design/variables.json` 하나다.** Figma 반영 전에 값만 임시로 바꿀 때는 `design/overrides.json`에 같은 이름으로 덮어쓴다(지금: 흑백 프라이머리). 값을 바꾸면 Figma에서 다시 내보내 이 파일을 교체하고, 이 문서 8장의 표는 그 시점의 스냅샷으로 갱신한다. 문서와 JSON이 다르면 JSON이 맞다.
4. **없는 값이 필요하면 하드코딩하지 말고 토큰을 추가한다.** 먼저 7장 "비어 있는 토큰"에 적고, Figma 변수에 추가한 뒤 JSON을 다시 내보낸다.
5. **라이트·다크 두 모드를 항상 같이 정의한다.** 색 토큰은 모드마다 값이 있으므로, 한쪽 모드에만 맞춘 색을 쓰지 않는다.

### 코드에서

- `npm run tokens`가 `design/variables.json`(+ `design/overrides.json`)을 `app/tokens.css`로 바꾼다. dev·build 때 자동으로 돈다. `tokens.css`는 직접 고치지 않는다.
- 서비스 별칭과 임시 간격·둥글기는 `app/globals.css` 맨 위에 모아 둔다.

## 2. 이름 규칙

### 2.1 구조

```
{역할}/{단계}             예: surface/high, content/medium, border/default
{그룹}/{색}/{단계}         예: accent/primary/default, system/red/low
```

- **역할:** `bg`(페이지 배경), `surface`(카드·패널 면), `content`(글자·아이콘), `border`(선), `overlay`(덮개), `static`(모드와 관계없이 고정)
- **그룹:** `accent`(브랜드 색), `system`(의미 색: 빨강·파랑·주황·초록·보라)

### 2.2 단계

진하기·강조 순서는 아래로 고정한다. 새 단계를 만들 때도 이 이름 중에서 고른다.

```
lowest < low < medium < default < high < highest
```

- `surface`는 숫자가 클수록 면이 한 단계 올라온다(배경과 더 구분된다).
- `content`는 숫자가 클수록 글자가 진하다. 본문 `high`, 보조 설명 `medium`, 비활성·힌트 `low`.
- `system/*` 의 `low`·`lowest`는 연한 배경용(뱃지·하이라이트 바탕), `default`·`high`는 글자·아이콘·채움용이다.

### 2.3 특수 이름

| 이름 | 뜻 |
|---|---|
| `on-{색}` (예: `on-primary`, `on-red`) | 그 색으로 **채운 면 위에 올리는 글자색** |
| `on-inverted` | `surface/inverted`(반전 면, 예: 토스트·툴팁) **위에서 쓰는** 그 색 |
| `inverted` | 모드와 반대 톤. `surface/inverted`는 라이트에서 어둡고 다크에서 밝다 |
| `dim` | 기본보다 한 톤 가라앉은 면 (`bg/dim`, `surface/dim`) |

### 2.4 코드에서의 이름

슬래시를 하이픈으로 바꿔 CSS 변수로 쓴다. 타이포·효과도 같은 방식이다.

```
bg/default              → --bg-default
accent/primary/default  → --accent-primary-default
system/red/low          → --system-red-low
heading-h4              → --heading-h4 (또는 같은 이름의 클래스 .heading-h4)
```

- 색은 8자리 hex(`#000000A6`)로 투명도를 포함한다. 그대로 CSS에 쓸 수 있다.
- 다크 모드는 `[data-theme=dark]` 또는 `prefers-color-scheme`에서 같은 변수 이름에 다크 값을 넣는다. 컴포넌트 코드는 모드를 몰라도 된다. 지금은 라이트로 고정되어 있다([design.md](design.md) 2.5).

## 3. 색 쓰임새

| 상황 | 토큰 |
|---|---|
| 페이지 배경 | `bg/default` (회색 바탕이 필요한 화면은 `bg/dim`) |
| 카드 | `surface/default` + `border/default` |
| 카드 안 강조 영역, 펼친 상세 | `surface/medium` |
| 선택·호버된 행 | `surface/high` |
| 본문 글자 | `content/high` |
| 숫자·제목처럼 가장 진해야 하는 글자 | `content/highest` |
| 보조 설명, 기준일·출처 | `content/medium` |
| 비활성, 플레이스홀더 | `content/low` |
| 구분선 | `border/default`, 입력창 테두리 `border/medium` |
| 주요 버튼, 선택된 세그먼트 | `accent/primary/default` + 글자 `accent/primary/on-primary` |
| 모달 뒤 덮개 | `overlay/dim` |

## 4. 서비스 의미 색 (별칭 층)

부동산 화면은 "상승/하락", "신호 색", "공포·과열" 같은 **의미 색**을 많이 쓴다. 컴포넌트가 `system/red/default`를 직접 쓰면, 나중에 "상승은 빨강이 아니라 다른 색으로" 같은 결정을 할 때 고칠 곳이 흩어진다. 그래서 **서비스 별칭 토큰을 한 층 두고, 별칭이 system 토큰을 가리키게** 한다. 컴포넌트는 별칭만 쓴다.

| 별칭 (제안) | 가리키는 토큰 (현재) | 쓰는 곳 |
|---|---|---|
| `--price-up` | `system/red/default` | 상승 변동률, ▲ |
| `--price-up-bg` | `system/red/low` | 지도 상승 칸, 신고가 뱃지 바탕 |
| `--price-down` | `system/blue/default` | 하락 변동률, ▼ |
| `--price-down-bg` | `system/blue/low` | 지도 하락 칸 |
| `--index-fear` | `system/blue/default` | 공포·과열 지수 게이지 공포 쪽 |
| `--index-heat` | `system/red/default` | 공포·과열 지수 게이지 과열 쪽 |
| `--planning-note` | `accent/primary/default` | 프로토타입 기획 주석 (실제 서비스에는 없음) |

**정해야 할 것**
- 한국 관례대로 상승=빨강, 하락=파랑을 쓴다. 선행 신호도 값의 방향만 이 색으로 표시한다(우호·중립 점과 `--signal-*` 별칭은 2026-12-18에 없앰).
- 공포·과열 지수 게이지는 파랑→회색→빨강 7단계가 필요한데, 지금 토큰에는 중간 단계 색이 없다(7장).

## 5. 타이포그래피

글꼴은 **Pretendard** 하나다. 토큰은 네 갈래로 나뉜다.

| 갈래 | 줄높이 | 쓰는 곳 |
|---|---|---|
| `text-*` (Regular / Medium / SemiBold) | 150%, 자간 -1% | 여러 줄이 될 수 있는 글: 본문, 설명, AI 분석 문장 |
| `label-*` | 100%, 자간 0 | 한 줄로 끝나는 짧은 글: 버튼, 뱃지, 탭, 세그먼트, 표 머리 |
| `heading-h7` ~ `heading-h1` | 125% | 제목. 숫자가 작을수록 크다 |
| `display-*` | 125% | 아주 큰 숫자·히어로 문구 |

> 아래 표는 프로토타입 때의 권장값이다. 지금 화면에 실제로 쓰는 크기는 [design.md](design.md) 3장을 본다.

**화면 요소별 권장 (현재 프로토타입 기준)**

| 요소 | 토큰 | 프로토타입 현재 값 |
|---|---|---|
| 섹션 제목 (오늘의 AI 분석, 공포·과열 지수 등) | `heading-h4` (20) | 19px |
| 카드 제목 (서울·경기·전국, 지표명) | `heading-h6` (16) | 15px |
| 큰 숫자 (▲0.15%, 66) | `heading-h2` (30) | 28px |
| 오늘의 AI 분석 문장 | `text-semibold-lg` (18) | 18px |
| 본문, 표 내용 | `text-sm` (14) | 14px |
| 보조 설명, 기준일·출처 | `text-xs` (12) | 12~13px |
| 뱃지, 태그 | `label-xs` (10) 또는 `label-sm` (12) | 11px |
| 버튼, 세그먼트 | `label-md` (14) | 14px |

- 숫자에는 `font-variant-numeric: tabular-nums`를 함께 써서 자릿수를 맞춘다 (토큰 밖의 규칙).
- 11px, 13px, 15px, 19px, 28px처럼 토큰에 없는 크기는 실제 구현에서 위 표의 토큰으로 옮긴다.

## 6. 레이아웃과 효과

### 6.1 반응형 좌우 여백

| 토큰 | 값 | 쓰는 화면 폭 (제안) |
|---|---|---|
| `responsive-padding/sm` | 16 | 모바일 (~599px) |
| `responsive-padding/md` | 24 | 태블릿 (600~1023px) |
| `responsive-padding/lg` | 32 | 데스크톱 (1024px~) |

### 6.2 그림자

- 모드마다 다른 그림자를 쓴다: 라이트는 `shadow-*-light`, 다크는 `shadow-*-dark`. 별칭 `--shadow-sm` 등을 두고 모드에 따라 바꿔 끼운다.
- 쓰임새: `sm` 카드 기본(필요할 때만), `md` 호버된 카드, `lg` 드롭다운·팝오버, `xl` 떠 있는 패널, `modal` 모달.
- `BG_blur7`: 고정 헤더처럼 뒤가 비치는 반투명 면에 쓴다.

## 7. 비어 있는 토큰 (추가 필요)

지금 JSON에는 없지만 서비스에 필요한 것들이다. 생기기 전까지는 프로토타입 값을 쓰되, 코드에서 한곳(별칭)에 모아 둔다.

| 필요한 것 | 왜 | 제안 |
|---|---|---|
| 간격(spacing) 스케일 | 카드 안 여백, 요소 사이 간격 | `space/1`~`space/8` (4px 단위) |
| 모서리 둥글기(radius) | 카드 10, 버튼 8, 뱃지 99 등이 제각각 | `radius/sm`·`md`·`lg`·`full` |
| 노랑 계열 | 프로토타입 "중립" 신호가 노랑 | 주황으로 대체할지, `system/yellow` 추가할지 |
| 차트 팔레트 | 지도 히트맵, 게이지 7단계, 다중 선 그래프 | 상승·하락 각 3~4단계 + 중립 회색 |
| 다크 모드 히트맵 색 | 지도 칸 바탕이 다크에서 너무 밝음 | `system/*/low`를 쓰거나 차트 전용 토큰 |
| 포커스 링 | 키보드 접근성 | `border/focus` (보통 primary 계열) |

## 8. 토큰 전체 목록 (2026-12-07 스냅샷)

> 값은 바뀐다. 최신 값은 항상 [design/variables.json](../design/variables.json)을 본다.

### 8.1 색

#### bg

| 토큰 | CSS 변수 | light | dark |
|---|---|---|---|
| `bg/default` | `--bg-default` | `#FFFFFF` | `#1E232E` |
| `bg/dim` | `--bg-dim` | `#F5F7FA` | `#191D27` |

#### surface

| 토큰 | CSS 변수 | light | dark |
|---|---|---|---|
| `surface/default` | `--surface-default` | `#FFFFFF` | `#1E232E` |
| `surface/medium` | `--surface-medium` | `#F5F7FA` | `#252B39` |
| `surface/high` | `--surface-high` | `#EDF1F2` | `#363B4C` |
| `surface/highest` | `--surface-highest` | `#E5EAEB` | `#42475A` |
| `surface/dim` | `--surface-dim` | `#F9FAFB` | `#161B26` |
| `surface/inverted` | `--surface-inverted` | `#1E232E` | `#FFFFFF` |

#### content

| 토큰 | CSS 변수 | light | dark |
|---|---|---|---|
| `content/highest` | `--content-highest` | `#000000` | `#FFFFFF` |
| `content/high` | `--content-high` | `#000000D9` | `#FFFFFFD9` |
| `content/medium` | `--content-medium` | `#000000A6` | `#FFFFFFA6` |
| `content/low` | `--content-low` | `#00000066` | `#FFFFFF66` |
| `content/lowest` | `--content-lowest` | `#00000040` | `#FFFFFF40` |
| `content/inverted` | `--content-inverted` | `#FFFFFF` | `#000000` |

#### border

| 토큰 | CSS 변수 | light | dark |
|---|---|---|---|
| `border/default` | `--border-default` | `#00000012` | `#FFFFFF12` |
| `border/medium` | `--border-medium` | `#0000002E` | `#FFFFFF2E` |
| `border/high` | `--border-high` | `#000000A6` | `#FFFFFFA6` |

#### accent/primary

| 토큰 | CSS 변수 | light | dark |
|---|---|---|---|
| `accent/primary/on-primary` | `--accent-primary-on-primary` | `#FFFFFF` | `#000000` |
| `accent/primary/default` | `--accent-primary-default` | `#7E54F4` | `#A392FF` |
| `accent/primary/high` | `--accent-primary-high` | `#7346F3` | `#A392FF` |
| `accent/primary/low` | `--accent-primary-low` | `#F5F3FF` | `#2E2854` |
| `accent/primary/lowest` | `--accent-primary-lowest` | `#F9F8FF` | `#2A2740` |
| `accent/primary/on-inverted` | `--accent-primary-on-inverted` | `#7E54F4` | `#A392FF` |

#### system/red

| 토큰 | CSS 변수 | light | dark |
|---|---|---|---|
| `system/red/on-red` | `--system-red-on-red` | `#FFFFFF` | `#FFFFFF` |
| `system/red/default` | `--system-red-default` | `#DA0B2E` | `#CD0C40` |
| `system/red/high` | `--system-red-high` | `#D20609` | `#EA1546` |
| `system/red/low` | `--system-red-low` | `#FFEEEE` | `#461420` |
| `system/red/lowest` | `--system-red-lowest` | `#FFF6F6` | `#39151E` |
| `system/red/on-inverted` | `--system-red-on-inverted` | `#FF0F47` | `#D20609` |

#### static

| 토큰 | CSS 변수 | light | dark |
|---|---|---|---|
| `static/white` | `--static-white` | `#FFFFFF` | `#FFFFFF` |
| `static/black` | `--static-black` | `#000000` | `#000000` |

#### overlay

| 토큰 | CSS 변수 | light | dark |
|---|---|---|---|
| `overlay/dim` | `--overlay-dim` | `#00000080` | `#000000B3` |
| `overlay/subtle` | `--overlay-subtle` | `#00000005` | `#00000026` |

#### system/blue

| 토큰 | CSS 변수 | light | dark |
|---|---|---|---|
| `system/blue/on-blue` | `--system-blue-on-blue` | `#FFFFFF` | `#FFFFFF` |
| `system/blue/default` | `--system-blue-default` | `#0888DE` | `#0888DE` |
| `system/blue/high` | `--system-blue-high` | `#008DCA` | `#17B4E3` |
| `system/blue/low` | `--system-blue-low` | `#ECF8FC` | `#143446` |
| `system/blue/lowest` | `--system-blue-lowest` | `#F5FBFE` | `#162B3B` |
| `system/blue/on-inverted` | `--system-blue-on-inverted` | `#0FC7FF` | `#008DCA` |

#### system/orange

| 토큰 | CSS 변수 | light | dark |
|---|---|---|---|
| `system/orange/on-orange` | `--system-orange-on-orange` | `#FFFFFF` | `#000000` |
| `system/orange/default` | `--system-orange-default` | `#FC8B01` | `#FF9F21` |
| `system/orange/high` | `--system-orange-high` | `#E56F00` | `#FF9F21` |
| `system/orange/medium` | `--system-orange-medium` | `#FDEFDA` | `#41321E` |
| `system/orange/low` | `--system-orange-low` | `#FCF5E9` | `#342B1E` |
| `system/orange/lowest` | `--system-orange-lowest` | `#FFF9F2` | `#2E2820` |
| `system/orange/on-inverted` | `--system-orange-on-inverted` | `#FF9F21` | `#E56F00` |

#### system/purple

| 토큰 | CSS 변수 | light | dark |
|---|---|---|---|
| `system/purple/on-purple` | `--system-purple-on-purple` | `#FFFFFF` | `#FFFFFF` |
| `system/purple/default` | `--system-purple-default` | `#7E54F4` | `#744FDC` |
| `system/purple/high` | `--system-purple-high` | `#7346F3` | `#9B78FF` |
| `system/purple/low` | `--system-purple-low` | `#F5F3FF` | `#2E2854` |
| `system/purple/lowest` | `--system-purple-lowest` | `#F9F8FF` | `#2A2740` |
| `system/purple/on-inverted` | `--system-purple-on-inverted` | `#9B78FF` | `#7346F3` |

#### system/green

| 토큰 | CSS 변수 | light | dark |
|---|---|---|---|
| `system/green/on-green` | `--system-green-on-green` | `#FFFFFF` | `#000000` |
| `system/green/default` | `--system-green-default` | `#00B4B7` | `#00CEB2` |
| `system/green/high` | `--system-green-high` | `#00A0A2` | `#00CEB2` |
| `system/green/low` | `--system-green-low` | `#E7F9F8` | `#123235` |
| `system/green/medium` | `--system-green-medium` | `#D8F3F2` | `#114146` |
| `system/green/lowest` | `--system-green-lowest` | `#F0FAF9` | `#102E31` |
| `system/green/on-inverted` | `--system-green-on-inverted` | `#00E8C9` | `#00A0A2` |

### 8.2 타이포그래피

| 토큰 | 크기 | 굵기 | 줄높이 | 자간 |
|---|---|---|---|---|
| `text-2xs` | 10px | Regular | 150% | -1% |
| `text-xs` | 12px | Regular | 150% | -1% |
| `text-sm` | 14px | Regular | 150% | -1% |
| `text-base` | 16px | Regular | 150% | -1% |
| `text-lg` | 18px | Regular | 150% | -1% |
| `text-xl` | 20px | Regular | 150% | -1% |
| `text-medium-2xs` | 10px | Medium | 150% | -1% |
| `text-medium-xs` | 12px | Medium | 150% | -1% |
| `text-medium-sm` | 14px | Medium | 150% | -1% |
| `text-medium-base` | 16px | Medium | 150% | -1% |
| `text-medium-lg` | 18px | Medium | 150% | -1% |
| `text-medium-xl` | 20px | Medium | 150% | -1% |
| `text-semibold-xs` | 12px | SemiBold | 150% | -1% |
| `text-semibold-sm` | 14px | SemiBold | 150% | -1% |
| `text-semibold-base` | 16px | SemiBold | 150% | -1% |
| `text-semibold-lg` | 18px | SemiBold | 150% | -1% |
| `text-semibold-xl` | 20px | SemiBold | 150% | -1% |
| `label-xs` | 10px | Medium | 100% | 0% |
| `label-sm` | 12px | Medium | 100% | 0% |
| `label-md` | 14px | Medium | 100% | 0% |
| `label-lg` | 16px | Medium | 100% | 0% |
| `label-semibold-sm` | 12px | SemiBold | 100% | 0% |
| `label-semibold-md` | 14px | SemiBold | 100% | 0% |
| `label-semibold-lg` | 16px | SemiBold | 100% | 0% |
| `heading-h7` | 14px | SemiBold | 125% | 0% |
| `heading-h6` | 16px | SemiBold | 125% | 0% |
| `heading-h5` | 18px | SemiBold | 125% | 0% |
| `heading-h4` | 20px | SemiBold | 125% | 0% |
| `heading-h3` | 24px | SemiBold | 125% | 0% |
| `heading-h2` | 30px | Bold | 125% | 0% |
| `heading-h1` | 36px | Bold | 125% | 0% |
| `display-sm` | 36px | Bold | 125% | 0% |
| `display-md` | 48px | Bold | 125% | 0% |
| `display-lg` | 60px | Bold | 125% | 0% |

### 8.3 레이아웃

| 토큰 | 값 |
|---|---|
| `responsive-padding/sm` | 16 |
| `responsive-padding/md` | 24 |
| `responsive-padding/lg` | 32 |

### 8.4 효과

| 토큰 | CSS |
|---|---|
| `shadow-sm-light` | `0 1px 2px 0px rgba(0,0,0,0.12)` |
| `shadow-md-light` | `0 1px 4px 0px rgba(0,0,0,0.12)` |
| `shadow-lg-light` | `0 2px 8px -1px rgba(0,0,0,0.12)` |
| `shadow-xl-light` | `0 4px 16px -3px rgba(0,0,0,0.12)` |
| `shadow-modal-light` | `0 4px 30px -1px rgba(0,0,0,0.15)` |
| `shadow-sm-dark` | `0 1px 2px 0px rgba(0,0,0,0.7)` |
| `shadow-md-dark` | `0 1px 4px 0px rgba(0,0,0,0.7)` |
| `shadow-lg-dark` | `0 2px 8px -1px rgba(0,0,0,0.7)` |
| `shadow-xl-dark` | `0 4px 16px -3px rgba(0,0,0,0.7)` |
| `shadow-modal-dark` | `0 4px 30px -1px rgba(0,0,0,0.7)` |
| `BG_blur7` | `backdrop-filter: blur(7px)` |

## 9. 변경 기록

| 날짜 | 내용 |
|---|---|
| 2026-12-07 | v0.1. Figma 변수 내보내기(variables.json 1.0.4)로 처음 작성 |
| 2026-12-13 | 구현 시작. **프라이머리를 흑백으로 임시 변경** (라이트 `#000000`/글자 흰색, 다크 `#FFFFFF`/글자 검정). Figma JSON은 그대로 두고 `design/overrides.json`에서 덮어씀. 선행 신호 색은 가격 방향 색에 맞춤(상승 우호 빨강 · 중립 회색 · 하락 우호 파랑). 간격·둥글기는 `app/globals.css` 별칭 층에 임시 값 |
| 2026-12-13 | 페이지 배경을 `bg/dim`(`#F5F7FA`)으로 사용. 카드·컨테이너는 `surface/default` 흰색 유지. AI 한 줄 박스도 흰색 서페이스 + 테두리로 맞춤. 상단 헤더 고정 해제 |
| 2026-12-13 | `system/blue/default`(라이트)를 `#0888DE` → `#1E6AD8`로 임시 변경(`overrides.json`). 하락 파랑이 상승 빨강(`#DA0B2E`)보다 약해 보여 밝기(L\*)를 46 수준으로 맞춤 |
| 2026-12-18 | 선행 신호의 상승·하락 우호 표시와 `--signal-*` 별칭 제거, 변화량·그래프를 방향 색으로 통일. 히트맵·게이지 모서리 0, 신고가 태그는 `system/red/low` 배경에 `system/red/high` 글자 |
| 2026-12-19 | 페이지 배경 `bg/dim`(라이트)을 `#F5F7FA` → `#FCFDFE`로 밝게 임시 변경(`overrides.json`). 로고와 섹션 제목 아이콘(28px, `public/icons`) 추가 |
| 2026-12-19 | 다크 모드는 당분간 지원하지 않기로 하고 라이트로 고정(`<html data-theme="light">`). 다크 토큰 값은 나중을 위해 유지 |
