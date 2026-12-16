"use client";

import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AppNav } from "@/components/app-nav";
import { LoginScreen } from "@/components/login/login-screen";
import { useToast } from "@/components/login/parts";
import { MyInfoPage, PushExample } from "@/components/nav-menus";
import { AttendanceScreen } from "@/components/attendance/attendance-screen";
import { EldersScreen } from "@/components/elders/elders-screen";
import { ManageScreen } from "@/components/manage/manage-screen";
import { MapScreen } from "@/components/map/map-screen";
import { RecordsScreen, weekCount } from "@/components/records/records-screen";
import { TransportScreen } from "@/components/transport/transport-screen";
import { ro } from "@/components/status-box";
import { Toast } from "@/components/ui";
import { seedCenter, seedHours, seedOffs, type Center, type Hours, type Off } from "@/lib/center";
import { eldersOf, scopeOf, seedInvites, seedStaff, type Staff } from "@/lib/staff";
import { addHandover, addItemLog, changePassword, checkHandover, editHandover, loadHandovers, loadRecords, removeHandover, saveRecordRow, fetchLive, loadAttendance, loadCenter, loadItems, loadTransport, saveAtt, saveFleet, saveRoutes, saveItemStatus, loadMe, loadPeople, saveCenter, saveHours, savePeople, saveOffs, saveStaff } from "@/lib/live";
import { LIVE, LIVE_HIDDEN, supabase } from "@/lib/supabase";
import { NOW, elders as seed, statusLabel, syncManagers, type Status } from "@/lib/dummy";
import { attChange, attEldersDemo, dayFields, hm, nowMin, recsOf, rideChange, ridesOf, seedAttendance, seedMonths, toMin, todayOf, type Att, type AttDbRow, type AttElder, type DayRec } from "@/lib/attendance";
import { handoversOf, isUnread, seedHandovers, type HandoverRow } from "@/lib/handover";
import { recEldersDemo, recEldersOf, recsOfRows, rowOfRec, seedRecordsByElder, type Rec } from "@/lib/records";
import { DRIVERS, ROUTES, VEHICLES, boardOf, homesOf, planOf, rowsOf, seedRides, viewOf, type Boards, type Ride, type RouteRow } from "@/lib/transport";
import { TODAY_DAY, TODAY_ISO, seedPeople, type Person } from "@/lib/elders";
import { toMapElder, withItems, type ItemRow } from "@/lib/live-map";
import type { LiveStatus } from "@/lib/widyu";

// 주소의 #map 등으로 화면을 고른다 (structure.md 1절의 화면 주소)
const subscribe = (fn: () => void) => {
  window.addEventListener("hashchange", fn);
  return () => window.removeEventListener("hashchange", fn);
};
const SCREENS: Record<string, string> = { "#map": "지도", "#attendance": "출결", "#transport": "송영", "#records": "센터 기록", "#elders": "어르신", "#manage": "관리" };


