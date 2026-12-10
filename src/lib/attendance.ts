// 오늘 출결 더미 (structure.md 5-1 · 15절, 기능정의서 4-4). 기준 11월 19일(목) 14:12
import { NOW, elders, toMin, type Elder, type Note } from "@/lib/dummy";
import { vanOf } from "@/lib/transport";

export { toMin };

export type AttState = "예정" | "송영 중" | "입실" | "퇴실" | "결석";
/**
 * 시각은 0시부터 지난 분. 12/7: 센터 안심구역에 들어오시면 저절로 입실(autoIn), 벗어나시면 저절로 퇴실(autoOut).
 * 직접 체크하거나 시각을 고치면 자동 표시가 빠진다.
 */
export type Att = { st: AttState; autoIn?: boolean; autoOut?: boolean; inn?: number; out?: number; plan: number; van: string | null; why?: string; memo?: string };

/** 결석 사유 (12/7 월간 출결 목록으로 통일, 8절 26) */
export const ABSENT_WHY = ["병원", "가족 행사", "몸이 안 좋으심", "기타"] as const;

export const NOW_MIN = toMin(NOW);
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
export const usedMin = (a: Att) => (a.inn == null ? 0 : (a.out ?? NOW_MIN) - a.inn);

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
  const inn = NOW_MIN - (STAY[x.name] ?? stayMin(x.placeNote));
  // 박정자: 13:48 새봄경로당으로 나가셔서 안심구역을 벗어남 → 자동 퇴실
  if (x.place === "out") return { st: "퇴실", autoOut: true, inn, out: NOW_MIN - stayMin(x.placeNote), plan, van };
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
export const AUTO_IN = "센터 안심구역에 들어오셔서 자동 입실했어요";
export const AUTO_OUT = "센터 안심구역을 벗어나셔서 자동 퇴실했어요";
export type Month = { y: number; m: number }; // m: 0~11
export const THIS_MONTH: Month = { y: 2026, m: 10 };
export const TODAY_DAY = 19;
export const dayKey = (mo: Month, d: number) => `${mo.y}-${mo.m + 1}-${d}`;
export const daysIn = (mo: Month) => new Date(mo.y, mo.m + 1, 0).getDate();
export const dow = (mo: Month, d: number) => new Date(mo.y, mo.m, d).getDay();

/** 이용 요일 (0=일). 넷 중 한 분은 월 · 수 · 목만 오신다 */
export const visitDays = (i: number) => (i % 4 === 0 ? [1, 3, 4] : [1, 2, 3, 4, 5]);
export const visitDaysLabel = (i: number) => visitDays(i).map((d) => "일월화수목금토"[d]).join("·");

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
