// 확인: node --experimental-strip-types src/lib/item-rules.check.ts
import assert from "node:assert/strict";
import { DAY_MS, judge } from "./item-rules.ts";

const now = Date.parse("2026-12-14T12:00:00Z");
const ago = (ms: number) => new Date(now - ms).toISOString();
const s = (isWearing: boolean, locAgoMs: number | null) => ({
  memberId: 1,
  isWearing,
  heartRate: null,
  location: locAgoMs === null ? null : { latitude: 0, longitude: 0, measuredAtMs: now - locAgoMs, ageSeconds: locAgoMs / 1000, locationName: null },
});

// 미착용: 처음 본 지 24시간이 넘어야 생긴다
assert.equal(judge(s(false, 0), ago(DAY_MS - 1), now).off.since, null);
assert.equal(judge(s(false, 0), ago(DAY_MS), now).off.since, ago(DAY_MS));
assert.equal(judge(s(false, 0), null, now).off.since, null);
// 다시 차시면 끝
assert.deepEqual(judge(s(true, 0), ago(DAY_MS * 2), now).off, { since: null, over: true });
// 위치: 마지막 위치가 24시간 넘으면 생기고, 새 위치가 오면 끝
assert.deepEqual(judge(s(true, DAY_MS + 5), null, now).lost, { since: ago(DAY_MS + 5), over: false });
assert.deepEqual(judge(s(true, 60_000), null, now).lost, { since: null, over: true });
// 위치를 한 번도 못 받은 분은 만들지도 끝내지도 않는다
assert.deepEqual(judge(s(true, null), null, now).lost, { since: null, over: false });
console.log("item-rules ok");
