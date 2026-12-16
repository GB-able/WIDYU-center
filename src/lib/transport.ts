// 오늘 송영 더미 (structure.md 6-1 · 15절, 기능정의서 4-5). 기준 11월 19일(목) 14:12, 등원 2호차 운행 중.
import { elders, toMin, type Elder } from "@/lib/dummy";
import type { Att } from "@/lib/attendance";
import type { LL, Person } from "@/lib/elders";
import { BASE } from "@/components/map/kakao-map";

/** 12/9: 등원 · 귀가 대신 용도로. 등원 = 집 → 센터, 귀가 = 센터 → 집 */
export type When = "등원" | "귀가";
export type Route = { id: string; when: When; car: number; depart: string; driver: string; phone: string; plate: string; seats: number };
/** 승차지(등원) · 하차지(귀가). 12/9: 따로 정하지 않으면 같은 곳 */
export type Spot = { place: string; addr: string; at?: LL };

export const ROUTES: Route[] = [
  { id: "m1", when: "등원", car: 1, depart: "08:10", driver: "김정호", phone: "010-3381-5520", plate: "12가 4471", seats: 12 },
  { id: "m2", when: "등원", car: 2, depart: "13:35", driver: "장현수", phone: "010-4417-2290", plate: "34나 7812", seats: 8 },
  { id: "m3", when: "등원", car: 3, depart: "08:05", driver: "오세진", phone: "010-9902-1634", plate: "56다 2093", seats: 12 },
  { id: "e1", when: "귀가", car: 1, depart: "17:30", driver: "김정호", phone: "010-3381-5520", plate: "12가 4471", seats: 12 },
  { id: "e2", when: "귀가", car: 2, depart: "17:40", driver: "장현수", phone: "010-4417-2290", plate: "34나 7812", seats: 8 },
  { id: "e3", when: "귀가", car: 3, depart: "19:40", driver: "오세진", phone: "010-9902-1634", plate: "56다 2093", seats: 12 },
];
export const routeName = (r: Route) => `${r.when} ${r.car}호차`;

/** 기사님 (structure.md 6-4). 위듀 센터에 로그인하지 않는다. 퇴사한 분은 노선에 고를 수 없다 */
export type Driver = { name: string; phone: string; license: "1종 보통" | "1종 대형" | "2종 보통"; state: "근무" | "휴무" | "퇴사"; memo: string };
export const DRIVERS: Driver[] = [
  { name: "김정호", phone: "010-3381-5520", license: "1종 대형", state: "근무", memo: "" },
  { name: "장현수", phone: "010-4417-2290", license: "1종 보통", state: "근무", memo: "휠체어 리프트 교육 받음" },
  { name: "오세진", phone: "010-9902-1634", license: "1종 보통", state: "근무", memo: "" },
  { name: "박태섭", phone: "010-2275-8841", license: "1종 대형", state: "휴무", memo: "12월 말까지 휴무" },
  { name: "이만복", phone: "010-6630-1907", license: "2종 보통", state: "퇴사", memo: "" },
];

/** 차량 (structure.md 6-3). seats = 인승(기사님 자리 포함), 노선 정원은 Route.seats */
export type Vehicle = { car: number; plate: string; model: string; seats: number; lift: boolean; state: "운행 가능" | "정비 중" };
export const VEHICLES: Vehicle[] = [
  { car: 1, plate: "12가 4471", model: "스타리아", seats: 13, lift: false, state: "운행 가능" },
  { car: 2, plate: "34나 7812", model: "쏠라티", seats: 9, lift: true, state: "운행 가능" },
  { car: 3, plate: "56다 2093", model: "스타리아", seats: 13, lift: false, state: "운행 가능" },
  { car: 4, plate: "78라 1156", model: "스타렉스", seats: 12, lift: false, state: "정비 중" },
];