/** 로그인 전후를 가르는 바깥 틀. 계정 명단 · 초대 · 누구로 들어왔는지는 여기 하나로 (로그인 · 가입 · 관리 직원 탭이 같이 쓴다). */
export function App() {
  const hash = useSyncExternalStore(subscribe, () => location.hash, () => "");
  // 직원 계정: demo는 더미, live는 Supabase staff. ponytail: 초대는 아직 화면 안에서만(담당자 가입 이슈에서 테이블로)
  const [staff, setStaff] = useState(seedStaff);
  const [invites, setInvites] = useState(seedInvites);
  const [me, setMe] = useState<Staff | null>(null);
  // live: 저장된 로그인을 확인하기 전에는 아무것도 그리지 않는다(로그인 화면이 깜빡이지 않게)
  const [ready, setReady] = useState(!LIVE);
  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") setMe(null);
      if (event !== "INITIAL_SESSION") return;
      // 저장된 로그인이 있어도 센터의 활성 직원일 때만 들어간다
      (session ? loadMe(session.user.id) : Promise.resolve(null)).then((s) => {
        if (s?.active) {
          setMe(s);
          if (location.hash === "#login") location.hash = "#map";
        } else if (session) supabase!.auth.signOut();
        setReady(true);
      });
    });
    return () => data.subscription.unsubscribe();
  }, []);
  // 센터 정보(이름 · 안심구역 반경): 관리에서 고치면 지도 원 · 안심구역 창이 따라간다
  const [center, setCenter] = useState(seedCenter);
  const [toast, show] = useToast();
  // live: 들어오면 센터 · 운영 시간 · 쉬는 날 · 직원을 Supabase에서
  const [centerId, setCenterId] = useState<string | null>(null);
  const [hours, setHours] = useState<Hours>(seedHours);
  const [offs, setOffs] = useState<Off[]>(seedOffs);
  useEffect(() => {
    if (!LIVE || !me) return;
    loadCenter().then((d) => {
      setCenterId(d.centerId);
      setCenter(d.center);
      setHours(d.hours);
      setOffs(d.offs);
      setStaff(d.staff);
    }, () => show("센터 정보를 불러오지 못했어요. 새로고침해 주세요"));
  }, [me?.id]); // eslint-disable-line react-hooks/exhaustive-deps -- 계정이 바뀔 때만
  // 화면은 바로 바꾸고 live면 뒤에서 저장한다. 실패하면 알린다
  const fail = () => show("저장하지 못했어요. 새로고침한 뒤 다시 해 주세요");
  const data = {
    staff,
    onStaff: (next: Staff[]) => {
      if (LIVE) saveStaff(staff, next).catch(fail);
      setStaff(next);
    },
    center,
    onCenter: (c: Center) => {
      if (LIVE && centerId) saveCenter(centerId, c).catch(fail);
      setCenter(c);
    },
    hours,
    onHours: (h: Hours) => {
      if (LIVE && centerId) saveHours(centerId, h).catch(fail);
      setHours(h);
    },
    offs,
    onOffs: (next: Off[]) => {
      setOffs(next);
      if (LIVE && centerId) saveOffs(centerId, offs, next).then(setOffs, fail);
    },
  };
  const login = (s: Staff) => {
    setMe(s);
    location.hash = "#map";
  };
  const signup = (s: Omit<Staff, "id" | "active">, code: string) => {
    const made = { ...s, id: `s${Date.now()}`, active: true };
    setStaff([...staff, made]);
    setInvites(invites.map((i) => (i.code === code ? { ...i, state: "사용함" } : i)));
    login(made);
  };
  if (!ready || (LIVE && me && !centerId)) return <main className="h-full bg-canvas" />;
  if (!me) {
    const inviteCode = hash.startsWith("#invite-") ? hash.slice(8) : undefined;
    return <LoginScreen key={hash} staff={staff} invites={invites} centerName={center.name} inviteCode={inviteCode} onLogin={login} onSignup={signup} />;
  }
  return <Shell me={me} onMe={setMe} data={data} toast={toast} show={show} hash={hash} />;
}

