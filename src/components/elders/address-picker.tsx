"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, MapPin, Search } from "lucide-react";
import { FIELD, SAVE } from "@/components/ui";
import { BASE, KAKAO_KEY, loadSdk } from "@/components/map/kakao-map";
import { CENTER_PT, HOMES, ptOf } from "@/lib/transport";
import { seedPeople, type LL } from "@/lib/elders";

// ponytail: 주소 검색은 가짜 동네 주소에서만 찾는다. 실데이터면 카카오 로컬 주소 검색으로 바꾼다.
const ADDRS = [
  ...new Map(
    [
      ...[...HOMES.values()].map((s) => [s.addr, s.place.includes("경로당") ? s.place : ""] as const),
      ...seedPeople().map((p) => [p.address, ""] as const),
    ].filter(([a]) => /가람시/.test(a)),
  ),
].sort(([a], [b]) => a.localeCompare(b, "ko", { numeric: true }));

/** 가짜 주소 → 위경도: 노선 그림 자리를 센터 기준으로 옮긴다(그림 1칸 ≈ 4m) */
export const llOf = (addr: string): LL => {
  const p = ptOf(addr);
  return {
    lat: BASE.lat - ((p.y - CENTER_PT.y) * 4) / 111320,
    lng: BASE.lng + ((p.x - CENTER_PT.x) * 4) / (111320 * Math.cos((BASE.lat * Math.PI) / 180)),
  };
};

/** 등록 페이지 위를 덮는 주소 찾기: 검색 → 결과 고르기 → 지도를 끌어 핀 맞추기 → 이 위치로 */
export function AddressPicker({
  title,
  zone,
  start,
  onBack,
  onPick,
}: {
  title: string;
  /** 집이면 안심구역 원(지름 150m)을 같이 보인다 */
  zone: boolean;
  start: { addr: string; at: LL } | null;
  onBack: () => void;
  onPick: (v: { addr: string; at: LL }) => void;
}) {
  const [q, setQ] = useState("");
  const [got, setGot] = useState(start);
  const key = q.replace(/\s/g, "");
  const hits = key ? ADDRS.filter(([a, n]) => (a + n).replace(/\s/g, "").includes(key)) : [];
  return (
    <div
      role="dialog"
      aria-label={title}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation(); // 등록 페이지까지 닫히지 않게
        onBack();
      }}
      className="absolute inset-0 z-10 flex flex-col bg-canvas"
    >
      <header className="flex items-center gap-2 border-b border-line px-3 py-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="등록으로 돌아가기"
          className="grid size-9 shrink-0 place-items-center rounded-control text-ink-2 hover:bg-surface hover:text-ink"
        >
          <ArrowLeft size={18} />
        </button>
        <h2 className="text-[16px] font-bold tracking-[-0.02em]">{title}</h2>
      </header>
      <div className="px-5 pt-4 pb-3">
        <label className="relative flex items-center">
          <Search size={16} className="pointer-events-none absolute left-3 text-ink-3" />
          <input
            autoFocus={!got}
            value={q}
            onChange={(e) => (setQ(e.target.value), setGot(null))}
            placeholder="도로명, 건물 이름"
            aria-label="주소 검색"
            className={`${FIELD} w-full pl-9`}
          />
        </label>
      </div>
      {got ? (
        <>
          <PinMap key={got.addr} start={got.at} zone={zone} onMove={(at) => setGot({ ...got, at })} />
          <p className="px-5 pt-3 text-[15px] font-semibold">{got.addr}</p>
          <footer className="mt-auto flex px-5 py-4">
            <button type="button" onClick={() => onPick(got)} className={`${SAVE} ml-auto`}>
              이 위치로
            </button>
          </footer>
        </>
      ) : key ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
          <p className="px-3 pb-1 text-[13px] text-ink-3 tabular-nums">총 {hits.length}건</p>
          {hits.map(([a, n]) => (
            <button
              key={a}
              type="button"
              onClick={() => (setQ(n || a.replace("가람시 햇살구 ", "")), setGot({ addr: a, at: llOf(a) }))}
              className="flex w-full flex-col items-start rounded-control px-3 py-2.5 text-left hover:bg-surface"
            >
              <span className="text-[14px] font-semibold">{a}</span>
              {n ? <span className="text-[13px] text-ink-3">{n}</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** 핀은 지도 가운데에 서 있고 지도를 끈다. 끄는 동안은 원을 감추고(움직이는 상태), 놓으면 다시 그린다(고정된 상태) */
function PinMap({ start, zone, onMove }: { start: LL; zone: boolean; onMove: (at: LL) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [moving, setMoving] = useState(false);
  const [fail, setFail] = useState(!KAKAO_KEY);
  const move = useRef(onMove);
  useEffect(() => {
    move.current = onMove;
  });
  useEffect(() => {
    if (!KAKAO_KEY) return;
    let dead = false;
    loadSdk().then(
      () => {
        if (dead || !box.current) return;
        const k = window.kakao.maps;
        const c = new k.LatLng(start.lat, start.lng);
        const m = new k.Map(box.current, { center: c, level: 2 });
        const ring = zone
          ? new k.Circle({ map: m, center: c, radius: 75, strokeWeight: 1.5, strokeColor: "#6B6B68", strokeStyle: "dash", fillColor: "#1E1E1D", fillOpacity: 0.05 })
          : null;
        k.event.addListener(m, "dragstart", () => (setMoving(true), ring?.setMap(null)));
        k.event.addListener(m, "dragend", () => {
          const at = m.getCenter();
          setMoving(false);
          ring?.setPosition(at);
          ring?.setMap(m);
          move.current({ lat: at.getLat(), lng: at.getLng() });
        });
      },
      () => !dead && setFail(true),
    );
    return () => {
      dead = true;
    };
    // 지도는 주소를 고를 때 한 번만 만든다(key로 다시 만듦)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="relative mx-5 h-72 shrink-0 overflow-hidden rounded-control bg-sunken">
      {fail ? (
        <p className="grid h-full place-items-center text-[14px] text-ink-3">지도를 불러오지 못했어요</p>
      ) : (
        <>
          <div ref={box} className="kakao-map absolute inset-0" />
          <MapPin
            size={34}
            aria-hidden
            className={`pointer-events-none absolute top-1/2 left-1/2 z-10 -translate-x-1/2 fill-brand-strong text-white transition-transform duration-150 ${moving ? "-translate-y-[calc(100%+6px)]" : "-translate-y-full"}`}
          />
        </>
      )}
    </div>
  );
}
