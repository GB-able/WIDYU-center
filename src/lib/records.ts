// 상태변화기록 더미 (structure.md 7-1 · 8 · 15절). 주 1회(월~금) 서식, 어르신마다 이용 시작 주부터 최대 52주.
import { elders, type Elder } from "@/lib/dummy";
import { TODAY_ISO, type Person } from "@/lib/elders";
import { fromIso, iso } from "@/lib/programs";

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
  day: number; // 쓴 날: 그 주 월요일에서 며칠 뒤(0~4)
  by: string;
  note: string;
  edited?: string; // 「이서윤 · 11/19 14:12」
} & Record<Field, string>;

const DAY = 86_400_000;
/** 그 날이 든 주의 월요일 */
const mondayOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
/** 이번 주 월요일 (demo 기준 11월 19일 목, live는 오늘) */
const MONDAY = mondayOf(fromIso(TODAY_ISO));
const md = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}`;
export const weekStart = (w: number) => new Date(MONDAY.getFullYear(), MONDAY.getMonth(), MONDAY.getDate() - w * 7);
export const weekLabel = (w: number) => md(weekStart(w));
const DOW = ["일", "월", "화", "수", "목", "금", "토"];
/** 「11/16(월)~11/20(금)」 */
export const weekRange = (w: number) => {
  const a = weekStart(w);
  const b = new Date(a.getTime() + 4 * 86_400_000);
  return `${md(a)}(${DOW[a.getDay()]})~${md(b)}(${DOW[b.getDay()]})`;
};
/** 「11/16 ~ 11/20」 */
export const weekSpan = (w: number) => `${weekLabel(w)} ~ ${md(new Date(weekStart(w).getTime() + 4 * 86_400_000))}`;
/** 「11/18(수)」 */
export const dayLabel = (d: Date) => `${md(d)}(${DOW[d.getDay()]})`;
/** 주 넘기기로 갈 수 있는 가장 앞 주 (1년) */
export const OLDEST = 51;

/** 쓴 날 */
export const recDay = (r: Rec) => new Date(weekStart(r.week).getTime() + r.day * 86_400_000);
/** 「11/18(수)」 */
export const recDate = (r: Rec) => dayLabel(recDay(r));

/** 그 주 월요일에서 오늘까지 며칠 (쓴 날 = 오늘) */
export const daysToToday = (week: number) => Math.round((fromIso(TODAY_ISO).getTime() - weekStart(week).getTime()) / DAY);

/**
 * 센터 기록에 나오는 어르신. from = 이용을 시작한 주(이 주보다 앞은 기록이 없는 게 당연하다),
 * care · no = 기록지 머리 칸 장기요양인정번호 · 고유번호
 */
export type RecElder = Pick<Elder, "id" | "name" | "age" | "manager" | "service"> & { from: number; care: string; no: string };

// ponytail: demo 장기요양인정번호는 가짜(L + 10자리). 고유번호는 명단 순서.
/** demo: 더미 어르신 (담당자는 명단에서 맞춘 값이라 부를 때마다 읽는다) */
export const recEldersDemo = (): RecElder[] =>
  elders.map((x, k) => ({ id: x.id, name: x.name, age: x.age, manager: x.manager, service: x.service, from: startWeek[x.id], care: `L23${String(11402835 + k * 7919).padStart(8, "0")}`, no: String(k + 1).padStart(4, "0") }));
/** live: 이용 중인 분. 이용 시작일이 없으면 1년 전부터 */
export const recEldersOf = (people: Person[]): RecElder[] =>
  people
    .filter((p) => p.state === "이용 중")
    .map((p, k) => ({
      id: p.id,
      name: p.name,
      age: p.age,
      manager: p.manager ?? "",
      service: p.service ?? "주간보호",
      from: p.startedOn ? Math.round((MONDAY.getTime() - mondayOf(fromIso(p.startedOn)).getTime()) / (7 * DAY)) : OLDEST,
      care: p.cert?.no ?? "",
      no: String(k + 1).padStart(4, "0"),
    }));

/** live 테이블 줄 (supabase/migrations/20261216000000_records.sql) */
export type RecRow = { elder_id: string; week_of: string; written_on: string; by: string; note: string; edited: string | null } & Record<Field, string>;
export function recsOfRows(rows: RecRow[]) {
  const out: Record<string, Rec[]> = {};
  for (const r of rows) {
    const start = fromIso(r.week_of).getTime();
    const week = Math.round((MONDAY.getTime() - start) / (7 * DAY));
    const day = Math.round((fromIso(r.written_on).getTime() - start) / DAY);
    (out[r.elder_id] ??= []).push({ week, day, by: r.by, cond: r.cond, meal: r.meal, pain: r.pain, sleep: r.sleep, note: r.note, ...(r.edited ? { edited: r.edited } : {}) });
  }
  for (const l of Object.values(out)) l.sort((a, b) => a.week - b.week);
  return out;
}
export const rowOfRec = (elderId: string, r: Rec): RecRow => ({
  elder_id: elderId,
  week_of: iso(weekStart(r.week)),
  written_on: iso(recDay(r)),
  by: r.by,
  cond: r.cond,
  meal: r.meal,
  pain: r.pain,
  sleep: r.sleep,
  note: r.note,
  edited: r.edited ?? null,
});

export const isBad = (r: Rec) => FIELD_KEYS.some((f) => r[f] === FIELDS[f].bad);

// ponytail: 지난 기록은 이름·주 번호로 정해지는 가짜 값. Supabase 연결 때 상태변화기록 테이블에서 읽는다.
const roll = (a: number, b: number, salt: number) => (((a + 1) * 2654435761) ^ ((b + 1) * 40503) ^ (salt * 2246822519)) >>> 0;
/** 특이사항: 본 것 → 도와드린 것, 「~했다」 꼴 (참고: 현장 상태변화기록지 예시). 나쁨 값이 있으면 그 항목 이야기를 쓴다. */
const NOTES: Record<"ok" | Field, string[]> = {
  ok: [
    "오후 노래 교실에 즐겁게 참여하셨고 다른 어르신들과 손뼉을 치며 함께 부르셨다.",
    "점심을 남기지 않고 다 드셨다. 식사 뒤 복도를 두 바퀴 걸으시도록 함께 했다.",
    "콩 고르기 활동에 참여하셔서 소근육을 쓰실 수 있도록 도와드렸다. 끝까지 집중하셨다.",
    "오전 체조에 참여하셨다. 팔 들어 올리기를 힘들어하셔서 의자에 앉아서 할 수 있도록 동작을 바꿔 드렸다.",
    "날짜를 여쭤보니 바로 답하셨다. 달력을 함께 보며 다음 주 김장 행사 날짜를 짚어 드렸다.",
    "가족 면회 뒤 기분이 좋으셨다. 손주 이야기를 자주 하셔서 사진을 함께 보며 이야기를 나눴다.",
    "피부가 건조하다고 하셔서 손등과 팔에 로션을 발라 드렸다. 특별한 변화는 없었다.",
    "특별한 변화 없이 프로그램에 참여하셨다. 물을 자주 드시도록 수시로 권해 드렸다.",
  ],
  cond: [
    "오전에 기운이 없다고 하셔서 혈압을 확인하였고(132/84) 30분 정도 누워 쉬시도록 했다. 오후에는 나아지셔서 프로그램에 참여하셨다.",
    "날씨가 쌀쌀해 감기 기운이 있으셔서 가디건을 입으시도록 하고 따뜻한 물을 수시로 드렸다. 열은 없었다.",
  ],
  meal: [
    "입맛이 없다고 하셔서 반찬을 잘게 썰어 드리고 따뜻한 국물을 먼저 드시도록 했다. 절반 정도 드셨다.",
    "숟가락 쓰기를 힘들어하셔서 손잡이가 굵은 수저로 바꿔 드렸다. 식사를 반쯤 남기셔서 오후 간식을 챙겨 드렸다.",
  ],
  pain: [
    "무릎이 아프다고 하셔서 계단 대신 승강기를 쓰시도록 했다. 가족 대표에게 전하고 병원 진료를 권했다.",
    "허리 통증을 말씀하셔서 오후 체조는 앉아서 하시도록 했다. 온찜질을 해 드렸다.",
  ],
  sleep: [
    "밤에 두세 번 깨신다고 하셔서 낮잠을 줄이고 오후 산책에 함께 하도록 했다. 가족 대표에게 전했다.",
    "점심 뒤 낮잠을 평소보다 길게 주무셨다. 밤잠이 부족하셨다고 하셔서 편히 쉬시도록 했다.",
  ],
};

/** 이번 주 아직 안 쓴 분 (15절) */
const MISSING = new Set(["한말분", "강복례", "조순자"]);
/** 이번 주 기록 중 눈에 띄는 것 (나머지는 가짜 값) */
const THIS_WEEK: Record<string, Partial<Rec>> = {
  김영순: { day: 2, cond: "보통", meal: "잘 드심", pain: "없음", sleep: "나쁨", note: "밤에 두세 번 깨신다고 하셔서 낮잠을 줄이고 오후 산책에 함께 하도록 했다. 가족 대표에게 전했다." },
  권태수: { day: 2, cond: "보통", meal: "적게 드심", pain: "있음", sleep: "보통", note: "무릎이 아프다고 하셔서 계단 대신 승강기를 쓰시도록 했다. 점심을 반쯤 남기셔서 가족 대표에게 함께 전했다." },
  박정자: { day: 1, cond: "좋음", meal: "잘 드심", pain: "없음", sleep: "좋음", note: "노래 교실에 즐겁게 참여하셨고 다른 어르신들과 손뼉을 치며 함께 부르셨다." },
  정막례: { day: 3, cond: "나쁨", meal: "적게 드심", pain: "없음", sleep: "보통", note: "오전 내내 기운이 없어 하셔서 누워 쉬시도록 했다. 오후에는 나아지셨고 간식은 다 드셨다.", edited: "이서윤 · 11/19 13:40" },
};

/** 어르신마다 이용을 시작한 주 (이 주보다 앞은 기록이 없는 게 당연하다) */
export const startWeek: Record<string, number> = Object.fromEntries(elders.map((x, k) => [x.id, 17 + ((k * 7) % 35)]));

function seedRecords(): Record<string, Rec[]> {
  const out: Record<string, Rec[]> = {};
  elders.forEach((x, k) => {
    const weeks = startWeek[x.id] + 1; // 이용 시작부터 이번 주까지 (최대 52)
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
      const vals = { cond: pick("cond", 3), meal: pick("meal", 4), pain: pick("pain", 5), sleep: pick("sleep", 6) };
      const badField = FIELD_KEYS.find((f) => vals[f] === FIELDS[f].bad);
      const pool = NOTES[badField ?? "ok"];
      list.push({
        week: w,
        day: w === 0 ? r(2) % 4 : 1 + (r(2) % 3), // 이번 주는 오늘(목)까지
        by: x.manager,
        ...vals,
        note: pool[r(8) % pool.length], // 특이사항은 늘 쓴다 (변화가 없으면 지낸 모습)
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
  };
}