/** 등원 노선의 정류장 순서 = 배열 순서. [이름, 승차지, 도로명 주소(가람시 햇살구 생략), 예정 시각] */
const MORNING: Record<string, [string, string, string, string][]> = {
  m1: [
    ["한말분", "집 앞", "햇살로 88", "08:15"],
    ["조순자", "집 앞", "가람북로 12", "08:21"],
    ["신명례", "새봄경로당 앞", "새봄길 41", "08:27"],
    ["김영순", "집 앞", "새봄길 17", "08:32"],
    ["박정자", "새봄경로당 앞", "새봄길 41", "08:27"],
    ["백남환", "집 앞", "새봄길 9", "08:38"],
    ["고옥희", "딸네 집", "솔내길 63", "08:43"],
    ["장복순", "집 앞", "햇살로 140", "08:48"],
  ],
  // 12/9 시연 장면: 늦은 등원 노선이 지금 센터로 오는 중
  m2: [
    ["강복례", "집 앞", "솔내길 52", "13:40"],
    ["오복남", "집 앞", "솔내길 18", "13:46"],
    ["문옥자", "집 앞", "가람북로 8", "13:52"],
    ["정길수", "딸네 집", "가람북로 17", "14:02"],
    // 12/9 시연: 아직 안 타신 분 (다음 정류장)
    ["정막례", "집 앞", "가람북로 27", "14:14"],
  ],
  m3: [
    ["최말순", "집 앞", "솔내길 77", "08:10"],
    ["김순덕", "집 앞", "햇살로 152", "08:16"],
    ["유판례", "아들네 집", "가람북로 51", "08:22"],
    ["권태수", "집 앞", "가람북로 33", "08:27"],
    ["송귀님", "집 앞", "솔내길 9", "08:33"],
    ["홍기식", "집 앞", "가람남로 6", "08:38"],
    ["이춘자", "새봄경로당 앞", "새봄길 41", "08:43"],
    ["서만석", "집 앞", "가람남로 21", "08:49"],
  ],
};

const byName = (n: string) => elders.find((x) => x.name === n)!;
export type Stop = { elder: Elder; spot: Spot; plan: number };

/** 노선 그림 지도 (가짜 동네). 주소의 길 이름 · 번지로 자리를 정한다 */
export const STREETS: Record<string, { a: [number, number]; b: [number, number]; max: number; label: [number, number, number] }> = {
  가람북로: { a: [30, 150], b: [530, 40], max: 100, label: [220, 96, -12.4] },
  햇살로: { a: [30, 330], b: [530, 330], max: 170, label: [80, 320, 0] },
  가람남로: { a: [200, 410], b: [530, 410], max: 30, label: [470, 400, 0] },
  새봄길: { a: [400, 60], b: [400, 400], max: 50, label: [412, 236, 90] },
  솔내길: { a: [60, 150], b: [60, 410], max: 85, label: [74, 236, 90] },
};
export const CENTER_PT = { x: 300, y: 230 };
export const ptOf = (addr: string) => {
  const m = addr.match(/(가람북로|햇살로|가람남로|새봄길|솔내길) (\d+)/);
  if (!m) return { x: 250, y: 200 };
  const s = STREETS[m[1]];
  const t = Math.min(Number(m[2]) / s.max, 1);
  return { x: s.a[0] + (s.b[0] - s.a[0]) * t, y: s.a[1] + (s.b[1] - s.a[1]) * t };
};

/** 시작 노선은 센터를 가운데 두고 한 방향으로 돈다(선이 엇갈리지 않게). 가장 크게 빈 방향에서 시작한다 */
export const around = (list: Stop[]) => {
  const ang = (s: Stop) => {
    const p = ptOf(s.spot.addr);
    return Math.atan2(p.y - CENTER_PT.y, p.x - CENTER_PT.x);
  };
  const xs = [...list].sort((a, b) => ang(a) - ang(b));
  if (xs.length < 3) return xs;
  let at = 0;
  let gap = -1;
  xs.forEach((s, i) => {
    const g = (ang(xs[(i + 1) % xs.length]) - ang(s) + 2 * Math.PI) % (2 * Math.PI);
    if (g > gap) {
      gap = g;
      at = (i + 1) % xs.length;
    }
  });
  return [...xs.slice(at), ...xs.slice(0, at)];
};

