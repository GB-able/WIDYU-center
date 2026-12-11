// 어르신 명단 더미 (structure.md 10절). 지도 더미(dummy.ts)의 28명에 센터에서 넣는 정보를 붙인다.
import { elders, withDate, type Elder } from "@/lib/dummy";

export const GRADES = ["1등급", "2등급", "3등급", "4등급", "5등급", "인지지원"] as const;
export type Grade = (typeof GRADES)[number];
export const WEEK = ["월", "화", "수", "목", "금"] as const;
export const TAGS = ["고혈압", "당뇨", "저염식", "치매 초기", "보행 보조", "청각 약함", "틀니"] as const;

/** 명단 한 줄. 이용 중인 분 · 다시 이용하실 분이 같은 틀 */
export type Member = {
  id: string;
  name: string;
  age: number;
  grade: Grade;
  service: Elder["service"];
  days: string[]; // 월~금 중 오는 날
  manager: string;
  tags: string[];
  family: Elder["family"];
  address: string;
  watchOffSince?: string; // 미착용이면 벗어 두신 때 (「2026-11-18 11:58」)
  lastRx: string;
  isNew?: boolean; // 이번 주에 새로 등록
  from?: string; // 아직 이용 전: 「내일부터」
};

// ponytail: 등급 · 요일 · 태그는 순서대로 돌려 붙인 더미. Supabase 연결 때 어르신 센터 정보 테이블에서 읽는다.
const G: Grade[] = ["3등급", "4등급", "인지지원", "2등급", "5등급", "4등급", "3등급"];
const D = [["월", "화", "수", "목", "금"], ["월", "화", "수", "목", "금"], ["월", "수", "금"], ["월", "화", "수", "목", "금"], ["화", "목"], ["월", "화", "수", "목", "금"], ["월", "화", "수", "목"]];
const T = [["고혈압", "저염식"], [], ["당뇨"], ["보행 보조"], [], ["치매 초기"], ["청각 약함"], [], ["고혈압"], ["틀니"], []];
const HOME = ["가람시 햇살구 솔내길 52", "가람시 햇살구 새봄길 41", "가람시 햇살구 가람북로 27", "가람시 햇살구 햇살로 88", "가람시 햇살구 솔내길 18"];

export const seedMembers = (): Member[] =>
  elders.map((x, i) => ({
    id: x.id,
    name: x.name,
    age: x.age,
    grade: G[i % G.length],
    service: x.service,
    days: D[i % D.length],
    manager: x.manager,
    tags: T[i % T.length],
    family: x.family,
    address: x.place === "home" || x.place === "out" ? x.address.replace(" 부근", "") : HOME[i % HOME.length],
    watchOffSince: x.heart === "off" && x.heartSince ? withDate(x.heartSince) : undefined,
    lastRx: x.lastRx,
    isNew: x.name === "안병철",
  }));

/** 「매일」 또는 「월 수 금」 */
export const daysText = (days: string[]) => (days.length === 5 ? "매일" : WEEK.filter((d) => days.includes(d)).join(" "));

/** 위듀 목록에는 있지만 센터 정보를 아직 안 넣은 분 (structure.md 15절: 김하늘) */
export type Pending = { id: string; name: string; age: number; address: string; family: Elder["family"] };
export const seedPending = (): Pending[] => [
  { id: "p01", name: "김하늘", age: 80, address: "가람시 햇살구 솔내길 61", family: { name: "김민재", relation: "아들", phone: "010-3381-0472" } },
];

export const END_REASONS = ["다른 기관으로 옮기심", "시설 입소", "건강이 나빠지심", "이사", "돌아가심", "기타"] as const;
export type Ended = {
  id: string;
  name: string;
  age: number;
  service: Elder["service"];
  manager: string; // 마지막 담당자
  grade: Grade;
  days: string[];
  family: Elder["family"];
  endedOn: string;
  reason: (typeof END_REASONS)[number];
  memo?: string;
  by: string;
};
export const seedEnded = (): Ended[] => [
  { id: "x01", name: "노순례", age: 86, service: "주간보호", manager: "최유나", grade: "2등급", days: ["월", "화", "수", "목", "금"], family: { name: "노현철", relation: "아들", phone: "010-7724-1180" }, endedOn: "11월 7일", reason: "시설 입소", memo: "햇살요양원 입소. 짐은 아드님이 챙겨 가심", by: "이서윤" },
  { id: "x02", name: "김덕배", age: 88, service: "주·야간보호", manager: "한도현", grade: "3등급", days: ["월", "수", "금"], family: { name: "김은정", relation: "딸", phone: "010-2290-6631" }, endedOn: "10월 24일", reason: "이사", memo: "따님 댁(대전) 근처로 옮기심", by: "이서윤" },
];
