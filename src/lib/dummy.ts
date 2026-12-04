// 디자인 단계 더미 데이터. 기준 시각 11월 19일(목) 14:12 (docs/structure.md 15절)

export type HeartState = "caution" | "lost" | "off" | "normal";
/** 확인할 일의 지금 상황. 센터 직원이 직접 바꾼다. */
export const STATUSES = ["확인 필요", "본인에게 연락 중", "가족에게 연락 중", "무사하심"] as const;
export const STATUS_MEANS: Record<string, string> = {
  "확인 필요": "아직 아무도 연락하지 않았어요",
  "본인에게 연락 중": "어르신께 직접 연락하고 있어요",
  "가족에게 연락 중": "가족에게 연락하고 있어요",
  무사하심: "괜찮으신 걸 확인했어요",
  종료: "끝난 일로 정리해요",
};
export const ME = "이서윤 센터장";
export type Status = (typeof STATUSES)[number];

/** 확인할 일 종류 (기능정의서 4-6). eval = 평가 대비(센터 전체) */
export type Kind = "heart" | "zone" | "left" | "lost" | "off" | "late" | "eval";
export const KIND_LABEL: Record<Kind, string> = {
  heart: "심박이 평소와 달라요",
  zone: "안심구역 이탈",
  left: "이용 시간 중 센터를 벗어나심",
  lost: "워치 연결이 끊겼어요",
  off: "워치를 오래 벗어 두심",
  late: "예정 시각에 귀가하지 않음",
  eval: "평가 대비",
};

/** 어르신 안부와 상관없는 일은 끝난 상황을 「무사하심」 대신 「종료」로 쓴다 (기능정의서 8절 41) */
export const statusLabel = (status: Status, kind: Kind) =>
  status === "무사하심" && (kind === "lost" || kind === "off" || kind === "eval") ? "종료" : status;

/** 가족 앱의 확인 여부 (가짜). — 는 가족에게 알림이 가지 않는 일 */
export type FamilyCheck = "아무도 확인 안 함" | "가족 대표 확인" | "확인 안 함" | "—";
/** 시각 · (누가) · 한 줄. 알림이 간 순서와 처리 기록에 같이 쓴다 */
export type Note = { at: string; by?: string; text: string };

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
    kind: Exclude<Kind, "eval">;
    status: Status;
    changed?: { at: string; by: string; ms?: number }; // 마지막으로 상황을 바꾼 시각·사람 (ms: 화면에서 바꾼 실제 시각)
    since: string; // 그 일이 시작된 시각 (벗어 두심 · 연결 끊김은 벗은 · 끊긴 시각)
    day?: string; // 오늘이 아니면 「어제」
    say: string; // 무슨 일인지 한 문장
    sub: string; // 얼마나 됐는지 · 어디서
    family: FamilyCheck;
    alerts: Note[]; // 알림이 간 순서
    log: Note[]; // 처리 기록 (상황 바꿈 · 메모 · 전화), 오래된 것부터
  };
  phone: string; // 본인 (워치 번호)
  family: { name: string; relation: string; phone: string }; // 가족 대표
  pos?: { x: number; y: number }; // 지도에 따로 그리는 분만 (센터·차량·연결 끊김 제외)
};

export const NOW = "14:12";

/** 무사하심으로 끝난 일 3건 (structure.md 15절) */
const DONE: Record<string, Elder["item"]> = {
  송귀님: { kind: "zone", status: "무사하심", changed: { at: "08:40", by: "한도현" }, since: "08:31", say: "집 안심구역 밖, 솔내공원 근처에 계셨어요", sub: "솔내공원 근처", family: "가족 대표 확인", alerts: [{ at: "08:31", text: "집 안심구역을 벗어나셔서 가족 대표가 받고 확인할 일에 올라왔어요" }], log: [{ at: "08:36", by: "한도현", text: "상황을 「본인에게 연락 중」으로 바꿨어요" }, { at: "08:40", by: "한도현", text: "상황을 「무사하심」으로 바꿨어요" }, { at: "08:41", by: "한도현", text: "아침 산책 중이셨음. 2호차가 공원 앞에서 모심" }] },
  신명례: { kind: "left", status: "무사하심", changed: { at: "12:41", by: "박지훈" }, since: "12:30", say: "이용 시간 중 센터 안심구역을 벗어나셨어요", sub: "센터 앞 공원", family: "가족 대표 확인", alerts: [{ at: "12:30", text: "센터 안심구역을 벗어나셔서 가족 대표가 받고 확인할 일에 올라왔어요" }], log: [{ at: "12:41", by: "박지훈", text: "상황을 「무사하심」으로 바꿨어요" }, { at: "12:42", by: "박지훈", text: "점심 뒤 앞 공원 산책. 요양보호사 동행 확인" }] },
  홍기식: { kind: "late", status: "무사하심", changed: { at: "어제 20:24", by: "최유나" }, since: "20:15", day: "어제", say: "저녁 예정 시각(20:00)에 귀가하지 않으셨어요", sub: "2호차 저녁 노선", family: "—", alerts: [{ at: "어제 20:15", text: "예정 시각에서 15분이 지나 확인할 일에 올라왔어요" }], log: [{ at: "어제 20:24", by: "최유나", text: "상황을 「무사하심」으로 바꿨어요" }, { at: "어제 20:25", by: "최유나", text: "차량 정체로 20:22 댁 도착. 따님 확인" }] },
};