const morning: Record<string, Stop[]> = Object.fromEntries(
  Object.entries(MORNING).map(([id, list]) => {
    const stops = list.map(([n, place, addr, t]) => ({ elder: byName(n), spot: { place, addr: `가람시 햇살구 ${addr}` }, plan: toMin(t) }));
    // 등원 2호차는 시연 장면(12/9)이라 순서 · 시각을 그대로 둔다. 나머지는 도는 순서로, 같은 자리면 같은 시각 · 아니면 6분 뒤
    if (id === "m2") return [id, stops];
    const first = stops[0].plan;
    const out = around(stops);
    out.forEach((s, i) => (s.plan = i === 0 ? first : out[i - 1].plan + (s.spot.addr === out[i - 1].spot.addr ? 0 : 6)));
    return [id, out];
  }),
);
/** 가짜 주소 → 위경도: 노선 그림 자리를 센터 기준으로 옮긴다(그림 1칸 ≈ 4m) */
export const llOf = (addr: string): LL => {
  const p = ptOf(addr);
  return {
    lat: BASE.lat - ((p.y - CENTER_PT.y) * 4) / 111320,
    lng: BASE.lng + ((p.x - CENTER_PT.x) * 4) / (111320 * Math.cos((BASE.lat * Math.PI) / 180)),
  };
};

/** 등원 노선 정류장에서 어르신 명단(seedPeople)의 집 · 송영 주소를 한 번 채운다. 그 뒤로는 명단이 출처(homesOf) */
export const HOMES = new Map(Object.values(morning).flatMap((list) => list.map((s) => [s.elder.id, s.spot] as const)));
/** 어르신 경유지(승차지 · 하차지는 같다): 따로 넣은 송영 주소, 없으면 핀을 찍은 집. 둘 다 없으면 「경유지 없음」 */
export const homesOf = (people: Person[]) =>
  new Map(
    people.flatMap((p) => {
      const s = p.ride ? { place: p.ride.name, addr: p.ride.addr, at: p.ride.at } : p.homeAt ? { place: "집 앞", addr: p.address, at: p.homeAt } : null;
      return s ? [[p.id, s] as const] : [];
    }),
  );
const morningOf = (elderId: string) => ROUTES.find((r) => r.when === "등원" && morning[r.id].some((s) => s.elder.id === elderId));

/** 출결 표의 송영 칸 (등원 노선 호차). 노선이 없으면 가족이 모시고 오는 분 */
export const vanOf = (elderId: string) => {
  const r = morningOf(elderId);
  return r ? `${r.car}호차` : null;
};

/**
 * 귀가 노선: 예정 퇴실이 17:30 이전이면 등원과 같은 호차(2호차는 1호차로 합침), 19:30이면 귀가 3호차, 21:00은 가족이 모심.
 * 예정 시각은 출발 + 정류장마다 7분 (structure.md 6-2와 같은 규칙).
 */
export function stopsOf(r: Route, att: Record<string, Att>): Stop[] {
  if (r.when === "등원") return morning[r.id];
  const eveningCar = (morningCar: number, plan: number) => (plan === toMin("19:30") ? 3 : plan > toMin("17:30") ? null : morningCar === 3 ? 2 : 1);
  const mine = ROUTES.filter((m) => m.when === "등원").flatMap((m) => morning[m.id].filter((s) => eveningCar(m.car, att[s.elder.id].plan) === r.car));
  return around(mine).map((s, i) => ({ elder: s.elder, spot: s.spot, plan: toMin(r.depart) + 7 * (i + 1) }));
}

/** 노선 관리 보드: 용도 → 노선 id → 정류장 순서 */
export type Boards = Record<When, Record<string, Stop[]>>;

/** 노선 관리 보드 시작 값: 노선 id → 정류장 순서, 「none」 = 그 용도에 노선이 없는 분 (가족이 모심) */
export function boardOf(when: When, att: Record<string, Att>): Record<string, Stop[]> {
  const cols: Record<string, Stop[]> = {};
  for (const r of ROUTES.filter((r) => r.when === when)) cols[r.id] = stopsOf(r, att);
  const taken = new Set(Object.values(cols).flatMap((s) => s.map((x) => x.elder.id)));
  cols.none = elders.filter((x) => !taken.has(x.id)).map((elder) => ({ elder, spot: { place: "가족이 모심", addr: elder.address }, plan: 0 }));
  return cols;
}

/** live: routes 테이블 한 줄 (정류장 순서까지) */
export type RouteRow = { id: string; trip: When; car: number; depart: string; driver: string; seats: number; stops: { elder_id: string; place: string; addr: string; plan: string }[] };

