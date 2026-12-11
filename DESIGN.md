---
name: 위듀 센터
description: 주간·주야간보호센터 직원이 하루 종일 띄워 두는 어르신 모니터링 화면
colors:
  canvas: "#f6f6f4"
  surface: "#ffffff"
  sunken: "#f3f3f1"
  line: "#e6e6e3"
  line-strong: "#d3d3cf"
  ink: "#1e1e1d"
  ink-2: "#4b4b49"
  ink-3: "#6b6b68"
  brand: "#ff7618"
  brand-tint: "#fff1e6"
  brand-ink: "#a9480a"
  brand-tint-hover: "#ffe6d2"
  brand-on-dark: "#ffa45c"
  brand-strong: "#f25c05"
  brand-strong-hover: "#e05203"
  caution: "#c2311e"
  caution-tint: "#fcece9"
  caution-tint-hover: "#f9e1dc"
  caution-on-dark: "#ff9a8a"
  off: "#2557a7"
  off-tint: "#eef3fb"
  usual: "#7b5bd6"
  usual-tint: "#f4f1fd"
  plate: "#1e1e1d"
  plate-2: "#363634"
  on-plate: "#fafaf9"
  on-plate-2: "#b4b4b0"
typography:
  figure-lg:
    fontFamily: "Pretendard, system-ui, sans-serif"
    fontSize: "44px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  figure:
    fontFamily: "Pretendard, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  headline:
    fontFamily: "Pretendard, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Pretendard, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Pretendard, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tnum"
  control:
    fontFamily: "Pretendard, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  meta:
    fontFamily: "Pretendard, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Pretendard, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
  micro:
    fontFamily: "Pretendard, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 500
rounded:
  mark: "4px"
  control: "8px"
  row: "12px"
  box: "12px"
  panel: "18px"
  pill: "9999px"
spacing:
  row-gap: "8px"
  row-pad: "10px 12px"
  panel-pad: "16px"
  edge: "16px"
components:
  button-primary:
    backgroundColor: "{colors.brand-strong}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    height: "36px"
    padding: "0 12px"
  button-primary-hover:
    backgroundColor: "{colors.brand-strong-hover}"
  button-confirm:
    backgroundColor: "{colors.brand-strong}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    height: "36px"
  button-quiet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.control}"
    height: "32px"
    padding: "0 10px"
  chip:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.pill}"
    height: "32px"
    padding: "0 12px"
  chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-plate}"
  tag:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.ink-2}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 6px"
  tag-caution:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.caution}"
  tag-off:
    backgroundColor: "{colors.off-tint}"
    textColor: "{colors.off}"
  elder-row:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.row}"
    padding: "{spacing.row-pad}"
  elder-row-caution:
    backgroundColor: "{colors.caution-tint}"
  elder-row-selected:
    backgroundColor: "{colors.plate}"
    textColor: "{colors.on-plate}"
  map-marker:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "36px"
  map-marker-selected:
    backgroundColor: "{colors.plate}"
    textColor: "{colors.on-plate}"
  notice-banner:
    backgroundColor: "{colors.brand-tint}"
    textColor: "{colors.brand-ink}"
    height: "40px"
---

# Design System: 위듀 센터

## Overview

**Creative North Star: "조용한 관제실"**

센터 사무실 PC에 하루 종일 띄워 두고, 다른 일을 하다가 수시로 눈길을 주는 화면이다. 관제실처럼 평소에는 아무것도 소리치지 않는다. 따뜻한 회색 바탕에 흰 줄과 흰 판이 차분히 놓여 있고, 확인이 필요한 일이 생겼을 때만 빨강이 켜진다. 눈길을 한 번 줬을 때 「지금 확인이 필요한 어르신이 있나?」에 바로 답하는 것이 이 화면의 일이다.

