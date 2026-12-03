// 디자인 단계 더미 데이터. 기준 시각 11월 19일(목) 14:12 (docs/structure.md 15절)

export type HeartState = "caution" | "lost" | "off" | "normal";
/** 확인할 일의 지금 상황. 센터 직원이 직접 바꾼다. */
export const STATUSES = ["확인 필요", "본인에게 연락 중", "가족에게 연락 중", "무사하심"] as const;
export const STATUS_MEANS: Record<(typeof STATUSES)[number], string> = {
  "확인 필요": "아직 아무도 연락하지 않았어요",
  "본인에게 연락 중": "어르신께 직접 연락하고 있어요",
  "가족에게 연락 중": "가족에게 연락하고 있어요",
  무사하심: "괜찮으신 걸 확인했어요",
};
export const ME = "이서윤 센터장";
export type Status = (typeof STATUSES)[number];

export type Place = "center" | "van" | "home" | "out" | "last";

export type Elder = {
  id: string;
  name: string;
  age: number;
  manager: string;
  service: "주간보호" | "주·야간보호";
  place: Place;
  placeNote: string; // 있는 곳 옆에 붙는 한마디 (머문 시간, 근처 장소)
  address: string;
  bpm: number | null;
  lastRx: string; // 심박 마지막 수신 HH:MM
  locRx: string; // 위치 마지막 수신 HH:MM
  heart: HeartState;
  heartSince?: string; // 주의 시작 · 벗어 두신 시각
  item?: {
    kind: "heart" | "zone" | "off" | "lost";
    status: Status;
    changed?: { at: string; by: string; ms?: number }; // 마지막으로 상황을 바꾼 시각·사람 (ms: 화면에서 바꾼 실제 시각)
    since: string;
    say: string; // 무슨 일인지 한 문장
    figure?: { value: string; unit: string }; // 크게 보일 숫자
    sub: string; // 얼마나 됐는지 · 누구에게 알림이 갔는지
  };
  phone: string; // 본인 (워치 번호)
  family: { name: string; relation: string; phone: string }; // 가족 대표
  pos?: { x: number; y: number }; // 지도에 따로 그리는 분만 (센터·차량·연결 끊김 제외)
};

export const NOW = "14:12";
export const TODAY = "11월 19일 (목)";
export const CENTER = { name: "햇살마루 센터", x: 410, y: 420, present: 23 };

const e = (x: Omit<Elder, "phone" | "family">): Elder => ({ ...x, phone: "", family: { name: "", relation: "", phone: "" } });

