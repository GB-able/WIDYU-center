"use client";

import { useState, useSyncExternalStore } from "react";
import { PanelLeftOpen } from "lucide-react";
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
/** 화면이 이만큼 넓으면 어르신 목록을 펼친 채로, 좁으면 접은 채로 시작한다 */
const WIDE = "(min-width: 1600px)";
const watchWide = (fn: () => void) => {
  const m = matchMedia(WIDE);
  m.addEventListener("change", fn);
  return () => m.removeEventListener("change", fn);
};

export function MapScreen({ elders, now, selectedId, onSelect, onStatus, onLog }: Props) {
  const wide = useSyncExternalStore(watchWide, () => matchMedia(WIDE).matches, () => true);
  const [pref, setPref] = useState<boolean | null>(null); // 한 번 손으로 접거나 펴면 화면 너비와 상관없이 그대로
  const folded = pref ?? !wide;
  const groups = groupElders(elders, now);
  const selected = elders.find((x) => x.id === selectedId) ?? null;
  return (
    <>
      {/* 메뉴 | 어르신 목록 | 지도를 구분선으로 나누고, 지도는 나머지를 꽉 채운다 */}
      <ElderList groups={groups} selectedId={selectedId} onSelect={onSelect} folded={folded} onFold={() => setPref(true)} />
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <NoticeBanner />
        <div data-folded={folded || undefined} className="group/map relative flex min-h-0 flex-1">
          <NeighborhoodMap elders={elders} selectedId={selectedId} onSelect={onSelect} />
          {/* 목록을 접으면 왼쪽 아래 동그란 펼치기 버튼. 정보 창은 이 버튼 위까지만 내려온다(data-folded). */}
          {folded ? (
            <button
              type="button"
              onClick={() => setPref(false)}
              aria-label="어르신 목록 펼치기"
              title="어르신 목록 펼치기"
              className="absolute bottom-4 left-4 z-10 grid size-11 place-items-center rounded-full bg-surface text-ink-2 shadow-float transition-colors hover:text-ink"
            >
              <PanelLeftOpen size={19} />
            </button>
          ) : null}
          {selected ? <ElderPanel key={selected.id} elder={selected} onClose={() => onSelect(null)} onStatus={onStatus} onLog={onLog} /> : null}
        </div>
      </main>
    </>
  );
}
