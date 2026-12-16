// 디자인 단계 더미 데이터. 기준 시각 11월 19일(목) 14:12 (docs/structure.md 15절)

/**
 * 심박 상태. 심박은 워치에서 오고 위치는 휴대폰에서 온다(12/7 사용자 설명).
 * 워치를 벗으면 심박이 끊기므로 심박을 못 받는 것은 미착용(off) 하나로 본다. 「연결 끊김」 같은 심박 상태는 따로 없다.
 * 위치를 못 받는 것(휴대폰 꺼짐)은 place "last"로 따로 두고, 그때도 워치를 차고 있으면 심박은 들어온다(8절 18).
 */
export type HeartState = "caution" | "off" | "normal";
/** 확인할 일의 지금 상황. 센터 직원이 직접 바꾼다. */
export const STATUSES = ["확인 필요", "본인에게 연락 중", "가족에게 연락 중", "무사하심"] as const;
export const STATUS_MEANS: Record<string, string> = {
  "확인 필요": "아직 아무도 연락하지 않았어요",
  "본인에게 연락 중": "어르신께 직접 연락하고 있어요",
  "가족에게 연락 중": "가족에게 연락하고 있어요",
  무사하심: "괜찮으신 걸 확인했어요",
  종료: "끝난 일로 정리해요",
};
export type Status = (typeof STATUSES)[number];

/** 확인할 일 종류 (기능정의서 4-6, 12/4 다시 정함: 심박 주의 + 24시간 넘은 두 가지). eval = 평가 대비(센터 전체) */
export type Kind = "heart" | "lost" | "off" | "eval";
export const KIND_LABEL: Record<Kind, string> = {
  heart: "심박이 평소와 달라요",
  lost: "24시간 이상 위치 확인 안 됨",
  off: "24시간 이상 미착용",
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
    /** live: Supabase items 줄의 id */
    id?: string;
    /** live: 이어진 시간(「1일 2시간」). 있으면 가짜 시계(lasting) 대신 쓴다 */
    ago?: string;
    kind: Exclude<Kind, "eval">;
    status: Status;
    changed?: { at: string; by: string; ms?: number }; // 마지막으로 상황을 바꾼 시각·사람 (ms: 화면에서 바꾼 실제 시각)
    since: string; // 그 일이 시작된 시각 (벗어 두심은 벗은 시각, 위치 확인 안 됨은 마지막 위치 시각)
    day?: string; // since가 오늘이 아니면 「어제」 · 「그저께」
    say: string; // 무슨 일인지 한 문장
    sub: string; // 얼마나 됐는지 · 어디서
    family: FamilyCheck;
    alerts: Note[]; // 알림이 간 순서
    log: Note[]; // 처리 기록 (상황 바꿈 · 메모 · 전화), 오래된 것부터
  };
  /** live: 같이 열려 있는 다른 확인할 일(미착용 + 위치 확인 안 됨). 정보 창에 상자를 쌓는다 */
  more?: NonNullable<Elder["item"]>[];
  /** live: 이분의 지난 처리 기록. 없으면 고정 예시(PAST_ITEMS) */
  past?: Past[];
  phone: string; // 본인 (워치 번호)
  family: { name: string; relation: string; phone: string }; // 가족 대표
  pos?: { x: number; y: number }; // 지도에 따로 그리는 분만 (센터·차량·위치 모름 제외)
  /** live: 실제 위경도(센터 안이면 없음)와 센터 이름. 있으면 가짜 시계 · 심박 흔들림을 쓰지 않는다 (src/lib/live-map.ts) */
  ll?: { lat: number; lng: number };
  live?: { centerName: string; centerAddr: string };
};

export const NOW = "14:12";
/** 「08:15」 → 0시부터 지난 분 */
export const toMin = (hm: string) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5));

