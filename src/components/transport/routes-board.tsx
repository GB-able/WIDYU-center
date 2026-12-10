"use client";

import { useEffect, useState } from "react";
import { GripVertical } from "lucide-react";
import { Tag } from "@/components/ui";
import { hm, type Att } from "@/lib/attendance";
import { toMin } from "@/lib/dummy";
import { ROUTES, boardOf, legOf, type Ride, type Route, type Stop, type When } from "@/lib/transport";

type Board = Record<string, Stop[]>;
type Drag = { id: string; from: string };

/**
 * 노선 관리 (structure.md 6-2, 12/10 시안 C 「호차별 칸 보드」 + 드래그).
 * 어르신 타일을 끌어 순서를 바꾸거나 다른 노선 · 「노선 없는 어르신」 칸으로 옮긴다.
 * 키보드: 타일에서 Alt + ↑↓ 순서, Alt + ←→ 옆 칸으로.
 * ponytail: 보드는 이 탭 안에서만 바뀐다(오늘 송영 노선에 아직 안 이어짐). 노선 추가 · 차량/기사님 바꾸기 · 승차지 창은 다음 단계.
 */
export function RoutesBoard({ att, rides }: { att: Record<string, Att>; rides: Record<string, Ride> }) {
  const [when, setWhen] = useState<When>("등원");
  const [boards, setBoards] = useState<Record<When, Board>>(() => ({ 등원: boardOf("등원", att), 귀가: boardOf("귀가", att) }));
  const [drag, setDrag] = useState<Drag | null>(null);
  const [over, setOver] = useState<{ col: string; at: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const board = boards[when];
  const routes = ROUTES.filter((r) => r.when === when);
  const cols = ["none", ...routes.map((r) => r.id)];
  const routeOf = (col: string) => routes.find((r) => r.id === col);
  const colName = (col: string) => (col === "none" ? "노선 없는 어르신" : `${when} ${routeOf(col)!.car}호차`);
  // 지금 차에 계신 분은 노선에서 뺄 수 없다 (6-2)
  const riding = (col: string, s: Stop) => {
    const r = routeOf(col);
    return !!r && legOf(r, s.elder, att[s.elder.id], rides[s.elder.id]).riding;
  };

  /** id를 from 칸에서 빼서 to 칸 at 자리에 넣는다. 예정 시각은 앞 정류장 + 7분(첫 정류장은 출발 + 5분). */
  const move = (id: string, from: string, to: string, at: number) => {
    const src = board[from];
    const i = src.findIndex((s) => s.elder.id === id);
    const stop = src[i];
    if (to !== from && riding(from, stop)) return setToast(`${stop.elder.name} 님은 지금 차에 계셔서 옮길 수 없어요`);
    const next: Board = { ...board, [from]: src.filter((_, k) => k !== i) };
    const dst = [...next[to]];
    const pos = Math.max(0, Math.min(from === to && at > i ? at - 1 : at, dst.length));
    if (from === to && pos === i) return;
    const r = routeOf(to);
    const prev = dst[pos - 1];
    const spot = to === "none" ? { place: "가족이 모심", addr: stop.elder.address } : from === "none" ? { place: "집 앞", addr: stop.elder.address } : stop.spot;
    dst.splice(pos, 0, { ...stop, spot, plan: !r ? 0 : prev ? prev.plan + 7 : toMin(r.depart) + 5 });
    setBoards({ ...boards, [when]: { ...next, [to]: dst } });
    setToast(to === "none" ? `${stop.elder.name} 님을 ${colName(from)}에서 뺐어요` : `${stop.elder.name} 님을 ${colName(to)} ${pos + 1}번째로 옮겼어요`);
  };

  const drop = (col: string) => {
    if (drag && over) move(drag.id, drag.from, col, over.at);
    setDrag(null);
    setOver(null);
  };

  const keys = (e: React.KeyboardEvent, col: string, i: number) => {
    if (!e.altKey) return;
    const id = board[col][i].elder.id;
    const c = cols.indexOf(col);
    if (e.key === "ArrowUp" && i > 0) move(id, col, col, i - 1);
    else if (e.key === "ArrowDown" && i < board[col].length - 1) move(id, col, col, i + 2);
    else if (e.key === "ArrowLeft" && c > 0) move(id, col, cols[c - 1], board[cols[c - 1]].length);
    else if (e.key === "ArrowRight" && c < cols.length - 1) move(id, col, cols[c + 1], board[cols[c + 1]].length);
    else return;
    e.preventDefault();
    // 옮긴 타일에 초점을 다시 둔다
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-tile="${id}"]`)?.focus());
  };

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto pr-4 pb-6">
      <div role="radiogroup" aria-label="노선 용도" className="mb-3 flex shrink-0 gap-2">
        {(["등원", "귀가"] as const).map((w) => (
          <button
            key={w}
            type="button"
            role="radio"
            aria-checked={when === w}
            onClick={() => setWhen(w)}
            className={`h-9 rounded-full px-4 text-[15px] transition-colors ${when === w ? "bg-plate font-semibold text-on-plate" : "bg-surface text-ink-2 hover:text-ink"}`}
          >
            {w} · {w === "등원" ? "집 → 센터" : "센터 → 집"}
          </button>
        ))}
      </div>

      <div className="flex items-start gap-3">
        {cols.map((col) => {
          const r = routeOf(col);
          const list = board[col];
          const full = r && list.length > r.seats;
          return (
            <section
              key={col}
              aria-label={colName(col)}
              onDragOver={(e) => {
                if (!drag) return;
                e.preventDefault();
                if (e.target === e.currentTarget) setOver({ col, at: list.length });
              }}
              onDrop={(e) => {
                e.preventDefault();
                drop(col);
              }}
              className={`flex min-w-0 flex-col rounded-box bg-surface p-3.5 transition-shadow ${r ? "flex-1" : "w-[232px] shrink-0"} ${drag && over?.col === col ? "shadow-[inset_0_0_0_2px_var(--color-brand)]" : ""}`}
            >
              {r ? <ColHead r={r} n={list.length} full={!!full} /> : (
                <h2 className="mb-2.5 flex items-baseline gap-2">
                  <span className="text-[16px] font-bold">노선 없는 어르신</span>
                  <span className="text-[13px] text-ink-3 tabular-nums">{list.length}명</span>
                </h2>
              )}
              <ol className="flex flex-col" onDragOver={(e) => drag && e.preventDefault()}>
                {list.map((s, i) => {
                  const lock = col !== "none" && riding(col, s);
                  return (
                    <li
                      key={s.elder.id}
                      onDragOver={(e) => {
                        if (!drag) return;
                        e.preventDefault();
                        e.stopPropagation();
                        const box = e.currentTarget.getBoundingClientRect();
                        setOver({ col, at: e.clientY < box.top + box.height / 2 ? i : i + 1 });
                      }}
                      className="relative py-0.5"
                    >
                      {drag && over?.col === col && over.at === i ? <Gap top /> : null}
                      <Tile
                        s={s}
                        n={col === "none" ? null : i + 1}
                        lock={lock}
                        dragging={drag?.id === s.elder.id}
                        onDragStart={() => setDrag({ id: s.elder.id, from: col })}
                        onDragEnd={() => {
                          setDrag(null);
                          setOver(null);
                        }}
                        onKeyDown={(e) => keys(e, col, i)}
                      />
                      {drag && over?.col === col && over.at === i + 1 && i === list.length - 1 ? <Gap /> : null}
                    </li>
                  );
                })}
              </ol>
              {list.length ? null : (
                <p className={`grid h-24 place-items-center rounded-control text-[14px] text-ink-3 ${drag ? "border border-dashed border-line-strong" : ""}`}>
                  {col === "none" ? "모든 분이 노선에 있어요" : "어르신을 끌어다 놓아 주세요"}
                </p>
              )}
            </section>
          );
        })}
      </div>

      <p role="status" className={`pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-plate px-4 py-2 text-[14px] text-on-plate transition-opacity duration-200 ${toast ? "opacity-100" : "opacity-0"}`}>
        {toast}
      </p>
    </div>
  );
}

/** 칸 머리: 호차 · 출발 · 차량 · 기사님 · 인원/정원. 정원을 넘으면 빨강 */
function ColHead({ r, n, full }: { r: Route; n: number; full: boolean }) {
  return (
    <header className="mb-2.5">
      <div className="flex items-baseline gap-2">
        <h2 className="text-[16px] font-bold">{r.car}호차</h2>
        <span className="text-[13px] text-ink-3 tabular-nums">{r.depart} 출발</span>
        <span className={`ml-auto text-[13px] tabular-nums ${full ? "font-semibold text-caution" : "text-ink-2"}`}>
          {full ? "정원 초과 · " : ""}
          <b className={full ? "" : "text-ink"}>{n}</b> / {r.seats}명
        </span>
      </div>
      <p className="mt-0.5 text-[13px] text-ink-3 tabular-nums">
        {r.plate} · 기사님 {r.driver}
      </p>
    </header>
  );
}

/** 놓일 자리 표시 */
function Gap({ top }: { top?: boolean }) {
  return <i aria-hidden className={`absolute right-1 left-1 h-0.5 rounded-full bg-brand ${top ? "-top-px" : "-bottom-px"}`} />;
}

function Tile({ s, n, lock, dragging, onDragStart, onDragEnd, onKeyDown }: {
  s: Stop;
  n: number | null;
  lock: boolean;
  dragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
}) {
  const x = s.elder;
  const addr = s.spot.addr.replace("가람시 햇살구 ", "");
  return (
    <div
      data-tile={x.id}
      tabIndex={0}
      draggable={!lock}
      aria-roledescription="옮길 수 있는 어르신"
      aria-label={`${n ? `${n}번 ` : ""}${x.name} 어르신 · ${s.spot.place}${lock ? " · 지금 차에 계심" : ""}`}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", x.id);
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      onKeyDown={onKeyDown}
      className={`group flex h-12 items-center gap-2.5 rounded-control px-2 transition-[background-color,opacity] ${
        n ? "bg-sunken" : "bg-surface shadow-[inset_0_0_0_1px_var(--color-line)]"
      } ${lock ? "cursor-default" : "cursor-grab hover:bg-line/60 active:cursor-grabbing"} ${dragging ? "opacity-40" : ""}`}
    >
      {n ? <span className="grid h-[22px] min-w-[22px] place-items-center rounded-full bg-surface text-[12px] font-semibold text-ink-2 tabular-nums">{n}</span> : null}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] leading-tight">
          <b className="font-semibold">{x.name}</b> <span className="text-[12px] text-ink-3">{x.age}세</span>
        </p>
        <p className="truncate text-[12px] leading-tight text-ink-3">
          {n ? `${s.spot.place} · ${addr}` : s.spot.place}
        </p>
      </div>
      {lock ? <Tag tone="brand">탑승 중</Tag> : n ? <span className="text-[13px] text-ink-2 tabular-nums">{hm(s.plan)}</span> : null}
      {lock ? null : <GripVertical size={15} aria-hidden className="shrink-0 text-ink-3 opacity-0 transition-opacity group-hover:opacity-100" />}
    </div>
  );
}
