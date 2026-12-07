"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AppNav } from "@/components/app-nav";
import { MapScreen } from "@/components/map/map-screen";
import { RecordsScreen } from "@/components/records/records-screen";
import { ro } from "@/components/status-box";
import { ME, NOW, elders as seed, statusLabel, type Status } from "@/lib/dummy";
import { seedRecordsByElder, type Rec } from "@/lib/records";

// 주소의 #map 등으로 화면을 고른다 (structure.md 1절의 화면 주소)
const subscribe = (fn: () => void) => {
  window.addEventListener("hashchange", fn);
  return () => window.removeEventListener("hashchange", fn);
};
const SCREENS: Record<string, string> = { "#map": "지도", "#records": "센터 기록" };

/** 로그인 뒤 공통 틀. 화면이 바뀌어도 어르신과 확인할 일 상태는 여기 하나로 이어진다. */
export function App() {
  const hash = useSyncExternalStore(subscribe, () => location.hash, () => "");
  const screen = SCREENS[hash] ?? (hash ? null : "지도");

  const [elders, setElders] = useState(seed);
  const [mapSel, setMapSel] = useState<string | null>("e01");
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
  const waiting = elders.filter((x) => x.item?.status === "확인 필요").length;

  return (
    <div className="flex h-full min-h-[720px] min-w-[1280px] bg-canvas">
      <AppNav current={screen ?? ""} todo={waiting} />
      {screen === "지도" ? (
        <MapScreen elders={elders} now={now} selectedId={mapSel} onSelect={setMapSel} onStatus={setStatus} onLog={addLog} />
      ) : screen === "센터 기록" ? (
        <RecordsScreen records={records} onSave={saveRecord} />
      ) : (
        <main className="grid flex-1 place-items-center text-[15px] text-ink-3">이 화면은 아직 준비 중이에요</main>
      )}
    </div>
  );
}
