// 어르신 명단 더미 (structure.md 10절, 기능정의서 3절 「어르신 센터 정보」). 지도 더미(dummy.ts)의 28명에 센터에서 넣는 정보를 붙인다.
import { elders, type Elder } from "@/lib/dummy";

export const GRADES = ["1등급", "2등급", "3등급", "4등급", "5등급", "인지지원"] as const;
export type Grade = (typeof GRADES)[number];
export const WEEK = ["월", "화", "수", "목", "금"] as const;
export const TODAY_DAY = "목"; // 기준일 11월 19일(목)
export const TOMORROW = "2026-11-20";
export const SERVICES = ["주간보호", "주·야간보호"] as const;

/** 명단 상태 (12/12 사용자 결정: 이용 중 · 이용 종료 탭 대신 상태 태그 하나). 기능정의서 5절의 「시작 전」 포함 */
export const STATES = ["센터 정보 없음", "이용 중", "시작 전", "이용 종료"] as const;
export type State = (typeof STATES)[number];

export const END_REASONS = ["다른 기관으로 옮기심", "시설 입소", "건강이 나빠지심", "이사", "돌아가심", "기타"] as const;

/** 명단 한 줄. 센터 정보 없음이면 등급 · 서비스 · 요일 · 담당자 · 시작일이 아직 없다 */
export type Person = {
  id: string;
  name: string;
  age: number;
  state: State;
  grade?: Grade;
  service?: Elder["service"];
  days: string[]; // 월~금 중 오는 날
  manager?: string; // 이용 종료면 마지막 담당자
  tags: string[];
  family: Elder["family"];
  address: string;
  startedOn?: string; // 이용 시작일 「2026-11-17」
  end?: { on: string; reason: (typeof END_REASONS)[number]; memo?: string; by: string };
};

// ponytail: 등급 · 요일 · 태그 · 시작일은 순서대로 돌려 붙인 더미. Supabase 연결 때 어르신 센터 정보 테이블에서 읽는다.
const G: Grade[] = ["3등급", "4등급", "인지지원", "2등급", "5등급", "4등급", "3등급"];
const D = [["월", "화", "수", "목", "금"], ["월", "화", "수", "목", "금"], ["월", "수", "금"], ["월", "화", "수", "목", "금"], ["화", "목"], ["월", "화", "수", "목", "금"], ["월", "화", "수", "목"]];
const T = [["고혈압", "저염식"], [], ["당뇨"], ["보행 보조"], [], ["치매 초기"], ["청각 약함"], [], ["고혈압"], ["틀니"], []];
const HOME = ["가람시 햇살구 솔내길 52", "가람시 햇살구 새봄길 41", "가람시 햇살구 가람북로 27", "가람시 햇살구 햇살로 88", "가람시 햇살구 솔내길 18"];
const START = ["2023-03-06", "2024-09-02", "2025-01-13", "2022-11-01", "2025-06-16", "2024-04-22", "2023-08-07", "2025-10-20", "2021-05-03"];

export const seedPeople = (): Person[] => [
  {
    id: "p01",
    name: "김하늘",
    age: 80,
    state: "센터 정보 없음",
    days: [],
    tags: [],
    address: "가람시 햇살구 솔내길 61",
    family: { name: "김민재", relation: "아들", phone: "010-3381-0472" },
  },
  ...elders.map((x, i): Person => ({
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
    address: x.place === "home" || x.place === "out" ? x.address.replace(" 부근", "") : HOME[i % HOME.length],
    startedOn: x.name === "안병철" ? "2026-11-17" : START[i % START.length],
  })),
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
    end: { on: "2026-11-07", reason: "시설 입소", memo: "햇살요양원 입소. 짐은 아드님이 챙겨 가심", by: "이서윤" },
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
    end: { on: "2026-10-24", reason: "이사", memo: "따님 댁(대전) 근처로 옮기심", by: "이서윤" },
  },
];

/** 「매일」 또는 「월 수 금」 */
export const daysText = (days: string[]) => (days.length === 5 ? "매일" : WEEK.filter((d) => days.includes(d)).join(" "));
/** 이번 주(11/16~) 안에 시작했으면 새로 등록 */
export const isNew = (p: Person) => p.state === "이용 중" && !!p.startedOn && p.startedOn >= "2026-11-16";
