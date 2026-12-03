// 디자인 단계 더미 데이터. 기준 시각 11월 19일(목) 14:12 (docs/structure.md 15절)

export type HeartState = "caution" | "lost" | "off" | "normal";
export type Place = "center" | "van" | "home" | "out" | "last";

export type Elder = {
  id: string;
  name: string;
  age: number;
  manager: string;
  service: "주간보호" | "주·야간보호";
  place: Place;
  placeLine: string;
  address: string;
  bpm: number | null;
  lastRx: string; // 마지막 수신 HH:MM
  heart: HeartState;
  heartSince?: string; // 주의 시작 · 벗어 두신 시각
  item?: {
    kind: "heart" | "zone" | "help" | "off" | "lost";
    stage: "처리 전" | "처리 중"; // 처리 전: 아직 아무도 연락 안 함 / 처리 중: 「기관이 연락할게요」를 누른 뒤
    since: string;
    say: string; // 무슨 일인지 한 문장
    figure?: { value: string; unit: string }; // 크게 보일 숫자
    sub: string; // 얼마나 됐는지 · 누구에게 알림이 갔는지
  };
  pos?: { x: number; y: number }; // 지도에 따로 그리는 분만 (센터·차량·연결 끊김 제외)
};

export const NOW = "14:12";
export const TODAY = "11월 19일 (목)";
export const CENTER = { name: "햇살마루 센터", x: 410, y: 420, present: 23 };

const e = (x: Elder) => x;

export const elders: Elder[] = [
  e({ id: "e01", name: "한말분", age: 83, manager: "박지훈", service: "주간보호", place: "center", placeLine: "센터 · 5시간 20분째", address: "가람시 햇살구 햇살로 112", bpm: 118, lastRx: "14:11", heart: "caution", heartSince: "13:57", item: { kind: "heart", stage: "처리 전", since: "13:57", say: "심박이 평소와 달라요", figure: { value: "118", unit: "BPM" }, sub: "15분째 · 13:57 가족 대표에게 알림" } }),
  e({ id: "e02", name: "김영순", age: 79, manager: "최유나", service: "주·야간보호", place: "center", placeLine: "센터 · 4시간 50분째", address: "가람시 햇살구 햇살로 112", bpm: 112, lastRx: "14:11", heart: "caution", heartSince: "14:03", item: { kind: "heart", stage: "처리 전", since: "14:03", say: "심박이 평소와 달라요", figure: { value: "112", unit: "BPM" }, sub: "9분째 · 14:03 가족 대표에게 알림" } }),
  e({ id: "e03", name: "박정자", age: 81, manager: "한도현", service: "주간보호", place: "out", placeLine: "외출 · 새봄경로당 근처", address: "가람시 햇살구 새봄길 41 부근", bpm: 84, lastRx: "14:11", heart: "normal", item: { kind: "zone", stage: "처리 전", since: "13:48", say: "안심구역 밖, 새봄경로당 근처에 계세요", figure: { value: "24", unit: "분째" }, sub: "13:48 가족 대표에게 알림" }, pos: { x: 584, y: 256 } }),
  e({ id: "e04", name: "조순자", age: 80, manager: "박지훈", service: "주간보호", place: "center", placeLine: "센터 · 5시간 2분째", address: "가람시 햇살구 햇살로 112", bpm: 76, lastRx: "14:11", heart: "normal", item: { kind: "help", stage: "처리 중", since: "13:31", say: "워치 버튼으로 도움을 요청하셨어요", sub: "13:31 · 센터에서 연락하기로 함" } }),
  e({ id: "e05", name: "권태수", age: 85, manager: "한도현", service: "주·야간보호", place: "center", placeLine: "센터 · 4시간째", address: "가람시 햇살구 햇살로 112", bpm: null, lastRx: "11:58", heart: "off", heartSince: "11:58", item: { kind: "off", stage: "처리 중", since: "11:58", say: "워치를 2시간 14분째 벗어 두셨어요", sub: "11:58부터 · 센터에서 연락하기로 함" } }),
  e({ id: "e06", name: "윤재길", age: 80, manager: "최유나", service: "주간보호", place: "last", placeLine: "마지막 위치 가람북로 · 11:40", address: "가람시 햇살구 가람북로 90 부근", bpm: null, lastRx: "11:40", heart: "lost", item: { kind: "lost", stage: "처리 중", since: "11:40", say: "워치 연결이 끊겼어요", sub: "마지막 수신 11:40 · 가람북로 근처" } }),

  e({ id: "e07", name: "강복례", age: 82, manager: "박지훈", service: "주간보호", place: "van", placeLine: "2호차 · 센터로 오시는 중", address: "", bpm: 68, lastRx: "14:08", heart: "normal" }),
  e({ id: "e08", name: "문옥자", age: 77, manager: "최유나", service: "주간보호", place: "van", placeLine: "2호차 · 센터로 오시는 중", address: "", bpm: 73, lastRx: "14:09", heart: "normal" }),
  e({ id: "e09", name: "정길수", age: 84, manager: "한도현", service: "주·야간보호", place: "van", placeLine: "2호차 · 센터로 오시는 중", address: "", bpm: 79, lastRx: "14:09", heart: "normal" }),
  e({ id: "e10", name: "오복남", age: 78, manager: "박지훈", service: "주간보호", place: "home", placeLine: "집 · 1시간째 · 오늘 결석", address: "가람시 햇살구 솔내길 18", bpm: 74, lastRx: "14:10", heart: "normal", pos: { x: 236, y: 600 } }),
  e({ id: "e11", name: "정막례", age: 88, manager: "한도현", service: "주간보호", place: "home", placeLine: "집 · 오늘 결석", address: "가람시 햇살구 가람북로 27", bpm: 71, lastRx: "14:10", heart: "normal", pos: { x: 262, y: 330 } }),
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
  ).map(([name, age, manager, stay, bpm, lastRx], i): Elder => ({
    id: `c${i}`,
    name,
    age,
    manager,
    service: i % 3 === 0 ? "주·야간보호" : "주간보호",
    place: "center",
    placeLine: `센터 · ${stay}`,
    address: "가람시 햇살구 햇살로 112",
    bpm,
    lastRx,
    heart: "normal",
  })),
];

