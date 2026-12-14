// 어르신 명단 더미 (structure.md 10절, 기능정의서 3절 「어르신 센터 정보」). 지도 더미(dummy.ts)의 28명에 센터에서 넣는 정보를 붙인다.
import { elders, type Elder } from "@/lib/dummy";
import { HOMES, llOf } from "@/lib/transport";
import { LIVE } from "@/lib/supabase";

// 오늘 · 내일: demo는 기준일 11월 19일(목), live는 실제 날짜.
// ponytail: live 값은 화면을 연 때 한 번 정한다. 자정을 넘겨 띄워 두면 새로고침 전까지 어제 날짜다.
const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const now = new Date();

export const GRADES = [
  "1등급",
  "2등급",
  "3등급",
  "4등급",
  "5등급",
  "인지지원",
] as const;
export type Grade = (typeof GRADES)[number];
export const WEEK = ["월", "화", "수", "목", "금"] as const;
export const TODAY_DAY = LIVE ? "일월화수목금토"[now.getDay()] : "목"; // 기준일 11월 19일(목)
export const TOMORROW = LIVE ? isoOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)) : "2026-11-20";
export const SERVICES = ["주간보호", "주·야간보호"] as const;

/** 명단 상태 (12/12 사용자 결정: 탭 대신 상태 태그 하나, 「센터 정보 없음」은 명단에 두지 않고 어르신 등록에서). 기능정의서 5절의 「시작 전」 포함 */
export const STATES = ["이용 중", "시작 전", "이용 종료"] as const;
export type State = (typeof STATES)[number];

export const END_REASONS = [
  "다른 기관으로 옮기심",
  "시설 입소",
  "건강이 나빠지심",
  "이사",
  "돌아가심",
  "기타",
] as const;

export type LL = { lat: number; lng: number };
/** 이름 · 도로명 주소 · 핀 자리 (위듀 · 케어 안심구역 등록과 같은 흐름) */
export type Place = { name: string; addr: string; at: LL };

/** 명단 한 줄. 위듀 목록에서 고른 분(아직 등록 전)은 등급 · 서비스 · 요일 · 담당자 · 시작일이 없다 */
export type Person = {
  id: string;
  /** live: 이어 둔 위듀 어르신 id (기능정의서 3-2). demo 더미는 없다 */
  widyuId?: number;
  name: string;
  age: number;
  state: State;
  grade?: Grade;
  service?: Elder["service"];
  days: string[]; // 월~금 중 오는 날
  /** 이용 시간 (12/15): 오시는 시각 ~ 가시는 시각, 이용 요일 모두 같게. 출결의 입실 예정 · 예정 퇴실 */
  time?: { from: string; to: string };
  manager?: string; // 이용 종료면 마지막 담당자
  tags: string[];
  family: Elder["family"];
  address: string;
  /** 12/12: 등록할 때 주소 검색 + 핀으로 정한 집(이름 · 핀)과 따로 정한 송영 주소. 송영 노선에 계신 더미 분은 정류장에서 채운다(homesOf) */
  homeName?: string;
  homeAt?: LL;
  ride?: Place;
  startedOn?: string; // 이용 시작일 「2026-11-17」
  end?: {
    on: string;
    reason: (typeof END_REASONS)[number];
    memo?: string;
    by: string;
  };
  // 12/12 사용자 결정으로 더함 (기능정의서에 없던 것, 모두 [가짜])
  sex: "남" | "여";
  birth: string; // 「1943-05-14」
  cert?: { no: string; until: string }; // 장기요양인정번호 · 인정 유효기간
  copay?: Copay;
  health: {
    ills: string[];
    meds: string[];
    meal: Meal;
    walk: Walk;
    hospital: string;
  };
  guardians: Elder["family"][]; // 가족 대표 말고 다른 보호자 (앞의 분이 급할 때 연락처)
};