export const elders: Elder[] = [
  e({ id: "e01", name: "한말분", age: 83, manager: "박지훈", service: "주간보호", place: "center", placeNote: "5시간 20분째", address: "가람시 햇살구 햇살로 112", bpm: 118, lastRx: "14:11", locRx: "14:11", heart: "caution", heartSince: "13:57", item: { kind: "heart", status: "확인 필요", since: "13:57", say: "심박이 평소와 달라요", figure: { value: "118", unit: "BPM" }, sub: "13:57부터 · 15분째" } }),
  e({ id: "e02", name: "김영순", age: 79, manager: "최유나", service: "주·야간보호", place: "center", placeNote: "4시간 50분째", address: "가람시 햇살구 햇살로 112", bpm: 112, lastRx: "14:11", locRx: "14:11", heart: "caution", heartSince: "14:03", item: { kind: "heart", status: "가족에게 연락 중", changed: { at: "14:06", by: "최유나" }, since: "14:03", say: "심박이 평소와 달라요", figure: { value: "112", unit: "BPM" }, sub: "14:03부터 · 9분째" } }),
  e({ id: "e03", name: "박정자", age: 81, manager: "한도현", service: "주간보호", place: "out", placeNote: "새봄경로당 근처 · 24분째", address: "가람시 햇살구 새봄길 41 부근", bpm: 84, lastRx: "14:11", locRx: "14:11", heart: "normal", item: { kind: "zone", status: "확인 필요", since: "13:48", say: "안심구역 밖, 새봄경로당 근처에 계세요", figure: { value: "24", unit: "분째" }, sub: "13:48부터 · 24분째" }, pos: { x: 584, y: 256 } }),
  e({ id: "e04", name: "조순자", age: 80, manager: "박지훈", service: "주간보호", place: "center", placeNote: "5시간 2분째", address: "가람시 햇살구 햇살로 112", bpm: 76, lastRx: "14:11", locRx: "14:11", heart: "normal" }),
  e({ id: "e05", name: "권태수", age: 85, manager: "한도현", service: "주·야간보호", place: "center", placeNote: "4시간째", address: "가람시 햇살구 햇살로 112", bpm: null, lastRx: "11:58", locRx: "14:11", heart: "off", heartSince: "11:58", item: { kind: "off", status: "본인에게 연락 중", changed: { at: "12:10", by: "한도현" }, since: "11:58", say: "워치를 2시간 14분째 벗어 두셨어요", sub: "11:58부터 · 2시간 14분째" } }),
  e({ id: "e06", name: "윤재길", age: 80, manager: "최유나", service: "주간보호", place: "last", placeNote: "가람북로 근처", address: "가람시 햇살구 가람북로 90 부근", bpm: null, lastRx: "11:40", locRx: "11:40", heart: "lost", item: { kind: "lost", status: "가족에게 연락 중", changed: { at: "12:45", by: "최유나" }, since: "11:40", say: "워치 연결이 끊겼어요", sub: "마지막 수신 11:40 · 가람북로 근처" } }),

  e({ id: "e07", name: "강복례", age: 82, manager: "박지훈", service: "주간보호", place: "van", placeNote: "센터로 오시는 중", address: "", bpm: 68, lastRx: "14:08", locRx: "14:08", heart: "normal" }),
  e({ id: "e08", name: "문옥자", age: 77, manager: "최유나", service: "주간보호", place: "van", placeNote: "센터로 오시는 중", address: "", bpm: 73, lastRx: "14:09", locRx: "14:09", heart: "normal" }),
  e({ id: "e09", name: "정길수", age: 84, manager: "한도현", service: "주·야간보호", place: "van", placeNote: "센터로 오시는 중", address: "", bpm: 79, lastRx: "14:09", locRx: "14:09", heart: "normal" }),
  e({ id: "e10", name: "오복남", age: 78, manager: "박지훈", service: "주간보호", place: "home", placeNote: "1시간째 · 오늘 결석", address: "가람시 햇살구 솔내길 18", bpm: 74, lastRx: "14:10", locRx: "14:10", heart: "normal", pos: { x: 236, y: 600 } }),
  e({ id: "e11", name: "정막례", age: 88, manager: "한도현", service: "주간보호", place: "home", placeNote: "오늘 결석", address: "가람시 햇살구 가람북로 27", bpm: 71, lastRx: "14:10", locRx: "14:10", heart: "normal", pos: { x: 262, y: 330 } }),
  ...(
    [
      ["이상호", 77, "박지훈", "3시간 10분째", 72, "14:10"],
      ["백남환", 84, "최유나", "4시간 40분째", 81, "14:10"],
      ["송귀님", 76, "한도현", "5시간 15분째", 69, "14:10"],
      ["신명례", 74, "박지훈", "4시간 52분째", 77, "14:10"],
      ["홍기식", 86, "최유나", "4시간 31분째", 83, "14:11"],
      ["고옥희", 82, "한도현", "5시간 8분째", 66, "14:11"],
      ["최말순", 91, "박지훈", "4시간 47분째", 70, "14:11"],
      ["김순덕", 79, "최유나", "5시간 3분째", 75, "14:11"],
      ["이춘자", 83, "한도현", "4시간 58분째", 64, "14:11"],
      ["박영길", 80, "박지훈", "4시간 22분째", 78, "14:11"],
      ["장복순", 87, "최유나", "5시간 11분째", 72, "14:11"],
      ["임정숙", 75, "한도현", "4시간 36분째", 81, "14:11"],
      ["유판례", 89, "박지훈", "5시간 1분째", 67, "14:11"],
      ["서만석", 81, "최유나", "4시간 44분째", 86, "14:11"],
      ["황금자", 84, "한도현", "4시간 29분째", 73, "14:11"],
      ["안병철", 78, "박지훈", "3시간 55분째", 79, "14:11"],
      ["조덕희", 85, "최유나", "5시간 6분째", 70, "14:11"],
    ] as const
  ).map(([name, age, manager, stay, bpm, lastRx], i): Elder =>
    e({
    id: `c${i}`,
    name,
    age,
    manager,
    service: i % 3 === 0 ? "주·야간보호" : "주간보호",
    place: "center",
    placeNote: stay,
    address: "가람시 햇살구 햇살로 112",
    bpm,
    lastRx,
    locRx: lastRx,
    heart: "normal",
  }),
  ),
];

// ponytail: 연락처는 더미. 실제로는 위듀 어르신 정보(본인)와 가족 방장(가족 대표)에서 받는다.
const FAMILY = [["김지영", "딸"], ["이성민", "아들"], ["박현주", "며느리"], ["최동욱", "아들"], ["정미경", "딸"], ["한승우", "손자"]] as const;
elders.forEach((x, i) => {
  const [name, relation] = FAMILY[i % FAMILY.length];
  x.phone = `010-${String(2100 + i * 317).slice(-4)}-${String(4800 + i * 593).slice(-4)}`;
  x.family = { name, relation, phone: `010-${String(5300 + i * 271).slice(-4)}-${String(1900 + i * 433).slice(-4)}` };
});

export const van = {
  name: "2호차",
  line: "탑승 5/8 · 4분 뒤 도착",
  x: 590,
  y: 620,
  // 지나온 길 / 센터까지 남은 길 (도로를 따라)
  travelled: "M760 870 V620 H590",
  ahead: "M590 620 H470 V478",
};

/** 있는 곳 (기능정의서 4-2) */
export const PLACE: Record<Place, string> = { center: "센터", van: "2호차", home: "집", out: "외출", last: "마지막 위치" };

/** 센터에 바로 알림이 오는 일(심박 주의)만 목록 위로 올린다. 안심구역 이탈·오래 벗어 둠 등은 확인할 일 화면에서 다룬다. */
export const needsContact = (x: Elder) => x.item?.kind === "heart";

/** 무사하심이 되고 이만큼 지나면 나머지 어르신으로 내려간다 */
export const DONE_STAYS_MS = 90_000;

/** HH:MM 두 개의 분 차이 */
export const minutesBetween = (from: string, to: string) => {
  const m = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  return m(to) - m(from);
};

export function groupElders(list: Elder[], now: number) {
  const settled = (x: Elder) => x.item?.status === "무사하심" && (!x.item.changed?.ms || now - x.item.changed.ms > DONE_STAYS_MS);
  const urgent = list
    .filter((x) => needsContact(x) && !settled(x))
    .sort((a, b) => STATUSES.indexOf(a.item!.status) - STATUSES.indexOf(b.item!.status));
  const rest = list.filter((x) => (!needsContact(x) || settled(x)) && x.heart !== "lost");
  const offline = list.filter((x) => (!needsContact(x) || settled(x)) && x.heart === "lost");
  return { urgent, rest, offline };
}
