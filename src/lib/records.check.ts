// 확인: npx tsx src/lib/records.check.ts (demo 기준일 2026-11-19 목)
import assert from "node:assert/strict";
import { recsOfRows, rowOfRec, type Rec } from "@/lib/records";
import { handoversOf } from "@/lib/handover";

// 주 · 쓴 날 ↔ 테이블 날짜: 지난주(11/9 월) 기록을 이번 주 목요일(11/19)에 썼다
const rec: Rec = { week: 1, day: 10, by: "이서윤", cond: "좋음", meal: "보통", pain: "없음", sleep: "좋음", note: "잘 지내셨다." };
const row = rowOfRec("e1", rec);
assert.equal(row.week_of, "2026-11-09");
assert.equal(row.written_on, "2026-11-19");
assert.deepEqual(recsOfRows([row]).e1, [rec]);

// 인수인계: 오늘 · 어제만, 최신이 먼저. 그제 글은 뺀다
const now = new Date(2026, 11, 16, 15, 0);
const at = (d: number, h: number) => new Date(2026, 11, d, h, 5).toISOString();
const list = handoversOf(
  [
    { id: "a", by: "박지훈", at: at(15, 17), elder_id: null, text: "어제", edited_at: null, handover_checks: [] },
    { id: "b", by: "최유나", at: at(16, 9), elder_id: "e1", text: "오늘 아침", edited_at: at(16, 10), handover_checks: [{ by: "이서윤" }] },
    { id: "c", by: "최유나", at: at(16, 13), elder_id: null, text: "오늘 낮", edited_at: null, handover_checks: [] },
    { id: "d", by: "한도현", at: at(14, 9), elder_id: null, text: "그제", edited_at: null, handover_checks: [] },
  ],
  now,
);
assert.deepEqual(list.map((h) => h.id), ["c", "b", "a"]);
assert.equal(list[1].editedAt, "오늘 10:05");
assert.deepEqual(list[1].okBy, ["이서윤"]);
assert.equal(list[2].day, "어제");
console.log("ok");

// 주 고르기 날짜(programs.monday)와 기록의 주(weekStart)가 같은 월요일
import { monday } from "@/lib/programs";
import { weekStart } from "@/lib/records";
assert.equal(monday(0), "2026-11-16");
assert.equal(monday(-2), "2026-11-02");
assert.equal(weekStart(2).getDate(), 2);
console.log("ok 주");