export const van = {
  name: "2호차",
  line: "4분 뒤 도착",
  x: 590,
  y: 620,
  // 지나온 길 / 센터까지 남은 길 (도로를 따라)
  travelled: "M760 870 V620 H590",
  ahead: "M590 620 H470 V478",
};

/** 업무 순서대로 나눈다: 아직 아무도 연락 안 한 일 → 센터가 연락하기로 한 일 → 센터에 계신 분 → 결석 · 송영 */
export function sortForDesk(list: Elder[]) {
  const waiting = list.filter((x) => x.item?.stage === "처리 전");
  const handling = list.filter((x) => x.item?.stage === "처리 중");
  // 센터에 계신 분 = 오늘 출석(입실 + 도착 감지). 확인할 일 있는 분이 먼저, 그다음 마지막 수신이 오래된 순 (기능정의서 6-3)
  const present = list
    .filter((x) => x.place === "center" || x.place === "out" || x.place === "last")
    .sort((a, b) => Number(!a.item) - Number(!b.item) || a.lastRx.localeCompare(b.lastRx));
  const absent = list.filter((x) => x.place === "home");
  const inVan = list.filter((x) => x.place === "van");
  return { waiting, handling, present, absent, inVan };
}

/** 어르신과 상관없는 확인할 일 (처리 전) */
export const centerTodo = { say: "상태변화기록 이번 주 안 쓴 분", figure: "3", unit: "명", sub: "평가 대비 · 한말분 · 강복례 · 조순자" };