/** 노선 · 보드 → 테이블 줄 (「노선 없음」 칸은 저장하지 않는다) */
export const rowsOf = (routes: Route[], boards: Boards): RouteRow[] =>
  routes.map((r) => ({
    id: r.id,
    trip: r.when,
    car: r.car,
    depart: r.depart,
    driver: r.driver,
    seats: r.seats,
    stops: (boards[r.when][r.id] ?? []).map((s) => ({ elder_id: s.elder.id, place: s.spot.place, addr: s.spot.addr, plan: `${String(Math.floor(s.plan / 60)).padStart(2, "0")}:${String(s.plan % 60).padStart(2, "0")}` })),
  }));

/** 테이블 줄 → 노선 · 보드. 어르신은 id만 채운다(그리는 때 viewOf가 명단으로 채운다). 연락처 · 번호판은 기사님 · 차량에서 */
export function planOf(rows: RouteRow[], vehicles: Vehicle[], drivers: Driver[]) {
  const routes: Route[] = rows.map((r) => ({
    id: r.id,
    when: r.trip,
    car: r.car,
    depart: r.depart.slice(0, 5),
    driver: r.driver,
    phone: drivers.find((d) => d.name === r.driver)?.phone ?? "",
    plate: vehicles.find((v) => v.car === r.car)?.plate ?? "",
    seats: r.seats,
  }));
  const boards: Boards = { 등원: {}, 귀가: {} };
  for (const r of rows) boards[r.trip][r.id] = r.stops.map((s) => ({ elder: { id: s.elder_id } as Elder, spot: { place: s.place, addr: s.addr }, plan: toMin(s.plan) }));
  return { routes, boards };
}

/** 그리는 보드: 정류장 어르신을 지금 명단으로 채우고(명단에 없는 분은 뺀다), 「노선 없음」은 어느 노선에도 없는 분 */
export function viewOf(boards: Boards, list: Elder[]): Boards {
  const by = new Map(list.map((x) => [x.id, x]));
  const one = (b: Record<string, Stop[]>) => {
    const cols: Record<string, Stop[]> = {};
    for (const [id, stops] of Object.entries(b)) if (id !== "none") cols[id] = stops.flatMap((s) => (by.has(s.elder.id) ? [{ ...s, elder: by.get(s.elder.id)! }] : []));
    const taken = new Set(Object.values(cols).flatMap((s) => s.map((x) => x.elder.id)));
    cols.none = list.filter((x) => !taken.has(x.id)).map((elder) => ({ elder, spot: { place: "가족이 모심", addr: elder.address }, plan: 0 }));
    return cols;
  };
  return { 등원: one(boards.등원), 귀가: one(boards.귀가) };
}

/** 센터 시각: 등원은 마지막 정류장 + 10분에 도착, 귀가는 출발 시각 */
export const centerAt = (r: Route, stops: Stop[]) => (r.when === "등원" && stops.length ? Math.max(...stops.map((s) => s.plan)) + 10 : toMin(r.depart));

/**
 * 송영 체크 중 출결에 남지 않는 것만 따로 둔다 (분).
 * miss = 등원 정류장에 갔는데 안 타심(12/9). 출결은 예정 그대로 둔다.
 * 센터 하차(등원) = 출결 입실 시각, 센터 승차(귀가) = 출결 퇴실 시각이라 출결에서 체크해도 송영이 같이 채워진다(기능정의서 7절).
 */
export type Ride = { up?: number; down?: number; miss?: boolean };

/** 시연 시작 값: 등원 1·3호차는 정류장 예정 + 1분에 승차. 권태수는 승차 체크를 빠뜨려 입실로 채워졌다. */
export function seedRides(): Record<string, Ride> {
  const r: Record<string, Ride> = {};
  for (const id of ["m1", "m3"]) for (const s of morning[id]) if (s.elder.name !== "권태수") r[s.elder.id] = { up: s.plan + 1 };
  const m2: Record<string, string> = { 강복례: "13:41", 문옥자: "13:53", 정길수: "14:04" };
  for (const [n, t] of Object.entries(m2)) r[byName(n).id] = { up: toMin(t) };
  return r;
}