// ponytail: 미작성 수는 고정. 센터 기록 화면을 만들 때 상태변화기록에서 센다. 12/4부터 평가 대비는 센터 기록에서 다룬다.
/** 평가 대비 (센터 전체). 이번 주 상태변화기록 미작성이 0이 되면 자동으로 「종료」 */
export const evalTodo = { status: "확인 필요" as Status, missing: ["한말분", "강복례", "조순자"], since: "11월 17일(월)" };
export const TODAY = "11월 19일 (목)";

// ponytail: 지난 기록은 모두 같은 고정 예시 (기능정의서 8절 30). 어디서 올지 정해지면 어르신별로 받는다.
/** 심박 기록 페이지의 지난 「평소와 다른 심박」 두 건 */
export const HEART_PAST = [
  { day: "11월 12일 (목)", at: "10:24", bpm: 109, lasted: "8분" },
  { day: "11월 3일 (화)", at: "15:40", bpm: 114, lasted: "12분" },
];
export const CENTER = { name: "햇살마루 센터", x: 410, y: 420 };

const e = (x: Omit<Elder, "phone" | "family">): Elder => ({ ...x, phone: "", family: { name: "", relation: "", phone: "" } });

export const elders: Elder[] = [
  e({ id: "e01", name: "한말분", age: 83, manager: "박지훈", service: "주간보호", place: "center", placeNote: "5시간 20분째", address: "가람시 햇살구 햇살로 112", bpm: 118, lastRx: "14:11", locRx: "14:11", heart: "caution", heartSince: "13:57", item: { kind: "heart", status: "확인 필요", since: "13:57", say: "심박이 평소와 달라요", sub: "센터 안", family: "아무도 확인 안 함", alerts: [{ at: "13:57", text: "주의가 되어 가족 대표와 담당 박지훈이 받았어요" }, { at: "14:00", text: "3분 동안 둘 다 확인하지 않아 가족 모두 3명과 센터가 받았어요" }], log: [] } }),
  e({ id: "e02", name: "김영순", age: 79, manager: "최유나", service: "주·야간보호", place: "center", placeNote: "4시간 50분째", address: "가람시 햇살구 햇살로 112", bpm: 112, lastRx: "14:11", locRx: "14:11", heart: "caution", heartSince: "14:03", item: { kind: "heart", status: "가족에게 연락 중", changed: { at: "14:06", by: "최유나" }, since: "14:03", say: "심박이 평소와 달라요", sub: "센터 안", family: "가족 대표 확인", alerts: [{ at: "14:03", text: "주의가 되어 가족 대표와 담당 최유나가 받았어요" }, { at: "14:04", text: "가족 대표가 확인해 다음 알림은 보내지 않았어요" }], log: [{ at: "14:06", by: "최유나", text: "상황을 「가족에게 연락 중」으로 바꿨어요" }, { at: "14:08", by: "최유나", text: "아드님과 통화. 20분 안에 센터로 오신다고 함" }] } }),
  e({ id: "e03", name: "박정자", age: 81, manager: "한도현", service: "주간보호", place: "out", placeNote: "새봄경로당 근처 · 24분째", address: "가람시 햇살구 새봄길 41 부근", bpm: 84, lastRx: "14:11", locRx: "14:11", heart: "normal", item: { kind: "zone", status: "확인 필요", since: "13:48", say: "안심구역 밖, 새봄경로당 근처에 계세요", sub: "13:48부터 24분째", family: "확인 안 함", alerts: [{ at: "13:48", text: "집 안심구역을 벗어나셔서 가족 대표가 받고 확인할 일에 올라왔어요" }], log: [] }, pos: { x: 584, y: 256 } }),
  e({ id: "e04", name: "조순자", age: 80, manager: "박지훈", service: "주간보호", place: "center", placeNote: "5시간 2분째", address: "가람시 햇살구 햇살로 112", bpm: 76, lastRx: "14:11", locRx: "14:11", heart: "normal" }),
  e({ id: "e05", name: "권태수", age: 85, manager: "한도현", service: "주·야간보호", place: "center", placeNote: "4시간째", address: "가람시 햇살구 햇살로 112", bpm: null, lastRx: "11:58", locRx: "14:11", heart: "off", heartSince: "11:58", item: { kind: "off", status: "본인에게 연락 중", changed: { at: "14:02", by: "한도현" }, since: "11:58", say: "워치를 2시간 14분째 벗어 두셨어요", sub: "센터 안", family: "확인 안 함", alerts: [{ at: "13:58", text: "2시간째 미착용이라 가족 대표가 받고 확인할 일에 올라왔어요" }], log: [{ at: "14:02", by: "한도현", text: "상황을 「본인에게 연락 중」으로 바꿨어요" }, { at: "14:05", by: "한도현", text: "손 씻으면서 벗어 두셨다고 하심. 다시 채워 드리러 감" }] } }),
  e({ id: "e06", name: "윤재길", age: 80, manager: "최유나", service: "주간보호", place: "last", placeNote: "가람북로 근처", address: "가람시 햇살구 가람북로 90 부근", bpm: null, lastRx: "11:40", locRx: "11:40", heart: "lost", item: { kind: "lost", status: "가족에게 연락 중", changed: { at: "12:45", by: "최유나" }, since: "11:40", say: "워치 연결이 끊겼어요", sub: "마지막 위치 가람북로 근처", family: "가족 대표 확인", alerts: [{ at: "12:40", text: "1시간째 연결이 끊겨 가족 대표가 받고 확인할 일에 올라왔어요" }], log: [{ at: "12:45", by: "최유나", text: "상황을 「가족에게 연락 중」으로 바꿨어요" }, { at: "12:52", by: "최유나", text: "손자분이 댁에 가 보신다고 함. 확인되면 연락 주기로" }] } }),

  e({ id: "e07", name: "강복례", age: 82, manager: "박지훈", service: "주간보호", place: "van", placeNote: "센터로 오시는 중", address: "", bpm: 68, lastRx: "14:08", locRx: "14:08", heart: "normal" }),
  e({ id: "e08", name: "문옥자", age: 77, manager: "최유나", service: "주간보호", place: "van", placeNote: "센터로 오시는 중", address: "", bpm: 73, lastRx: "14:09", locRx: "14:09", heart: "normal" }),
  e({ id: "e09", name: "정길수", age: 84, manager: "한도현", service: "주·야간보호", place: "van", placeNote: "센터로 오시는 중", address: "", bpm: 79, lastRx: "14:09", locRx: "14:09", heart: "normal" }),
  e({ id: "e10", name: "오복남", age: 78, manager: "박지훈", service: "주간보호", place: "home", placeNote: "1시간째", address: "가람시 햇살구 솔내길 18", bpm: 74, lastRx: "14:10", locRx: "14:10", heart: "normal", pos: { x: 236, y: 600 } }),
  e({ id: "e11", name: "정막례", age: 88, manager: "한도현", service: "주간보호", place: "home", placeNote: "3시간째", address: "가람시 햇살구 가람북로 27", bpm: 71, lastRx: "14:10", locRx: "14:10", heart: "normal", pos: { x: 262, y: 330 } }),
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
    item: DONE[name],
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
  seats: 8,
  eta: "4분 뒤 도착",
  x: 590,
  y: 620,
  // 지나온 길 / 센터까지 남은 길 (도로를 따라)
  travelled: "M760 870 V620 H590",
  ahead: "M590 620 H470 V478",
};

