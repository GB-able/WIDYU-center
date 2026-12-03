"use client";

import { useState } from "react";
import { AppNav } from "@/components/app-nav";
import { ElderList } from "@/components/map/elder-list";
import { ElderPanel } from "@/components/map/elder-panel";
import { NeighborhoodMap } from "@/components/map/neighborhood-map";
import { ME, NOW, elders as seed, groupElders, type Status } from "@/lib/dummy";

/** 지도: 「누가 어디 계신가」. 확인할 일 처리는 확인할 일 화면이 맡는다. */
export function MapScreen() {
  const [elders, setElders] = useState(seed);
  const [selectedId, setSelectedId] = useState<string | null>("e01");
  // ponytail: 화면 안에서만 바뀌는 상황. Supabase 연결 때 확인할 일 테이블에 저장한다.
  const setStatus = (id: string, status: Status) =>
    setElders((list) =>
      list.map((x) => {
        if (x.id !== id || !x.item) return x;
        // 심박 일은 무사하심이면 주의가 풀리고, 되돌리면 다시 주의 (기능정의서 4-1)
        const heart = x.item.kind === "heart" ? (status === "무사하심" ? "normal" : "caution") : x.heart;
        return { ...x, heart, item: { ...x.item, status, changed: { at: NOW, by: ME } } };
      }),
    );
  const selected = elders.find((x) => x.id === selectedId) ?? null;

  return (
    <div className="flex h-full min-h-[720px] min-w-[1280px] bg-canvas">
      <AppNav current="지도" />
      <main className="flex min-w-0 flex-1 gap-3 p-3">
        <ElderList groups={groupElders(elders)} selectedId={selectedId} onSelect={setSelectedId} />
        <div className="relative flex min-w-0 flex-1">
          <NeighborhoodMap outside={elders.filter((x) => x.pos)} selectedId={selectedId} onSelect={setSelectedId} />
          {selected ? <ElderPanel key={selected.id} elder={selected} onClose={() => setSelectedId(null)} onStatus={setStatus} /> : null}
        </div>
      </main>
    </div>
  );
}