export const COPAYS = [
  "일반 15%",
  "감경 9%",
  "감경 6%",
  "기초수급 0%",
] as const;
export type Copay = (typeof COPAYS)[number];
export const MEALS = ["일반식", "다진식", "죽", "유동식"] as const;
export type Meal = (typeof MEALS)[number];
export const WALKS = ["혼자 걸으심", "지팡이", "보행기", "휠체어"] as const;
export type Walk = (typeof WALKS)[number];

const MEN = new Set([
  "권태수",
  "윤재길",
  "정길수",
  "이상호",
  "백남환",
  "홍기식",
  "박영길",
  "서만석",
  "안병철",
  "김덕배",
]);
const ILLS = [
  ["고혈압"],
  ["당뇨", "고혈압"],
  ["경도 치매"],
  ["관절염"],
  [],
  ["뇌경색 후유증"],
  ["고혈압", "고지혈증"],
  ["파킨슨병"],
];
const MEDS = [
  ["아모디핀"],
  ["메트포르민", "아모디핀"],
  ["아리셉트"],
  ["세레브렉스"],
  [],
  ["아스피린", "플라빅스"],
  ["리피토"],
  ["마도파"],
];
const HOSP = [
  "가람중앙병원 내과",
  "햇살내과의원",
  "가람대학교병원 신경과",
  "새봄정형외과",
  "가람중앙병원 신경과",
];
const OTHER = [
  ["이정훈", "아들"],
  ["박수진", "딸"],
  ["최영호", "사위"],
  ["정다은", "손녀"],
  ["한미숙", "딸"],
] as const;
/** 인정 유효기간이 이만큼 안에 끝나면 표에 남은 날을 보인다(갱신 신청은 보통 90일 전부터) */
export const CERT_SOON_DAYS = 90;
export const TODAY_ISO = LIVE ? isoOf(now) : "2026-11-19";
export const daysLeft = (iso: string) =>
  Math.round((Date.parse(iso) - Date.parse(TODAY_ISO)) / 86_400_000);
const extra = (name: string, age: number, i: number, phone: string) => ({
  sex: MEN.has(name) ? ("남" as const) : ("여" as const),
  birth: `${2026 - age}-${String((i % 9) + 1).padStart(2, "0")}-${String(10 + (i % 18)).padStart(2, "0")}`,
  cert: {
    no: `L${String(1700000000 + i * 7919313).slice(0, 10)}`,
    until:
      SOON[name] ??
      `${2027 + (i % 2)}-${String((i % 12) + 1).padStart(2, "0")}-${String(1 + (i % 27)).padStart(2, "0")}`,
  },
  copay: COPAYS[[0, 0, 1, 0, 2, 0, 3][i % 7]],
  health: {
    ills: ILLS[i % ILLS.length],
    meds: MEDS[i % MEDS.length],
    meal: MEALS[[0, 0, 0, 1, 0, 2][i % 6]],
    walk: WALKS[[0, 1, 0, 2, 0, 3, 1][i % 7]],
    hospital: HOSP[i % HOSP.length],
  },
  guardians:
    i % 3 === 2
      ? []
      : [
          {
            name: OTHER[i % OTHER.length][0],
            relation: OTHER[i % OTHER.length][1],
            phone: `010-${phone.slice(-4)}-${String(3000 + i * 377).slice(-4)}`,
          },
        ],
});
/** 시연: 인정 유효기간이 곧 끝나는 분 */
const SOON: Record<string, string> = {
  고옥희: "2026-12-31",
  최말순: "2026-12-08",
  황금자: "2027-02-10",
};

