"use client";

import { useEffect, useRef, useState } from "react";
import { Building2, Bus } from "lucide-react";
import { KakaoPin, MapCtx, loadSdk, toLatLng } from "@/components/map/kakao-map";
import type { LL } from "@/lib/elders";
import { fetchRoad } from "@/lib/live";

/** 받은 도로 경로 (지나는 점들 → 구간들). null = 받는 중이거나 실패 → 곧은 선 */
const ROADS = new Map<string, LL[][] | null>();

/** 지난 정류장 수, 지난 점 수(센터 포함), 운행 중인지. 노선 관리처럼 진행이 없으면 모두 0 · false */
export type Progress = { morning: boolean; doneStops: number; doneN: number; riding: boolean };

/** 등원은 정류장들 → 센터, 귀가는 센터 → 정류장들. 지난 길과 운행 중인 차 자리(지난 점과 다음 점 가운데) */
export function pathOf<P extends { x: number; y: number }>(pts: P[], center: P, { morning, doneN, riding }: Progress, mid: (a: P, b: P) => P) {
  const path = morning ? [...pts, center] : [center, ...pts];
  const past = path.slice(0, Math.max(doneN, 1));
  const car = riding && doneN > 0 && path[doneN] ? mid(path[doneN - 1], path[doneN]) : null;
  return { path, past, car };
}

/** 노선 카카오 지도: 순서 그림과 같은 규칙으로 실제 자리에 그린다. 표시는 메인 지도와 같은 모양(센터 · 차량은 아이콘 둥근 판) */
export function RouteKakao({ label, stops, progress, centerLL, onFail, solid, className = "h-[220px]" }: {
  label: string;
  /** 지나는 순서대로 */
  stops: { id: string; n: number; at: LL }[];
  progress: Progress;
  centerLL: LL;
  onFail: () => void;
  /** 노선 관리: 진행 없이 경로 전체를 실선으로 */
  solid?: boolean;
  className?: string;
}) {
  const ats = stops.map((s) => s.at);
  const box = useRef<HTMLDivElement>(null);
  /* eslint-disable-next-line @typescript-eslint/no-explicit-any -- 카카오 SDK는 타입을 내주지 않는다 */
  const [map, setMap] = useState<any>(null);
  useEffect(() => {
    let dead = false;
    loadSdk().then(
      () => !dead && box.current && setMap(new window.kakao.maps.Map(box.current, { center: toLatLng(centerLL), level: 5 })),
      () => !dead && onFail(),
    );
    return () => {
      dead = true;
    };
    // 지도는 한 번만 만든다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pg = progress;
  // 지나는 순서대로 점들. 이웃한 두 점 사이(구간)마다 실제 도로 경로를 받고, 못 받으면 곧은 선
  const pts = pg.morning ? [...ats, centerLL] : [centerLL, ...ats];
  const ptsKey = JSON.stringify(pts);
  const [, redraw] = useState(0);
  useEffect(() => {
    if (pts.length < 2 || ROADS.has(ptsKey)) return;
    ROADS.set(ptsKey, null); // 받는 동안 · 실패하면 곧은 선 (같은 점들로 다시 부르지 않는다)
    fetchRoad(pts).then(
      (sections) => sections.length === pts.length - 1 && (ROADS.set(ptsKey, sections), redraw((n) => n + 1)),
      () => {},
    );
    // ptsKey가 pts를 모두 담는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ptsKey]);
  const segs = ROADS.get(ptsKey) ?? pts.slice(1).map((b, i) => [pts[i], { lat: (pts[i].lat + b.lat) / 2, lng: (pts[i].lng + b.lng) / 2 }, b]);
  // 지난 길: 지난 점까지의 구간들. 운행 중이면 다음 구간 가운데에 차
  const on = pg.riding && pg.doneN > 0 ? segs[pg.doneN - 1] : undefined;
  const mid = on ? Math.floor((on.length - 1) / 2) : 0;
  const car = on?.[mid];
  const past = [...segs.slice(0, Math.max(pg.doneN - 1, 0)).flat(), ...(on ? on.slice(0, mid + 1) : [])];
  const full = segs.flat();
  const key = JSON.stringify([full, past, solid]);
  useEffect(() => {
    if (!map) return;
    const k = window.kakao.maps;
    const lines = [
      solid
        ? new k.Polyline({ path: full.map(toLatLng), strokeWeight: 4, strokeColor: "#1E1E1D", strokeOpacity: 0.85 })
        : new k.Polyline({ path: full.map(toLatLng), strokeWeight: 3, strokeColor: "#6B6B68", strokeOpacity: 0.9, strokeStyle: "shortdot" }),
      ...(past.length > 1 ? [new k.Polyline({ path: past.map(toLatLng), strokeWeight: 4, strokeColor: "#1E1E1D", strokeOpacity: 0.85 })] : []),
    ];
    lines.forEach((l) => l.setMap(map));
    return () => lines.forEach((l) => l.setMap(null));
    // key가 그림에 쓰는 값을 모두 담는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);
  // 화면 맞춤은 정류장이 바뀔 때만 (도로 경로가 와도 보던 자리 그대로)
  useEffect(() => {
    if (!map) return;
    const k = window.kakao.maps;
    map.relayout();
    if (ats.length) {
      const b = new k.LatLngBounds();
      pts.forEach((p) => b.extend(toLatLng(p)));
      map.setBounds(b, 36, 36, 36, 36);
    } else map.setCenter(toLatLng(centerLL)); // 가는 분이 없으면 센터만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, ptsKey]);

  return (
    <MapCtx.Provider value={map}>
      <div ref={box} role="img" aria-label={label} className={`kakao-map relative w-full overflow-hidden rounded-control bg-sunken ${className}`} />
      {map ? (
        <>
          {stops.map((s, i) => {
            const done = i < pg.doneStops;
            return (
              <KakaoPin key={s.id} p={s.at} z={2}>
                <span className={`grid size-6 place-items-center rounded-full text-[12px] font-bold tabular-nums ring-2 shadow-float ${done ? "bg-plate text-on-plate ring-white" : "bg-surface text-ink ring-ink"}`}>{s.n}</span>
              </KakaoPin>
            );
          })}
          <KakaoPin p={centerLL} z={3}>
            <span className="flex h-7 items-center gap-1 rounded-full bg-surface py-0.5 pr-2.5 pl-0.5 text-[12px] font-bold text-ink shadow-float">
              <span className="grid size-6 place-items-center rounded-full bg-brand text-white"><Building2 size={13} /></span>
              센터
            </span>
          </KakaoPin>
          {car ? (
            <KakaoPin p={car} z={4}>
              <span aria-label="운행 중인 차" className="grid size-7 place-items-center rounded-full bg-brand text-white ring-2 ring-white shadow-float"><Bus size={14} /></span>
            </KakaoPin>
          ) : null}
        </>
      ) : null}
    </MapCtx.Provider>
  );
}