/** 줄 하나의 상태: 이 줄에서 지금 할 수 있는 일과 보여 줄 말 */
export type Leg = {
  /** 승차 · 하차 칸에 보일 시각. filled = 다른 체크(입실)로 채워짐 */
  up?: { at: number; filled?: boolean; auto?: boolean };
  down?: { at: number; auto?: boolean };
  /** 이 줄이 노선에서 빠진 이유: 결석, 또는 센터 안심구역을 벗어나 먼저 퇴실 */
  out?: "결석" | "먼저 퇴실";
  /** 승차 버튼을 못 누르는 이유 */
  upBlock?: string;
  downBlock?: string;
  /** 지금 차에 계심 */
  riding: boolean;
  /** 등원 정류장에서 안 타심 */
  miss?: boolean;
};

export function legOf(r: Route, x: Elder, a: Att, ride: Ride = {}): Leg {
  if (a.st === "결석") return { out: "결석", riding: false };
  if (r.when === "등원") {
    const inCenter = a.st === "입실" || a.st === "퇴실";
    if (ride.miss && !inCenter) return { miss: true, riding: false, downBlock: "타지 않으셨어요" };
    const up = ride.up != null ? { at: ride.up } : inCenter ? { at: a.inn!, filled: true } : undefined;
    const down = inCenter ? { at: a.inn!, auto: a.autoIn } : undefined;
    return { up, down, riding: a.st === "송영 중", upBlock: inCenter && !up ? "이미 입실하셨어요" : undefined, downBlock: up ? undefined : "승차 체크가 먼저예요" };
  }
  // 귀가: 센터 안심구역을 벗어나 자동 퇴실한 분은 차를 타지 않으셨다
  if (a.st === "퇴실" && a.autoOut) return { out: "먼저 퇴실", riding: false };
  const up = a.st === "퇴실" ? { at: a.out! } : undefined;
  return { up, down: ride.down != null ? { at: ride.down } : undefined, riding: !!up && ride.down == null, upBlock: a.st === "입실" ? undefined : "입실한 분만 탈 수 있어요", downBlock: up ? undefined : "센터 승차가 먼저예요" };
}

export type RouteState = "대기" | "운행 중" | "완료";
/** 노선 상태 (기능정의서 4-5): 승차 체크가 없으면 대기, 차에 계신 분이 있으면 운행 중, 아니면 완료 */
export function routeState(legs: Leg[]): RouteState {
  if (legs.some((l) => l.riding)) return "운행 중";
  return legs.some((l) => l.up) ? "완료" : "대기";
}

/*
 * 노선 정류장 예정 시각은 늘 순서대로 간다 (12/10). 정류장 사이 이동 시간은 그대로 지킨다.
 * ponytail: 새 정류장은 앞 정류장 + 7분. 주소 사이 실제 거리로 이동 시간을 짜는 건 나중(카카오 길찾기).
 */
export const LEG = 7;
const shift = (list: Stop[], from: number, d: number) => list.map((s, k) => (k >= from && d ? { ...s, plan: s.plan + d } : s));

/** 같은 노선 안에서 i번을 pos로: 시각 자리는 그대로 두고 어르신만 옮긴다 */
export const reorder = (list: Stop[], i: number, pos: number) => {
  const rest = list.filter((_, k) => k !== i);
  rest.splice(pos, 0, list[i]);
  return rest.map((s, k) => ({ ...s, plan: list[k].plan }));
};

/** i번을 뺀다: 다음 정류장이 뺀 분 시각을 이어받고 뒤도 그만큼 당겨진다 */
export const takeOut = (list: Stop[], i: number) => {
  const d = list[i + 1] ? list[i].plan - list[i + 1].plan : 0;
  return shift(list.filter((_, k) => k !== i), i, d);
};

/** pos에 넣는다: 그 자리 시각을 받고(끝이면 앞 + 7분, 빈 노선이면 first) 뒤는 7분씩 밀린다 */
export const putIn = (list: Stop[], pos: number, stop: Stop, first: number) => {
  const plan = list[pos]?.plan ?? (list[pos - 1] ? list[pos - 1].plan + LEG : first);
  const out = shift(list, pos, list[pos] ? LEG : 0);
  out.splice(pos, 0, { ...stop, plan });
  return out;
};

/** i번 시각을 바꾸면 뒤 정류장도 같은 만큼 움직인다. 앞 정류장보다 이르면 null */
export const retime = (list: Stop[], i: number, plan: number) => (i > 0 && plan < list[i - 1].plan ? null : shift(list, i, plan - list[i].plan));
