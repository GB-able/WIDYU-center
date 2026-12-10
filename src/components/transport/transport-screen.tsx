"use client";

import { useEffect, useState } from "react";
import { Armchair, Bus, ChevronDown, Phone, UserRound, Users, X } from "lucide-react";
import { RoutesBoard } from "@/components/transport/routes-board";
import { Vehicles } from "@/components/transport/vehicles";
import { Drivers } from "@/components/transport/drivers";
import { ManagerSelect, NameSearch } from "@/components/records/toolbar";
import { TABLE, TD, TabButton, Tabs, Tag } from "@/components/ui";
import { NOW, TODAY, toMin, type Elder } from "@/lib/dummy";
import { NOW_MIN, hm, type Att } from "@/lib/attendance";
import { DRIVERS, ROUTES, VEHICLES, boardOf, centerAt, legOf, routeName, routeState, stopsOf, type Boards, type Leg, type Ride, type Route, type RouteState, type Stop, type When } from "@/lib/transport";

type Props = {
  att: Record<string, Att>;
  rides: Record<string, Ride>;
  onAtt: (id: string, a: Att) => void;
  onRide: (id: string, r: Ride) => void;
};

/**
 * 송영 (structure.md 6절). 오늘 송영 (12/9 시안 「어르신 표 한 판」): 오늘 송영 받는 분을 표 한 장에.
 * 지금 차에 계신 분 → 노선에서 빠진 분 → 출발 전 → 끝난 줄(흐리게). 왼쪽 노선 목록(12/9)에서 고르면 그 노선만 정류장 순서대로.
 */
export function TransportScreen(props: Props) {
  const [tab, setTab] = useState<"today" | "routes" | "cars" | "drivers">("today");
  // 노선 계획 · 차량은 탭을 오가도 남도록 여기에 둔다. 고친 노선은 다음 운행부터 반영(오늘 송영은 ROUTES 그대로)
  // ponytail: 화면 안에서만 바뀐다. Supabase 연결 때 노선 · 정류장 · 차량 테이블에 저장한다.
  const [routes, setRoutes] = useState(ROUTES);
  const [boards, setBoards] = useState<Boards>(() => ({ 등원: boardOf("등원", props.att), 귀가: boardOf("귀가", props.att) }));
  const [vehicles, setVehicles] = useState(VEHICLES);
  const [drivers, setDrivers] = useState(DRIVERS);
  return (
    <main className="relative -ml-4 flex min-w-0 flex-1 flex-col overflow-hidden pl-4">
      <Tabs label="송영">
        <TabButton on={tab === "today"} onClick={() => setTab("today")} label="오늘 송영" />
        <TabButton on={tab === "routes"} onClick={() => setTab("routes")} label="노선 관리" />
        <TabButton on={tab === "cars"} onClick={() => setTab("cars")} label="차량" />
        <TabButton on={tab === "drivers"} onClick={() => setTab("drivers")} label="기사님" />
      </Tabs>
      {tab === "today" ? <Today {...props} /> : tab === "routes" ? (
        <RoutesBoard att={props.att} rides={props.rides} routes={routes} setRoutes={setRoutes} boards={boards} setBoards={setBoards} vehicles={vehicles} drivers={drivers} />
      ) : tab === "cars" ? (
        <Vehicles att={props.att} rides={props.rides} vehicles={vehicles} setVehicles={setVehicles} routes={routes} />
      ) : (
        <Drivers drivers={drivers} setDrivers={setDrivers} routes={routes} setRoutes={setRoutes} />
      )}
    </main>
  );
}