색은 뜻을 가진다. **빨강은 주의, 검정은 지금 고른 것, 주황은 안내와 브랜드 점 하나.** 그 밖은 모두 뉴트럴이다. 같은 뜻에는 어디서나 같은 색을 쓴다(목록 줄 · 지도 마커 · 정보 창이 같은 규칙을 따른다). 장식용 색, 그라데이션, 카드마다 그림자, 테두리로 칸을 나누는 방식은 쓰지 않는다.

정보는 같은 틀로 반복한다. 어르신 한 줄은 어디서나 「이름 나이 (태그) … BPM / 있는 곳 · 머문 시간」이고, 심박 칸은 상태가 무엇이든 「상태 아이콘 · BPM … 시각」이다. 상태가 바뀌어도 모양은 그대로이고 아이콘과 (주의 중일 때) 표 · 버튼만 바뀐다.

**Key Characteristics:**
- 따뜻한 회색 바탕 위 흰 조각, 테두리 없음
- 색 = 뜻 (빨강 주의 · 검정 고름 · 주황 안내)
- 상태가 달라도 같은 틀, 바뀌는 것은 바탕과 태그뿐
- 숫자는 늘 tabular-nums, 시각은 「14:11」처럼 시각만
- 평소 상태는 문장으로 말하지 않는다 (「평소와 같아요」 금지)

## Colors

따뜻한 중립 회색(갈색도, 토스식 푸른 회색도 아닌)을 바탕으로, 상태 색 셋과 브랜드 주황 하나만 얹는다.