// ponytail: 등급 · 요일 · 태그 · 시작일은 순서대로 돌려 붙인 더미. Supabase 연결 때 어르신 센터 정보 테이블에서 읽는다.
const G: Grade[] = [
  "3등급",
  "4등급",
  "인지지원",
  "2등급",
  "5등급",
  "4등급",
  "3등급",
];
const D = [
  ["월", "화", "수", "목", "금"],
  ["월", "화", "수", "목", "금"],
  ["월", "수", "금"],
  ["월", "화", "수", "목", "금"],
  ["화", "목"],
  ["월", "화", "수", "목", "금"],
  ["월", "화", "수", "목"],
];
const T = [
  ["고혈압", "저염식"],
  [],
  ["당뇨"],
  ["보행 보조"],
  [],
  ["치매 초기"],
  ["청각 약함"],
  [],
  ["고혈압"],
  ["틀니"],
  [],
];
/** 센터에서 쓰는 특이사항 태그 */
export const TAGS = [...new Set(T.flat())];
const HOME = [
  "가람시 햇살구 솔내길 52",
  "가람시 햇살구 새봄길 41",
  "가람시 햇살구 가람북로 27",
  "가람시 햇살구 햇살로 88",
  "가람시 햇살구 솔내길 18",
];
const START = [
  "2023-03-06",
  "2024-09-02",
  "2025-01-13",
  "2022-11-01",
  "2025-06-16",
  "2024-04-22",
  "2023-08-07",
  "2025-10-20",
  "2021-05-03",
];

export const seedPeople = (): Person[] => [
  ...elders.map((x, i): Person => {
    // 등원 노선 정류장이 「집 앞」이면 그곳이 집, 아니면(딸네 집 · 경로당) 따로 넣은 송영 주소
    const spot = HOMES.get(x.id);
    const atHome = spot?.place === "집 앞";
    return {
      id: x.id,
      name: x.name,
      age: x.age,
      state: "이용 중",
      grade: G[i % G.length],
      service: x.service,
      days: D[i % D.length],
      manager: x.manager,
      tags: T[i % T.length],
      family: x.family,
      address: atHome
        ? spot.addr
        : x.place === "home" || x.place === "out"
          ? x.address.replace(" 부근", "")
          : HOME[i % HOME.length],
      homeAt: atHome ? llOf(spot.addr) : undefined,
      ride: spot && !atHome ? { name: spot.place, addr: spot.addr, at: llOf(spot.addr) } : undefined,
      startedOn: x.name === "안병철" ? "2026-11-17" : START[i % START.length],
      ...extra(x.name, x.age, i, x.family.phone),
    };
  }),
  {
    id: "x01",
    name: "노순례",
    age: 86,
    state: "이용 종료",
    grade: "2등급",
    service: "주간보호",
    days: ["월", "화", "수", "목", "금"],
    manager: "최유나",
    tags: ["보행 보조"],
    address: "가람시 햇살구 새봄길 22",
    family: { name: "노현철", relation: "아들", phone: "010-7724-1180" },
    startedOn: "2022-04-11",
    end: {
      on: "2026-11-07",
      reason: "시설 입소",
      memo: "햇살요양원 입소. 짐은 아드님이 챙겨 가심",
      by: "이서윤",
    },
    ...extra("노순례", 86, 40, "010-7724-1180"),
  },
  {
    id: "x02",
    name: "김덕배",
    age: 88,
    state: "이용 종료",
    grade: "3등급",
    service: "주·야간보호",
    days: ["월", "수", "금"],
    manager: "한도현",
    tags: ["당뇨"],
    address: "가람시 햇살구 햇살로 140",
    family: { name: "김은정", relation: "딸", phone: "010-2290-6631" },
    startedOn: "2024-02-05",
    end: {
      on: "2026-10-24",
      reason: "이사",
      memo: "따님 댁(대전) 근처로 옮기심",
      by: "이서윤",
    },
    ...extra("김덕배", 88, 41, "010-2290-6631"),
  },
];

/** 「매일」 또는 「월 수 금」 */
export const daysText = (days: string[]) =>
  days.length === 5 ? "매일" : WEEK.filter((d) => days.includes(d)).join(" ");
