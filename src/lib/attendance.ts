// 오늘 출결 더미 (structure.md 5-1 · 15절, 기능정의서 4-4). 기준 11월 19일(목) 14:12
import { NOW, elders, toMin, type Elder, type Note } from "@/lib/dummy";
import { vanOf, type Ride } from "@/lib/transport";
import { LIVE } from "@/lib/supabase";

export { toMin };

export type AttState = "예정" | "송영 중" | "입실" | "퇴실" | "결석";
/**
 * 시각은 0시부터 지난 분. 12/7: 센터 안심구역에 들어오시면 저절로 입실(autoIn), 벗어나시면 저절로 퇴실(autoOut).
 * 직접 체크하거나 시각을 고치면 자동 표시가 빠진다.
 */
export type Att = { st: AttState; autoIn?: boolean; autoOut?: boolean; inn?: number; out?: number; plan: number; /** live: 입실 예정(센터 문 여는 시각) */ from?: number; van: string | null; why?: string; memo?: string };

/** 결석 사유 (12/7 월간 출결 목록으로 통일, 8절 26) */
export const ABSENT_WHY = ["병원", "가족 행사", "몸이 안 좋으심", "기타"] as const;

/** 지금(0시부터 지난 분). demo는 기준 시각 14:12, live는 실제 시계 */
export const nowMin = () => (LIVE ? new Date().getHours() * 60 + new Date().getMinutes() : toMin(NOW));
export const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export const dur = (m: number) => (m < 60 ? `${m}분` : m % 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m / 60}시간`);

/** 주야간보호 급여 구간 (시간 상한). 마지막은 13시간 초과 */
const EDGES = [3, 6, 8, 10, 13];
export function band(min: number) {
  const i = EDGES.findIndex((e) => min < e * 60);
  if (i === 0) return "3시간 미만";
  if (i === -1) return "13시간 초과";
  return `${EDGES[i - 1]}~${EDGES[i]}시간`;
}
/** 경계까지 30분 안쪽이면 「N분 더 계시면 ○○」 */
export function edgeHint(min: number) {
  const e = EDGES.find((e) => min < e * 60);
  const left = e ? e * 60 - min : 0;
  return e && left <= 30 ? `${left}분 더 계시면 ${band(e * 60)}` : null;
}

/** 이용 시간: 입실~퇴실, 퇴실 전이면 지금까지 */
export const usedMin = (a: Att) => (a.inn == null ? 0 : (a.out ?? nowMin()) - a.inn);

// 지도에 「5시간 20분째」로 나오는 머문 시간에서 입실 시각을 되짚는다
const stayMin = (note: string) => {
  const m = note.match(/(?:(\d+)시간)?\s*(?:(\d+)분)?째/);
  return m ? Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0) : 300;
};
const ABSENT: Record<string, string> = { 오복남: "병원" };
const STAY: Record<string, number> = { 박정자: 318, 윤재길: 326 }; // 센터 밖에 계신 두 분은 지도에 머문 시간이 없다

function seed(x: Elder, i: number): Att {
  const plan = x.service === "주간보호" ? toMin("17:30") : i % 2 ? toMin("19:30") : toMin("21:00");
  const van = vanOf(x.id);
  if (x.place === "van") return { st: "송영 중", plan, van: "2호차" };
  if (ABSENT[x.name]) return { st: "결석", plan, van, why: ABSENT[x.name] };
  // 정막례: 등원 2호차 다음 정류장에서 기다리시는 중 (12/9)
  if (x.place === "home") return { st: "예정", plan, van };
  const inn = toMin(NOW) - (STAY[x.name] ?? stayMin(x.placeNote));
  // 박정자: 13:48 새봄경로당으로 나가셔서 안심구역을 벗어남 → 자동 퇴실
  if (x.place === "out") return { st: "퇴실", autoOut: true, inn, out: toMin(NOW) - stayMin(x.placeNote), plan, van };
  return { st: "입실", autoIn: x.name === "이상호" || undefined, inn, plan: x.name === "송귀님" ? toMin("17:10") : plan, van };
}
export const seedAttendance = (): Record<string, Att> => Object.fromEntries(elders.map((x, i) => [x.id, seed(x, i)]));

/** 손이 필요한 줄이 먼저: 송영 중 → 예정 → 결석 → 입실 → 퇴실 */
export const ORDER: AttState[] = ["송영 중", "예정", "결석", "입실", "퇴실"];

/* ---------- 월간 출결 (structure.md 5-3) ---------- */

/** 칸 표기용 짧은 구간: 3-6 · 6-8 · 8-10 · 10-13 · 13+ (3시간 미만은 3-) */
export const bandShort = (min: number) => band(min).replace("시간", "").replace("~", "-").replace(" 미만", "-").replace(" 초과", "+");

/**
 * 하루 출결. inn이 있으면 출석, why가 있으면 결석(plan이 있으면 앞날 결석 예정 · 등록한 사람), 둘 다 없으면 기록 없음.
 * log = 출결 히스토리 (자동 입실 · 퇴실, 누가 처리 · 고침, 메모), 오래된 것부터
 */
export type DayRec = { inn?: number; out?: number; why?: string; plan?: string; log: Note[] };
/** 사람이 고친 적이 있는지 (월간 표의 주황 점) */
export const lastFix = (r?: DayRec) => r?.log.findLast((n) => n.by && n.text.endsWith("고쳤어요"));
import { AUTO_IN, AUTO_OUT } from "@/lib/att-rules";
export { AUTO_IN, AUTO_OUT };
export type Month = { y: number; m: number }; // m: 0~11
// ponytail: live는 화면을 연 때 한 번 정한다(elders.ts TODAY_ISO와 같이). 자정을 넘겨 띄워 두면 새로고침 전까지 어제다.
const opened = new Date();
export const THIS_MONTH: Month = LIVE ? { y: opened.getFullYear(), m: opened.getMonth() } : { y: 2026, m: 10 };
export const TODAY_DAY = LIVE ? opened.getDate() : 19;
/** 「11월 19일 (목)」 */
export const TODAY_LABEL = `${THIS_MONTH.m + 1}월 ${TODAY_DAY}일 (${"일월화수목금토"[new Date(THIS_MONTH.y, THIS_MONTH.m, TODAY_DAY).getDay()]})`;
/** 출결 히스토리 시각 「11/19 14:12」 */
export const stamp = (d = LIVE ? new Date() : null) => (d ? `${d.getMonth() + 1}/${d.getDate()} ${hm(d.getHours() * 60 + d.getMinutes())}` : `${THIS_MONTH.m + 1}/${TODAY_DAY} ${NOW}`);
export const dayKey = (mo: Month, d: number) => `${mo.y}-${mo.m + 1}-${d}`;
export const daysIn = (mo: Month) => new Date(mo.y, mo.m + 1, 0).getDate();
export const dow = (mo: Month, d: number) => new Date(mo.y, mo.m, d).getDay();

/** 이용 요일 (0=일). 넷 중 한 분은 월 · 수 · 목만 오신다 */
export const visitDays = (i: number) => (i % 4 === 0 ? [1, 3, 4] : [1, 2, 3, 4, 5]);
export const visitDaysLabel = (days: number[]) => days.map((d) => "일월화수목금토"[d]).join("·");

/** 출결 화면에 나오는 어르신 한 분. days: 이용 요일 (0=일) */
export type AttElder = Pick<Elder, "id" | "name" | "age" | "manager" | "service"> & { days: number[]; time?: { from: string; to: string } };
export const attEldersDemo = (): AttElder[] => elders.map((x, i) => ({ id: x.id, name: x.name, age: x.age, manager: x.manager, service: x.service, days: visitDays(i) }));

// ponytail: 날마다 같은 값이 나오게 이름 · 날짜로 섞는다. Supabase 연결 때 출결 테이블로 바꾼다.
const mix = (s: string) => {
  let h = [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0, 2166136261);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507) >>> 0;
  return ((h ^ (h >>> 13)) >>> 0) % 1000;
};

function seedMonth(x: Elder, i: number, mo: Month): Record<string, DayRec> {
  const out: Record<string, DayRec> = {};
  const last = mo.y === THIS_MONTH.y && mo.m === THIS_MONTH.m ? TODAY_DAY - 1 : daysIn(mo);
  for (let d = 1; d <= last; d++) {
    if (!visitDays(i).includes(dow(mo, d))) continue;
    const r = mix(`${x.id}${mo.m}${d}`);
    const md = `${mo.m + 1}/${d}`;
    if (r < 40) {
      const why = ABSENT_WHY[r % 4];
      out[dayKey(mo, d)] = { why, log: [{ at: `${md} 08:${10 + (r % 40)}`, by: x.manager, text: `결석으로 처리했어요 · ${why}` }] };
    } else {
      // 대개 같은 때 오고 가시되 하루하루 조금씩 다르게. 열에 한 번쯤은 일찍 가신다. 일곱에 한 번은 직원이 직접 체크
      const inn = toMin("08:40") + ((r * 7) % 55);
      const early = r % 10 === 0 ? 150 : 0;
      const day = (x.service === "주간보호" ? toMin("16:50") + ((r * 13) % 50) : toMin("19:00") + ((r * 13) % 130)) - early;
      const hand = r % 7 === 0;
      out[dayKey(mo, d)] = {
        inn,
        out: day,
        log: [
          hand ? { at: `${md} ${hm(inn)}`, by: x.manager, text: "입실 체크했어요" } : { at: `${md} ${hm(inn)}`, text: AUTO_IN },
          { at: `${md} ${hm(day)}`, text: AUTO_OUT },
        ],
      };
    }
  }
  return out;
}
export function seedMonths(): Record<string, Record<string, DayRec>> {
  const all = Object.fromEntries(elders.map((x, i) => [x.id, { ...seedMonth(x, i, { y: 2026, m: 9 }), ...seedMonth(x, i, THIS_MONTH) }]));
  // 고친 기록 두 건과 앞날 결석 예정 한 건 (structure.md 5-3 예시)
  const [a, b] = [elders[1].id, elders[3].id];
  all[a][dayKey(THIS_MONTH, 6)] = {
    inn: toMin("09:30"),
    out: toMin("19:10"),
    log: [
      { at: "11/6 09:41", text: AUTO_IN },
      { at: "11/6 19:10", text: AUTO_OUT },
      { at: "11/6 19:20", by: "최유나", text: "입실 시각을 09:30으로 고쳤어요" },
      { at: "11/6 19:21", by: "최유나", text: "아드님 차로 09:30에 오셨는데 워치를 늦게 차셨음" },
    ],
  };
  all[b][dayKey(THIS_MONTH, 13)] = {
    why: "병원",
    log: [
      { at: "11/13 08:20", by: "박지훈", text: "결석으로 처리했어요 · 가족 행사" },
      { at: "11/13 08:21", by: "박지훈", text: "따님이 아침에 전화 주심. 정형외과 진료" },
      { at: "11/13 10:05", by: "이서윤", text: "결석 사유를 「병원」으로 고쳤어요" },
    ],
  };
  all[a][dayKey(THIS_MONTH, 24)] = { why: "병원", plan: "이서윤", log: [{ at: "11/18 16:02", by: "이서윤", text: "결석 예정으로 넣었어요 · 병원" }] };
  return all;
}

/* ---------- live: Supabase attendance 줄 ↔ 화면 ---------- */

export type AttDbRow = {
  id: string;
  elder_id: string;
  day: string; // 2026-12-15
  in_at: string | null; // 09:30:00
  out_at: string | null;
  auto_in: boolean;
  auto_out: boolean;
  no_auto_out: boolean;
  absent: string | null;
  memo: string | null;
  planned_by: string | null;
  /** 송영 체크: 등원 승차 · 귀가 하차 · 등원 미탑승 */
  van_up: string | null;
  van_down: string | null;
  van_miss: boolean;
  attendance_logs: { at: string; by: string | null; text: string }[];
};
const mm = (t: string | null) => (t ? toMin(t) : undefined);
const keyOf = (iso: string) => iso.split("-").map(Number).join("-"); // 2026-12-05 → dayKey 꼴 2026-12-5

/** 월간 출결: 어르신 → 날짜 → 하루 출결 */
export function recsOf(rows: AttDbRow[]): Record<string, Record<string, DayRec>> {
  const out: Record<string, Record<string, DayRec>> = {};
  for (const r of rows) {
    const log = [...r.attendance_logs].sort((a, b) => a.at.localeCompare(b.at)).map((l) => ({ at: stamp(new Date(l.at)), by: l.by ?? undefined, text: l.text }));
    (out[r.elder_id] ??= {})[keyOf(r.day)] = { inn: mm(r.in_at), out: mm(r.out_at), why: r.absent ?? undefined, plan: r.planned_by ?? undefined, log };
  }
  return out;
}

/**
 * 오늘 출결: 오늘이 이용 요일이거나 오늘 줄이 있는 분. 입실 예정 · 예정 퇴실은 어르신 이용 시간, 없으면 open(센터 문 여는 시각) · plan.
 * 등원 승차 체크가 있고 입실 전이면 「송영 중」. 송영 칸(van)은 화면에서 등원 노선으로 채운다.
 */
export function todayOf(list: AttElder[], rows: AttDbRow[], today: string, open: number, plan: (x: AttElder) => number): Record<string, Att> {
  const dow = new Date(`${today}T00:00:00`).getDay();
  const out: Record<string, Att> = {};
  for (const x of list) {
    const r = rows.find((r) => r.elder_id === x.id && r.day === today);
    if (!r && !x.days.includes(dow)) continue;
    const base = { from: x.time ? toMin(x.time.from) : usualIn(x.id, open), plan: x.time ? toMin(x.time.to) : plan(x), van: null, inn: mm(r?.in_at ?? null), out: mm(r?.out_at ?? null), autoIn: r?.auto_in || undefined, autoOut: r?.auto_out || undefined };
    out[x.id] = r?.absent ? { ...base, st: "결석", why: r.absent, memo: r.memo ?? undefined } : { ...base, st: r?.out_at ? "퇴실" : r?.in_at ? "입실" : r?.van_up && !r.van_miss ? "송영 중" : "예정" };
  }
  return out;
}

/** 오늘 송영 체크 (센터 하차 · 센터 승차는 입실 · 퇴실 시각이라 따로 없다) */
export const ridesOf = (rows: AttDbRow[], today: string): Record<string, Ride> =>
  Object.fromEntries(rows.filter((r) => r.day === today).map((r) => [r.elder_id, { up: mm(r.van_up), down: mm(r.van_down), miss: r.van_miss || undefined }]));

/** 송영 체크가 바뀐 것을 DB 칸과 출결 히스토리 한 줄로 */
export function rideChange(prev: Ride, next: Ride) {
  const t = (m?: number) => (m == null ? null : hm(m));
  const text =
    next.miss !== prev.miss
      ? next.miss ? "등원 미탑승으로 표시했어요" : "등원 미탑승을 풀었어요"
      : next.up !== prev.up
        ? next.up == null ? "등원 승차 체크를 풀었어요" : prev.up == null ? "등원 승차 체크했어요" : `등원 승차 시각을 ${t(next.up)}으로 고쳤어요`
        : next.down == null ? "귀가 하차 체크를 풀었어요" : prev.down == null ? "귀가 하차 체크했어요" : `귀가 하차 시각을 ${t(next.down)}으로 고쳤어요`;
  return { fields: { van_up: t(next.up), van_down: t(next.down), van_miss: !!next.miss }, text };
}

/** 이용 시간을 아직 안 넣은 분의 입실 예정: 문 여는 시각부터 1시간 안에서 10분 단위로 어르신마다 고정 */
const usualIn = (id: string, open: number) => open + 10 * (mix(id) % 7);

/** 오늘 출결이 바뀐 것을 DB 칸과 출결 히스토리 한 줄로 */
export function attChange(prev: Att, next: Att) {
  const t = (m?: number) => (m == null ? null : hm(m));
  const fields = { in_at: t(next.inn), out_at: t(next.out), auto_in: !!next.autoIn, auto_out: !!next.autoOut, absent: next.st === "결석" ? next.why! : null, memo: next.st === "결석" ? (next.memo ?? null) : null };
  if (next.st !== "결석" && prev.st !== "결석" && next.inn === prev.inn && next.out === prev.out) return null;
  const text =
    next.st === "결석" && prev.st !== "결석"
      ? `결석으로 처리했어요 · ${next.why}`
      : prev.st === "결석"
        ? "결석을 취소했어요"
        : prev.st === "퇴실" && next.st === "입실"
          ? "퇴실을 취소했어요"
          : next.inn !== prev.inn
            ? next.inn == null
              ? "입실 체크를 풀었어요"
              : prev.inn == null
              ? "입실 체크했어요"
              : `입실 시각을 ${t(next.inn)}으로 고쳤어요`
            : prev.out == null
              ? "퇴실 체크했어요"
              : `퇴실 시각을 ${t(next.out)}으로 고쳤어요`;
  // 퇴실 취소한 날은 자동 퇴실을 다시 하지 않는다 (낮 외출)
  return { fields: prev.st === "퇴실" && next.st === "입실" ? { ...fields, no_auto_out: true } : fields, text };
}

/** 월간 출결에서 고친 하루를 DB 칸으로 (없으면 결석 예정 빼기 · 기록 비우기) */
export const dayFields = (r?: DayRec) => ({ in_at: r?.inn == null ? null : hm(r.inn), out_at: r?.out == null ? null : hm(r.out), absent: r?.why ?? null, planned_by: r?.plan ?? null, auto_in: false, auto_out: false });
