"use client";

import { useState } from "react";
import { AppNav } from "@/components/app-nav";
import { ElderList } from "@/components/map/elder-list";
import { ElderPanel } from "@/components/map/elder-panel";
import { NeighborhoodMap } from "@/components/map/neighborhood-map";
import { NOW, TODAY, elders, groupElders, summary } from "@/lib/dummy";

export function MapScreen() {
  const [selectedId, setSelectedId] = useState<string | null>("e01");
  const selected = elders.find((x) => x.id === selectedId) ?? null;

  return (
    <div className="flex h-full min-h-[720px] min-w-[1280px]">
      <AppNav current="지도" />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-6 border-b border-line bg-surface px-6">
          <h1 className="text-[18px] font-bold tracking-[-0.02em]">지도</h1>
          <p className="flex items-baseline gap-2 text-[15px] text-ink-2">
            센터에 계신 분 <b className="text-[17px] font-bold text-ink">{summary.present}</b>
            <span className="text-ink-4">·</span>
            송영 중 <b className="text-[17px] font-bold text-ink">{summary.inVan}</b>
            <span className="text-ink-4">·</span>
            <a href="#todo" className="flex items-baseline gap-2 rounded-sm underline-offset-4 hover:underline">
              확인할 일 <b className="text-[17px] font-bold text-caution">{summary.todo}</b>
            </a>
          </p>
          <div className="ml-auto flex items-center gap-4 text-[14px] text-ink-3">
            <span>
              {TODAY} {NOW}
            </span>
            <span className="flex items-center gap-2 text-ink-2">
              <span className="grid size-7 place-items-center rounded-full bg-sunken text-[12px] font-semibold text-ink-2">서윤</span>
              이서윤 센터장
            </span>
          </div>
        </header>

        <div className="flex min-h-0 flex-1">
          <ElderList groups={groupElders(elders)} selectedId={selectedId} onSelect={setSelectedId} />
          <div className="relative flex min-w-0 flex-1">
            <NeighborhoodMap outside={elders.filter((x) => x.pos)} selectedId={selectedId} onSelect={setSelectedId} />
            {selected ? <ElderPanel elder={selected} onClose={() => setSelectedId(null)} /> : null}
          </div>
        </div>
      </div>
    </div>
  );
}
