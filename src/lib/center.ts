// 센터 정보 (structure.md 12-3). 모두 [가짜]. 12/14: 운영 시간 · 쉬는 날 · 기관 정보를 더함(기능정의서 8절).
import { BASE } from "@/components/map/kakao-map";
import type { LL } from "@/lib/elders";

export const SERVICE_SETS = ["주간보호", "주간보호 · 주·야간보호"] as const;
export const RADII = [150, 250, 350] as const;
export type Radius = (typeof RADII)[number];

export type Center = {
  name: string;
  service: (typeof SERVICE_SETS)[number];
  cap: number;
  addr: string;
  at: LL;
  phone: string;
  radius: Radius;
};

export const seedCenter = (): Center => ({
  name: "햇살마루 주·야간보호센터",
  service: "주간보호 · 주·야간보호",
  cap: 30,
  addr: "가람시 햇살구 햇살로 112",
  at: BASE,
  phone: "02-000-1234",
  radius: 250,
});

/** 센터장 이름은 센터장 계정에서 온다(보기만, 8절 13) */
export const HEAD = "이서윤";

export const DAYS = ["월", "화", "수", "목", "금", "토", "일"] as const;
/** 요일별 운영 시간. 쉬면 null */
export type Hours = Record<(typeof DAYS)[number], { from: string; to: string } | null>;
export const seedHours = (): Hours => ({
  월: { from: "08:00", to: "21:00" },
  화: { from: "08:00", to: "21:00" },
  수: { from: "08:00", to: "21:00" },
  목: { from: "08:00", to: "21:00" },
  금: { from: "08:00", to: "21:00" },
  토: { from: "08:00", to: "17:00" },
  일: null,
});

/** 쉬는 날: 하루면 to 없음 */
export type Off = { id: string; from: string; to?: string; name: string };
export const seedOffs = (): Off[] => [
  { id: "o1", from: "2026-12-25", name: "성탄절" },
  { id: "o2", from: "2027-01-01", name: "신정" },
  { id: "o3", from: "2027-02-06", to: "2027-02-08", name: "설 연휴" },
  { id: "o4", from: "2027-03-01", name: "삼일절" },
];

/** 고칠 수 없는 기관 정보 (위듀에 문의) */
export const ORG = [
  ["장기요양기관 기호", "31150000123"],
  ["사업자등록번호", "123-45-67890"],
  ["지정일", "2019년 3월 4일"],
] as const;

const WD = ["일", "월", "화", "수", "목", "금", "토"];
/** 「2026-12-25」 → 「12월 25일 (금)」 */
export const dayLabel = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${m}월 ${d}일 (${WD[new Date(y, m - 1, d).getDay()]})`;
};
/** 「12월 25일 (금)」 또는 「2월 6일 (토) – 2월 8일 (월)」 */
export const offLabel = (o: Off) => (o.to && o.to !== o.from ? `${dayLabel(o.from)} – ${dayLabel(o.to)}` : dayLabel(o.from));
