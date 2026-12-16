"use client";

import { useEffect, useState } from "react";
import { GripVertical, Search, X } from "lucide-react";
import { hm, type Att } from "@/lib/attendance";
import { toMin } from "@/lib/dummy";
import { CENTER_PT, STREETS, ptOf, legOf, putIn, reorder, retime, routeState, takeOut, type Boards, type Driver, type Ride, type Route, type Spot, type Stop, type Vehicle, type When } from "@/lib/transport";
import type { Todays } from "@/components/transport/transport-screen";
import { LIVE } from "@/lib/supabase";
import { KAKAO_KEY } from "@/components/map/kakao-map";
import { RouteKakao } from "@/components/transport/route-kakao";
import type { LL } from "@/lib/elders";
import { SidePage } from "@/components/item-history";
import { SAVE, Scroller, Toast } from "@/components/ui";

type Drag = { id: string; from: string };

/**
 * 노선 관리 (structure.md 6-2). 12/10: 왼쪽 어르신 타일 → 오른쪽에서 고른 노선의 정류장 순서로 끌어다 놓는다. 노선 그림이 같이 보인다.
 * 정류장 타일을 왼쪽으로 끌어 놓거나 ×를 누르면 노선에서 뺀다.
 * 키보드: 왼쪽 타일 Enter = 고른 노선 끝에 넣기, 정류장 타일 Alt + ↑↓ = 순서, Delete = 빼기.
 * 12/10: 노선은 계획이라 고친 것은 다음 운행부터 반영(오늘 운행 · 탑승과 무관하게 옮길 수 있다).
 * ponytail: 보드는 이 탭 안에서만 바뀐다(오늘 송영 노선에 아직 안 이어짐). 노선 추가 · 차량/기사님 바꾸기 · 승차지 창은 다음 단계.
 */
