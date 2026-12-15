// 확인: node --experimental-strip-types src/lib/att-rules.check.ts
import assert from "node:assert/strict";
import { autoAtt, seoul } from "./att-rules.ts";

const row = (o: Partial<{ in_at: string; out_at: string; absent: string; no_auto_out: boolean }> = {}) => ({ in_at: null, out_at: null, absent: null, no_auto_out: false, ...o });

// 들어오시면 입실 (이용 요일 · 결석 아님 · 아직 입실 전)
assert.equal(autoAtt(undefined, true, true), "in");
assert.equal(autoAtt(row(), true, true), "in");
assert.equal(autoAtt(undefined, true, false), null); // 이용 요일 아님
assert.equal(autoAtt(row({ absent: "병원" }), true, true), null);
assert.equal(autoAtt(row({ in_at: "09:00" }), true, true), null); // 이미 입실
assert.equal(autoAtt(row({ in_at: "09:00", out_at: "13:00" }), true, true), null); // 퇴실 뒤 돌아오셔도 그대로
// 벗어나시면 퇴실 (입실 중일 때만, 퇴실 취소한 날은 안 함)
assert.equal(autoAtt(row({ in_at: "09:00" }), false, true), "out");
assert.equal(autoAtt(row({ in_at: "09:00", no_auto_out: true }), false, true), null);
assert.equal(autoAtt(row(), false, true), null);
assert.equal(autoAtt(undefined, false, true), null);
// 위치를 모르면 아무것도 안 함
assert.equal(autoAtt(row({ in_at: "09:00" }), null, true), null);

// 서울 시각: UTC 2026-12-14 15:30 = 서울 12-15(화) 00:30
assert.deepEqual(seoul(Date.parse("2026-12-14T15:30:00Z")), { day: "2026-12-15", hm: "00:30", dow: "화" });
console.log("att-rules ok");
