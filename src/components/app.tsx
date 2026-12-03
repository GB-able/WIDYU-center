"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AppNav } from "@/components/app-nav";
import { MapScreen } from "@/components/map/map-screen";
import { ro } from "@/components/status-box";
import { TodoScreen } from "@/components/todo/todo-screen";
import { ME, NOW, elders as seed, evalTodo, statusLabel, type Status } from "@/lib/dummy";

// 주소의 #map · #todo 로 화면을 고른다 (structure.md 1절의 화면 주소)
const subscribe = (fn: () => void) => {
  window.addEventListener("hashchange", fn);
  return () => window.removeEventListener("hashchange", fn);
};
const SCREENS: Record<string, string> = { "#map": "지도", "#todo": "확인할 일" };

/** 로그인 뒤 공통 틀. 화면이 바뀌어도 어르신·확인할 일 상태는 여기 하나로 이어진다. */
export function App() {
  const hash = useSyncExternalStore(subscribe, () => location.hash, () => "");
  const screen = SCREENS[hash] ?? (hash ? null : "지도");

  const [elders, setElders] = useState(seed);
  const [mapSel, setMapSel] = useState<string | null>("e01");
  const [todoSel, setTodoSel] = useState<string | null>("e01");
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
  const showOnMap = (id: string) => {
    setMapSel(id);
    location.hash = "#map";
  };

  const waiting = elders.filter((x) => x.item?.status === "확인 필요").length + (evalTodo.status === "확인 필요" ? 1 : 0);

  return (
    <div className="flex h-full min-h-[720px] min-w-[1280px] bg-canvas">
      <AppNav current={screen ?? ""} todo={waiting} />
      {screen === "지도" ? (
        <MapScreen elders={elders} now={now} selectedId={mapSel} onSelect={setMapSel} onStatus={setStatus} />
      ) : screen === "확인할 일" ? (
        <TodoScreen elders={elders} now={now} selectedId={todoSel} onSelect={setTodoSel} onStatus={setStatus} onLog={addLog} onMap={showOnMap} />
      ) : (
        <main className="grid flex-1 place-items-center text-[15px] text-ink-3">이 화면은 아직 준비 중이에요</main>
      )}
    </div>
  );
}