/** 끝난 일 3건 (structure.md 15절, 12/4 종류를 다시 정하며 바꿈) */
const DONE: Record<string, Elder["item"]> = {
  송귀님: { kind: "off", status: "무사하심", changed: { at: "09:05", by: "한도현" }, since: "08:40", day: "어제", say: "워치를 하루 넘게 벗어 두셨어요", sub: "댁", family: "가족 대표 확인", alerts: [{ at: "08:40", text: "24시간째 미착용이라 가족 대표가 받았어요" }], log: [{ at: "09:02", by: "한도현", text: "상황을 「본인에게 연락 중」으로 바꿨어요" }, { at: "09:05", by: "한도현", text: "상황을 「종료」로 바꿨어요" }, { at: "09:06", by: "한도현", text: "충전기에 꽂아 두고 잊으셨음. 2호차 타시면서 다시 차심" }] },
  신명례: { kind: "heart", status: "무사하심", changed: { at: "12:41", by: "박지훈" }, since: "12:30", say: "심박이 평소와 달라요", sub: "센터 안 · 108 BPM", family: "가족 대표 확인", alerts: [{ at: "12:30", text: "주의가 되어 가족 대표와 담당 박지훈이 받았어요" }], log: [{ at: "12:33", by: "박지훈", text: "상황을 「본인에게 연락 중」으로 바꿨어요" }, { at: "12:41", by: "박지훈", text: "상황을 「무사하심」으로 바꿨어요" }, { at: "12:42", by: "박지훈", text: "점심 뒤 계단을 오르셔서 잠깐 높았음. 쉬시고 77로 돌아옴" }] },
  홍기식: { kind: "lost", status: "무사하심", changed: { at: "어제 20:24", by: "최유나" }, since: "19:50", day: "그저께", say: "하루 넘게 위치를 확인하지 못했어요", sub: "마지막 위치 댁", family: "가족 대표 확인", alerts: [{ at: "어제 19:50", text: "24시간째 위치를 받지 못해 가족 대표가 받았어요" }], log: [{ at: "어제 20:24", by: "최유나", text: "상황을 「종료」로 바꿨어요" }, { at: "어제 20:25", by: "최유나", text: "워치 전원이 꺼져 있었음. 따님이 충전해 드림" }] },
};

export const TODAY = "11월 19일 (목)";

/** 평소 심박 범위 (가짜). 그래프의 띠 */
export const USUAL_BPM = [60, 90] as const;

