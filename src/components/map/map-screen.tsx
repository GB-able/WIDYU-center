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
  onLog: (id: string, text: string) => void;
};

/** 지도: 「누가 어디 계신가」와 「지금 확인할 일」을 한 화면에서. 처리(상황 바꾸기 · 기록)는 정보 창에서. */
export function MapScreen({ elders, now, selectedId, onSelect, onStatus, onLog }: Props) {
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
          {selected ? <ElderPanel key={selected.id} elder={selected} onClose={() => onSelect(null)} onStatus={onStatus} onLog={onLog} /> : null}
        </div>
      </main>
    </>
  );
}