/** 있는 곳 (기능정의서 4-2) */
export const PLACE: Record<Place, string> = { center: "센터", van: "2호차", home: "집", out: "외출", last: "마지막 위치" };

/** 확인할 일이 있는 분은 종류와 상관없이 목록 위로 올린다 (12/4: 확인할 일 화면을 지도로 합침) */
export const needsContact = (x: Elder) => !!x.item;

/** 무사하심이 되고 이만큼 지나면 나머지 어르신으로 내려간다 */
export const DONE_STAYS_MS = 90_000;

/** HH:MM 두 개의 분 차이 */
export const minutesBetween = (from: string, to: string) => {
  const m = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  return m(to) - m(from);
};

/** 「연락 중」이 이만큼 넘게 이어지면 지난 시간을 주의로 보인다 (기능정의서 8절 43) */
export const LONG_CONTACT_MIN = 15;
/** 연락 중인 지 몇 분째인지. 화면에서 방금 바꾼 일·어제 일은 0 */
export const contactMinutes = (it: NonNullable<Elder["item"]>) =>
  it.status.endsWith("연락 중") && it.changed && !it.changed.ms && !it.changed.at.includes(" ") ? minutesBetween(it.changed.at, NOW) : 0;

/** 기준 시각까지 이어진 시간: 「15분째」 · 「2시간 14분째」 */
export const lasting = (since: string) => {
  const m = minutesBetween(since, NOW);
  return m < 60 ? `${m}분째` : `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ""}째`;
};

export function groupElders(list: Elder[], now: number) {
  const settled = (x: Elder) => x.item?.status === "무사하심" && (!x.item.changed?.ms || now - x.item.changed.ms > DONE_STAYS_MS);
  const urgent = list
    .filter((x) => needsContact(x) && !settled(x))
    .sort((a, b) => STATUSES.indexOf(a.item!.status) - STATUSES.indexOf(b.item!.status));
  const rest = list.filter((x) => !needsContact(x) || settled(x));
  return { urgent, rest };
}
