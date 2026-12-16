"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { EVERY, USUAL_BPM } from "@/lib/dummy";

const W = 380;
const H = 170;
const PAD = { l: 30, r: 6, t: 30, b: 26 };
const PW = W - PAD.l - PAD.r;
/** 세로 눈금 6줄: 사람 심박이 나올 수 있는 범위(30~180 BPM)로 고정. 30 간격이라 평소 범위(60 · 90)가 눈금과 맞는다(12/4 사용자 결정). */
const TICKS_Y = [30, 60, 90, 120, 150, 180];
const Y = [TICKS_Y[0], TICKS_Y[5]] as const;
/** 숫자 글자가 양 끝에서 잘리지 않게 안쪽으로 당긴 x */
const inside = (v: number, half: number) => Math.min(Math.max(v, PAD.l + half), W - PAD.r - half);
/** 한 번에 보이는 시간(초). 5초에 한 점이라 점 18개, 곡선이 넉넉하게 굽는다. */
export const WINDOW = 90;
/** 좌우 버튼 한 번에 넘기는 시간(초) */
const STEP = 10;

/** 점들을 지나는 부드러운 곡선(단조 3차 보간: 점보다 위아래로 튀어 나가지 않는다) */
function smooth(p: number[][]) {
  const n = p.length;
  if (n < 3) return p.map(([a, b], i) => `${i ? "L" : "M"}${a},${b}`).join("");
  const d = p.slice(1).map(([a, b], i) => (b - p[i][1]) / (a - p[i][0]));
  const m = p.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  return p.reduce((s, [a, b], i) => {
    if (!i) return `M${a},${b}`;
    const [a0, b0] = p[i - 1];
    const h = (a - a0) / 3;
    return `${s}C${a0 + h},${b0 + m[i - 1] * h} ${a - h},${b - m[i] * h} ${a},${b}`;
  }, "");
}

/** t: 사건 시작 뒤 초(EVERY의 배수, 배열 i번째는 t = i × EVERY), at: 「HH:MM:SS」, hit: 주의로 판별된 심박 */
export type HeartPt = { t: number; at: string; bpm: number; hit: boolean };

/**
 * 사건 심박 그래프 (12/4 사용자가 고른 예시 모양: 주황 선 + 아래로 옅어지는 면, 평소 범위 띠).
 * 1분 30초 창에 5초마다 한 점을 곡선으로 잇는다(12/4 사용자 예시: 가는 주황 선 + 진한 면, 점은 안 찍음).
 * 주의 심박만 빨간 빈 동그라미와 숫자로 짚는다. 가리킨 점(또는 이력에서 고른 점)은 보라 동그라미 + 숫자 말풍선, 아래에 그 시각. 창은 지금을 따라 흐른다(viewEnd가 null).
 * 넘기기: 좌우 버튼(10초씩, 두 번 누르면 사건 처음 · 지금으로), 끌기, 가로 스크롤(트랙패드 · Shift+휠). 「지금으로」나 오른쪽 끝까지 가면 다시 따라간다.
 * mark: 주의 심박 이력에서 고른 점(둥근 테로 짚는다).
 */
