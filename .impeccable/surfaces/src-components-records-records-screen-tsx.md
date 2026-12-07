---
version: 1
slug: "src-components-records-records-screen-tsx"
primary_target: "src/components/records/records-screen.tsx"
related_targets: []
---

# 센터 기록 › 상태변화기록 (#records)

Mode: operate. 센터장·담당자가 주 1회 서식(상태변화기록)을 쓰고, 이번 주 미작성(평가 대비)을 0으로 만든다. 현장에선 주 끝에 미작성 분을 몰아서 쓴다. 담당자는 맡은 분만(표·작성 수 모두, 12/7).

## Direction contract
THESIS: 이번 주 기록을 표 한 장에 펼치고, 미작성 줄만 옅은 빨강으로 맨 위. 대시보드 카드·진행률 막대를 거부한다.
OWN-WORLD: 「조용한 관제실」 그대로. 회색 바탕 위 흰 줄(12px), 미작성 줄 caution-tint, 나쁨 값만 빨강 글자, 나머지 먹. 고른 줄은 검은 판.
STORY: 몇 명이 남았는지 한 줄로 읽고 → 미작성 줄 「작성」 → 오른쪽 페이지에서 네 항목 + 특이사항 → 저장하면 줄이 아래로 내려가고 숫자가 준다.
FIRST VIEWPORT: 탭(상태변화기록 미작성 N | 인수인계) · 제목 + 요약 한 줄 + 「미작성자만 보기」 칩 · 아래 표(어르신·담당·이번 주·컨디션·식사·통증·수면·특이사항·마지막 작성·동작). 작성은 오른쪽 끝 SidePage(420px).
FORM: list position 5 of 6 (표 + 오른쪽 작성 페이지). seed:a2ad696861ca18fb
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
