"use client";

import { Fragment, useEffect, useState, useSyncExternalStore } from "react";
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
import { seedCenter, type Center } from "@/lib/center";
import { eldersOf, scopeOf, seedInvites, seedStaff, staffOf, type Staff } from "@/lib/staff";
import { LIVE, supabase } from "@/lib/supabase";
import { NOW, elders as seed, statusLabel, syncManagers, type Status } from "@/lib/dummy";
import { seedAttendance, type Att } from "@/lib/attendance";
import { isUnread, seedHandovers } from "@/lib/handover";
import { seedRecordsByElder, type Rec } from "@/lib/records";
import { homesOf, seedRides, type Ride } from "@/lib/transport";
import { seedPeople } from "@/lib/elders";

// 주소의 #map 등으로 화면을 고른다 (structure.md 1절의 화면 주소)
const subscribe = (fn: () => void) => {
  window.addEventListener("hashchange", fn);
  return () => window.removeEventListener("hashchange", fn);
};
const SCREENS: Record<string, string> = { "#map": "지도", "#attendance": "출결", "#transport": "송영", "#records": "센터 기록", "#elders": "어르신", "#manage": "관리" };


/** 로그인 전후를 가르는 바깥 틀. 계정 명단 · 초대 · 누구로 들어왔는지는 여기 하나로 (로그인 · 가입 · 관리 직원 탭이 같이 쓴다). */
export function App() {
  const hash = useSyncExternalStore(subscribe, () => location.hash, () => "");
  // ponytail: 계정 · 초대는 화면 안에서만. Supabase 연결 때 직원 계정 · 초대 테이블로.
  const [staff, setStaff] = useState(seedStaff);
  const [invites, setInvites] = useState(seedInvites);
  const [me, setMe] = useState<Staff | null>(null);
  // live: 저장된 로그인을 확인하기 전에는 아무것도 그리지 않는다(로그인 화면이 깜빡이지 않게)
  const [ready, setReady] = useState(!LIVE);
  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION" && session) {
        setMe(staffOf(session.user));
        if (location.hash === "#login") location.hash = "#map";
      }
      if (event === "SIGNED_OUT") setMe(null);
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  // ponytail: 센터 정보(이름 · 안심구역 반경)도 화면 안에서만. 관리에서 고치면 지도 원 · 안심구역 창이 따라간다
  const [center, setCenter] = useState(seedCenter);
  const [toast, show] = useToast();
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
  if (!ready) return <main className="h-full bg-canvas" />;
  if (!me) {
    const inviteCode = hash.startsWith("#invite-") ? hash.slice(8) : undefined;
    return <LoginScreen key={hash} staff={staff} invites={invites} centerName={center.name} inviteCode={inviteCode} onLogin={login} onSignup={signup} />;
  }
  return <Shell me={me} staff={staff} onStaff={setStaff} onMe={setMe} center={center} onCenter={setCenter} toast={toast} show={show} hash={hash} />;
}

