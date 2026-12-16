"use client";

import { useState } from "react";
import { PanelLeftOpen } from "lucide-react";
import { ElderList } from "@/components/map/elder-list";
import { ElderPanel } from "@/components/map/elder-panel";
import { NeighborhoodMap } from "@/components/map/neighborhood-map";
import { ZonePage } from "@/components/map/zone-page";
import { NoticeBanner } from "@/components/notice-banner";
import { LIVE } from "@/lib/supabase";
import { dropSettled, groupElders, type Elder, type Status } from "@/lib/dummy";
import type { Center } from "@/lib/center";
import type { Person } from "@/lib/elders";

type Props = {
  elders: Elder[];
  /** 안심구역 창에 고를 수 있는 분 (이용 중, 담당자는 맡은 분만) */
  people: Person[];
  /** 센터(이름 · 주소 · 안심구역 반경). 관리 › 센터 정보를 따른다 */
  center: Center;
  now: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onStatus: (id: string, status: Status, itemId?: string) => void;
  onLog: (id: string, text: string, itemId?: string) => void;
  onDetail: (id: string) => void;
  /** 명단에서 「안심구역」으로 들어왔으면 그분으로 안심구역 창을 연 채 시작 */
  zoneFirst?: string | null;
};

/** 지도: 「누가 어디 계신가」와 「지금 확인할 일」을 한 화면에서. 처리(상황 바꾸기 · 기록)는 정보 창에서. */
export function MapScreen({ elders: all, people, center, now, selectedId, onSelect, onStatus, onLog, onDetail, zoneFirst }: Props) {
  const [folded, setPref] = useState(false); // 어르신 목록은 화면 폭과 관계없이 펼친 채로 시작 (12/14 사용자 결정)
  const [zone, setZone] = useState(!!zoneFirst);
  const elders = dropSettled(all, now);
  const groups = groupElders(elders);
  const selected = elders.find((x) => x.id === selectedId) ?? null;
  const asOf = LIVE && now ? new Date(now).toLocaleString("ko-KR", { month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }) : undefined;
  return (
    <>
      {/* 메뉴 | 어르신 목록 | 지도를 구분선으로 나누고, 지도는 나머지를 꽉 채운다 */}
      <ElderList groups={groups} selectedId={selectedId} onSelect={onSelect} folded={folded} onFold={() => setPref(true)} asOf={asOf} />
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <NoticeBanner />
        <div data-folded={folded || undefined} className="group/map relative flex min-h-0 flex-1">
          <NeighborhoodMap elders={elders} radius={center.radius} live={LIVE ? { name: center.name, at: center.at } : undefined} selectedId={selectedId} onSelect={onSelect} onZone={() => setZone(true)} />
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
          {selected ? <ElderPanel key={selected.id} elder={selected} onClose={() => onSelect(null)} onStatus={onStatus} onLog={onLog} onDetail={onDetail} /> : null}
          {zone ? <ZonePage people={people} center={center} selectedId={selectedId} onClose={() => setZone(false)} onShow={(id) => (onSelect(id), setZone(false))} /> : null}
        </div>
      </main>
    </>
  );
}