/** plan = 이 줄의 승차 · 하차 예정 시각 (분) */
type Line = { route: Route; stop: Stop; n: number; leg: Leg; plan: { up: number; down: number } };
type Which = "up" | "down";
/** 줄 묶음 순서: 0 차에 계심 · 기다리심 · 1 빠짐(결석 · 미탑승 · 먼저 퇴실) · 2 출발 전 · 3 끝남 */
const rank = (l: Line, st: RouteState) => (l.leg.riding || waiting(l, st) ? 0 : l.leg.out || l.leg.miss ? 1 : st === "대기" ? 2 : 3);
/** 운행 중인 노선에서 아직 안 타신 분 (다음 정류장들) */
const waiting = (l: Line, st: RouteState) => st === "운행 중" && !l.leg.up && !l.leg.out && !l.leg.miss && !l.leg.upBlock;
const STATE_TEXT = (r: Route, st: RouteState) => (st === "대기" ? `${r.depart} 출발` : st);
const LABEL = { 등원: { up: "승차", down: "센터 하차" }, 귀가: { up: "센터 승차", down: "하차" } } as const;
const SORTS = {
  default: "기본순",
  name: "이름순",
  route: "노선 · 탑승 순서순",
  up: "승차시간순",
  down: "하차시간순",
} as const;
type SortKey = keyof typeof SORTS;

