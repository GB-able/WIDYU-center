"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/* eslint-disable @typescript-eslint/no-explicit-any -- 카카오 SDK는 타입을 내주지 않는다 */
declare global {
  interface Window {
    kakao: any;
  }
}

export const KAKAO_KEY = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY;

type Pt = { x: number; y: number };

// ponytail: 가짜 데이터는 동네 그림 좌표(x, y)라 센터를 실제 한 점에 놓고 환산한다. 실데이터가 위경도를 주면 지운다.
const BASE = { lat: 37.6543, lng: 127.0565 };
const ORIGIN = { x: 410, y: 420 }; // 그림 속 센터 자리
const M_PER_UNIT = 250 / 112; // 그림에서 안심구역 250m = 112
export const toLatLng = (p: Pt) => {
  const k = window.kakao.maps;
  const dy = ((ORIGIN.y - p.y) * M_PER_UNIT) / 111320;
  const dx = ((p.x - ORIGIN.x) * M_PER_UNIT) / (111320 * Math.cos((BASE.lat * Math.PI) / 180));
  return new k.LatLng(BASE.lat + dy, BASE.lng + dx);
};

/** "M760 870 V620 H590" 같은 그림 경로(M·L·H·V만)를 점 목록으로 */
const pathPoints = (d: string) => {
  const out: Pt[] = [];
  let cur = { x: 0, y: 0 };
  for (const [, cmd, args] of d.matchAll(/([MLHV])\s*([^MLHV]*)/g)) {
    const n = args.trim().split(/[\s,]+/).map(Number);
    cur = cmd === "H" ? { x: n[0], y: cur.y } : cmd === "V" ? { x: cur.x, y: n[0] } : { x: n[0], y: n[1] };
    out.push(cur);
  }
  return out;
};

const PANEL_SHIFT = 180;

let sdk: Promise<void> | null = null;
const loadSdk = () =>
  (sdk ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_KEY}&autoload=false`;
    s.onload = () => (window.kakao?.maps ? window.kakao.maps.load(() => resolve()) : reject());
    s.onerror = () => reject();
    document.head.appendChild(s);
  }));

const MapCtx = createContext<any>(null);

export type Pin = { key: string; p: Pt; z: number; node: ReactNode };

type Props = {
  center: Pt;
  radius: number; // m
  routes: { travelled: string; ahead: string };
  pins: Pin[];
  onFail: () => void;
  tools: (act: { zoomIn: () => void; zoomOut: () => void; fit: () => void }) => ReactNode;
};

/** 카카오 지도 위에 안심구역 · 운행 경로 · 표시를 올린다. 불러오지 못하면 onFail. */
export function KakaoMap({ center, radius, routes, pins, onFail, tools }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<any>(null);

  useEffect(() => {
    let dead = false;
    loadSdk().then(
      () => {
        if (dead || !box.current) return;
        const k = window.kakao.maps;
        const m = new k.Map(box.current, { center: toLatLng(center), level: 4 });
        m.panBy(-PANEL_SHIFT, 0); // 왼쪽 정보 창을 뺀 면의 가운데에 센터가 오게
        new k.Circle({
          map: m,
          center: toLatLng(center),
          radius,
          strokeWeight: 1.5,
          strokeColor: "#6B6B68",
          strokeStyle: "dash",
          fillColor: "#1E1E1D",
          fillOpacity: 0.05,
        });
        new k.Polyline({ map: m, path: pathPoints(routes.travelled).map(toLatLng), strokeWeight: 4, strokeColor: "#8F8F8B", strokeStyle: "shortdot" });
        new k.Polyline({ map: m, path: pathPoints(routes.ahead).map(toLatLng), strokeWeight: 4, strokeColor: "#4B4B49" });
        setMap(m);
      },
      () => !dead && onFail(),
    );
    return () => {
      dead = true;
    };
    // 지도는 한 번만 만든다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fit = () => {
    const k = window.kakao.maps;
    const b = new k.LatLngBounds();
    [center, ...pins.map((x) => x.p)].forEach((p) => b.extend(toLatLng(p)));
    map.setBounds(b, 80, 80, 80, 80 + PANEL_SHIFT * 2); // 왼쪽은 정보 창만큼 더 띄운다
  };

  return (
    <MapCtx.Provider value={map}>
      <div ref={box} className="kakao-map absolute inset-0" />
      {map ? pins.map((x) => <KakaoPin key={x.key} p={x.p} z={x.z}>{x.node}</KakaoPin>) : null}
      {map ? tools({ zoomIn: () => map.setLevel(map.getLevel() - 1, { animate: true }), zoomOut: () => map.setLevel(map.getLevel() + 1, { animate: true }), fit }) : null}
    </MapCtx.Provider>
  );
}

/** 지도 위 한 표시: 카카오 CustomOverlay 안에 React로 그린다(가운데 맞춤). */
function KakaoPin({ p, z, children }: { p: Pt; z: number; children: ReactNode }) {
  const map = useContext(MapCtx);
  const [el] = useState(() => document.createElement("div"));
  const ov = useRef<any>(null);
  useEffect(() => {
    ov.current = new window.kakao.maps.CustomOverlay({ content: el, position: toLatLng(p), zIndex: z, clickable: true });
    ov.current.setMap(map);
    return () => ov.current.setMap(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, el]);
  useEffect(() => {
    ov.current?.setPosition(toLatLng(p));
    ov.current?.setZIndex(z);
  }, [p, z]);
  return createPortal(children, el);
}