export function HeartChart({ pts, label, viewEnd, onView, mark }: { pts: HeartPt[]; label: string; viewEnd: number | null; onView: (end: number | null) => void; mark: number | null }) {
  const now = pts[pts.length - 1].t;
  const at = (t: number) => pts[Math.round(t / EVERY)];
  const [hover, setHover] = useState<number | null>(null);
  const drag = useRef<{ x: number; end: number; w: number } | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const min = Math.min(WINDOW, now);
  const go = (e: number) => {
    const c = Math.min(now, Math.max(min, Math.round(e)));
    onView(c >= now ? null : c);
  };
  const end = viewEnd ?? now;
  const start = Math.max(0, end - WINDOW);

  // 가로 스크롤: 가로로 더 많이 움직일 때만 가로채서 세로 스크롤은 페이지에 그대로 둔다
  const goRef = useRef(go);
  const endRef = useRef(end);
  useEffect(() => {
    goRef.current = go;
    endRef.current = end;
  });
  useEffect(() => {
    const el = svg.current!;
    const wheel = (e: WheelEvent) => {
      const dx = e.shiftKey ? e.deltaY : e.deltaX;
      if (Math.abs(dx) <= Math.abs(e.shiftKey ? 0 : e.deltaY)) return;
      e.preventDefault();
      const pxPerSec = (el.getBoundingClientRect().width * (PW / W)) / WINDOW;
      goRef.current(endRef.current + dx / pxPerSec);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  const x = (t: number) => PAD.l + ((t - start) / WINDOW) * PW;
  const seen = pts.slice(Math.ceil(start / EVERY), Math.floor(end / EVERY) + 1);
  const y = (v: number) => PAD.t + (1 - (Math.min(Math.max(v, Y[0]), Y[1]) - Y[0]) / (Y[1] - Y[0])) * (H - PAD.t - PAD.b);
  const line = smooth(seen.map((p) => [x(p.t), y(p.bpm)]));
  const base = H - PAD.b;
  const shown = (t: number | null) => (t !== null && t >= start && t <= end ? at(t) : null);
  const pick = shown(hover) ?? shown(mark);

  const arrow = "absolute top-1/2 z-10 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-surface/90 text-ink-2 shadow-float transition-opacity hover:text-ink disabled:pointer-events-none disabled:opacity-0";

  return (
    <figure className="relative">
      <div className="relative">
        <button type="button" onClick={() => go(end - STEP)} onDoubleClick={() => go(0)} disabled={start === 0} aria-label="10초 앞으로 (두 번 누르면 사건 처음)" title="10초 앞으로 · 두 번 누르면 사건 처음" className={`${arrow} left-[calc(7.9%+4px)]`}>
          <ChevronLeft size={18} />
        </button>
        <button type="button" onClick={() => go(end + STEP)} onDoubleClick={() => onView(null)} disabled={viewEnd === null} aria-label="10초 뒤로 (두 번 누르면 지금)" title="10초 뒤로 · 두 번 누르면 지금" className={`${arrow} right-1`}>
          <ChevronRight size={18} />
        </button>
        <svg
          ref={svg}
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full cursor-grab touch-none tabular-nums select-none active:cursor-grabbing"
          role="img"
          aria-label={label}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, end, w: e.currentTarget.getBoundingClientRect().width };
            setHover(null);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (d) return go(d.end - ((e.clientX - d.x) / ((d.w * PW) / W)) * WINDOW);
            const r = e.currentTarget.getBoundingClientRect();
            const t = Math.round(start + ((((e.clientX - r.left) / r.width) * W - PAD.l) / PW) * WINDOW);
            setHover(t < start ? null : Math.min(Math.round(t / EVERY) * EVERY, end));
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerLeave={() => setHover(null)}
        >
          <defs>
            <linearGradient id="heart-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" className="[stop-color:var(--color-brand)] [stop-opacity:0.45]" />
              <stop offset="1" className="[stop-color:var(--color-brand)] [stop-opacity:0]" />
            </linearGradient>
            <linearGradient id="heart-cursor" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" className="[stop-color:var(--color-brand)] [stop-opacity:0]" />
              <stop offset="0.5" className="[stop-color:var(--color-brand)] [stop-opacity:0.9]" />
              <stop offset="1" className="[stop-color:var(--color-brand)] [stop-opacity:0]" />
            </linearGradient>
          </defs>

          {/* 가로 눈금선과 왼쪽 BPM 숫자 */}
          {TICKS_Y.map((v) => (
            <g key={v}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className="stroke-line" strokeWidth={1} />
              <text x={PAD.l - 8} y={y(v) + 4} textAnchor="end" className="fill-ink-3 text-[11px]">
                {v}
              </text>
            </g>
          ))}
          {/* 평소 범위 띠 */}
          <rect x={PAD.l} width={PW} y={y(USUAL_BPM[1])} height={y(USUAL_BPM[0]) - y(USUAL_BPM[1])} className="fill-ink/[0.03]" />
          {/* 30초마다 시각(시:분:초). 짚은 점 시각과 겹치면 뺀다 */}
          {seen
            .filter((p) => p.t % 30 === 0 && x(p.t) > PAD.l + 24 && x(p.t) < W - 30 && (!pick || Math.abs(x(p.t) - x(pick.t)) > 54))
            .map((p) => (
              <text key={p.t} x={x(p.t)} y={H - 6} textAnchor="middle" className="fill-ink-3 text-[11px]">
                {p.at}
              </text>
            ))}

          <path d={`${line} L${x(seen[seen.length - 1].t)},${base} L${x(seen[0].t)},${base} Z`} fill="url(#heart-fill)" />
          <path d={line} fill="none" className="stroke-brand" strokeWidth={1.5} strokeLinejoin="round" />
          {/* 주의 심박: 빨간 빈 동그라미 + 숫자 */}
          {seen
            .filter((p) => p.hit && p !== pick)
            .map((p) => (
              <g key={p.t}>
                <text x={inside(x(p.t), 11)} y={y(p.bpm) - 9} textAnchor="middle" className="fill-caution text-[12px] font-bold">
                  {p.bpm}
                </text>
                <circle cx={x(p.t)} cy={y(p.bpm)} r={3.5} strokeWidth={1.75} className="fill-surface stroke-caution" />
              </g>
            ))}
          {/* 짚은 점: 위아래로 옅어지는 세로선, 보라 동그라미, 숫자 말풍선, 아래 시각 */}
          {pick ? (
            <g className="pointer-events-none">
              <rect x={x(pick.t) - 0.75} y={PAD.t - 6} width={1.5} height={base - PAD.t + 6} fill="url(#heart-cursor)" />
              <rect x={inside(x(pick.t), 19) - 19} y={y(pick.bpm) - 30} width={38} height={21} rx={8} className={pick.hit ? "fill-caution-tint" : "fill-usual-tint"} />
              <text x={inside(x(pick.t), 19)} y={y(pick.bpm) - 15} textAnchor="middle" className={`text-[14px] font-bold ${pick.hit ? "fill-caution" : "fill-usual"}`}>
                {pick.bpm}
              </text>
              <circle cx={x(pick.t)} cy={y(pick.bpm)} r={4} strokeWidth={2} className={`fill-surface ${pick.hit ? "stroke-caution" : "stroke-usual"}`} />
              <text x={inside(x(pick.t), 24)} y={H - 6} textAnchor="middle" className="fill-ink text-[11px] font-semibold">
                {pick.at}
              </text>
            </g>
          ) : null}
        </svg>
      </div>

    </figure>
  );
}

/** 범위 막대의 눈금: 40~130 BPM */
const R = [40, 130] as const;
const rx = (v: number) => `${((Math.min(Math.max(v, R[0]), R[1]) - R[0]) / (R[1] - R[0])) * 100}%`;

/**
 * 범위 막대 (12/4 시안 M1): 평소 범위 띠 위에 이번 사건의 최저~최고 구간, 지금은 얇은 세로 눈금.
 * 사건 중이라 구간 · 지금 눈금은 늘 빨간 계열(12/7, 위 아이콘과 같이). 지금이 평소 범위 안이면 「지금」 글자를 위로 올려 아래 글자와 겹치지 않게 한다.
 */
export function HeartRange({ now, low, high }: { now: number; low: number; high: number }) {
  const over = now > USUAL_BPM[1];
  const up = !over;
  const near = (v: number) => Math.abs(v - now) < 12; // 위에 놓인 「지금」과 겹치면 바깥으로 민다
  const tick = "absolute top-0 h-3 w-[1.5px] -translate-x-1/2 bg-ink-3";
  const label = "absolute -translate-x-1/2 text-[11px] whitespace-nowrap";
  return (
    <div className="relative mt-5 h-[54px] text-ink-3 tabular-nums" aria-label={`이번 사건 최저 ${low}, 최고 ${high}, 지금 ${now} BPM`} role="img">
      <span className={`${label} top-0`} style={{ left: rx(low), translate: up && near(low) ? "-90% 0" : undefined }}>
        최저 {low}
      </span>
      <span className={`${label} top-0`} style={{ left: rx(high), translate: up && near(high) ? "-10% 0" : undefined }}>
        최고 {high}
      </span>
      <div className="absolute inset-x-0 top-[22px] h-2 rounded-full bg-sunken">
        <span className="absolute inset-y-0 bg-line" style={{ left: rx(USUAL_BPM[0]), width: `calc(${rx(USUAL_BPM[1])} - ${rx(USUAL_BPM[0])})` }} />
        <span className={`absolute inset-y-0 rounded-full bg-caution/15`} style={{ left: rx(low), width: `calc(${rx(high)} - ${rx(low)})` }} />
      </div>
      <span className={`${tick} top-[20px]`} style={{ left: rx(low) }} />
      <span className={`${tick} top-[20px]`} style={{ left: rx(high) }} />
      {/* 지금 */}
      <span className={`absolute top-[16px] h-5 w-[3px] -translate-x-1/2 rounded-full bg-caution transition-[left] duration-700 ease-out`} style={{ left: rx(now) }} />
      <span className={`${label} font-semibold transition-[left] duration-700 ease-out ${up ? "top-0" : "top-[40px]"} text-caution`} style={{ left: rx(now) }}>
        지금
      </span>
      <span className={`${label} top-[40px]`} style={{ left: rx(USUAL_BPM[0]) }}>
        {USUAL_BPM[0]}
      </span>
      <span className={`${label} top-[40px]`} style={{ left: `calc((${rx(USUAL_BPM[0])} + ${rx(USUAL_BPM[1])}) / 2)` }}>
        평소 범위
      </span>
      <span className={`${label} top-[40px]`} style={{ left: rx(USUAL_BPM[1]) }}>
        {USUAL_BPM[1]}
      </span>
    </div>
  );
}
