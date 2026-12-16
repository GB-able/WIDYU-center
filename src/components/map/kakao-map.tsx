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
type LL = { lat: number; lng: number };

// ponytail: 가짜 데이터는 동네 그림 좌표(x, y)라 센터를 실제 한 점에 놓고 환산한다. 실데이터가 위경도를 주면 지운다.
export const BASE = { lat: 37.6543, lng: 127.0565 };
const ORIGIN = { x: 410, y: 420 }; // 그림 속 센터 자리
const M_PER_UNIT = 250 / 112; // 그림에서 안심구역 250m = 112
export const toLatLng = (p: Pt | LL) => {
  const k = window.kakao.maps;
  if ("lat" in p) return new k.LatLng(p.lat, p.lng);
  const dy = ((ORIGIN.y - p.y) * M_PER_UNIT) / 111320;
  const dx = ((p.x - ORIGIN.x) * M_PER_UNIT) / (111320 * Math.cos((BASE.lat * Math.PI) / 180));
  return new k.LatLng(BASE.lat + dy, BASE.lng + dx);
};

const PANEL_SHIFT = 180;

let sdk: Promise<void> | null = null;
export { loadSdk };
const loadSdk = () =>
  (sdk ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_KEY}&autoload=false`;
    s.onload = () => (window.kakao?.maps ? window.kakao.maps.load(() => resolve()) : reject());
    s.onerror = () => reject();
    document.head.appendChild(s);
  }));

export const MapCtx = createContext<any>(null);

export type Pin = { key: string; p: Pt | LL; z: number; node: ReactNode };

type Props = {
  center: Pt | LL;
  radius: number; // m
  routes: { travelled: LL[]; ahead: LL[] };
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
    let ro: ResizeObserver | undefined;
    loadSdk().then(
      () => {
        if (dead || !box.current) return;
        const k = window.kakao.maps;
        const m = new k.Map(box.current, { center: toLatLng(center), level: 4 });
        const home = () => {
          m.relayout();
          m.setCenter(toLatLng(center));
          m.panBy(-PANEL_SHIFT, 0); // 왼쪽 정보 창을 뺀 면의 가운데에 센터가 오게
        };
        home();
        // 지도 칸 크기가 바뀌면(첫 그리기 · 창 크기) 다시 맞춘다
        ro = new ResizeObserver(home);
        ro.observe(box.current);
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
        new k.Polyline({ map: m, path: routes.travelled.map(toLatLng), strokeWeight: 4, strokeColor: "#4B4B49", strokeOpacity: 0.9, strokeStyle: "shortdot" });
        new k.Polyline({ map: m, path: routes.ahead.map(toLatLng), strokeWeight: 6, strokeColor: "#1E1E1D", strokeOpacity: 0.9 });
        setMap(m);
      },
      () => !dead && onFail(),
    );
    return () => {
      dead = true;
      ro?.disconnect();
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
export function KakaoPin({ p, z, children }: { p: Pt | LL; z: number; children: ReactNode }) {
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
