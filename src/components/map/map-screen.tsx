"use client";

import { useState } from "react";
import { AppNav } from "@/components/app-nav";
import { ElderList } from "@/components/map/elder-list";
import { ElderPanel } from "@/components/map/elder-panel";
import { NeighborhoodMap } from "@/components/map/neighborhood-map";
import { elders, groupElders } from "@/lib/dummy";

/** 지도: 「누가 어디 계신가」. 확인할 일 처리는 확인할 일 화면이 맡는다. */
export function MapScreen() {
  const [selectedId, setSelectedId] = useState<string | null>("e01");
  const selected = elders.find((x) => x.id === selectedId) ?? null;

  return (
    <div className="flex h-full min-h-[720px] min-w-[1280px] bg-canvas">
      <AppNav current="지도" />
      <main className="flex min-w-0 flex-1 gap-3 p-3">
        <ElderList groups={groupElders(elders)} selectedId={selectedId} onSelect={setSelectedId} />
        <div className="relative flex min-w-0 flex-1">
          <NeighborhoodMap outside={elders.filter((x) => x.pos)} selectedId={selectedId} onSelect={setSelectedId} />
          {selected ? <ElderPanel elder={selected} onClose={() => setSelectedId(null)} /> : null}
        </div>
      </main>
    </div>
  );
}
