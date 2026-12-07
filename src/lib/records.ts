// 상태변화기록 더미 (structure.md 7-1 · 8 · 15절). 주 1회(월~금) 서식, 어르신마다 이용 시작 주부터 최대 52주.
import { elders } from "@/lib/dummy";

export const FIELDS = {
  cond: { label: "컨디션", options: ["좋음", "보통", "나쁨"], bad: "나쁨" },
  meal: { label: "식사", options: ["잘 드심", "보통", "적게 드심"], bad: "적게 드심" },
  pain: { label: "통증", options: ["없음", "있음"], bad: "있음" },
  sleep: { label: "수면", options: ["좋음", "보통", "나쁨"], bad: "나쁨" },
} as const;
export type Field = keyof typeof FIELDS;
export const FIELD_KEYS = Object.keys(FIELDS) as Field[];

/** 한 주의 기록. week 0 = 이번 주(11/16 월), 1 = 지난주 … */
export type Rec = {
  week: number;
  date: string; // 「11/18」 쓴 날
  by: string;
  note: string;
  edited?: string; // 「이서윤 · 11/19 14:12」
} & Record<Field, string>;

/** 이번 주 월요일 (기준 11월 19일 목) */
const MONDAY = new Date(2026, 10, 16);
const md = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}`;
export const weekStart = (w: number) => new Date(MONDAY.getTime() - w * 7 * 86_400_000);
export const weekLabel = (w: number) => md(weekStart(w));
const DOW = ["일", "월", "화", "수", "목", "금", "토"];
/** 「11/16(월)~11/20(금)」 */
export const weekRange = (w: number) => {
  const a = weekStart(w);
  const b = new Date(a.getTime() + 4 * 86_400_000);
  return `${md(a)}(${DOW[a.getDay()]})~${md(b)}(${DOW[b.getDay()]})`;
};

export const isBad = (r: Rec) => FIELD_KEYS.some((f) => r[f] === FIELDS[f].bad);

// ponytail: 지난 기록은 이름·주 번호로 정해지는 가짜 값. Supabase 연결 때 상태변화기록 테이블에서 읽는다.
const roll = (a: number, b: number, salt: number) => (((a + 1) * 2654435761) ^ ((b + 1) * 40503) ^ (salt * 2246822519)) >>> 0;
const NOTES = [
  "오후 프로그램에 즐겁게 참여하심",
  "점심을 남기지 않고 다 드심",
  "손주 이야기를 자주 하심",
  "낮잠을 평소보다 길게 주무심",
  "보행 보조기 없이 복도를 걸으심",
  "노래 교실에서 앞에 나와 부르심",
  "가족 면회 뒤 기분이 좋으심",
  "어지럽다고 하셔서 잠시 쉬게 해 드림",
];

/** 이번 주 아직 안 쓴 분 (15절) */
const MISSING = new Set(["한말분", "강복례", "조순자"]);
/** 이번 주 기록 중 눈에 띄는 것 (나머지는 가짜 값) */
const THIS_WEEK: Record<string, Partial<Rec>> = {
  김영순: { date: "11/18", cond: "보통", meal: "잘 드심", pain: "없음", sleep: "나쁨", note: "밤에 두세 번 깨신다고 하심" },
  권태수: { date: "11/18", cond: "보통", meal: "적게 드심", pain: "있음", sleep: "보통", note: "무릎 통증 말씀하심. 가족에게 전함" },
  박정자: { date: "11/17", cond: "좋음", meal: "잘 드심", pain: "없음", sleep: "좋음", note: "노래 교실에 즐겁게 참여하심" },
  정막례: { date: "11/19", cond: "나쁨", meal: "적게 드심", pain: "없음", sleep: "보통", note: "오전 내내 기운 없어 하심. 오후엔 나아지심", edited: "이서윤 · 11/19 13:40" },
};

function seedRecords(): Record<string, Rec[]> {
  const out: Record<string, Rec[]> = {};
  elders.forEach((x, k) => {
    const weeks = 18 + ((k * 7) % 35); // 이용 시작부터 지난 주 수 (최대 52)
    const list: Rec[] = [];
    for (let w = 0; w < weeks; w++) {
      if (w === 0 && MISSING.has(x.name)) continue;
      const r = (salt: number) => roll(k, w, salt) % 100;
      if (w > 0 && r(1) < 4) continue; // 가끔 안 쓴 주
      const pick = (f: Field, salt: number) => {
        const o = FIELDS[f].options;
        const v = r(salt);
        return v < 7 ? o[o.length - 1] : v < 40 && o.length > 2 ? o[1] : o[0];
      };
      const d = weekStart(w);
      d.setDate(d.getDate() + 1 + (r(2) % 3));
      list.push({
        week: w,
        date: md(d),
        by: x.manager,
        cond: pick("cond", 3),
        meal: pick("meal", 4),
        pain: pick("pain", 5),
        sleep: pick("sleep", 6),
        note: r(7) < 35 ? NOTES[r(8) % NOTES.length] : "",
        ...(w === 0 ? THIS_WEEK[x.name] : {}),
      });
    }
    out[x.id] = list;
  });
  return out;
}
export const seedRecordsByElder = seedRecords();

/** 최근 n주 흐름의 숫자: 나쁨 있는 주 · 안 쓴 주 · 특이사항 */
export function recentSummary(list: Rec[], n: number) {
  const inRange = list.filter((r) => r.week < n);
  return {
    bad: inRange.filter(isBad).length,
    missing: n - inRange.length,
    notes: inRange.filter((r) => r.note).length,
  };
}
