"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AppNav } from "@/components/app-nav";
import { AttendanceScreen } from "@/components/attendance/attendance-screen";
import { EldersScreen } from "@/components/elders/elders-screen";
import { ManageScreen } from "@/components/manage/manage-screen";
import { MapScreen } from "@/components/map/map-screen";
import { RecordsScreen, weekCount } from "@/components/records/records-screen";
import { TransportScreen } from "@/components/transport/transport-screen";
import { ro } from "@/components/status-box";
import { ME, NOW, elders as seed, statusLabel, type Status } from "@/lib/dummy";
import { seedAttendance, type Att } from "@/lib/attendance";
import { MY_NAME, isUnread, seedHandovers } from "@/lib/handover";
import { seedRecordsByElder, type Rec } from "@/lib/records";
import { seedRides, type Ride } from "@/lib/transport";

// 주소의 #map 등으로 화면을 고른다 (structure.md 1절의 화면 주소)
const subscribe = (fn: () => void) => {
  window.addEventListener("hashchange", fn);
  return () => window.removeEventListener("hashchange", fn);
};
const SCREENS: Record<string, string> = { "#map": "지도", "#attendance": "출결", "#transport": "송영", "#records": "센터 기록", "#elders": "어르신", "#manage": "관리" };

/** 로그인 뒤 공통 틀. 화면이 바뀌어도 어르신과 확인할 일 상태는 여기 하나로 이어진다. */
export function App() {
  const hash = useSyncExternalStore(subscribe, () => location.hash, () => "");
  const screen = SCREENS[hash] ?? (hash ? null : "지도");

  const [elders, setElders] = useState(seed);
  const [mapSel, setMapSel] = useState<string | null>("e01");
  // 지도 정보 창 「상세 보기」 → 어르신 명단에서 그분 세부 페이지를 연 채로 (12/14: 상세 화면은 따로 두지 않음)
  const [eldersOpen, setEldersOpen] = useState<string | null>(null);
  const openDetail = (id: string) => {
    setEldersOpen(id);
    location.hash = "#elders";
  };
  // 명단을 떠나면 비운다: 메뉴로 다시 들어오면 아무도 열리지 않은 명단
  if (eldersOpen && screen !== "어르신") setEldersOpen(null);
  // 무사하심이 된 줄이 1~2분 뒤 내려가도록 시계를 10초마다 갱신한다
  const [now, setNow] = useState(0); // 첫 화면에서는 시계를 읽지 않는다 (Next.js 사전 렌더)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(t);
  }, []);

  // ponytail: 화면 안에서만 바뀌는 기록. Supabase 연결 때 확인할 일 · 처리 기록 테이블에 저장한다.
  const addLog = (id: string, text: string) =>
    setElders((list) => list.map((x) => (x.id === id && x.item ? { ...x, item: { ...x.item, log: [...x.item.log, { at: NOW, by: ME, text }] } } : x)));
  const setStatus = (id: string, status: Status) =>
    setElders((list) =>
      list.map((x) => {
        if (x.id !== id || !x.item) return x;
        // 심박 일은 무사하심이면 주의가 풀리고, 되돌리면 다시 주의 (기능정의서 4-1)
        const heart = x.item.kind === "heart" ? (status === "무사하심" ? "normal" : "caution") : x.heart;
        const label = statusLabel(status, x.item.kind);
        const log = [...x.item.log, { at: NOW, by: ME, text: `상황을 「${label}」${ro(label)} 바꿨어요` }];
        return { ...x, heart, item: { ...x.item, status, log, changed: { at: NOW, by: ME, ms: Date.now() } } };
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
      setHandovers((l) => [{ id: `h${Date.now()}`, by: MY_NAME, day: "오늘" as const, at: NOW, elderId, text, okBy: [] }, ...l]),
    onCheck: (id: string) => setHandovers((l) => l.map((h) => (h.id === id ? { ...h, okBy: [...h.okBy, MY_NAME] } : h))),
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
  const waiting = elders.filter((x) => x.item?.status === "확인 필요").length;

  return (
    <div className="flex h-full min-h-[720px] min-w-[1280px] bg-canvas">
      <AppNav
        current={screen ?? ""}
        todo={{
          지도: [["확인할 일", waiting]],
          "센터 기록": [["미작성", weekCount(records, 0).missing], ["안 읽음", handovers.filter(isUnread).length]],
        }}
      />
      {screen === "지도" ? (
        <MapScreen elders={elders} now={now} selectedId={mapSel} onSelect={setMapSel} onStatus={setStatus} onLog={addLog} onDetail={openDetail} />
      ) : screen === "출결" ? (
        <AttendanceScreen att={att} onChange={setAttOf} />
      ) : screen === "송영" ? (
        <TransportScreen att={att} rides={rides} onAtt={setAttOf} onRide={setRideOf} />
      ) : screen === "센터 기록" ? (
        <RecordsScreen records={records} onSave={saveRecord} handovers={handovers} {...handoverActions} />
      ) : screen === "어르신" ? (
        <EldersScreen openFirst={eldersOpen} onOpenMap={handoverActions.onOpenElder} />
      ) : screen === "관리" ? (
        <ManageScreen />
      ) : (
        <main className="grid flex-1 place-items-center text-[15px] text-ink-3">이 화면은 아직 준비 중이에요</main>
      )}
    </div>
  );
}