export function RoutesBoard({ homes, centerLL, att, rides, todays, routes: allRoutes, setRoutes, boards, setBoards, vehicles, drivers }: {
  /** 어르신 경유지 (어르신 명단의 송영 주소 · 집). 없는 분은 노선에 못 넣는다 */
  homes: Map<string, Spot>;
  centerLL: LL;
  att: Record<string, Att>;
  rides: Record<string, Ride>;
  todays: Todays;
  routes: Route[];
  setRoutes: (r: Route[]) => void;
  boards: Boards;
  setBoards: (b: Boards) => void;
  vehicles: Vehicle[];
  drivers: Driver[];
}) {
  const [when, setWhen] = useState<When>("등원");
  const [pick, setPick] = useState<Record<When, string>>({ 등원: "m1", 귀가: "e1" });
  const [edit, setEdit] = useState<Route | "add" | null>(null);
  const [query, setQuery] = useState("");
  const [drag, setDrag] = useState<Drag | null>(null);
  const [over, setOver] = useState<number | "out" | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const board = boards[when];
  const routes = allRoutes.filter((r) => r.when === when);
  const route: Route | undefined = routes.find((r) => r.id === pick[when]) ?? routes[0];
  const stops = route ? board[route.id] : [];
  const routeOf = (col: string) => routes.find((r) => r.id === col);
  const colName = (col: string) => (col === "none" ? "노선 없음" : `${when} ${routeOf(col)!.car}호차`);

  /** id를 from 칸에서 빼서 to 칸 at 자리에 넣는다. 예정 시각은 순서대로 맞춘다(reorder · takeOut · putIn, 첫 정류장은 출발 + 5분). */
  const move = (id: string, from: string, to: string, at: number) => {
    const src = board[from];
    const i = src.findIndex((s) => s.elder.id === id);
    const stop = src[i];
    if (from === "none" && to !== "none" && !homes.has(id)) return setToast(`${stop.elder.name} 님은 경유지가 없어 노선에 넣을 수 없어요`);
    const left = from === "none" ? src.filter((_, k) => k !== i) : takeOut(src, i);
    const pos = Math.max(0, Math.min(from === to && at > i ? at - 1 : at, left.length));
    if (from === to && pos === i) return;
    const r = routeOf(to);
    const spot = from === "none" ? (homes.get(id) ?? NO_SPOT) : stop.spot;
    const dst =
      from === to ? reorder(src, i, pos)
      : !r ? [...board.none, { ...stop, spot, plan: 0 }]
      : putIn(board[to], pos, { ...stop, spot }, toMin(r.depart) + 5);
    setBoards({ ...boards, [when]: { ...board, [from]: left, [to]: dst } });
    const name = `${stop.elder.name} 님`;
    setToast(
      to === "none" ? `${name}을 ${colName(from)}에서 뺐어요`
      : from === to ? `${name}을 ${pos + 1}번째로 옮겼어요`
      : from === "none" ? `${name}을 ${colName(to)} ${pos + 1}번째에 넣었어요`
      : `${name}을 ${colName(from)}에서 ${colName(to)}로 옮겼어요`,
    );
  };

  /** 예정 시각은 바로 바뀌고 뒤 정류장도 같은 만큼 움직인다(6-2). 앞 정류장보다 이르게는 못 한다 */
  const setPlan = (s: Stop, plan: number) => {
    if (!route) return false;
    const list = board[route.id];
    const i = list.indexOf(s);
    const next = retime(list, i, plan);
    if (!next) return (setToast(`앞 정류장(${hm(list[i - 1].plan)})보다 이르게 할 수 없어요`), false);
    setBoards({ ...boards, [when]: { ...board, [route.id]: next } });
    setToast(`${s.elder.name} 님 예정 시각을 ${hm(plan)}로 바꿨어요${i < list.length - 1 ? " · 뒤 정류장도 같이" : ""}`);
    return true;
  };

  const endDrag = () => {
    setDrag(null);
    setOver(null);
  };
  const dropIn = () => {
    if (drag && route && typeof over === "number") move(drag.id, drag.from, route.id, over);
    endDrag();
  };
  const dropOut = () => {
    if (drag && drag.from !== "none") move(drag.id, drag.from, "none", board.none.length);
    endDrag();
  };
  const refocus = (id: string) => requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-stop="${id}"]`)?.focus());

  // 왼쪽: 노선 없음(미할당) · 호차별 · 경유지 없음(맨 아래) 순으로 묶는다. 묶음 안은 이름순
  const q = query.trim();
  const named = (list: Stop[]) => list.filter((x) => !q || x.elder.name.includes(q)).sort((a, b) => a.elder.name.localeCompare(b.elder.name, "ko"));
  const groups = [
    { key: "none", col: "none", title: "노선 없음 (미할당)", list: named(board.none.filter((x) => homes.has(x.elder.id))) },
    ...routes.map((r) => ({ key: r.id, col: r.id, title: `${r.car}호차`, list: named(board[r.id]) })),
    { key: "noaddr", col: "none", title: "경유지 없음", list: named(board.none.filter((x) => !homes.has(x.elder.id))) },
  ].filter((g) => g.list.length);
  const full = !!route && stops.length > route.seats;
  // 오늘 이미 운행한(대기가 아닌) 노선은 지울 수 없다 (6-2)
  const ranToday = (r: Route) => {
    const today = todays.find((x) => x.route.id === r.id);
    return !!today && routeState(today.stops.map((s) => legOf(today.route, s.elder, att[s.elder.id], rides[s.elder.id]))) !== "대기";
  };
  const saveRoute = (r: Route) => {
    const isNew = !allRoutes.some((x) => x.id === r.id);
    setRoutes(isNew ? [...allRoutes, r] : allRoutes.map((x) => (x.id === r.id ? r : x)));
    if (isNew) {
      setBoards({ ...boards, [when]: { ...board, [r.id]: [] } });
      setPick({ ...pick, [when]: r.id });
      // 새 노선 칸이 줄 밖에 있으면 보이게 넘긴다
      requestAnimationFrame(() => document.querySelector(`[data-route="${r.id}"]`)?.scrollIntoView({ inline: "nearest", block: "nearest", behavior: "smooth" }));
    }
    setToast(isNew ? `${when} ${r.car}호차 노선을 만들었어요` : `${when} ${r.car}호차 노선을 고쳤어요`);
    setEdit(null);
  };
  const removeRoute = (r: Route) => {
    const { [r.id]: gone, ...rest } = board;
    setRoutes(allRoutes.filter((x) => x.id !== r.id));
    setBoards({ ...boards, [when]: { ...rest, none: [...rest.none, ...gone] } });
    setToast(`${when} ${r.car}호차 노선을 삭제했어요${gone.length ? ` · ${gone.length}분은 노선 없음으로` : ""}`);
    setEdit(null);
  };

  return (
    <div className="flex min-h-0 flex-1 items-start gap-4 overflow-y-auto pr-4 pb-6">
      {/* 왼쪽 어르신 타일: 정류장 타일을 여기로 끌어 놓으면 노선에서 뺀다 */}
      <aside
        aria-label="어르신"
        onDragOver={(e) => {
          if (!drag || drag.from === "none") return;
          e.preventDefault();
          setOver("out");
        }}
        onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(null)}
        onDrop={(e) => {
          e.preventDefault();
          dropOut();
        }}
        className={`sticky top-0 flex max-h-full w-[288px] shrink-0 flex-col rounded-box bg-surface transition-shadow ${over === "out" ? "shadow-[inset_0_0_0_2px_var(--color-brand)]" : ""}`}
      >
        <div className="flex flex-col gap-2.5 p-3 pb-2">
          <div role="radiogroup" aria-label="노선 용도" className="grid grid-cols-2 gap-1 rounded-control bg-sunken p-1">
            {(["등원", "귀가"] as const).map((w) => (
              <button
                key={w}
                type="button"
                role="radio"
                aria-checked={when === w}
                onClick={() => setWhen(w)}
                className={`h-8 rounded-[6px] text-[14px] transition-colors ${when === w ? "bg-surface font-semibold text-ink" : "text-ink-2 hover:text-ink"}`}
              >
                {w}
              </button>
            ))}
          </div>
          <label className="flex h-10 items-center gap-2 rounded-control bg-sunken px-3 -outline-offset-2 focus-within:outline-2 focus-within:outline-ink">
            <Search size={16} className="shrink-0 text-ink-3" />
            <span className="sr-only">어르신 이름 검색</span>
            <input value={query} onChange={(e) => (setToast(null), setQuery(e.target.value))} placeholder="어르신 이름" className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-ink-3" />
          </label>
        </div>
        <div className="flex min-h-0 flex-col overflow-y-auto px-3 pb-3 select-none">
          {groups.map(({ key, col, title, list }) => (
            <section key={key} aria-label={title} className="pt-5 first:pt-2">
              <h3 className="flex items-baseline gap-1.5 px-2.5 pb-2 text-[13px] font-medium text-ink-3">
                {title} <span className="tabular-nums">{list.length}</span>
              </h3>
              <ul className="flex flex-col gap-1">
                {list.map((s) => {
                  const here = col === route?.id;
                  // 경유지가 없으면 아직 노선에 넣을 수 없다
                  const stuck = key === "noaddr";
                  const addr = (col === "none" ? homes.get(s.elder.id) : s.spot)?.addr;
                  return (
                    <li key={s.elder.id}>
                      <div
                        tabIndex={0}
                        draggable={!stuck}
                        aria-roledescription={stuck ? undefined : "끌어서 노선에 넣는 어르신"}
                        aria-label={`${s.elder.name} 어르신 · ${title}`}
                        onDragStart={(e) => {
                          e.dataTransfer.effectAllowed = "move";
                          e.dataTransfer.setData("text/plain", s.elder.id);
                          setDrag({ id: s.elder.id, from: col });
                        }}
                        onDragEnd={endDrag}
                        onKeyDown={(e) => {
                          if (e.key !== "Enter" || here || stuck || !route) return;
                          e.preventDefault();
                          move(s.elder.id, col, route.id, stops.length);
                        }}
                        className={`group flex h-12 items-center gap-2.5 rounded-control px-2.5 transition-[background-color,opacity] ${stuck ? "cursor-default" : "cursor-grab active:cursor-grabbing"} ${here || stuck ? "" : "hover:bg-sunken"} ${drag?.id === s.elder.id ? "opacity-30" : ""}`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] leading-tight">
                            <b className={`font-semibold ${here ? "text-ink-3" : ""}`}>{s.elder.name}</b> <span className="text-[12px] text-ink-3">{s.elder.age}세</span>
                          </p>
                          <p className="truncate text-[12px] leading-tight text-ink-3">{addr ? short(addr) : "경유지 없음"}</p>
                        </div>
                        {stuck ? null : <GripVertical size={15} aria-hidden className="shrink-0 text-ink-3 opacity-0 transition-opacity group-hover:opacity-100" />}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {groups.length ? null : <p className="grid h-24 place-items-center text-[14px] text-ink-3">「{q}」 어르신을 찾지 못했어요</p>}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        {/* 노선 고르기 */}
        <div className="flex gap-2">
        <Scroller label={`${when} 노선`} className="flex-1" gap="gap-2">
          {routes.map((r) => {
            const n = board[r.id].length;
            const on = r.id === route?.id;
            return (
              <button
                key={r.id}
                data-route={r.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setPick({ ...pick, [when]: r.id })}
                className={`flex h-14 w-[232px] shrink-0 flex-col justify-center rounded-box px-4 text-left transition-colors ${on ? "bg-plate text-on-plate" : "bg-surface text-ink hover:bg-surface/70"}`}
              >
                <span className="flex items-baseline gap-2">
                  <b className="text-[16px]">{r.car}호차</b>
                  <span className={`text-[13px] tabular-nums ${on ? "text-on-plate-2" : "text-ink-3"}`}>{r.depart} 출발</span>
                  <span className={`ml-auto text-[13px] tabular-nums ${n > r.seats ? (on ? "text-caution-on-dark" : "font-semibold text-caution") : on ? "text-on-plate-2" : "text-ink-2"}`}>
                    {n} / {r.seats}명
                  </span>
                </span>
                <span className={`text-[12px] tabular-nums ${on ? "text-on-plate-2" : "text-ink-3"}`}>
                  {r.plate} · 기사 {r.driver}
                </span>
              </button>
            );
          })}
        </Scroller>
          <button
            type="button"
            onClick={() => (setToast(null), setEdit("add"))}
            className="h-14 w-[112px] shrink-0 rounded-box border border-dashed border-line-strong text-[14px] text-ink-2 transition-colors hover:bg-surface hover:text-ink"
          >
            노선 추가
          </button>
        </div>

        {route ? (
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] items-start gap-3">
          {/* 고른 노선의 정류장 순서: 여기에 끌어다 놓는다 */}
          <section
            aria-label={`${colName(route.id)} 정류장 순서`}
            onDragOver={(e) => {
              if (!drag) return;
              e.preventDefault();
              // 정류장 줄 사이가 아니면(빈 곳 · 머리 · 빈 노선 안내) 맨 끝에 놓는다
              if (!(e.target as HTMLElement).closest("li")) setOver(stops.length);
            }}
            onDrop={(e) => {
              e.preventDefault();
              dropIn();
            }}
            className={`flex flex-col rounded-box bg-surface p-3.5 transition-shadow ${drag && typeof over === "number" ? "shadow-[inset_0_0_0_2px_var(--color-brand)]" : ""}`}
          >
            <header className="mb-2.5 flex items-center gap-2 px-0.5">
              <h2 className="text-[16px] font-bold">{colName(route.id)}</h2>
              {full ? <span className="ml-auto text-[13px] font-semibold text-caution">정원 {route.seats}명을 넘었어요</span> : null}
              <span className={`text-[13px] text-ink-3 tabular-nums ${full ? "" : "ml-auto"}`}>경유지 {stops.length}곳</span>
              <button type="button" onClick={() => (setToast(null), setEdit(route))} className="ml-1 h-8 rounded-control bg-sunken px-3 text-[13px] font-medium text-ink-2 transition-colors hover:bg-line hover:text-ink">
                노선 바꾸기
              </button>
            </header>
            <ol className="flex flex-col">
              {stops.map((s, i) => {
                return (
                  <li
                    key={s.elder.id}
                    onDragOver={(e) => {
                      if (!drag) return;
                      e.preventDefault();
                      e.stopPropagation();
                      const box = e.currentTarget.getBoundingClientRect();
                      setOver(e.clientY < box.top + box.height / 2 ? i : i + 1);
                    }}
                    className="relative py-0.5"
                  >
                    {drag && over === i ? <Gap top /> : null}
                    <div
                      data-stop={s.elder.id}
                      tabIndex={0}
                      draggable
                      aria-roledescription="옮길 수 있는 정류장"
                      aria-label={`${i + 1}번 ${s.elder.name} 어르신 · ${s.spot.place} · ${hm(s.plan)}`}
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", s.elder.id);
                        setDrag({ id: s.elder.id, from: route.id });
                      }}
                      onDragEnd={endDrag}
                      onKeyDown={(e) => {
                        const id = s.elder.id;
                        if (e.altKey && e.key === "ArrowUp" && i > 0) move(id, route.id, route.id, i - 1);
                        else if (e.altKey && e.key === "ArrowDown" && i < stops.length - 1) move(id, route.id, route.id, i + 2);
                        else if (e.key === "Delete" || e.key === "Backspace") move(id, route.id, "none", board.none.length);
                        else return;
                        e.preventDefault();
                        refocus(id);
                      }}
                      className={`group flex h-12 items-center gap-2.5 rounded-control bg-sunken pr-1 pl-2 cursor-grab transition-[background-color,opacity] hover:bg-line/60 active:cursor-grabbing ${drag?.id === s.elder.id ? "opacity-40" : ""}`}
                    >
                      <span className="grid h-[22px] min-w-[22px] place-items-center rounded-full bg-surface text-[12px] font-semibold text-ink-2 tabular-nums">{i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] leading-tight font-semibold">{s.elder.name}</p>
                        <p className="truncate text-[12px] leading-tight text-ink-3">
                          {s.spot.addr || "경유지 없음"}
                        </p>
                      </div>
                      <PlanTime key={s.plan} plan={s.plan} label={`${s.elder.name} 님 예정 시각`} onSave={(m) => setPlan(s, m)} />
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => move(s.elder.id, route.id, "none", board.none.length)}
                        aria-label={`${s.elder.name} 님 노선에서 빼기`}
                        className="grid size-8 place-items-center rounded-control text-ink-3 hover:bg-surface hover:text-ink"
                      >
                        <X size={15} />
                      </button>
                    </div>
                    {drag && over === i + 1 && i === stops.length - 1 ? <Gap /> : null}
                  </li>
                );
              })}
            </ol>
            {stops.length ? null : (
              <p className={`grid h-28 place-items-center rounded-control text-[14px] text-ink-3 ${drag ? "" : "border border-dashed border-line-strong"}`}>
                왼쪽에서 어르신을 끌어다 놓아 주세요
              </p>
            )}
          </section>

          {/* 가짜 동네 그림은 demo 주소용. live는 경유지 위경도로 카카오 지도 */}
          {LIVE ? <LiveRouteMap route={route} stops={stops} homes={homes} centerLL={centerLL} /> : <RouteMap route={route} stops={stops} />}
        </div>
        ) : (
          <p className="grid h-40 place-items-center rounded-box bg-surface text-[15px] text-ink-3">{when} 노선이 없어요</p>
        )}
      </div>

      {edit ? (
        <RoutePage
          key={edit === "add" ? "add" : edit.id}
          r={edit === "add" ? undefined : edit}
          when={when}
          routes={allRoutes}
          vehicles={vehicles}
          drivers={drivers}
          ranToday={edit !== "add" && ranToday(edit)}
          onClose={() => setEdit(null)}
          onSave={saveRoute}
          onRemove={removeRoute}
          onBlocked={setToast}
        />
      ) : null}

      <Toast msg={toast} fixed />
    </div>
  );
}

const NO_SPOT: Spot = { place: "경유지 없음", addr: "" };
const short = (addr: string) => addr.replace("가람시 햇살구 ", "");

/** 놓일 자리 표시 */
function Gap({ top }: { top?: boolean }) {
  return <i aria-hidden className={`absolute right-1 left-1 h-0.5 rounded-full bg-brand ${top ? "-top-px" : "-bottom-px"}`} />;
}

// 동네 노선 그림: 길 이름 + 번지로 자리를 잡는다.
// ponytail: 가짜 주소라 길마다 직선 하나. 정류장 위경도가 생기면 카카오 지도 + 실제 경로로 바꾼다.
const W = 560;
const H = 440;

/** live 노선 그림: 모든 분의 경유지 위치가 있으면 카카오 지도. 없거나 못 불러오면 그리지 않는다 */
function LiveRouteMap({ route, stops, homes, centerLL }: { route: Route; stops: Stop[]; homes: Map<string, Spot>; centerLL: LL }) {
  const [fail, setFail] = useState(false);
  const ats = stops.map((s) => homes.get(s.elder.id)?.at);
  if (!KAKAO_KEY || fail || !ats.every(Boolean)) return null;
  return (
    <section aria-label={`${route.when} ${route.car}호차 노선 그림`} className="rounded-box bg-surface p-2">
      <RouteKakao
        label={`정류장 ${stops.length}곳을 지나 ${route.when === "등원" ? "센터로" : "집으로"}`}
        stops={stops.map((s, i) => ({ id: s.elder.id, n: i + 1, at: ats[i]! }))}
        progress={{ morning: route.when === "등원", doneStops: 0, doneN: 0, riding: false }}
        centerLL={centerLL}
        onFail={() => setFail(true)}
        solid
        className="aspect-[560/440]"
      />
    </section>
  );
}

function RouteMap({ route, stops }: { route: Route; stops: Stop[] }) {
  const pts = stops.map((s) => ptOf(s.spot.addr));
  const path = route.when === "등원" ? [...pts, CENTER_PT] : [CENTER_PT, ...pts];
  const d = path.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");
  // 같은 자리(경로당 앞)에서 타시는 분은 번호를 옆으로 비킨다
  const seen = new Map<string, number>();
  return (
    <section aria-label={`${route.when} ${route.car}호차 노선 그림`} className="rounded-box bg-surface p-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full rounded-control bg-sunken" role="img" aria-label={`정류장 ${stops.length}곳을 지나 ${route.when === "등원" ? "센터로" : "집으로"}`}>
        {Object.entries(STREETS).map(([name, s]) => (
          <line key={name} x1={s.a[0]} y1={s.a[1]} x2={s.b[0]} y2={s.b[1]} stroke="var(--color-surface)" strokeWidth={14} strokeLinecap="round" />
        ))}
        {pts.length ? <path d={d} fill="none" stroke="var(--color-ink)" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" /> : null}
        {/* 길 이름은 노선 선 위에, 바탕색 테두리로 읽히게 */}
        {Object.entries(STREETS).map(([name, s]) => (
          <text key={name} x={s.label[0]} y={s.label[1]} transform={`rotate(${s.label[2]} ${s.label[0]} ${s.label[1]})`} fontSize={12} fill="var(--color-ink-3)" stroke="var(--color-sunken)" strokeWidth={4} paintOrder="stroke" strokeLinejoin="round">
            {name}
          </text>
        ))}
        {pts.map((p, i) => {
          const k = `${Math.round(p.x)},${Math.round(p.y)}`;
          const dup = seen.get(k) ?? 0;
          seen.set(k, dup + 1);
          const x = p.x + dup * 22;
          return (
            <g key={stops[i].elder.id}>
              <circle cx={x} cy={p.y} r={11} fill="var(--color-ink)" stroke="var(--color-surface)" strokeWidth={2} />
              <text x={x} y={p.y + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="white">
                {i + 1}
              </text>
            </g>
          );
        })}
        <rect x={CENTER_PT.x - 13} y={CENTER_PT.y - 13} width={26} height={26} rx={7} fill="var(--color-brand)" />
        <text x={CENTER_PT.x} y={CENTER_PT.y + 30} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--color-ink)" stroke="var(--color-sunken)" strokeWidth={4} paintOrder="stroke" strokeLinejoin="round">
          센터
        </text>
      </svg>
    </section>
  );
}

const PICK = (on: boolean) =>
  `flex min-h-11 flex-col justify-center rounded-control px-3 text-left text-[14px] transition-colors disabled:cursor-not-allowed ${on ? "bg-plate text-on-plate" : "bg-surface text-ink hover:bg-surface/70 disabled:bg-line/70 disabled:text-ink-3"}`;

/**
 * 노선 추가 · 바꾸기 (6-2). 차량은 정비 중이거나 같은 용도의 다른 노선이 쓰면 못 고른다. 기사님은 퇴사한 분을 빼고, 같은 용도의 다른 노선이 맡으면 못 고른다.
 * 삭제는 오늘 운행한 노선이면 막고, 한 번 더 눌러야 삭제한다. 그 노선의 어르신은 노선 없음으로.
 */
function RoutePage({ r, when, routes, vehicles, drivers, ranToday, onClose, onSave, onRemove, onBlocked }: {
  r?: Route;
  when: When;
  routes: Route[];
  vehicles: Vehicle[];
  drivers: Driver[];
  ranToday: boolean;
  onClose: () => void;
  onSave: (r: Route) => void;
  onRemove: (r: Route) => void;
  onBlocked: (why: string) => void;
}) {
  const [car, setCar] = useState(r?.car ?? 0);
  const [driver, setDriver] = useState(r?.driver ?? "");
  const [depart, setDepart] = useState(r?.depart ?? (when === "등원" ? "08:10" : "17:30"));
  const others = routes.filter((x) => x.when === when && x.id !== r?.id);
  const carUser = (c: number) => others.find((x) => x.car === c);
  const driverUser = (n: string) => others.find((x) => x.driver === n);
  // 고를 수 있는 차량 · 기사가 하나도 없으면 「골라 주세요」 대신 없다고 알린다
  const noCar = !vehicles.some((v) => v.state !== "정비 중" && !carUser(v.car));
  const noDriver = !drivers.some((d) => d.state !== "퇴사" && !driverUser(d.name));
  const bad = !car ? (noCar ? "쓸 수 있는 차량이 없어요" : "차량을 골라 주세요") : !driver ? (noDriver ? "맡을 수 있는 기사가 없어요" : "기사를 골라 주세요") : !depart ? "출발 시각을 넣어 주세요" : null;
  const save = () => {
    const v = vehicles.find((x) => x.car === car)!;
    const d = drivers.find((x) => x.name === driver)!;
    onSave({ id: r?.id ?? `${when === "등원" ? "m" : "e"}${Date.now()}`, when, car, depart, driver, phone: d.phone, plate: v.plate, seats: v.seats - 1 });
  };
  const label = "mb-2 text-[14px] font-semibold text-ink-2";
  return (
    <SidePage title={r ? `${when} ${r.car}호차 바꾸기` : `${when} 노선 추가`} onClose={onClose} top="top-0">
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-5 py-4">
        <fieldset>
          <legend className={label}>차량</legend>
          <div role="radiogroup" aria-label="차량" className="grid grid-cols-2 gap-1.5">
            {vehicles.map((v) => {
              const user = carUser(v.car);
              const why = v.state === "정비 중" ? "정비 중" : user ? `${when} ${user.car}호차가 써요` : null;
              return (
                <button key={v.car} type="button" role="radio" aria-checked={car === v.car} disabled={!!why} onClick={() => setCar(v.car)} className={PICK(car === v.car)}>
                  <span className="font-semibold tabular-nums">
                    {v.car}호차 <span className="font-normal">{v.plate}</span>
                  </span>
                  <span className={`text-[12px] ${car === v.car ? "text-on-plate-2" : "text-ink-3"}`}>{why ?? `${v.model} ${v.seats}인승${v.lift ? " · 리프트" : ""}`}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
        <fieldset>
          <legend className={label}>기사</legend>
          <div role="radiogroup" aria-label="기사" className="grid grid-cols-2 gap-1.5">
            {drivers.filter((d) => d.state !== "퇴사").map((d) => {
              const user = driverUser(d.name);
              return (
                <button key={d.name} type="button" role="radio" aria-checked={driver === d.name} disabled={!!user} onClick={() => setDriver(d.name)} className={PICK(driver === d.name)}>
                  <span className="font-semibold">{d.name}</span>
                  <span className={`text-[12px] tabular-nums ${driver === d.name ? "text-on-plate-2" : "text-ink-3"}`}>{user ? `${when} ${user.car}호차가 맡아요` : d.state === "휴무" ? "휴무" : d.phone}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
        <label className="flex flex-col">
          <span className={label}>출발 시각</span>
          <input type="time" value={depart} onChange={(e) => setDepart(e.target.value)} className="h-10 w-36 rounded-control bg-surface px-3 text-[14px] tabular-nums outline-none focus:outline-2 focus:outline-ink" />
        </label>
      </div>
      <footer className="flex items-center gap-2 px-5 py-4">
        {r ? <RemoveButton label="노선 삭제" blocked={ranToday ? "오늘 운행한 노선이라 삭제할 수 없어요" : null} onBlocked={onBlocked} onRemove={() => onRemove(r)} /> : null}
        <button type="button" disabled={!!bad} onClick={save} className={`${SAVE} ml-auto`}>
          {bad ?? (r ? "저장" : "만들기")}
        </button>
      </footer>
    </SidePage>
  );
}

/** 삭제: 한 번 누르면 「한 번 더 누르면 삭제돼요」, 다시 눌러야 삭제한다. 막혔으면 흐리게 두고, 누르면 이유를 토스트로. 오른쪽 페이지 맨 아래 줄 왼쪽(저장은 오른쪽) */
export function RemoveButton({ label, ask = "한 번 더 누르면 삭제돼요", blocked, onBlocked, onRemove, onAsk }: { label: string; ask?: string; blocked: string | null; onBlocked: (why: string) => void; onRemove: () => void; onAsk?: (asking: boolean) => void }) {
  const [asking, ask_] = useState(false);
  const setAsking = (b: boolean) => (ask_(b), onAsk?.(b));
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-disabled={!!blocked}
        onClick={() => (blocked ? onBlocked(blocked) : asking ? onRemove() : setAsking(true))}
        className={`h-12 rounded-control px-4 text-[15px] font-semibold transition-colors ${blocked ? "cursor-not-allowed bg-surface text-ink-3" : asking ? "bg-caution text-white hover:bg-caution/90" : "bg-surface text-caution hover:bg-caution-tint"}`}
      >
        {asking ? ask : label}
      </button>
      {asking ? (
        <button type="button" onClick={() => setAsking(false)} className="h-12 rounded-control px-3 text-[15px] text-ink-2 hover:bg-surface">
          그만두기
        </button>
      ) : null}
    </div>
  );
}

/** 예정 시각: 숫자만 받아 「08:35」로, Enter · 칸 밖을 누르면 바뀌고 Esc · 틀린 시각이면 되돌린다 */
function PlanTime({ plan, label, onSave }: { plan: number; label: string; onSave: (m: number) => boolean }) {
  const [v, setV] = useState(hm(plan));
  const commit = () => {
    const ok = /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
    if (!(ok && toMin(v) !== plan && onSave(toMin(v)))) setV(hm(plan));
  };
  return (
    <input
      inputMode="numeric"
      value={v}
      aria-label={label}
      draggable
      onDragStart={(e) => (e.preventDefault(), e.stopPropagation())}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const d = e.target.value.replace(/\D/g, "").slice(0, 4);
        setV(d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d);
      }}
      onBlur={commit}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          setV(hm(plan));
          const el = e.currentTarget;
          requestAnimationFrame(() => el.blur());
        }
      }}
      className="h-8 w-[52px] cursor-text rounded-control bg-transparent text-center text-[13px] text-ink-2 tabular-nums outline-none transition-colors hover:bg-surface focus:bg-surface focus:text-ink focus:outline-2 focus:outline-ink"
    />
  );
}