function Today({ att, rides, onAtt, onRide }: Props) {
  const [pick, setPick] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [manager, setManager] = useState("");
  const [sort, setSort] = useState<SortKey>("default");
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const all = ROUTES.map((route) => {
    const stops = stopsOf(route, att);
    const center = centerAt(route, stops);
    const lines = stops.map((stop, i) => ({
      route,
      stop,
      n: i + 1,
      leg: legOf(route, stop.elder, att[stop.elder.id], rides[stop.elder.id]),
      // 등원: 정류장에서 타고 센터에서 내림 · 귀가: 센터에서 타고 정류장에서 내림
      plan: route.when === "등원" ? { up: stop.plan, down: center } : { up: center, down: stop.plan },
    }));
    return { route, lines, st: routeState(lines.map((l) => l.leg)) };
  });
  const stOf = Object.fromEntries(all.map((g) => [g.route.id, g.st]));
  const q = query.trim();
  const keep = (l: Line) => (!manager || l.stop.elder.manager === manager) && (!q || l.stop.elder.name.includes(q));
  const scoped = all.flatMap((g) => g.lines).filter(keep);
  // 전체에서는 결석하신 분을 등원 줄에만 한 번 보인다 (귀가 노선을 고르면 그 노선에도 보임)
  const allListed = scoped.filter((l) => !(l.leg.out === "결석" && l.route.when === "귀가"));
  const listed = pick ? scoped.filter((l) => l.route.id === pick) : allListed;
  const byRoute = (a: Line, b: Line) => ROUTES.indexOf(a.route) - ROUTES.indexOf(b.route) || a.n - b.n;
  const rows = [...listed].sort((a, b) => {
    if (sort === "name") return a.stop.elder.name.localeCompare(b.stop.elder.name, "ko") || byRoute(a, b);
    if (sort === "route") return byRoute(a, b);
    if (sort === "up" || sort === "down") return a.plan[sort] - b.plan[sort] || byRoute(a, b);
    return (pick ? 0 : rank(a, stOf[a.route.id]) - rank(b, stOf[b.route.id])) || byRoute(a, b);
  });
  // 노선 카드: 고른 노선, 없으면 운행 중인 노선, 그것도 없으면 다음에 출발할 노선
  const side = all.find((g) => g.route.id === pick) ?? all.find((g) => g.st === "운행 중") ?? all.find((g) => g.st === "대기") ?? all[0];
  const batchWhich: Which = side.route.when === "등원" ? "down" : "up";
  const batchLines = pick ? rows.filter(({ leg }) =>
    !leg.out && !leg.miss && !leg[batchWhich] && !(batchWhich === "up" ? leg.upBlock : leg.downBlock),
  ) : [];

  /** 출결 · 송영 기록 바꾸기. 센터 하차 = 입실, 센터 승차 = 퇴실 (structure.md 6-1) */
  const apply = (l: Line, which: Which, m: number | undefined) => {
    const x = l.stop.elder;
    const a = att[x.id];
    const r = rides[x.id] ?? {};
    if (l.route.when === "등원") {
      if (which === "up") {
        onRide(x.id, { ...r, up: m, miss: undefined });
        if (m == null || a.st === "예정") onAtt(x.id, { ...a, st: m == null ? "예정" : "송영 중" });
      } else onAtt(x.id, m == null ? { ...a, st: "송영 중", inn: undefined, autoIn: undefined } : { ...a, st: "입실", inn: m, autoIn: false });
    } else if (which === "up") onAtt(x.id, m == null ? { ...a, st: "입실", out: undefined } : { ...a, st: "퇴실", out: m, autoOut: false });
    else onRide(x.id, { ...r, down: m });
  };
  const say = (x: Elder, msg: string) => setToast(`${x.name} 님 ${msg}`);
  const check = (l: Line, which: Which) => {
    apply(l, which, NOW_MIN);
    const label = LABEL[l.route.when][which];
    const tail = l.route.when === "등원" ? (which === "up" ? " · 출결 송영 중" : ` · 입실 ${NOW}`) : which === "up" ? ` · 퇴실 ${NOW}` : "";
    say(l.stop.elder, `${label} 체크했어요${tail}`);
  };
  const miss = (l: Line, on: boolean) => {
    onRide(l.stop.elder.id, { ...rides[l.stop.elder.id], miss: on || undefined });
    say(l.stop.elder, on ? "미탑승으로 표시했어요 · 출결은 예정 그대로" : "미탑승을 풀었어요");
  };
  const batch = (lines: Line[], which: Which) => {
    if (!lines.length) return;
    lines.forEach((l) => apply(l, which, NOW_MIN));
    setToast(`${lines.length}명 일괄 ${which === "up" ? "승차" : "하차"} 처리했어요`);
  };

  return (
    <div className="flex min-h-0 flex-1 items-start gap-4 overflow-y-auto">
      {/* 12/9: 스크롤은 화면 오른쪽 끝 하나. 왼쪽 노선 목록 · 카드는 제자리에 붙어 있고, 넘치면 표와 함께 내려간다 */}
      {/* 왼쪽: 노선 목록(등원 · 귀가 묶음) + 고른 노선 카드 */}
      <div className="sticky top-0 flex w-[264px] shrink-0 flex-col gap-2 pb-4">
        <nav aria-label="노선 고르기" className="rounded-box bg-surface p-2">
          <RouteButton on={!pick} onClick={() => setPick(null)} name="전체 노선" sub={`${allListed.length}명`} />
          {(["등원", "귀가"] as When[]).map((w) => (
            <div key={w} className="mt-2">
              <p className="px-2.5 pb-1 text-[13px] text-ink-3">
                {w}
              </p>
              {all
                .filter((g) => g.route.when === w)
                .map(({ route, st, lines }) => (
                  <RouteButton
                    key={route.id}
                    on={pick === route.id}
                    onClick={() => setPick(pick === route.id ? null : route.id)}
                    st={st}
                    name={`${route.car}호차`}
                    sub={`${lines.filter((l) => !l.leg.out).length}명`}
                  />
                ))}
            </div>
          ))}
        </nav>
        <RouteCard route={side.route} st={side.st} lines={side.lines} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex shrink-0 flex-wrap items-center gap-2 pr-4 pb-3">
          <NameSearch value={query} onChange={setQuery} />
          <ManagerSelect value={manager} onChange={setManager} />
          <label className="relative flex h-10 shrink-0 items-center rounded-control bg-surface text-[14px] font-normal text-ink-2 -outline-offset-2 transition-colors hover:bg-sunken focus-within:outline-2 focus-within:outline-ink active:bg-line">
            <span className="sr-only">정렬</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="h-full cursor-pointer appearance-none rounded-control bg-transparent pr-8 pl-3 outline-none"
            >
              {Object.entries(SORTS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
            <ChevronDown size={14} className="pointer-events-none absolute right-3 text-ink-3" />
          </label>
          <p className="ml-auto text-[13px] whitespace-nowrap text-ink-3 tabular-nums">
            {TODAY} {NOW} 기준
          </p>
        </div>

        <div className="pr-4 pb-4">
          {/* overflow-clip: 모서리는 둥글게 자르되 머리글 줄은 화면 위에 붙도록 (hidden이면 sticky가 안 됨) */}
          <div className="overflow-clip rounded-box bg-surface">
            <table className={TABLE}>
              <colgroup>
                <col className="w-[124px]" />
                <col className="w-[112px]" />
                <col className="w-[84px]" />
                <col />
                <col className="w-[116px]" />
                <col className="w-[168px]" />
                <col className="w-[116px]" />
                <col className="w-[132px]" />
              </colgroup>
              <thead className="sticky top-0 z-10 bg-surface">
                <tr className={HEAD}>
                  <th scope="col">어르신</th>
                  <th scope="col">노선</th>
                  <th scope="col" className="text-center">탑승 순서</th>
                  <th scope="col">승하차지 주소</th>
                  <th scope="col" className="border-l border-line">승차 예상 시간</th>
                  <th scope="col">승차 시간</th>
                  <th scope="col" className="border-l border-line">하차 예상 시간</th>
                  <th scope="col">하차 시간</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((l) => (
                  <Row
                    key={`${l.route.id}${l.stop.elder.id}`}
                    l={l}
                    a={att[l.stop.elder.id]}
                    done={!pick && rank(l, stOf[l.route.id]) === 3}
                    next={waiting(l, stOf[l.route.id])}
                    onCheck={(w) => check(l, w)}
                    onFix={(w, m) => {
                      apply(l, w, m);
                      const label = LABEL[l.route.when][w];
                      say(l.stop.elder, m == null ? `${label} 체크를 풀었어요` : `${label} 시각을 ${hm(m)}로 고쳤어요`);
                    }}
                    onMiss={(on) => miss(l, on)}
                    onBlocked={setToast}
                  />
                ))}
              </tbody>
            </table>
            {rows.length ? null : <p className="grid h-40 place-items-center text-[15px] text-ink-3">{q ? `「${q}」 어르신을 찾지 못했어요` : "이 노선에 타시는 분이 없어요"}</p>}
          </div>
          {pick ? (
            <div className="flex justify-end pt-3">
              <button
                type="button"
                disabled={!batchLines.length}
                onClick={() => batch(batchLines, batchWhich)}
                className={`${BTN_MAIN} disabled:cursor-default disabled:bg-line disabled:text-ink-3 disabled:hover:bg-line`}
              >
                {batchWhich === "up" ? "일괄 승차" : "일괄 하차"}
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <p role="status" className={`pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-plate px-4 py-2 text-[14px] text-on-plate transition-opacity duration-200 ${toast ? "opacity-100" : "opacity-0"}`}>
        {toast}
      </p>
    </div>
  );
}

function RouteButton({ on, onClick, st, name, sub }: { on: boolean; onClick: () => void; st?: RouteState; name: string; sub: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`flex h-10 w-full items-center gap-2 rounded-control px-2.5 text-left text-[15px] transition-colors ${on ? "bg-plate font-semibold text-on-plate" : "text-ink-2 hover:bg-sunken hover:text-ink"}`}
    >
      {name}
      {st === "운행 중" ? <Tag tone="brand">운행 중</Tag> : null}
      <span className={`ml-auto text-[13px] font-normal tabular-nums ${on ? "text-on-plate-2" : "text-ink-3"}`}>{sub}</span>
    </button>
  );
}

const HEAD = "text-left text-[13px] text-ink-3 [&>th]:h-10 [&>th]:shadow-[inset_0_-1px_0_var(--color-line)] [&>th]:px-3.5 [&>th]:font-medium [&>th]:whitespace-nowrap";
const BTN_MAIN = "h-8 rounded-control bg-brand-strong px-3 text-[13px] font-bold text-white transition-colors hover:bg-brand-strong-hover";
const BTN_SUB = "h-8 rounded-control bg-sunken px-3 text-[13px] font-medium text-ink-2 transition-colors hover:bg-line hover:text-ink";

type Edit = { which: Which } | { which: "miss" };

function Row({ l, a, done, next, onCheck, onFix, onMiss, onBlocked }: { l: Line; a: Att; done: boolean; next: boolean; onCheck: (w: Which) => void; onFix: (w: Which, m: number | undefined) => void; onMiss: (on: boolean) => void; onBlocked: (why: string) => void }) {
  const [edit, setEdit] = useState<Edit | null>(null);
  const { route, stop, n, leg } = l;
  const x = stop.elder;
  const label = LABEL[route.when];
  const quiet = done || !!leg.out || !!leg.miss;
  const cell = TD;
  // 체크 풀기는 한 단계씩: 하차를 먼저 풀어야 승차를 풀 수 있다
  const undoBlock = (w: Which) => (w === "up" ? (leg.down ? "하차 체크를 먼저 풀어 주세요" : leg.up?.filled ? "입실로 채운 승차예요. 시각만 고칠 수 있어요" : undefined) : undefined);
  const open = (w: Which) => setEdit({ which: w });
  return (
    <tr className={`[&:last-child>td]:border-b-0 ${quiet ? "text-ink-3" : ""}`}>
      <td className={cell}>
        <span className={`text-[15px] font-semibold ${quiet ? "text-ink-2" : ""}`}>{x.name}</span> <span className="text-[13px] text-ink-3">{x.age}세</span>
      </td>
      <td className={cell}>
        <Tag>{route.when} · {route.car}호차</Tag>
      </td>
      <td className={`${cell} text-center`}>
        <Tag className="min-w-5 justify-center">{n}</Tag>
      </td>
      {leg.out ? (
        <td className={cell} colSpan={5}>
          {leg.out === "결석" ? `오늘 노선에서 빠졌어요 · 결석 ${a.why}` : `센터 안심구역을 벗어나 먼저 나가셨어요 · 퇴실 ${hm(a.out!)}`}
        </td>
      ) : (
        <>
          <td className={`${cell} truncate leading-tight`} title={`${stop.spot.place} · ${stop.spot.addr}`}>
            {stop.spot.place}
            <span className="block truncate text-[12px] text-ink-3">{stop.spot.addr}</span>
          </td>
          <td className={`${cell} border-l border-l-line text-ink-2`}>{hm(l.plan.up)}</td>
          <td className={cell}>
            {leg.miss ? (
              <button type="button" onClick={() => setEdit({ which: "miss" })} title="미탑승 풀기" className="-mx-1.5 h-8 rounded-control px-1.5 hover:bg-sunken">
                <Tag>미탑승</Tag>
              </button>
            ) : leg.up ? (
              <Checked v={leg.up} label={label.up} onClick={() => open("up")} />
            ) : leg.upBlock ? (
              <Blocked why={leg.upBlock} onBlocked={onBlocked} />
            ) : (
              <span className="inline-flex gap-1.5">
                <button type="button" onClick={() => onCheck("up")} className={next ? BTN_MAIN : BTN_SUB}>
                  {label.up}
                </button>
                {route.when === "등원" ? (
                  <button type="button" onClick={() => onMiss(true)} className={BTN_SUB}>
                    미탑승
                  </button>
                ) : null}
              </span>
            )}
          </td>
          <td className={`${cell} border-l border-l-line text-ink-2`}>{hm(l.plan.down)}</td>
          <td className={`${cell} relative`}>
            {leg.down ? (
              <Checked v={leg.down} label={label.down} onClick={() => open("down")} />
            ) : leg.downBlock ? (
              <Blocked why={leg.downBlock} onBlocked={onBlocked} />
            ) : (
              <button type="button" onClick={() => onCheck("down")} className={leg.riding && route.when !== "등원" ? BTN_MAIN : BTN_SUB}>
                {label.down}
              </button>
            )}
            {edit?.which === "miss" ? (
              <Overlay title="미탑승" onClose={() => setEdit(null)}>
                <button type="button" onClick={() => (onMiss(false), setEdit(null))} className={BTN_SUB}>
                  미탑승 풀기
                </button>
              </Overlay>
            ) : edit ? (
              <TimeEdit key={edit.which} label={label[edit.which]} leg={leg} a={a} which={edit.which} morning={route.when === "등원"} undoBlock={undoBlock(edit.which)} onClose={() => setEdit(null)} onSave={(m) => (onFix(edit.which, m), setEdit(null))} />
            ) : null}
          </td>
        </>
      )}
    </tr>
  );
}

/** 기록한 시각. 누르면 시각 고치기 · 체크 풀기 */
function Checked({ v, label, onClick }: { v: NonNullable<Leg["up"]>; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} title={`${label} 시각 고치기`} className="-mx-1.5 inline-flex h-8 items-center gap-1.5 rounded-control px-1.5 align-middle hover:bg-sunken">
      {hm(v.at)}
      {v.auto ? <span className="text-[12px] text-ink-3">자동</span> : null}
    </button>
  );
}

/** 못 하는 칸: —. 누르면 이유를 토스트로 */
function Blocked({ why, onBlocked }: { why: string; onBlocked: (why: string) => void }) {
  return (
    <button type="button" onClick={() => onBlocked(why)} title={why} className="h-8 px-1 text-ink-3">
      —
    </button>
  );
}

/** 줄 오른쪽 위에 겹쳐 뜨는 작은 판 (출결의 시각 입력과 같은 모양) */
function Overlay({ title, onClose, onEnter, children }: { title: string; onClose: () => void; onEnter?: () => void; children: React.ReactNode }) {
  return (
    <div
      role="group"
      aria-label={title}
      onKeyDown={(e) => (e.key === "Escape" ? (e.stopPropagation(), onClose()) : e.key === "Enter" ? onEnter?.() : null)}
      className="absolute inset-y-0 right-0 z-10 flex items-center gap-1.5 bg-surface pr-3.5 pl-3 shadow-[-12px_0_12px_-8px_rgb(30_30_29/0.12)]"
    >
      <span className="text-[13px] font-semibold">{title}</span>
      {children}
      <button type="button" onClick={onClose} aria-label="닫기" className="grid size-8 place-items-center rounded-control text-ink-3 hover:bg-sunken hover:text-ink">
        <X size={16} />
      </button>
    </div>
  );
}

/** 승차 · 하차 시각 고치기 + 체크 풀기. 지금보다 늦거나, 하차가 승차보다 이르면 막는다 */
function TimeEdit({ label, leg, a, which, morning, undoBlock, onClose, onSave }: { label: string; leg: Leg; a: Att; which: Which; morning: boolean; undoBlock?: string; onClose: () => void; onSave: (m: number | undefined) => void }) {
  const [t, setT] = useState(hm(leg[which]?.at ?? NOW_MIN));
  const m = toMin(t);
  const err = !/^\d\d:\d\d$/.test(t)
    ? "시각을 넣어 주세요"
    : m > NOW_MIN
      ? "지금보다 늦을 수 없어요"
      : which === "up" && leg.down && m >= leg.down.at
        ? "하차보다 일러야 해요"
        : which === "down" && leg.up && m <= leg.up.at
          ? "승차보다 늦어야 해요"
          : morning && which === "down" && a.out != null && m >= a.out
            ? "퇴실보다 일러야 해요"
            : null;
  const save = () => (err ? null : onSave(m));
  return (
    <Overlay title={label} onClose={onClose} onEnter={save}>
      <input
        type="time"
        value={t}
        autoFocus
        aria-label={`${label} 시각`}
        onChange={(e) => setT(e.target.value)}
        aria-invalid={!!err}
        className={`h-8 rounded-control bg-sunken px-2 text-[14px] tabular-nums outline-none focus:outline-2 focus:outline-ink ${err ? "outline-2 outline-caution" : ""}`}
      />
      {err ? <span className="text-[12px] text-caution">{err}</span> : null}
      <button type="button" disabled={!!undoBlock} title={undoBlock} onClick={() => onSave(undefined)} className={`${BTN_SUB} disabled:text-ink-3 disabled:hover:bg-sunken`}>
        체크 풀기
      </button>
      <button type="button" disabled={!!err} onClick={save} className={`${BTN_MAIN} disabled:bg-line disabled:text-ink-3`}>
        저장
      </button>
    </Overlay>
  );
}

/** 노선 카드: 상태 · 기사님 · 차량 · 인원 + 노선 그림 */
function RouteCard({ route, st, lines }: { route: Route; st: RouteState; lines: Line[] }) {
  const riding = lines.filter((l) => l.leg.riding);
  const going = lines.filter((l) => !l.leg.out);
  return (
    <section aria-label={`${routeName(route)} 노선`} className="flex flex-col gap-3 rounded-box bg-surface p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-[16px] font-bold">{routeName(route)}</h2>
        <Tag tone={st === "운행 중" ? "brand" : "plain"}>{STATE_TEXT(route, st)}</Tag>
      </div>
      <dl className="grid grid-cols-[88px_minmax(0,1fr)] items-center gap-x-2 gap-y-2 text-[14px] tabular-nums [&>dt]:flex [&>dt]:items-center [&>dt]:gap-1.5 [&>dt]:text-ink-3 [&>dt>svg]:size-3.5 [&>dt>svg]:shrink-0">
        <dt><UserRound aria-hidden="true" />기사님</dt>
        <dd>{route.driver}</dd>
        <dt><Phone aria-hidden="true" />연락처</dt>
        <dd className="min-w-0">
          <a href={`tel:${route.phone}`} className="text-[13px] text-ink-2 hover:text-ink hover:underline">
            {route.phone}
          </a>
        </dd>
        <dt><Bus aria-hidden="true" />차량</dt>
        <dd>{route.plate}</dd>
        <dt><Users aria-hidden="true" />{st === "운행 중" ? "탑승 인원" : "이용 인원"}</dt>
        <dd>{st === "운행 중" ? riding.length : going.length}명</dd>
        <dt><Armchair aria-hidden="true" />정원</dt>
        <dd>{route.seats}명</dd>
      </dl>
      <RouteSketch route={route} lines={lines} />
    </section>
  );
}

/**
 * 노선 그림: 정류장을 순서대로 이은 선과 센터. 지난 길은 진하게, 남은 길은 점선, 운행 중이면 마지막 승차 정류장 다음에 차.
 * ponytail: 실제 좌표가 아니라 순서만 보여 주는 그림. 카카오 지도 노선은 주소 좌표가 생기면 붙인다.
 */
function RouteSketch({ route, lines }: { route: Route; lines: Line[] }) {
  const going = lines.filter((l) => !l.leg.out && !l.leg.miss);
  const W = 232;
  const H = 168;
  const pts = going.map((_, i) => {
    const t = going.length > 1 ? i / (going.length - 1) : 0;
    return { x: 20 + t * (W - 90), y: H - 24 - t * (H - 76) + (i % 2 ? -14 : 10) };
  });
  const center = { x: W - 32, y: 32 };
  // 등원은 집들 → 센터, 귀가는 센터 → 집들
  const morning = route.when === "등원";
  const path = morning ? [...pts, center] : [center, ...pts];
  const doneStops = going.filter((l) => (morning ? l.leg.up : l.leg.down)).length;
  // 등원은 모두 센터에서 내리셨으면 센터까지, 귀가는 센터에서 출발했으면 센터부터 진하게
  const arrived = going.some((l) => l.leg.up) && going.every((l) => !l.leg.up || l.leg.down);
  const doneN = morning ? doneStops + (arrived ? 1 : 0) : doneStops + (going.some((l) => l.leg.up) ? 1 : 0);
  const riding = going.some((l) => l.leg.riding);
  const d = (list: typeof pts) => list.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");
  const past = path.slice(0, Math.max(doneN, 1));
  const car = riding && doneN > 0 && path[doneN] ? { x: (path[doneN - 1].x + path[doneN].x) / 2, y: (path[doneN - 1].y + path[doneN].y) / 2 } : null;
  const filled = (i: number) => i < doneStops;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-control bg-sunken" role="img" aria-label={`${routeName(route)} 정류장 ${going.length}곳`}>
      <path d={d(path)} fill="none" stroke="var(--color-ink-3)" strokeWidth={3} strokeDasharray="2 7" strokeLinecap="round" />
      {past.length > 1 ? <path d={d(car ? [...past, car] : past)} fill="none" stroke="var(--color-ink)" strokeWidth={4} strokeLinejoin="round" /> : null}
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r={10} fill={filled(i) ? "var(--color-ink)" : "var(--color-surface)"} stroke="var(--color-ink)" strokeWidth={2} />
          <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={filled(i) ? "white" : "var(--color-ink)"}>
            {going[i].n}
          </text>
        </g>
      ))}
      <rect x={center.x - 12} y={center.y - 12} width={24} height={24} rx={7} fill="var(--color-brand)" />
      <text x={center.x} y={center.y + 28} textAnchor="middle" fontSize={12} fontWeight={600} fill="var(--color-ink)">
        센터
      </text>
      {car ? <circle cx={car.x} cy={car.y} r={10} fill="var(--color-brand-strong)" stroke="white" strokeWidth={3} /> : null}
    </svg>
  );
}
