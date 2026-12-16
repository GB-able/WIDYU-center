// 프로그램 시간표 더미 (structure.md 5-2 · 15절: 매주 반복 10개 + 이 날만 1개). 참여 체크는 12/7 빼기로 함
import { NOW } from "@/lib/dummy";
import { TODAY_ISO } from "@/lib/elders";

/** 날짜는 "2026-11-19" */
export type Program = {
  id: string;
  name: string;
  time: string; // "14:30"
  by: string; // 담당
  /** 매주: 요일(1=월) · 시작일 · 끝나는 날(없으면 계속) · 쉬는 날. 이 날만: date */
  weekly?: { dow: number; from: string; until?: string; skip: string[] };
  date?: string;
};

const pad = (n: number) => String(n).padStart(2, "0");
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromIso = (s: string) => new Date(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
export const addDays = (s: string, n: number) => {
  const d = fromIso(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
export { TODAY_ISO }; // demo 2026-11-19, live는 오늘
export const NOW_HM = NOW;
/** 그 주 월요일 (w = 이번 주에서 몇 주 뒤) */
export const monday = (w: number) => addDays(TODAY_ISO, w * 7 - ((fromIso(TODAY_ISO).getDay() + 6) % 7));
export const md = (s: string) => `${Number(s.slice(5, 7))}/${Number(s.slice(8, 10))}`;
export const DOW = "일월화수목금토";
export const dowOf = (s: string) => fromIso(s).getDay();

export const happens = (p: Program, day: string) =>
  p.date ? p.date === day : !!p.weekly && p.weekly.dow === dowOf(day) && day >= p.weekly.from && (!p.weekly.until || day <= p.weekly.until) && !p.weekly.skip.includes(day);

/** 이미 끝났는지 (한 시간짜리로 본다) */
export const isPast = (day: string, time: string) => day < TODAY_ISO || (day === TODAY_ISO && addHour(time) <= NOW_HM);
const addHour = (t: string) => `${pad(Number(t.slice(0, 2)) + 1)}${t.slice(2)}`;

const w = (id: string, dow: number, time: string, name: string, by: string): Program => ({ id, name, time, by, weekly: { dow, from: "2026-10-05", skip: [] } });
export const SEED_PROGRAMS: Program[] = [
  w("p1", 1, "10:00", "아침 체조", "최유나"),
  w("p2", 1, "14:00", "미술 활동", "한도현"),
  w("p3", 2, "10:00", "인지 활동", "박지훈"),
  w("p4", 2, "14:30", "원예", "최유나"),
  w("p5", 3, "10:00", "아침 체조", "최유나"),
  w("p6", 3, "14:00", "영화 감상", "한도현"),
  w("p7", 4, "10:00", "인지 활동", "박지훈"),
  w("p8", 4, "14:30", "노래교실", "박지훈"),
  w("p9", 5, "10:30", "웃음 치료", "한도현"),
  w("p10", 5, "14:00", "공예", "최유나"),
  { id: "p11", name: "김장 나눔 행사", time: "10:00", by: "이서윤", date: "2026-11-25" },
];
