// 오늘 출결 더미 (structure.md 5-1 · 15절, 기능정의서 4-4). 기준 11월 19일(목) 14:12
import { NOW, elders, type Elder } from "@/lib/dummy";

export type AttState = "예정" | "송영 중" | "입실" | "퇴실" | "결석";
/**
 * 시각은 0시부터 지난 분. 12/7: 센터 안심구역에 들어오시면 저절로 입실(autoIn), 벗어나시면 저절로 퇴실(autoOut).
 * 직접 체크하거나 시각을 고치면 자동 표시가 빠진다.
 */
export type Att = { st: AttState; autoIn?: boolean; autoOut?: boolean; inn?: number; out?: number; plan: number; van: string | null; why?: string; memo?: string };

/** 결석 사유 (12/7 월간 출결 목록으로 통일, 8절 26) */
export const ABSENT_WHY = ["병원", "가족 행사", "몸이 안 좋으심", "기타"] as const;

export const toMin = (hm: string) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5));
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
const ABSENT: Record<string, string> = { 오복남: "병원", 정막례: "몸이 안 좋으심" };
const STAY: Record<string, number> = { 박정자: 318, 윤재길: 326 }; // 센터 밖에 계신 두 분은 지도에 머문 시간이 없다

function seed(x: Elder, i: number): Att {
  const plan = x.service === "주간보호" ? toMin("17:30") : i % 2 ? toMin("19:30") : toMin("21:00");
  const van = i % 4 === 0 ? null : `${(i % 3) + 1}호차`;
  if (x.place === "van") return { st: "송영 중", plan, van: "2호차" };
  if (ABSENT[x.name]) return { st: "결석", plan, van, why: ABSENT[x.name] };
  const inn = NOW_MIN - (STAY[x.name] ?? stayMin(x.placeNote));
  // 박정자: 13:48 새봄경로당으로 나가셔서 안심구역을 벗어남 → 자동 퇴실
  if (x.place === "out") return { st: "퇴실", autoOut: true, inn, out: NOW_MIN - stayMin(x.placeNote), plan, van };
  return { st: "입실", autoIn: x.name === "이상호" || undefined, inn, plan: x.name === "송귀님" ? toMin("17:10") : plan, van };
}
export const seedAttendance = (): Record<string, Att> => Object.fromEntries(elders.map((x, i) => [x.id, seed(x, i)]));

/** 손이 필요한 줄이 먼저: 송영 중 → 예정 → 결석 → 입실 → 퇴실 */
export const ORDER: AttState[] = ["송영 중", "예정", "결석", "입실", "퇴실"];