/** 기준 시각에서 몇 분 앞의 HH:MM */
export const minutesAgo = (m: number) => {
  const t = minutesBetween("00:00", NOW) - m;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

// ponytail: 실시간 심박은 지어낸 흔들림. 실제로는 워치에서 초마다 받는다.
/** 기준 시각에서 s초 뒤의 실시간 심박. 같은 초면 어느 화면에서나 같은 값이다. */
export const liveBpm = (base: number, s: number) => (s ? base + Math.round(2.5 * Math.sin(s / 1.9) + 1.5 * Math.sin(s / 0.7)) : base);

/** since부터 sec초 지난 때의 시계 「HH:MM:SS」 */
export const clockAt = (since: string, sec: number) => {
  const t = minutesBetween("00:00", since) * 60 + sec;
  return [t / 3600, (t / 60) % 60, t % 60].map((v) => String(Math.floor(v)).padStart(2, "0")).join(":");
};
/** 이어진 시간 「00:52:18」 */
export const elapsed = (sec: number) => [sec / 3600, (sec / 60) % 60, sec % 60].map((v) => String(Math.floor(v)).padStart(2, "0")).join(":");

// ponytail: 사건 심박은 지어낸 값(기능정의서 8절 30). 실제로는 워치에서 받고(5초 간격), 판별은 위듀 서버가 한다.
/** 심박을 받는 간격(초). 이 간격마다 새 심박이 오고 하나하나 정상 · 주의로 판별된다(12/4 사용자 결정: 5초). */
export const EVERY = 5;
/** t로 정해지는 0~99 (같은 t면 늘 같은 값, 규칙 없이 흩어진다) */
const roll = (t: number, salt: number) => {
  let h = Math.imul((t + salt) ^ ((t + salt) >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) % 100;
};

/**
 * 사건(심박 주의 하나)의 t초째 심박(t는 EVERY의 배수). t는 주의가 시작된 뒤 초이고, 기준 시각을 지나면 실시간이다.
 * 심박 하나하나가 따로 판별되고, 정상 20번에 주의 1번꼴로 드문드문 섞인다(주의 약 5%, 12/4 사용자 결정).
 * 정상 심박은 66~89 사이에서 천천히 물결친다(그래프가 부드럽게 보이도록).
 * 첫 심박(사건 시작)은 늘 주의 106, 기준 시각에는 bpm(목록에 보이는 값).
 * 같은 t면 어느 화면에서나 같은 값이다(정보 창 · 심박 기록 페이지).
 */
export const heartAt = (bpm: number, since: string, t: number) => {
  if (t === 0) return 106;
  if (t === minutesBetween(since, NOW) * 60) return bpm;
  const hit = (u: number) => u > 0 && roll(u, 3) < 5;
  if (hit(t)) return 105 + (roll(t, 11) % 16);
  // 정상은 천천히 오르내리는 물결, 주의 바로 앞뒤는 조금 높아져 봉우리가 둥글게 솟는다
  const wave = 78 + 7 * Math.sin(t / 14) + 4 * Math.sin(t / 6 + 1) + (roll(t, 29) % 3) - 1;
  return Math.min(89, Math.round(wave + (hit(t - EVERY) || hit(t + EVERY) ? 6 : 0)));
};

/** 주의로 판별된 심박인지: 평소 범위를 넘으면 주의 */
export const isHit = (bpm: number) => bpm > USUAL_BPM[1];

export const CENTER = { name: "햇살마루 센터", full: "햇살마루 주·야간보호센터", x: 410, y: 420 };

const e = (x: Omit<Elder, "phone" | "family">): Elder => ({ ...x, phone: "", family: { name: "", relation: "", phone: "" } });

export const elders: Elder[] = [
  e({ id: "e01", name: "한말분", age: 83, manager: "박지훈", service: "주간보호", place: "center", placeNote: "5시간 20분째", address: "가람시 햇살구 햇살로 112", bpm: 118, lastRx: "14:11", locRx: "14:11", heart: "caution", heartSince: "13:20", item: { kind: "heart", status: "확인 필요", since: "13:20", say: "심박이 평소와 달라요", sub: "센터 안", family: "아무도 확인 안 함", alerts: [{ at: "13:20", text: "주의가 되어 가족 대표와 담당 박지훈이 받았어요" }, { at: "13:23", text: "3분 동안 둘 다 확인하지 않아 가족 모두 3명과 센터가 받았어요" }], log: [] } }),
  e({ id: "e02", name: "김영순", age: 79, manager: "최유나", service: "주·야간보호", place: "center", placeNote: "4시간 50분째", address: "가람시 햇살구 햇살로 112", bpm: 112, lastRx: "14:11", locRx: "14:11", heart: "caution", heartSince: "14:03", item: { kind: "heart", status: "가족에게 연락 중", changed: { at: "14:06", by: "최유나" }, since: "14:03", say: "심박이 평소와 달라요", sub: "센터 안", family: "가족 대표 확인", alerts: [{ at: "14:03", text: "주의가 되어 가족 대표와 담당 최유나가 받았어요" }, { at: "14:04", text: "가족 대표가 확인해 다음 알림은 보내지 않았어요" }], log: [{ at: "14:06", by: "최유나", text: "상황을 「가족에게 연락 중」으로 바꿨어요" }, { at: "14:08", by: "최유나", text: "아드님과 통화. 20분 안에 센터로 오신다고 함" }] } }),
  e({ id: "e03", name: "박정자", age: 81, manager: "한도현", service: "주간보호", place: "out", placeNote: "새봄경로당 근처 · 24분째", address: "가람시 햇살구 새봄길 41 부근", bpm: 84, lastRx: "14:11", locRx: "14:11", heart: "normal", pos: { x: 584, y: 256 } }),
  e({ id: "e04", name: "조순자", age: 80, manager: "박지훈", service: "주간보호", place: "center", placeNote: "5시간 2분째", address: "가람시 햇살구 햇살로 112", bpm: 76, lastRx: "14:11", locRx: "14:11", heart: "normal" }),
  e({ id: "e05", name: "권태수", age: 85, manager: "한도현", service: "주·야간보호", place: "center", placeNote: "4시간째", address: "가람시 햇살구 햇살로 112", bpm: null, lastRx: "어제 11:58", locRx: "14:11", heart: "off", heartSince: "어제 11:58", item: { kind: "off", status: "본인에게 연락 중", changed: { at: "14:02", by: "한도현" }, since: "11:58", day: "어제", say: "워치를 하루 넘게 벗어 두셨어요", sub: "센터 안", family: "확인 안 함", alerts: [{ at: "11:58", text: "24시간째 미착용이라 가족 대표가 받았어요" }], log: [{ at: "14:02", by: "한도현", text: "상황을 「본인에게 연락 중」으로 바꿨어요" }, { at: "14:05", by: "한도현", text: "어제 목욕하시면서 벗어 두셨다고 하심. 댁에 두고 오셔서 따님께 챙겨 달라고 부탁함" }] } }),
  e({ id: "e06", name: "윤재길", age: 80, manager: "최유나", service: "주간보호", place: "last", placeNote: "가람북로 근처", address: "가람시 햇살구 가람북로 90 부근", bpm: 74, lastRx: "14:11", locRx: "어제 11:40", heart: "normal", item: { kind: "lost", status: "가족에게 연락 중", changed: { at: "12:45", by: "최유나" }, since: "11:40", day: "어제", say: "하루 넘게 위치를 확인하지 못했어요", sub: "마지막 위치 가람북로 근처", family: "가족 대표 확인", alerts: [{ at: "11:40", text: "24시간째 위치를 받지 못해 가족 대표가 받았어요" }], log: [{ at: "12:45", by: "최유나", text: "상황을 「가족에게 연락 중」으로 바꿨어요" }, { at: "12:52", by: "최유나", text: "손자분이 댁에 가 보신다고 함. 확인되면 연락 주기로" }] } }),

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
  ).map(([name, age, manager, stay, bpm, lastRx], i): Elder => {
    return e({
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
  });
  }),
];

// ponytail: 연락처는 더미. 실제로는 위듀 어르신 정보(본인)와 가족 방장(가족 대표)에서 받는다.
const FAMILY = [["김지영", "딸"], ["이성민", "아들"], ["박현주", "며느리"], ["최동욱", "아들"], ["정미경", "딸"], ["한승우", "손자"]] as const;
elders.forEach((x, i) => {
  const [name, relation] = FAMILY[i % FAMILY.length];
  x.phone = `010-${String(2100 + i * 317).slice(-4)}-${String(4800 + i * 593).slice(-4)}`;
  x.family = { name, relation, phone: `010-${String(5300 + i * 271).slice(-4)}-${String(1900 + i * 433).slice(-4)}` };
});

/** 담당자 출처는 어르신 명단(App의 people) 하나: 명단이 바뀌면 더미 elders의 담당자도 따라간다. 지도 밖 화면은 elders를 바로 읽기 때문 */
export const syncManagers = (managerOf: Map<string, string>) => {
  for (const x of elders) x.manager = managerOf.get(x.id) ?? x.manager;
};

export const van = {
  name: "2호차",
  seats: 8,
  eta: "12분 뒤 도착", // 정막례 님(14:14)을 태우고 14:24 도착 (transport.ts centerAt)
  x: 590,
  y: 620,
  // 지나온 길 / 센터까지 남은 길 (도로를 따라)
  travelled: "M760 870 V620 H590",
  ahead: "M590 620 H470 V478",
  // 카카오 지도용 실제 도로 경로: 동일로(중계역 → 노원역) → 노해로 → 구청 옆길 → 센터
  ll: { lat: 37.64889, lng: 127.062289 },
  road: {
    travelled: [
      { lat: 37.64168, lng: 127.065206 },
      { lat: 37.643483, lng: 127.064596 },
      { lat: 37.645285, lng: 127.06385 },
      { lat: 37.647087, lng: 127.063104 },
      { lat: 37.64889, lng: 127.062289 },
    ],
    ahead: [
      { lat: 37.64889, lng: 127.062289 },
      { lat: 37.650692, lng: 127.061611 },
      { lat: 37.652494, lng: 127.061023 },
      { lat: 37.654297, lng: 127.060617 },
      { lat: 37.653937, lng: 127.058758 },
      { lat: 37.653686, lng: 127.057443 },
      { lat: 37.654244, lng: 127.057398 },
      { lat: 37.654281, lng: 127.056628 },
    ],
  },
};

/** 있는 곳 (기능정의서 4-2) */
export const PLACE: Record<Place, string> = { center: "센터", van: "2호차", home: "집", out: "외출", last: "마지막 위치" };

/** 확인할 일이 있는 분은 종류와 상관없이 목록 위로 올린다 (12/4: 확인할 일 화면을 지도로 합침) */
export const needsContact = (x: Elder) => !!x.item;

/** 무사하심(종료)이 되고 이만큼 지나면 확인할 일이 사라지고 나머지 어르신으로 내려간다 */
export const DONE_STAYS_MS = 90_000;

/** HH:MM 두 개의 분 차이 */
export const minutesBetween = (from: string, to: string) => {
  const m = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  return m(to) - m(from);
};

const DAYS_AGO: Record<string, number> = { 어제: 1, 그저께: 2 };

/** 「어제 11:58」 → 「2026-11-18 11:58」, 오늘이면 시각만 (TODAY = 2026년 11월 19일 기준) */
export const withDate = (v: string) =>
  v.replace(/^(\S+) (?=\d)/, (_, d: string) => {
    const [m, day] = TODAY.match(/\d+/g)!.map(Number);
    return `2026-${String(m).padStart(2, "0")}-${String(day - (DAYS_AGO[d] ?? 0)).padStart(2, "0")} `;
  });

/** 기준 시각까지 이어진 시간: 「15분째」 · 「2시간 14분째」 · 「1일 2시간째」. day는 since가 며칠 전인지(「어제」) */
export const lasting = (since: string, day?: string) => `${span(minutesBetween(since, NOW) + (day ? DAYS_AGO[day] ?? 0 : 0) * 1440)}째`;
/** 분 → 「15분」 · 「2시간 14분」 · 「1일 2시간」 */
export const span = (m: number) => {
  const h = Math.floor((m % 1440) / 60);
  if (m >= 1440) return `${Math.floor(m / 1440)}일${h ? ` ${h}시간` : ""}`;
  return m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ""}`;
};
/** 확인할 일이 이어진 시간: live는 실제 시각에서 잰 값(ago), demo는 가짜 시계 */
export const lastingOf = (it: { since: string; day?: string; ago?: string }) => (it.ago ? `${it.ago}째` : lasting(it.since, it.day));

/** 일이 시작된 때: 「13:57」 · 「어제 11:58」 */
export const sinceText = (it: { since: string; day?: string }) => (it.day ? `${it.day} ${it.since}` : it.since);

// ponytail: 지난 일은 모두 같은 고정 예시 (기능정의서 8절 30). 어르신별 확인할 일 기록이 쌓이면 거기서 읽는다.
/** 처리 기록 페이지의 「지난 처리 기록」. 기록의 by가 없으면 그 어르신의 담당자가 한 것으로 본다. */
export type Past = { day: string; at: string; kind: Kind; note: string; end: string; log: Note[] };
export const PAST_ITEMS: Past[] = [
  { day: "11월 12일 (목)", at: "10:24", kind: "heart", note: "109 BPM · 8분", end: "무사하심", log: [{ at: "10:27", text: "상황을 「본인에게 연락 중」으로 바꿨어요" }, { at: "10:31", text: "상황을 「무사하심」으로 바꿨어요" }, { at: "10:32", text: "체조 시간 뒤라 잠깐 높았음. 쉬시고 80대로 돌아옴" }] },
  { day: "11월 3일 (화)", at: "15:40", kind: "heart", note: "114 BPM · 12분", end: "무사하심", log: [{ at: "15:44", text: "상황을 「가족에게 연락 중」으로 바꿨어요" }, { at: "15:50", text: "따님과 통화. 낮잠에서 깨신 뒤 놀라셔서 높았다고 함" }, { at: "15:52", text: "상황을 「무사하심」으로 바꿨어요" }] },
  { day: "10월 27일 (월)", at: "09:10", kind: "off", note: "26시간", end: "종료", log: [{ at: "09:30", text: "상황을 「본인에게 연락 중」으로 바꿨어요" }, { at: "09:40", text: "상황을 「종료」로 바꿨어요" }, { at: "09:41", text: "주말에 댁에 두고 오심. 월요일 송영 때 챙겨 오심" }] },
];

/** 무사하심(종료)이 되고 DONE_STAYS_MS가 지난 일은 지도 화면에서 지운다(목록 · 정보 창 모두). 처리 기록은 지난 기록으로 남는다 */
export const dropSettled = (list: Elder[], now: number) =>
  list.map((x) => (x.item?.status === "무사하심" && (!x.item.changed?.ms || now - x.item.changed.ms > DONE_STAYS_MS) ? { ...x, item: undefined } : x));

export function groupElders(list: Elder[]) {
  const urgent = list.filter(needsContact).sort((a, b) => STATUSES.indexOf(a.item!.status) - STATUSES.indexOf(b.item!.status));
  return { urgent, rest: list.filter((x) => !needsContact(x)) };
}
