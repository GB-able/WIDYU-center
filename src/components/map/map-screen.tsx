"use client";

import { ElderList } from "@/components/map/elder-list";
import { ElderPanel } from "@/components/map/elder-panel";
import { NeighborhoodMap } from "@/components/map/neighborhood-map";
import { NoticeBanner } from "@/components/notice-banner";
import { groupElders, type Elder, type Status } from "@/lib/dummy";

type Props = {
  elders: Elder[];
  now: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onStatus: (id: string, status: Status) => void;
};

/** 지도: 「누가 어디 계신가」. 확인할 일 처리는 확인할 일 화면이 맡는다. */
export function MapScreen({ elders, now, selectedId, onSelect, onStatus }: Props) {
  const groups = groupElders(elders, now);
  const selected = elders.find((x) => x.id === selectedId) ?? null;
  return (
    <>
      {/* 메뉴 | 어르신 목록 | 지도를 구분선으로 나누고, 지도는 나머지를 꽉 채운다 */}
      <ElderList groups={groups} selectedId={selectedId} onSelect={onSelect} />
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <NoticeBanner />
        <div className="relative flex min-h-0 flex-1">
          <NeighborhoodMap elders={elders} selectedId={selectedId} onSelect={onSelect} />
          {selected ? <ElderPanel key={selected.id} elder={selected} onClose={() => onSelect(null)} onStatus={onStatus} /> : null}
        </div>
      </main>
    </>
  );
}
