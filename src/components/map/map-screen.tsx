"use client";

import { useEffect, useState } from "react";
import { AppNav } from "@/components/app-nav";
import { ElderList } from "@/components/map/elder-list";
import { ElderPanel } from "@/components/map/elder-panel";
import { NeighborhoodMap } from "@/components/map/neighborhood-map";
import { ME, NOW, elders as seed, groupElders, needsContact, type Status } from "@/lib/dummy";

/** 지도: 「누가 어디 계신가」. 확인할 일 처리는 확인할 일 화면이 맡는다. */
export function MapScreen() {
  const [elders, setElders] = useState(seed);
  const [selectedId, setSelectedId] = useState<string | null>("e01");
  // 무사하심이 된 줄이 1~2분 뒤 내려가도록 시계를 10초마다 갱신한다
  const [now, setNow] = useState(0); // 첫 화면에서는 시계를 읽지 않는다 (Next.js 사전 렌더)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(t);
  }, []);
  const groups = groupElders(elders, now);
  // ponytail: 화면 안에서만 바뀌는 상황. Supabase 연결 때 확인할 일 테이블에 저장한다.
  const setStatus = (id: string, status: Status) =>
    setElders((list) =>
      list.map((x) => {
        if (x.id !== id || !x.item) return x;
        // 심박 일은 무사하심이면 주의가 풀리고, 되돌리면 다시 주의 (기능정의서 4-1)
        const heart = x.item.kind === "heart" ? (status === "무사하심" ? "normal" : "caution") : x.heart;
        return { ...x, heart, item: { ...x.item, status, changed: { at: NOW, by: ME, ms: Date.now() } } };
      }),
    );
  const selected = elders.find((x) => x.id === selectedId) ?? null;

  return (
    <div className="flex h-full min-h-[720px] min-w-[1280px] bg-canvas">
      <AppNav current="지도" />
      <main className="flex min-w-0 flex-1 gap-3 p-3">
        <ElderList groups={groups} selectedId={selectedId} onSelect={setSelectedId} />
        <div className="relative flex min-w-0 flex-1">
          <NeighborhoodMap
            outside={elders.filter((x) => x.pos)}
            atCenter={[
              ...groups.urgent.filter((x) => needsContact(x) && x.place === "center" && x.item?.status !== "무사하심"),
              // 센터에 계신 분은 지도에 따로 점이 없으니, 고른 동안만 센터 카드 아래에 붙인다
              ...(selected?.place === "center" && !(needsContact(selected) && selected.item?.status !== "무사하심") ? [selected] : []),
            ]} selectedId={selectedId} onSelect={setSelectedId} />
          {selected ? <ElderPanel key={selected.id} elder={selected} onClose={() => setSelectedId(null)} onStatus={setStatus} /> : null}
        </div>
      </main>
    </div>
  );
}