### Primary
- **햇살 주황** (brand): 브랜드 점(로고 자리), 지금 메뉴 아이콘, 주된 버튼(정보 창 「상황 바꾸기」·확인 버튼, 처리 기록 「메모 남기기」. 12/4). 고른 것(목록 줄 · 지도 표시 · 거르기 칩)은 검정으로 두고 주황을 쓰지 않는다. 주의 빨강과 헷갈리지 않게 상태 표시에도 쓰지 않는다. 주황 버튼은 대표색이 아니라 버튼 주황(brand-strong #f25c05, 올리면 #e05203)에 흰 글씨 700(12/4 사용자 결정). 대표색 #ff7618은 로고 · 지금 메뉴 아이콘에만(라디오에서 고른 칸은 12/10부터 검은 판). 명암 3.33:1로 WCAG AA(4.5:1)에 못 미치는 것을 알고 고른 것이라, 글을 13px보다 작게 하거나 가늘게 하지 않는다. 화면당 몇 군데뿐이다. 상태를 나타내는 데는 쓰지 않는다.
- **옅은 햇살** (brand-tint, 올리면 brand-tint-hover) · **짙은 햇살** (brand-ink): 안내 배너 바탕과 글. 글자 선택 영역. 상태변화기록의 「관찰 필요」 값과 출결 안내 글(주의가 아닌 「살펴볼 것」이라 빨강 대신 주황). 검은 판 위에서는 brand-on-dark 글자.

### Secondary
- **주의 빨강** (caution): 심박 주의의 모든 표시. 주의 BPM 숫자, 「확인 필요」 글자, 주의 태그 글자, 지도 마커의 빨간 점과 「♥N」, 확인할 일 개수.
- **옅은 주의** (caution-tint): 「확인 필요」 줄.
- **어두운 면 위 주의** (caution-on-dark): 고른(검은) 줄 위에서 주의 숫자와 문구.

### Tertiary
- **미착용 파랑** (off) · **옅은 파랑** (off-tint): 워치 미착용 태그(심박 칸은 12/6부터 회색 동그라미 아이콘). 주의보다 한 단계 낮은 「알아 둘 일」.
- **평소 보라** (usual #7b5bd6) · **옅은 보라** (usual-tint): 정상 어르신의 심박 아이콘(보라 하트)과 심박 그래프에서 가리킨 평소 범위 점의 말풍선. 심박 주의 사건 중인 칸 · 페이지의 아이콘 · 범위 막대에는 쓰지 않는다(12/7: 사건 중엔 붉은 계열로 통일).

### Neutral
- **바탕 회색** (canvas): 메뉴·어르신 목록이 놓이는 바탕. 화면 대부분이 이 색이다.
- **흰 면** (surface): 어르신 줄, 정보 창, 지도 마커, 버튼. 회색 바탕 위에 놓이는 조각.
- **움푹한 회색** (sunken): 흰 판 안의 칸(지금 상황, 정상 심박 칸), 기본 태그 바탕.
- **먹** (ink) · ink-2 · ink-3: 글자 3단계. ink는 이름·숫자, ink-2는 본문, ink-3은 보조 정보(나이, 있는 곳, 시각).
- **검은 판** (plate) · plate-2 · on-plate · on-plate-2: 고른 것. 고른 어르신 줄, 고른 지도 마커, 지도 카드 안 고른 줄, 선택된 칩, 주 버튼.
- **선** (line) · **진한 선** (line-strong): 거의 쓰지 않는다. 칸 나누기는 바탕색으로 하고, 선은 메뉴 | 목록 | 지도 사이 세로 구분선(ink 10%)과 스크롤바 정도.

### Named Rules
**The Color Is Meaning Rule.** 빨강은 주의, 검정은 고른 것, 주황은 안내·브랜드. 이 세 가지 말고 다른 뜻으로 색을 쓰지 않는다. 고른 것을 테두리나 주황으로 표시하지 않는다.

**The Quiet Normal Rule.** 정상은 색이 없다. 정상 줄은 흰 면에 먹 글자, 정상 심박 칸은 움푹한 회색. 정상임을 알리는 문장도 쓰지 않는다.

## Typography

**Body Font:** Pretendard (로컬 글꼴, 대체 system-ui)

**Character:** 한 가족으로 크기와 두께만 바꾼다. 숫자는 몸 전체에 tabular-nums가 켜져 있어 심박·시각·인원이 흔들리지 않는다.

### Hierarchy
- **Figure large** (700, 44px): 심박 기록 맨 위 지금 BPM 하나.
- **Figure** (700, 32px, 줄 간격 1, -0.03em): 정보 창 심박 BPM. 목록에서 주의 BPM은 20px 700.
- **Headline** (700, 20px, -0.02em): 정보 창 어르신 이름.
- **Title** (700, 16px, -0.01em): 목록 묶음 제목(「연락이 필요한 어르신」 「그 밖의 어르신」). 이름 옆 개수는 같은 크기 ink-3.
- **Body** (400~600, 15px, 1.5): 어르신 이름(600), 메뉴 이름, 본문.
- **Control** (400~600, 14px): 버튼, 필터, 정보 창 본문(현위치·워치·연락처), 목록 평소 BPM.
- **Meta** (400, 13px): 있는 곳 · 머문 시간, 시각, 칩 글자, 지도 카드 줄.
- **Label** (600, 12px): 태그, 「13:57부터 15분째 주의」, 나이 옆 작은 글.
- **Micro** (500, 11px): 그래프 눈금 글자, 촘촘한 표(월간 출결) 머리글, 메뉴 접힘 배지, 작은 동그라미 안 글자. 읽는 글에는 쓰지 않는다.
- 이 단계 밖 크기(10 · 17 · 30px 같은)는 쓰지 않는다(12/10 정리).

### Named Rules
**The Time Only Rule.** 받은 시각은 「14:11」처럼 시각만 쓴다(「14:11에 받음」 금지). 한 줄에 시각과 지난 시간을 나란히 두지 않는다. 필요하면 「13:57부터 15분째 주의」처럼 한 문장으로 붙인다.

**The Plain Count Rule.** 사람 수는 「N명」. 「~분」 높임 단위로 세지 않는다.

## Layout

데스크톱 전용(최소 1280×720). 왼쪽부터 **메뉴(208px, 접으면 68px) | 어르신 목록(392px) | 지도(나머지 전부)** 세 칸이고, 사이에 ink 10% 세로선 하나씩.

- 메뉴와 목록은 같은 바탕 회색 위에 놓인다. 지도는 둥근 모서리 없이 남은 면을 꽉 채우고, 지도 위 떠 있는 것들(정보 창, 지도 도구, 시각)은 가장자리에서 16px 안쪽.
- 지도 맨 위에 높이 40px 안내 배너. 문구가 6초마다 아이콘과 함께 위로 넘어간다.
- 목록 줄 사이 8px. 줄 안쪽 10px 12px. 묶음 사이 16px.
- 목록 맨 위: 「담당 어르신 N명」(왼쪽) · 「날짜 시각 기준」(오른쪽), 그 아래 필터.
- 스크롤 영역은 스크롤바 자리를 늘 비워 둔다(scrollbar-gutter: stable). 줄과 스크롤바 사이 6px.
- 메뉴를 접고 펼 때 배치는 그대로, 너비만 바뀐다. 아이콘 자리는 고정, 글은 잘리며 흐려진다.

## Elevation & Depth

기본은 평평하다. 깊이는 바탕색 단계(바탕 회색 → 흰 면 → 움푹한 회색)로 만든다. 그림자는 **지도 위에 떠 있는 것에만** 쓴다.

### Shadow Vocabulary
- **떠 있음** (shadow-float, `0 6px 20px -4px rgb(30 30 29 / 0.16), 0 1px 3px rgb(30 30 29 / 0.08)`): 정보 창, 지도 마커, 지도 카드(센터·차량 정보), 지도 도구, 시각 표시. 지도 밖에서는 화면 위에 겹쳐 뜨는 것만: 주 고르기 창, 작게 연 오른쪽 페이지, 기록지 미리보기 종이, 심박 그래프 위 좌우 넘기기 버튼(그래프 선과 겹쳐서).
- **가장자리** (`-12px 0 12px -8px rgb(30 30 29 / 0.12)`): 송영 표 줄 위에 겹쳐 열리는 시각 고치기 바의 왼쪽 끝 하나. 아래 칸 글을 덮었다는 표시.

### Named Rules
**The Map-Only Shadow Rule.** 목록 줄, 버튼, 칸에는 그림자를 넣지 않는다. 고른 줄을 그림자로 띄우지 않는다(줄 사이 그림자가 겹쳐 보였다). 그림자는 「위에 떠 있다」는 뜻 하나다(지도 위, 또는 위 Shadow Vocabulary에 적은 겹쳐 뜨는 것).

## Shapes

부드럽지만 동글지 않은 모서리. 그래프 칸·범례 점은 4px(mark), 버튼·고르기는 8px(control), 줄은 12px(row), 흰 판·칸은 12px(box), 정보 창은 18px(panel), 칩·태그·지도 마커는 캡슐. 코드에서는 rounded-mark / control / row / box / panel 이름만 쓴다(12/10). 테두리는 쓰지 않는다. 마커에 꼬리(핀 모양)를 달지 않는다.

## Components

### Buttons
- **주 버튼** (먹 바탕, 흰 글자, 8px, 높이 36px): 「상황 바꾸기」처럼 그 칸의 한 가지 일. 올리면 plate-2.
- **확인 버튼** (햇살 주황 바탕, 먹 글자): 두 단계 바꾸기의 마지막 「『X』로 바꾸기」. 고르기 전에는 움푹한 회색 + ink-3 글자로 눌리지 않는다.
- **조용한 버튼** (흰 면, ink-2 글자, 높이 32~40px): 필터(「담당자 전체 ⌄」), 「상세 보기」, 「심박 기록 보기 ›」(심박 칸 안에서는 흰 면 + 먹 글자).

### Chips
- **있는 곳 거르기**: 캡슐, 높이 32px, 글자 13px + 개수(ink-3). 고르면 먹 바탕 흰 글자. 넘치면 가로로 넘기고, 가려진 쪽에만 흰 동그라미 「‹ ›」 버튼과 끝 흐림.

### Tags
- 캡슐, 12px 600, 좌우 6px. 이름 옆이나 상태 이름 옆에 붙는다.
- 기본(움푹한 회색 · ink-2): 「가족에게 연락 중」 「착용」 「안심구역」 「위치 모름」.
- 주의(흰 면 · 빨강): 「확인 필요」 「주의」. 미착용(옅은 파랑 · 파랑): 「미착용」.
- 고른 줄 위에서는 plate-2 바탕 · on-plate 글자.
- 상태변화기록 값(12/7, 색은 12/10 문서 정정): 정상 값은 기본, 나쁨 쪽 값은 옅은 햇살 바탕 · 짙은 햇살 글자(bad). 검은 판 위에서는 plate-2 · brand-on-dark(pickedBad). 주의 빨강은 쓰지 않는다.

### Table (12/7, 센터 기록에서 처음)
- 코드: `<table className={TABLE}>`, 칸은 `TD`(48px 줄 + 아래 옅은 선). 출결 · 센터 기록 · 송영이 같은 것을 쓴다.
- 예외(12/9): 송영 표는 승차 · 하차 묶음(예정 | 체크) 앞에 line 1px 세로선 하나. 묶음을 가르는 데만.
여러 분의 같은 항목을 위아래로 견줄 때는 따로 떨어진 줄(Elder Row) 대신 표를 쓴다.
- 흰 판 하나(12px 모서리) 안에 머리글과 줄. 머리글 13px 500 ink-3, 아래 line 1px. 줄 높이 48px, 줄 사이 line 70% 옅은 선 하나. 그림자 없음.
- 칸 너비는 고정(table-fixed). 짧은 값 칸은 같은 폭으로 맞추고, 긴 글 칸 하나(특이사항)가 남은 폭을 채운다.
- 확인이 필요한 줄(안 쓴 기록)은 옅은 주의 바탕으로 맨 위. 쓰고 있는 줄은 검은 판.
- 줄 끝 칸은 머리글 「관리」(다른 칸처럼 왼쪽 정렬), 버튼 하나(주황 「작성」 또는 움푹한 회색 「수정」).
- 같은 말을 줄마다 되풀이하는 태그(「작성함」 같은)는 넣지 않는다. 다른 줄만 표시한다.

### Side Page (오른쪽 페이지, 12/7)
- 오른쪽에서 열리는 페이지(처리 기록 · 심박 기록 · 기록 작성 · 상태변화기록 상세)는 **모두 같은 너비 440**. 화면이 좁으면 지도 정보 창 자리(376)를 남기고 줄어든다.
- 머리 오른쪽에 「크게 보기」: 왼쪽 메뉴만 남기고 화면을 가득 채운다(그림자 대신 왼쪽 선). 다시 「작게 보기」.
- 내용은 **440을 휴대폰 화면처럼** 설계한다(세로로 쌓기, 한 건 여러 줄, 거르기는 한 줄 가득). 크게 볼 때만 넓은 배치(두 칸, 표). 넓은 배치가 따로 없는 페이지는 가운데 760 한 줄.
- 겹쳐 열리면(상세 위 기록 작성) 같은 자리에 쌓이고, Esc는 맨 위 것만 닫는다.
- 송영(12/10): 표 + 오른쪽 페이지 화면(차량 · 기사 · 노선 추가)은 페이지가 탭 줄까지 위에서 아래로 덮는다(`top="top-0"`). 제목은 이름만(「1호차」 「김정호 기사」, 「수정」 없음), 등록은 「차량 등록」.
- **맨 아래 한 줄**: 왼쪽 「삭제」, 오른쪽 저장(`SAVE`, 글자 너비만큼, 48px). 선 · 닫기 버튼 없음. 저장이 막혔으면 회색 바탕에 이유를 글자로(「차량 번호를 넣어 주세요」).
- **삭제**: 흰 바탕 · 빨강(caution) 글자, 48px. 한 번 누르면 빨강 바탕 「한 번 더 누르면 삭제돼요」 + 「그만두기」, 다시 눌러야 삭제. 막혔으면 흰 바탕 · 회색 글자로 두고 누르면 이유를 토스트로. 말은 「지우기」가 아니라 「삭제」.
- 입력 칸 `FIELD`, 고르기 칸 `RADIO`(고른 칸 먹 판, 막힌 칸 흐린 글자)는 `ui.tsx`에서 같이 쓴다.

### Blocked Actions & Toast (12/10, 송영에서 정함)
- 못 하는 동작은 **늘 떠 있는 안내 줄을 두지 않는다**. 버튼 · 고르기 칸을 흐리게(aria-disabled) 두고, 누르면 이유를 토스트로(「1호차는 노선에 있어 삭제할 수 없어요」). 예외는 저장 버튼 하나: 막힌 이유를 버튼 글자로.
- 토스트는 `Toast` 하나: 아래 가운데 먹 캡슐, 14px, 2.5초 뒤 0.2초 동안 흐려지며 사라진다(사라지는 동안에도 글은 남는다). 오른쪽 페이지 위에서도 보여야 하면 `fixed`. 새 페이지를 열거나 검색하면 앞 토스트는 바로 지운다.
- 결과도 토스트로만 알린다(「4호차를 삭제했어요」). 화면에 「~하면 ~돼요」 설명 글은 넣지 않는다.

### Lists of Things (12/10, 차량 · 기사)
- 표 한 판 + 줄을 누르면 오른쪽 페이지. 도구 줄은 검색(`NameSearch`) · 정렬(`SortSelect`) · 오른쪽 끝 주황 「○○ 등록」(+ 아이콘 없음).
- 상태 칸은 태그가 아니라 평문(「운행 가능」 「정비 중」 「근무」 「퇴사」). 쓸 수 없는 것(정비 중 · 퇴사)은 줄 전체를 ink-3로 흐리게.
- 여러 개 붙는 값(노선)은 값마다 기본 태그 하나(「등원 1호차」 「귀가 1호차」). 없으면 ink-3 「없음」.
- 용어: 탭 이름만 「기사님」, 나머지 화면 글은 「기사」.

### Tabs (12/7, 센터 기록)
- 코드: `Tabs`(탭 줄) 안에 `TabButton`. 출결 · 센터 기록 · 송영이 같은 것을 쓴다.
- 한 화면 안 하위 탭은 **밑줄 탭**: 화면 폭 전체에 옅은 선(line-strong) 하나, 고른 탭만 굵게(16px bold) + 아래 2px ink 줄. 알약 · 검은 판 탭은 쓰지 않는다(검은 판은 「고른 줄」 뜻).
- 개수는 탭 이름 옆 작은 둥근 배지. 「미작성」처럼 놓친 일만 빨강 바탕(caution-tint), 나머지는 회색.

### Print Sheet (12/7, 월별 기록지)
- 종이 서식은 앱 규칙을 따르지 않는다. 종이 서식 그대로 흑백 테두리 표 · 회색 머리 칸 · mm 단위 A4. 화면 미리보기는 같은 한 장을 줄여 회색 판 위에 둔다(그림자는 종이라서 허용). 종이 위에서 적을 수 있는 칸(기타사항)은 화면에서만 옅은 주황 바탕 + 주황 점선으로 보이고, 인쇄에는 글만 나온다.

### Elder Row (signature)
어르신 한 줄. 연락이 필요한 분도 그 밖의 분도 같은 틀.
```
13:57부터 15분째 주의          ← 심박 주의일 때만, 12px 빨강
한말분 83세 [확인 필요]          118 BPM
센터 · 5시간 20분째
```
- 흰 면, 12px 모서리, 줄 사이 8px. 「확인 필요」는 옅은 주의 바탕. 고르면 검은 판.
- BPM: 평소 14px 600, 주의 20px 700 빨강, 못 받으면 「— BPM」.
- 위치를 모르면(휴대폰 꺼짐) 둘째 줄을 「위치 없음 · 마지막 11:40」으로. 심박은 워치에서 오므로 BPM은 그대로 보인다.

### Why Box (연락이 필요한 이유, 12/7: 자리 R1 · 꼴 R3)
정보 창 이름 바로 아래, 「지금 상황」 상자 맨 위에 둔다. 「무슨 일 → 지금 상황 → 심박」 순으로 읽힌다.
- 꼴은 시안 R3(12/7): 작은 제목 「연락이 필요한 이유」(12px ink-3, 「지금 상황」과 같은 꼴) 아래 선 아이콘 16px(REASON: 심박 주의 · 미착용(빗금 워치) · 위치 확인 안 됨(빗금 핀)) + 이름 15px 700, 그 아래 「13:20부터 52분째」 12px ink-3(가운뎃점 없이). 큰 동그라미 아이콘은 쓰지 않는다. 이름·이어진 시간은 목록 맨 윗줄과 같다.
- 색: 심박 주의 빨강, 미착용 off 파랑, 위치 확인 안 됨 먹(아이콘 ink-3).
- 이유가 둘이면(드묾, 예: 심박 주의 + 위치 확인 안 됨) 확인할 일마다 상자를 하나씩 쌓고 심박 주의를 위에 둔다. 상황·처리 기록은 확인할 일마다 따로다.

### Heart Box (signature, 12/6 개정)
정보 창 심박 칸(확인할 일 상자 바로 아래, 없으면 맨 위). 모든 상태가 같은 틀: 「상태 아이콘(46px 동그라미) · 큰 숫자 32px(Figure) BPM … 오른쪽 시:분:초」. 바탕은 늘 움푹한 회색이고 테두리는 쓰지 않는다.
- 아이콘은 HeartBadge(기존 앱 아이콘 세트, 12/7 시안 X2). 심박 주의 사건 중엔 늘 빨간 동그라미: 지금 심박이 평소 범위를 넘으면 빨간 느낌표 + 물결, 아니면 빨간 하트가 박자대로 두근. 정상 어르신만 보라 하트. 워치 벗어 두심은 회색 동그라미에 워치(빗금). 심박은 워치에서만 오므로 심박을 못 받는 상태는 벗어 두심 하나다(12/7, 「연결 끊김」 심박 상태 없음). 동그라미는 halo-normal / halo-caution / halo-off.
- 심박 주의 사건 중일 때만 아래 흰 「심박 기록 보기 ›」 버튼. 「심박 주의」라는 이유는 위 확인할 일 상자가 말하므로 심박 칸에 표를 달지 않는다(12/7). 물결(wave-caution)은 느낌표일 때만. 사건 중에 보라로 돌아가지 않는다(버그처럼 보임).
- 숫자 색도 지금 심박을 따른다: 평소 범위를 넘으면 빨강, 아니면 먹.
- 오른쪽 시각은 시:분:초만(「받음」 「부터」 같은 말 없이). 벗어 두심은 숫자 「—」, 오른쪽에 벗은 날짜와 시각을 두 줄로(위 「2026-11-18」 12px ink-3, 아래 「11:58:00」 13px ink-2. 오늘이면 시각만). 「워치 벗어 두심」 글은 쓰지 않는다(12/7).

### Heart Record Top (심박 기록 맨 위, 12/4)
- 왼쪽: HeartBadge 76px(정보 창 심박 칸과 같은 아이콘 · 같은 규칙, 12/7) + 지금 BPM 44px 700. 지금 심박이 평소 범위를 넘으면 느낌표 + 물결 · 숫자 빨강, 아니면 빨간 하트 두근 · 숫자 먹.
- 오른쪽: 「최초 심박 주의 정보」(12px ink-3) 아래 두 줄. 선 아이콘 16px(같은 굵기·회색) + 값 15px 보통 굵기 ink-2: 심박 아이콘 「106 BPM」, 시계 아이콘 「13:20:00」. 굵게·빨갛게 하지 않는다.
- 사이에 구분선을 넣지 않는다. 간격(20px)으로만 나눈다.
- 아래 범위 막대: 40~130 BPM 자에 평소 범위 띠, 이번 사건 최저~최고 구간(늘 주의 빨강 15%), 지금은 얇은 빨간 세로 눈금(12/7: 위 아이콘과 같이 붉은 계열). 지금이 평소 범위 안이면 「지금」 글자를 막대 위로 올린다.
- 주의 심박 이력 타일(12/7 시안 E5): 움푹한 회색 큰 타일 한 장. 왼쪽 HeartBadge 44px(still: 물결 · 두근거림 없음, 고른 타일은 dark), 오른쪽에 숫자 20px 700 먹 · BPM · 오른쪽 끝 시각 한 줄, 아래 면 핀 + 장소 · 주소 12px(길면 두 줄까지). 빨강은 배지만 맡고 숫자를 빨갛게 하지 않는다. 안쪽 칸을 나란히 놓지 않는다.

### Map Markers
- 모두 꼬리 없는 캡슐 36px, 흰 면, 떠 있음 그림자. 「주황 아이콘 동그라미 + 글」(15px 700). 고른 상태에서도 아이콘 동그라미는 주황.
- 어르신: 있는 곳 아이콘(집 · 안심구역 · 외출) + 이름. 「확인 필요」면 오른쪽 위 빨간 점.
- 센터·송영 차량: 건물·버스 아이콘 + 인원 숫자. 안에 심박 주의가 있으면 빨간 「♥N」.
- 고르면 검은 판. 한 번에 하나만 고른 상태가 된다. 센터·차량을 고르면 위에 카드가 열린다(이름 · 인원, 주의인 분 줄, 「어르신 보기 N명 ⌄」).

### Navigation
- 메뉴 항목 높이 40px, 8px 모서리. 지금 메뉴는 흰 면 + 600 + 주황 아이콘, 나머지는 ink-2 + ink-3 아이콘.
- 개수: 확인할 일은 옅은 주의 바탕 빨강 숫자, 그 밖은 ink-3 숫자. 접으면 아이콘 오른쪽 위 작은 배지.
- 맨 위 「● 위듀 센터」, 맨 아래 계정 정보와 「메뉴 접기」.

### Notice Banner
지도 위 40px 띠. 옅은 햇살 바탕, 짙은 햇살 13px 500 글자, 주황 안내 아이콘. 아이콘과 글이 한 줄로 함께 넘어간다. 순번 표시 없음.

## Do's and Don'ts

### Do:
- **Do** 같은 뜻에는 같은 색을 쓴다: 고른 것은 목록·지도·카드 어디서나 검은 판(plate).
- **Do** 상태가 달라도 같은 틀을 유지하고, 바탕색과 태그만 바꾼다.
- **Do** 회색 바탕(canvas) 위에 흰 조각(surface)을 놓고, 조각 사이를 8px 이상 띄운다.
- **Do** 숫자는 tabular-nums, 시각은 「14:11」.
- **Do** 현장 말을 쓴다: 어르신, 송영, 안심구역, 미착용, 「주의」 「평소와 다른 심박」.

### Don't:
- **Don't** 고른 것에 주황 테두리를 두르지 않는다. 포커스 테두리도 먹색이다.
- **Don't** 테두리로 칸을 나누지 않는다. 바탕색 차이로 나눈다(예외: 메뉴 | 목록 | 지도 세로선, 표의 줄 사이 옅은 선, 송영 표 승차 · 하차 묶음 세로선).
- **Don't** 목록 줄이나 버튼에 그림자를 넣지 않는다.
- **Don't** 빗금 무늬를 쓰지 않는다.
- **Don't** 상단에 KPI 카드를 깔지 않는다. 보라·파랑 그라데이션 금지.
- **Don't** 「위험」 「위급」, 정상일 때 「평소와 같아요」를 쓰지 않는다.
- **Don't** 한 줄 안에 시각과 지난 시간을 따로 나란히 두지 않는다(「14:03부터 · 6분째」).