/** 로그인 뒤 공통 틀. 화면이 바뀌어도 어르신과 확인할 일 상태는 여기 하나로 이어진다. */
function Shell({ me, onMe, data, toast, show, hash }: {
  me: Staff;
  onMe: (s: Staff | null) => void;
  /** 센터 · 직원 · 운영 시간 · 쉬는 날과 저장 (live면 Supabase에도) */
  data: {
    staff: Staff[];
    onStaff: (s: Staff[]) => void;
    center: Center;
    onCenter: (c: Center) => void;
    hours: Hours;
    onHours: (h: Hours) => void;
    offs: Off[];
    onOffs: (o: Off[]) => void;
  };
  toast: string | null;
  show: (m: string) => void;
  hash: string;
}) {
  const { staff, onStaff, center } = data;
  // live는 아직 실제 데이터가 아닌 화면을 열지 않는다(메뉴에서도 숨김)
  const picked = SCREENS[hash] ?? (hash ? null : "지도");
  const screen = LIVE && picked && LIVE_HIDDEN.has(picked) ? null : picked;
  // 담당자는 관리 화면이 없다: 담당자로 바꾸면(또는 주소로 들어오면) 지도로 (structure.md 3절)
  useEffect(() => {
    if (me.role !== "센터장" && hash === "#manage") location.hash = "#map";
  }, [me.role, hash]);
  const [info, setInfo] = useState(false);
  const [push, setPush] = useState(false);
  const [example, setExample] = useState(false);
  const showExample = () => {
    setExample(true);
    setTimeout(() => setExample(false), 7000);
  };
  const logout = () => {
    supabase?.auth.signOut();
    onMe(null);
    location.hash = "#login";
  };

  const [eldersState, setElders] = useState(seed);
  // 어르신 명단: demo는 더미, live는 Supabase elders. 송영 주소 · 집 핀이 노선 관리 경유지(homes)로 이어진다
  const [people, setPeopleNow] = useState<Person[]>(LIVE ? [] : seedPeople);
  useEffect(() => {
    if (LIVE) loadPeople(staff).then(setPeopleNow, () => show("어르신 명단을 불러오지 못했어요. 새로고침해 주세요"));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 들어올 때 한 번
  const setPeople = (next: Person[]) => {
    setPeopleNow(next);
    // 새로 등록한 분은 DB id로 바뀐 명단으로 다시 맞춘다
    if (LIVE) savePeople(people, next, staff).then(setPeopleNow, () => show("저장하지 못했어요. 새로고침한 뒤 다시 해 주세요"));
  };
  // live: 이어 둔 어르신의 위치 · 심박 · 워치를 30초마다 (위듀 심박은 30초 안에 잰 값이 없으면 UNKNOWN, 3-1)
  const [statuses, setStatuses] = useState<Record<string, LiveStatus | null>>({});
  // live: 확인할 일 · 처리 기록(Supabase). 중계 서버가 읽는 김에 만들고 끝내므로 지금 상태를 읽은 뒤에 읽는다
  const [items, setItems] = useState<ItemRow[]>([]);
  const [now, setNow] = useState(0); // 첫 화면에서는 시계를 읽지 않는다 (Next.js 사전 렌더)
  const pullItems = () => loadItems().then((rows) => (setItems(rows), setNow(Date.now())), () => {});
  // 출결: demo는 화면 안에서만, live는 Supabase attendance. 오늘 출결 · 월간 출결이 같은 줄에서 나온다
  const [demoAtt, setDemoAtt] = useState(seedAttendance);
  const [demoRecs, setDemoRecs] = useState(seedMonths);
  const [attRows, setAttRows] = useState<AttDbRow[]>([]);
  const pullAtt = () => loadAttendance().then(setAttRows, () => {});
  // 인수인계: 다른 직원 글 · 확인도 30초 읽기와 같이
  const [handovers, setHandovers] = useState(LIVE ? [] : seedHandovers);
  const pullHandovers = () => loadHandovers().then((rows: HandoverRow[]) => setHandovers(handoversOf(rows)), () => {});
  useEffect(() => {
    if (LIVE) pullAtt(); // 들어올 때 한 번. 그다음은 30초 읽기와 같이
  }, []);
  const watchIds = LIVE ? people.filter((p) => p.state === "이용 중" && p.widyuId).map((p) => p.widyuId!) : [];
  const watchKey = watchIds.join(",");
  useEffect(() => {
    if (!watchKey) return;
    // 자동 입실 · 퇴실도 중계 서버가 읽는 김에 적으므로 출결도 같이 다시 읽는다
    const pull = () => fetchLive(watchKey.split(",").map(Number)).then(setStatuses, () => {}).then(() => Promise.all([pullItems(), pullAtt(), pullHandovers()]));
    pull();
    const t = setInterval(pull, 30_000);
    return () => clearInterval(t);
  }, [watchKey]);
  // ponytail: 담당자 출처는 명단(people) 하나. 지도 상태는 여기서 맞추고, 모듈 더미 elders(출결 · 송영 · 센터 기록이 바로 읽음)는 syncManagers로. Supabase 때는 join으로.
  const managerOf = new Map(people.map((p) => [p.id, p.manager ?? ""]));
  const elders = LIVE
    ? people.filter((p) => p.state === "이용 중" && p.widyuId).map((p) => withItems(toMapElder(p, statuses[String(p.widyuId)], center, center.name), items, now))
    : eldersState.map((x) => (managerOf.has(x.id) && x.manager !== managerOf.get(x.id) ? { ...x, manager: managerOf.get(x.id)! } : x));
  useEffect(() => syncManagers(managerOf), [people]); // eslint-disable-line react-hooks/exhaustive-deps -- managerOf는 people에서만 나온다
  const homes = homesOf(people);
  const [mapSel, setMapSel] = useState<string | null>(LIVE ? null : "e01");
  // 지도 정보 창 「상세 보기」 → 어르신 명단에서 그분 세부 페이지를 연 채로 (12/14: 상세 화면은 따로 두지 않음)
  const [eldersOpen, setEldersOpen] = useState<string | null>(null);
  const openDetail = (id: string) => {
    setEldersOpen(id);
    location.hash = "#elders";
  };
  // 명단을 떠나면 비운다: 메뉴로 다시 들어오면 아무도 열리지 않은 명단
  if (eldersOpen && screen !== "어르신") setEldersOpen(null);
  // 명단 세부 페이지 「안심구역」 → 지도에서 그분 안심구역 창을 연 채로 (structure.md 11-1)
  const [zoneOpen, setZoneOpen] = useState<string | null>(null);
  const openZone = (id: string) => {
    setMapSel(id);
    setZoneOpen(id);
    location.hash = "#map";
  };
  if (zoneOpen && screen !== "지도") setZoneOpen(null);
  // 무사하심이 된 줄이 1~2분 뒤 내려가도록 시계를 10초마다 갱신한다
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(t);
  }, []);

  // live: 화면은 바로 바꾸고 뒤에서 저장한다. 실패하면 알리고 다시 읽는다
  const saved = (p: Promise<void>) => p.catch(() => show("저장하지 못했어요. 새로고침한 뒤 다시 해 주세요")).then(pullItems);
  const patchItem = (itemId: string, at: string, text: string, more?: Partial<ItemRow>) =>
    setItems((rows) => rows.map((r) => (r.id === itemId ? { ...r, ...more, item_logs: [...r.item_logs, { at, by: me.name, text }] } : r)));
  // demo: 화면 안에서만 바뀌는 기록
  const addLog = (id: string, text: string, itemId?: string) => {
    if (LIVE) {
      if (!itemId) return;
      const at = new Date().toISOString();
      patchItem(itemId, at, text);
      return void saved(addItemLog(itemId, at, me.name, text));
    }
    setElders((list) => list.map((x) => (x.id === id && x.item ? { ...x, item: { ...x.item, log: [...x.item.log, { at: NOW, by: me.name, text }] } } : x)));
  };
  const setStatus = (id: string, status: Status, itemId?: string) => {
    if (LIVE) {
      const row = items.find((r) => r.id === itemId);
      if (!row) return;
      const at = new Date().toISOString();
      const label = statusLabel(status, row.kind);
      const text = `상황을 「${label}」${ro(label)} 바꿨어요`;
      patchItem(row.id, at, text, { status, changed_at: at, changed_by: me.name });
      setNow(Date.now());
      return void saved(saveItemStatus(row.id, status, at, me.name, text));
    }
    setElders((list) =>
      list.map((x) => {
        if (x.id !== id || !x.item) return x;
        // 심박 일은 무사하심이면 주의가 풀리고, 되돌리면 다시 주의 (기능정의서 4-1)
        const heart = x.item.kind === "heart" ? (status === "무사하심" ? "normal" : "caution") : x.heart;
        const label = statusLabel(status, x.item.kind);
        const log = [...x.item.log, { at: NOW, by: me.name, text: `상황을 「${label}」${ro(label)} 바꿨어요` }];
        return { ...x, heart, item: { ...x.item, status, log, changed: { at: NOW, by: me.name, ms: Date.now() } } };
      }),
    );
  };
  // 센터 기록: demo는 화면 안에서만, live는 Supabase records · handovers. 화면은 바로 바꾸고 live면 뒤에서 저장한 뒤 다시 읽는다
  const recElders = LIVE ? recEldersOf(people) : recEldersDemo();
  const [records, setRecords] = useState<Record<string, Rec[]>>(LIVE ? {} : seedRecordsByElder);
  const pullRecords = () => loadRecords().then((rows) => setRecords(recsOfRows(rows)), () => show("센터 기록을 불러오지 못했어요. 새로고침해 주세요"));
  const saveRecord = (id: string, rec: Rec) => {
    setRecords((all) => ({ ...all, [id]: [...(all[id] ?? []).filter((r) => r.week !== rec.week), rec].sort((a, b) => a.week - b.week) }));
    if (LIVE) saveRecordRow(rowOfRec(id, rec)).catch(() => show("저장하지 못했어요. 새로고침한 뒤 다시 해 주세요")).then(pullRecords);
  };
  useEffect(() => {
    if (LIVE) Promise.all([pullRecords(), pullHandovers()]); // 들어올 때 한 번. 인수인계는 그다음 30초 읽기와 같이
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 들어올 때 한 번
  const savedHo = (p: Promise<void>) => void p.catch(() => show("저장하지 못했어요. 새로고침한 뒤 다시 해 주세요")).then(pullHandovers);
  const handoverActions = {
    onAdd: (text: string, elderId?: string) => {
      setHandovers((l) => [{ id: `h${Date.now()}`, by: me.name, day: "오늘" as const, at: hm(nowMin()), elderId, text, okBy: [] }, ...l]);
      if (LIVE) savedHo(addHandover(me.name, text, elderId));
    },
    onCheck: (id: string) => {
      setHandovers((l) => l.map((h) => (h.id === id ? { ...h, okBy: [...h.okBy, me.name] } : h)));
      if (LIVE) savedHo(checkHandover(id, me.name));
    },
    // 고치면 확인한 사람을 비운다: 다른 사람에게 다시 안 읽음 (structure.md 7-2)
    onEdit: (id: string, text: string) => {
      setHandovers((l) => l.map((h) => (h.id === id ? { ...h, text, okBy: [], editedAt: `오늘 ${hm(nowMin())}` } : h)));
      if (LIVE) savedHo(editHandover(id, text));
    },
    onDelete: (id: string) => {
      setHandovers((l) => l.filter((h) => h.id !== id));
      if (LIVE) savedHo(removeHandover(id));
    },
    onOpenElder: (elderId: string) => {
      setMapSel(elderId);
      location.hash = "#map";
    },
  };
  const DOW = "일월화수목금토";
  const attList: AttElder[] = LIVE
    ? people.filter((p) => p.state === "이용 중").map((p) => ({ id: p.id, name: p.name, age: p.age, manager: p.manager ?? "", service: p.service ?? "주간보호", days: p.days.map((d) => DOW.indexOf(d)), time: p.time }))
    : attEldersDemo();
  // 이용 시간을 안 넣은 분: 예정 퇴실은 센터 오늘 문 닫는 시각, 주간보호는 17:30을 넘지 않게
  const todayHours = data.hours[TODAY_DAY as keyof typeof data.hours];
  const close = toMin(todayHours?.to ?? "17:30");
  const attRaw = LIVE ? todayOf(attList, attRows, TODAY_ISO, toMin(todayHours?.from ?? "08:00"), (x) => (x.service === "주간보호" ? Math.min(close, toMin("17:30")) : close)) : demoAtt;
  // 송영 노선 계획 (노선 · 정류장 · 차량 · 기사님). demo는 화면 안에서만, live는 Supabase routes · centers
  const [routes, setRoutes] = useState(LIVE ? [] : ROUTES);
  const [boardsRaw, setBoards] = useState<Boards>(() => (LIVE ? { 등원: {}, 귀가: {} } : { 등원: boardOf("등원", demoAtt), 귀가: boardOf("귀가", demoAtt) }));
  const [vehicles, setVehicles] = useState(LIVE ? [] : VEHICLES);
  const [drivers, setDrivers] = useState(LIVE ? [] : DRIVERS);
  // live: 마지막으로 읽거나 저장한 값. 이것과 달라지면 저장한다(노선 바꾸기는 노선 · 보드를 같이 바꾸니 그린 뒤에 한 번)
  const savedRoutes = useRef<RouteRow[] | null>(null);
  const savedFleet = useRef<string | null>(null);
  const fleetCenter = useRef("");
  useEffect(() => {
    if (!LIVE) return;
    loadTransport().then((d) => {
      const plan = planOf(d.rows, d.vehicles, d.drivers);
      fleetCenter.current = d.centerId;
      savedRoutes.current = d.rows;
      savedFleet.current = JSON.stringify([d.vehicles, d.drivers]);
      setVehicles(d.vehicles);
      setDrivers(d.drivers);
      setRoutes(plan.routes);
      setBoards(plan.boards);
    }, () => show("송영 노선을 불러오지 못했어요. 새로고침해 주세요"));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 들어올 때 한 번
  useEffect(() => {
    if (!savedRoutes.current) return;
    const prev = savedRoutes.current;
    const next = rowsOf(routes, boardsRaw);
    if (JSON.stringify(prev) === JSON.stringify(next)) return;
    savedRoutes.current = next;
    saveRoutes(prev, next).catch(() => show("저장하지 못했어요. 새로고침한 뒤 다시 해 주세요"));
  }, [routes, boardsRaw]); // eslint-disable-line react-hooks/exhaustive-deps -- show는 바뀌지 않는다
  useEffect(() => {
    const next = JSON.stringify([vehicles, drivers]);
    if (!savedFleet.current || savedFleet.current === next) return;
    savedFleet.current = next;
    saveFleet(fleetCenter.current, vehicles, drivers).catch(() => show("저장하지 못했어요. 새로고침한 뒤 다시 해 주세요"));
  }, [vehicles, drivers]); // eslint-disable-line react-hooks/exhaustive-deps -- show는 바뀌지 않는다
  // 송영에 나오는 어르신: live는 이용 중인 분(오늘 오시는 분만 오늘 송영에), demo는 더미
  const transportElders = LIVE ? people.filter((p) => p.state === "이용 중").map((p) => toMapElder(p, undefined, center, center.name)) : seed;
  const boards = viewOf(boardsRaw, transportElders);
  // live 출결 송영 칸 = 등원 노선 호차
  const carOf = (id: string) => routes.find((r) => r.when === "등원" && boards.등원[r.id]?.some((s) => s.elder.id === id))?.car;
  const att = LIVE ? Object.fromEntries(Object.entries(attRaw).map(([id, a]) => [id, { ...a, van: carOf(id) ? `${carOf(id)}호차` : null }])) : attRaw;
  const recs = LIVE ? recsOf(attRows) : demoRecs;
  /** live: 화면 줄을 바로 고치고 뒤에서 저장, 다시 읽는다 */
  const putAtt = (elderId: string, day: string, fields: Partial<AttDbRow>, text: string) => {
    const at = new Date().toISOString();
    const log = { at, by: me.name, text };
    setAttRows((rows) => {
      const r = rows.find((r) => r.elder_id === elderId && r.day === day);
      return r
        ? rows.map((x) => (x === r ? { ...x, ...fields, attendance_logs: [...x.attendance_logs, log] } : x))
        : [...rows, { id: `new-${elderId}-${day}`, elder_id: elderId, day, in_at: null, out_at: null, auto_in: false, auto_out: false, no_auto_out: false, absent: null, memo: null, planned_by: null, van_up: null, van_down: null, van_miss: false, ...fields, attendance_logs: [log] }];
    });
    saveAtt(elderId, day, fields, at, me.name, text).catch(() => show("저장하지 못했어요. 새로고침한 뒤 다시 해 주세요")).then(pullAtt);
  };
  const setAttOf = (id: string, a: Att) => {
    if (!LIVE) return setDemoAtt((all) => ({ ...all, [id]: a }));
    const c = attChange(att[id], a);
    if (c) putAtt(id, TODAY_ISO, c.fields, c.text);
  };
  const setRecOf = (id: string, day: string, rec: DayRec | undefined) => {
    if (LIVE) return putAtt(id, day, dayFields(rec), rec?.log.at(-1)?.text ?? "결석 예정을 뺐어요");
    const key = day.split("-").map(Number).join("-");
    setDemoRecs((all) => {
      const mine = { ...all[id] };
      if (rec) mine[key] = rec;
      else delete mine[key];
      return { ...all, [id]: mine };
    });
  };
  // 송영 체크: 센터 하차 · 센터 승차는 출결 입실 · 퇴실 시각을 그대로 쓰고, 나머지(등원 승차 · 귀가 하차 · 미탑승)는 그날 출결 줄에
  const [demoRides, setRides] = useState(seedRides);
  const rides = LIVE ? ridesOf(attRows, TODAY_ISO) : demoRides;
  const setRideOf = (id: string, r: Ride) => {
    if (!LIVE) return setRides((all) => ({ ...all, [id]: r }));
    const { fields, text } = rideChange(rides[id] ?? {}, r);
    putAtt(id, TODAY_ISO, fields, text);
  };
  // 담당자는 맡은 어르신만 (기능정의서 2-3). 인수인계는 어르신 태그가 없는 글도 본다
  const only = scopeOf(me);
  const mine = only ? elders.filter((x) => x.manager === only) : elders;
  const minePeople = people.filter((p) => p.state === "이용 중" && (!only || p.manager === only));
  const seen = only ? handovers.filter((h) => !h.elderId || recElders.some((x) => x.id === h.elderId && x.manager === only)) : handovers;
  const needs = mine.filter((x) => x.item?.status === "확인 필요");
  const sample = elders.find((x) => x.name === "김영순"); // 푸시 예시(demo 더미)

  return (
    <div className="relative flex h-full min-h-[720px] min-w-[1280px] bg-canvas">
      <AppNav
        current={screen ?? ""}
        todo={{
          지도: [["확인할 일", needs.length]],
          "센터 기록": [["미작성", weekCount(recElders, records, 0, only).missing], ["안 읽음", seen.filter((h) => isUnread(h, me.name)).length]],
        }}
        me={me}
        others={LIVE ? [] : staff.filter((s) => s.active && s.id !== me.id)}
        centerName={center.name}
        managed={eldersOf(people, me.name)}
        alerts={needs.map((x) => ({ id: x.id, name: x.name, say: x.item!.say, since: x.item!.since }))}
        push={push}
        onPush={(on) => (setPush(on), on && show("창을 닫아도 주의 알림이 떠요"))}
        onExample={showExample}
        onPick={handoverActions.onOpenElder}
        onInfo={() => setInfo(true)}
        onSwitch={(s) => (onMe(s), show(`${s.name} ${s.role}으로 보고 있어요`))}
        onLogout={logout}
      />
      {/* key: 계정을 바꾸면 화면 안 거르기(담당자 고르기)도 처음부터 */}
      <Fragment key={me.id}>
      {screen === "지도" ? (
        <MapScreen elders={mine} people={minePeople} center={center} now={now} selectedId={mapSel} onSelect={setMapSel} onStatus={setStatus} onLog={addLog} onDetail={openDetail} zoneFirst={zoneOpen} />
      ) : screen === "출결" ? (
        <AttendanceScreen me={me} list={attList} att={att} onChange={setAttOf} recs={recs} onRec={setRecOf} />
      ) : screen === "송영" ? (
        <TransportScreen
          me={me}
          homes={homes}
          centerLL={center.at}
          att={att}
          rides={rides}
          onAtt={setAttOf}
          onRide={setRideOf}
          plan={{ routes, setRoutes, boards, setBoards, vehicles, setVehicles, drivers, setDrivers }}
        />
      ) : screen === "센터 기록" ? (
        <RecordsScreen me={me} elders={recElders} centerName={center.name} records={records} onSave={saveRecord} handovers={seen} {...handoverActions} />
      ) : screen === "어르신" ? (
        <EldersScreen me={me} staff={staff} people={people} onPeople={setPeople} openFirst={eldersOpen} onOpenMap={handoverActions.onOpenElder} onZone={openZone} vanOf={(id) => (carOf(id) ? `${carOf(id)}호차` : null)} />
      ) : screen === "관리" ? (
        <ManageScreen {...data} people={people} />
      ) : (
        <main className="grid flex-1 place-items-center text-[15px] text-ink-3">이 화면은 아직 준비 중이에요</main>
      )}
      </Fragment>

      {info ? (
        <MyInfoPage
          me={me}
          centerName={center.name}
          onClose={() => setInfo(false)}
          onToast={show}
          onSave={async (s, pw) => {
            if (LIVE && pw) {
              const bad = await changePassword(me.email, pw.now, pw.next);
              if (bad) return show(bad);
            }
            onStaff(staff.map((x) => (x.id === s.id ? s : x)));
            onMe(s);
            setInfo(false);
            show("내 정보를 저장했어요");
          }}
        />
      ) : null}
      {example && sample ? <PushExample name={sample.name} say={sample.item!.say} onPick={() => handoverActions.onOpenElder(sample.id)} onEnd={() => setExample(false)} /> : null}
      <Toast msg={toast} fixed />
    </div>
  );
}