/** 로그인 뒤 공통 틀. 화면이 바뀌어도 어르신과 확인할 일 상태는 여기 하나로 이어진다. */
function Shell({ me, staff, onStaff, onMe, center, onCenter, toast, show, hash }: {
  me: Staff;
  staff: Staff[];
  onStaff: (s: Staff[]) => void;
  onMe: (s: Staff | null) => void;
  center: Center;
  onCenter: (c: Center) => void;
  toast: string | null;
  show: (m: string) => void;
  hash: string;
}) {
  const screen = SCREENS[hash] ?? (hash ? null : "지도");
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
  // ponytail: 어르신 명단도 화면 안에서만. Supabase 연결 때 어르신 센터 정보 · 이용 종료 테이블에 저장한다. 송영 주소 · 집 핀이 노선 관리 경유지(homes)로 이어진다
  const [people, setPeople] = useState(seedPeople);
  // ponytail: 담당자 출처는 명단(people) 하나. 지도 상태는 여기서 맞추고, 모듈 더미 elders(출결 · 송영 · 센터 기록이 바로 읽음)는 syncManagers로. Supabase 때는 join으로.
  const managerOf = new Map(people.map((p) => [p.id, p.manager ?? ""]));
  const elders = eldersState.map((x) => (managerOf.has(x.id) && x.manager !== managerOf.get(x.id) ? { ...x, manager: managerOf.get(x.id)! } : x));
  useEffect(() => syncManagers(managerOf), [people]); // eslint-disable-line react-hooks/exhaustive-deps -- managerOf는 people에서만 나온다
  const homes = homesOf(people);
  const [mapSel, setMapSel] = useState<string | null>("e01");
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
  const [now, setNow] = useState(0); // 첫 화면에서는 시계를 읽지 않는다 (Next.js 사전 렌더)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(t);
  }, []);

  // ponytail: 화면 안에서만 바뀌는 기록. Supabase 연결 때 확인할 일 · 처리 기록 테이블에 저장한다.
  const addLog = (id: string, text: string) =>
    setElders((list) => list.map((x) => (x.id === id && x.item ? { ...x, item: { ...x.item, log: [...x.item.log, { at: NOW, by: me.name, text }] } } : x)));
  const setStatus = (id: string, status: Status) =>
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
  // ponytail: 상태변화기록도 화면 안에서만 바뀐다. Supabase 연결 때 상태변화기록 테이블에 저장한다.
  const [records, setRecords] = useState(seedRecordsByElder);
  const saveRecord = (id: string, rec: Rec) =>
    setRecords((all) => ({ ...all, [id]: [...all[id].filter((r) => r.week !== rec.week), rec].sort((a, b) => a.week - b.week) }));
  // ponytail: 인수인계도 화면 안에서만. Supabase 연결 때 인수인계 · 확인한 사람 테이블에 저장한다.
  const [handovers, setHandovers] = useState(seedHandovers);
  const handoverActions = {
    onAdd: (text: string, elderId?: string) =>
      setHandovers((l) => [{ id: `h${Date.now()}`, by: me.name, day: "오늘" as const, at: NOW, elderId, text, okBy: [] }, ...l]),
    onCheck: (id: string) => setHandovers((l) => l.map((h) => (h.id === id ? { ...h, okBy: [...h.okBy, me.name] } : h))),
    // 고치면 확인한 사람을 비운다: 다른 사람에게 다시 안 읽음 (structure.md 7-2)
    onEdit: (id: string, text: string) => setHandovers((l) => l.map((h) => (h.id === id ? { ...h, text, okBy: [], editedAt: `오늘 ${NOW}` } : h))),
    onDelete: (id: string) => setHandovers((l) => l.filter((h) => h.id !== id)),
    onOpenElder: (elderId: string) => {
      setMapSel(elderId);
      location.hash = "#map";
    },
  };
  // ponytail: 오늘 출결도 화면 안에서만. Supabase 연결 때 출결 테이블에 저장하고 송영 체크와 잇는다(기능정의서 7절).
  const [att, setAtt] = useState(seedAttendance);
  const setAttOf = (id: string, a: Att) => setAtt((all) => ({ ...all, [id]: a }));
  // ponytail: 송영 체크도 화면 안에서만. 센터 하차 · 센터 승차는 출결 입실 · 퇴실 시각을 그대로 쓴다.
  const [rides, setRides] = useState(seedRides);
  const setRideOf = (id: string, r: Ride) => setRides((all) => ({ ...all, [id]: r }));
  // 담당자는 맡은 어르신만 (기능정의서 2-3). 인수인계는 어르신 태그가 없는 글도 본다
  const only = scopeOf(me);
  const mine = only ? elders.filter((x) => x.manager === only) : elders;
  const minePeople = people.filter((p) => p.state === "이용 중" && (!only || p.manager === only));
  const seen = only ? handovers.filter((h) => !h.elderId || mine.some((x) => x.id === h.elderId)) : handovers;
  const needs = mine.filter((x) => x.item?.status === "확인 필요");
  const sample = elders.find((x) => x.name === "김영순")!;

  return (
    <div className="relative flex h-full min-h-[720px] min-w-[1280px] bg-canvas">
      <AppNav
        current={screen ?? ""}
        todo={{
          지도: [["확인할 일", needs.length]],
          "센터 기록": [["미작성", weekCount(records, 0, only).missing], ["안 읽음", seen.filter((h) => isUnread(h, me.name)).length]],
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
        <AttendanceScreen me={me} att={att} onChange={setAttOf} />
      ) : screen === "송영" ? (
        <TransportScreen me={me} homes={homes} att={att} rides={rides} onAtt={setAttOf} onRide={setRideOf} />
      ) : screen === "센터 기록" ? (
        <RecordsScreen me={me} records={records} onSave={saveRecord} handovers={seen} {...handoverActions} />
      ) : screen === "어르신" ? (
        <EldersScreen me={me} staff={staff} people={people} onPeople={setPeople} openFirst={eldersOpen} onOpenMap={handoverActions.onOpenElder} onZone={openZone} />
      ) : screen === "관리" ? (
        <ManageScreen staff={staff} onStaff={onStaff} people={people} center={center} onCenter={onCenter} />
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
          onSave={(s) => {
            onStaff(staff.map((x) => (x.id === s.id ? s : x)));
            onMe(s);
            setInfo(false);
            show("내 정보를 저장했어요");
          }}
        />
      ) : null}
      {example ? <PushExample name={sample.name} say={sample.item!.say} onPick={() => handoverActions.onOpenElder(sample.id)} onEnd={() => setExample(false)} /> : null}
      <Toast msg={toast} fixed />
    </div>
  );
}
