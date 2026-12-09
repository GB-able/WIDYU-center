"use client";

import { useEffect, useState } from "react";
import { Check, Phone } from "lucide-react";
import { ManagerSelect, NameSearch } from "@/components/records/toolbar";
import { TabButton, Tag } from "@/components/ui";
import { NOW, TODAY, type Elder } from "@/lib/dummy";
import { NOW_MIN, hm, type Att } from "@/lib/attendance";
import { ROUTES, legOf, routeName, routeState, stopsOf, type Leg, type Ride, type Route, type RouteState, type Stop } from "@/lib/transport";

type Props = {
  att: Record<string, Att>;
  rides: Record<string, Ride>;
  onAtt: (id: string, a: Att) => void;
  onRide: (id: string, r: Ride) => void;
};

/**
 * 송영 (structure.md 6절). 오늘 송영 (12/9 시안 「어르신 표 한 판」): 오늘 송영 받는 분을 표 한 장에.
 * 지금 차에 계신 분 → 노선에서 빠진 분 → 출발 전 → 끝난 줄(흐리게). 노선 칩을 고르면 그 노선만 정류장 순서대로.
 */
export function TransportScreen(props: Props) {
  return (
    <main className="relative -ml-4 flex min-w-0 flex-1 flex-col overflow-hidden pl-4">
      <div role="tablist" aria-label="송영" className="mt-3 mr-4 mb-4 flex shrink-0 gap-7 border-b border-line-strong">
        <TabButton on onClick={() => {}} label="오늘 송영" />
      </div>
      <Today {...props} />
    </main>
  );
}

type Line = { route: Route; stop: Stop; n: number; leg: Leg };
/** 줄 묶음 순서: 0 차에 계심 · 1 빠짐 · 2 출발 전 · 3 끝남 */
const rank = (l: Line, st: RouteState) => (l.leg.riding ? 0 : l.leg.out ? 1 : st === "대기" ? 2 : 3);
const STATE_TEXT = (r: Route, st: RouteState) => (st === "대기" ? `${r.depart} 출발` : st);

function Today({ att, rides, onAtt, onRide }: Props) {
  const [pick, setPick] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [manager, setManager] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const all = ROUTES.map((route) => {
    const lines = stopsOf(route, att).map((stop, i) => ({ route, stop, n: i + 1, leg: legOf(route, stop.elder, att[stop.elder.id], rides[stop.elder.id]) }));
    return { route, lines, st: routeState(lines.map((l) => l.leg)) };
  });
  const stOf = Object.fromEntries(all.map((g) => [g.route.id, g.st]));
  const q = query.trim();
  const keep = (l: Line) => (!manager || l.stop.elder.manager === manager) && (!q || l.stop.elder.name.includes(q));
  const scoped = all.flatMap((g) => g.lines).filter(keep);
  // 전체에서는 결석하신 분을 아침 줄에만 한 번 보인다 (저녁 노선을 고르면 그 노선에도 보임)
  const listed = pick ? scoped.filter((l) => l.route.id === pick) : scoped.filter((l) => !(l.leg.out === "결석" && l.route.when === "저녁"));
  const rows = pick ? listed : [...listed].sort((a, b) => rank(a, stOf[a.route.id]) - rank(b, stOf[b.route.id]));
  const count = (k: number) => listed.filter((l) => rank(l, stOf[l.route.id]) === k).length;
  // 오른쪽 노선 카드: 고른 노선, 없으면 운행 중인 노선, 그것도 없으면 다음에 출발할 노선
  const side = all.find((g) => g.route.id === pick) ?? all.find((g) => g.st === "운행 중") ?? all.find((g) => g.st === "대기") ?? all[0];

  const act = (x: Elder, msg: string, a?: Att, r?: Ride) => {
    if (a) onAtt(x.id, a);
    if (r) onRide(x.id, r);
    setToast(`${x.name} 님 ${msg}`);
  };
  /** 승차 · 하차 체크와 풀기 (structure.md 6-1 버튼과 액션). 센터 하차 = 입실, 센터 승차 = 퇴실 */
  const check = (l: Line, which: "up" | "down", undo: boolean) => {
    const x = l.stop.elder;
    const a = att[x.id];
    const r = rides[x.id] ?? {};
    const t = hm(NOW_MIN);
    if (l.route.when === "아침") {
      if (which === "up") return undo ? act(x, "승차 체크를 풀었어요", { ...a, st: "예정" }, { ...r, up: undefined }) : act(x, `승차 체크했어요 · 출결 송영 중`, { ...a, st: "송영 중" }, { ...r, up: NOW_MIN });
      return undo ? act(x, "센터 하차 체크를 풀었어요 · 출결 송영 중", { ...a, st: "송영 중", inn: undefined, autoIn: undefined }) : act(x, `센터 하차 체크했어요 · 입실 ${t}`, { ...a, st: "입실", inn: NOW_MIN, autoIn: undefined });
    }
    if (which === "up") return undo ? act(x, "센터 승차 체크를 풀었어요 · 출결 입실", { ...a, st: "입실", out: undefined }) : act(x, `센터 승차 체크했어요 · 퇴실 ${t}`, { ...a, st: "퇴실", out: NOW_MIN, autoOut: undefined });
    return undo ? act(x, "하차 체크를 풀었어요", undefined, { ...r, down: undefined }) : act(x, `${l.stop.spot.place}에서 내리셨어요`, undefined, { ...r, down: NOW_MIN });
  };

  return (
    <>
      {/* 노선 칩: 다시 누르면 전체 */}
      <div role="radiogroup" aria-label="노선 고르기" className="mr-4 mb-3 flex shrink-0 flex-wrap gap-1.5">
        <Chip on={!pick} onClick={() => setPick(null)}>
          전체
        </Chip>
        {all.map(({ route, st, lines }) => {
          const on = pick === route.id;
          return (
            <Chip key={route.id} on={on} onClick={() => setPick(on ? null : route.id)}>
              <StateDot st={st} on={on} />
              {routeName(route)}
              <span className={`text-[13px] tabular-nums ${on ? "text-on-plate-2" : "text-ink-3"}`}>
                {STATE_TEXT(route, st)} · {lines.filter((l) => !l.leg.out).length}명
              </span>
            </Chip>
          );
        })}
      </div>

      <div className="flex min-h-0 flex-1 gap-4 pr-4 pb-4">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex shrink-0 items-center gap-2 pb-3">
            <p className="mr-2 text-[15px] text-ink-2 tabular-nums">
              {[
                ["차에 계신 분", count(0)],
                ["노선에서 빠짐", count(1)],
                ["출발 전", count(2)],
                ["끝남", count(3)],
              ].map(([label, n], i) => (
                <span key={label}>
                  {i ? <span className="text-ink-3"> · </span> : null}
                  {label} <b className="font-bold text-ink">{n}명</b>
                </span>
              ))}
            </p>
            <NameSearch value={query} onChange={setQuery} />
            <ManagerSelect value={manager} onChange={setManager} />
            <p className="ml-auto text-[13px] text-ink-3 tabular-nums">
              {TODAY} {NOW} 기준
            </p>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
            <div className="overflow-hidden rounded-xl bg-surface">
              <table className="w-full table-fixed border-collapse text-[14px] tabular-nums">
                <thead className="sticky top-0 z-10 bg-surface">
                  <tr className="text-left text-[13px] text-ink-3 [&>th]:h-10 [&>th]:border-b [&>th]:border-line [&>th]:px-3.5 [&>th]:font-medium [&>th]:whitespace-nowrap">
                    <th className="w-[130px]">어르신</th>
                    <th className="w-[130px]">노선 · 순서</th>
                    <th>타고 내리는 곳</th>
                    <th className="w-[76px]">예정</th>
                    <th className="w-[168px]">승차</th>
                    <th className="w-[128px]">하차</th>
                    <th className="w-[150px]">출결</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((l) => (
                    <Row key={`${l.route.id}${l.stop.elder.id}`} l={l} a={att[l.stop.elder.id]} done={!pick && rank(l, stOf[l.route.id]) === 3} onCheck={(w, undo) => check(l, w, undo)} onBlocked={(why) => setToast(why)} />
                  ))}
                </tbody>
              </table>
              {rows.length ? null : <p className="grid h-40 place-items-center text-[15px] text-ink-3">{q ? `「${q}」 어르신을 찾지 못했어요` : "이 노선에 타시는 분이 없어요"}</p>}
            </div>
          </div>
        </div>

        <RouteCard route={side.route} st={side.st} lines={side.lines} />
      </div>

      <p role="status" className={`pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-plate px-4 py-2 text-[14px] text-on-plate transition-opacity duration-200 ${toast ? "opacity-100" : "opacity-0"}`}>
        {toast}
      </p>
    </>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onClick}
      className={`flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[14px] transition-colors ${on ? "bg-plate font-semibold text-on-plate" : "bg-surface text-ink-2 hover:text-ink"}`}
    >
      {children}
    </button>
  );
}

/** 노선 상태 점: 운행 중은 주황, 완료는 검정, 대기는 옅게. 글(완료 · 운행 중 · 17:30 출발)이 늘 같이 붙는다 */
function StateDot({ st, on }: { st: RouteState; on?: boolean }) {
  const c = st === "운행 중" ? "bg-brand-strong" : st === "완료" ? (on ? "bg-on-plate" : "bg-ink") : "bg-line-strong";
  return <i aria-hidden className={`size-2 rounded-full ${c}`} />;
}

const BTN_MAIN = "h-8 rounded-control bg-brand-strong px-3 text-[13px] font-bold text-white transition-colors hover:bg-brand-strong-hover";
const BTN_SUB = "h-8 rounded-control bg-sunken px-3 text-[13px] font-medium text-ink-2 transition-colors hover:bg-line hover:text-ink";

function Row({ l, a, done, onCheck, onBlocked }: { l: Line; a: Att; done: boolean; onCheck: (w: "up" | "down", undo: boolean) => void; onBlocked: (why: string) => void }) {
  const { route, stop, n, leg } = l;
  const x = stop.elder;
  const morning = route.when === "아침";
  const tone = leg.riding ? "bg-brand-tint" : "";
  const quiet = done || !!leg.out;
  const cell = `h-12 px-3.5 whitespace-nowrap border-b border-line/70 ${tone}`;
  return (
    <tr className={`[&:last-child>td]:border-b-0 ${quiet ? "text-ink-3" : ""}`}>
      <td className={cell}>
        <span className={`text-[15px] font-semibold ${quiet ? "text-ink-2" : ""}`}>{x.name}</span> <span className="text-[13px] text-ink-3">{x.age}세</span>
      </td>
      <td className={cell}>
        {routeName(route)} <span className="text-ink-3">· {n}</span>
      </td>
      {leg.out ? (
        <td className={cell} colSpan={4}>
          {leg.out === "결석" ? "오늘 노선에서 빠졌어요" : "센터 안심구역을 벗어나 먼저 나가셨어요"}
        </td>
      ) : (
        <>
          <td className={`${cell} truncate`} title={`${stop.spot.place} · ${stop.spot.addr}`}>
            {stop.spot.place} <span className="text-[13px] text-ink-3">{stop.spot.addr}</span>
          </td>
          <td className={cell}>{hm(stop.plan)}</td>
          <td className={cell}>
            <CheckCell quiet={quiet} label={morning ? "승차" : "센터 승차"} v={leg.up} block={leg.upBlock} undoBlock={leg.down ? "하차 체크를 먼저 풀어 주세요" : leg.up?.filled ? "입실을 풀면 같이 풀려요" : undefined} main={false} onCheck={(u) => onCheck("up", u)} onBlocked={onBlocked} />
          </td>
          <td className={cell}>
            <CheckCell quiet={quiet} label={morning ? "센터 하차" : "하차"} v={leg.down} block={leg.downBlock} main={leg.riding} onCheck={(u) => onCheck("down", u)} onBlocked={onBlocked} />
          </td>
        </>
      )}
      <td className={cell}>
        {leg.out ? (
          <>
            <Tag>{a.st}</Tag>
            <span className="ml-1.5 text-[13px] text-ink-3">{a.st === "결석" ? a.why : `${hm(a.out!)} · 자동`}</span>
          </>
        ) : (
          <>
            <Tag tone={a.st === "송영 중" ? "brand" : "plain"}>{a.st}</Tag>
            {a.st === "입실" && a.inn != null ? <span className="ml-1.5 text-[13px] text-ink-3">{hm(a.inn)}{a.autoIn ? " · 자동" : ""}</span> : null}
            {a.st === "퇴실" && a.out != null ? <span className="ml-1.5 text-[13px] text-ink-3">{hm(a.out)}</span> : null}
          </>
        )}
      </td>
    </tr>
  );
}

/** 체크 칸: 했으면 ✓ 시각(누르면 풀기), 안 했으면 버튼, 못 하면 — (이유는 누르면 토스트) */
function CheckCell({ quiet, label, v, block, undoBlock, main, onCheck, onBlocked }: { quiet: boolean; label: string; v?: Leg["up"]; block?: string; undoBlock?: string; main: boolean; onCheck: (undo: boolean) => void; onBlocked: (why: string) => void }) {
  if (v)
    return (
      <button
        type="button"
        onClick={() => (undoBlock ? onBlocked(undoBlock) : onCheck(true))}
        title={undoBlock ?? `${label} 체크 풀기`}
        className="group -mx-1.5 flex h-8 items-center gap-1.5 rounded-control px-1.5 hover:bg-sunken"
      >
        <span className={`grid size-4 place-items-center rounded-[5px] text-white ${quiet ? "bg-ink-3" : "bg-ink"}`}>
          <Check size={12} strokeWidth={3} />
        </span>
        {hm(v.at)}
        {v.filled ? <span className="text-[12px] text-ink-3">입실로 채움</span> : null}
        {v.auto ? <span className="text-[12px] text-ink-3">자동</span> : null}
      </button>
    );
  if (block)
    return (
      <button type="button" onClick={() => onBlocked(block)} title={block} className="h-8 px-1 text-ink-3">
        —
      </button>
    );
  return (
    <button type="button" onClick={() => onCheck(false)} className={main ? BTN_MAIN : BTN_SUB}>
      {label}
    </button>
  );
}

/** 오른쪽 노선 카드: 상태 · 기사님 · 차량 · 인원 + 노선 그림 (정류장 순서와 차 위치) */
function RouteCard({ route, st, lines }: { route: Route; st: RouteState; lines: Line[] }) {
  const riding = lines.filter((l) => l.leg.riding).length;
  const going = lines.filter((l) => !l.leg.out);
  return (
    <aside aria-label={`${routeName(route)} 노선`} className="flex w-[340px] shrink-0 flex-col gap-3 self-start rounded-panel bg-surface p-4">
      <div className="flex items-center gap-2">
        <h2 className="text-[18px] font-bold">{routeName(route)}</h2>
        <Tag tone={st === "운행 중" ? "brand" : "plain"}>{STATE_TEXT(route, st)}</Tag>
        <span className="ml-auto text-[14px] text-ink-2 tabular-nums">
          {st === "운행 중" ? `탑승 ${riding}/${route.seats}명` : `${going.length}명 · 정원 ${route.seats}`}
        </span>
      </div>
      <dl className="grid grid-cols-[56px_1fr] gap-y-1.5 text-[14px] tabular-nums">
        <dt className="text-ink-3">기사님</dt>
        <dd className="flex items-center gap-1.5">
          {route.driver}
          <a href={`tel:${route.phone}`} className="inline-flex items-center gap-1 text-ink-2 hover:text-ink hover:underline">
            <Phone size={13} />
            {route.phone}
          </a>
        </dd>
        <dt className="text-ink-3">차량</dt>
        <dd>
          {route.car}호차 · {route.plate}
        </dd>
      </dl>
      <RouteSketch route={route} lines={lines} />
    </aside>
  );
}

/**
 * 노선 그림: 정류장을 순서대로 이은 선과 센터. 지난 길은 진하게, 남은 길은 점선, 운행 중이면 마지막 승차 정류장 다음에 차.
 * ponytail: 실제 좌표가 아니라 순서만 보여 주는 그림. 카카오 지도 노선은 주소 좌표가 생기면 붙인다.
 */
function RouteSketch({ route, lines }: { route: Route; lines: Line[] }) {
  const going = lines.filter((l) => !l.leg.out);
  const W = 308;
  const H = 220;
  const pts = going.map((_, i) => {
    const t = going.length > 1 ? i / (going.length - 1) : 0;
    return { x: 24 + t * (W - 120), y: H - 28 - t * (H - 96) + (i % 2 ? -18 : 14) };
  });
  const center = { x: W - 40, y: 40 };
  // 아침은 집들 → 센터, 저녁은 센터 → 집들
  const path = route.when === "아침" ? [...pts, center] : [center, ...pts];
  const doneN = route.when === "아침" ? going.filter((l) => l.leg.up).length : going.filter((l) => l.leg.down).length + (going.some((l) => l.leg.up) ? 1 : 0);
  const riding = going.some((l) => l.leg.riding);
  const d = (list: typeof pts) => list.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");
  const past = path.slice(0, Math.max(doneN, 1));
  const car = riding ? { x: (path[doneN - 1].x + path[doneN].x) / 2, y: (path[doneN - 1].y + path[doneN].y) / 2 } : null;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-box bg-sunken" role="img" aria-label={`${routeName(route)} 정류장 ${going.length}곳`}>
      <path d={d(path)} fill="none" stroke="var(--color-ink-3)" strokeWidth={3} strokeDasharray="2 7" strokeLinecap="round" />
      {past.length > 1 ? <path d={d(car ? [...past, car] : past)} fill="none" stroke="var(--color-ink)" strokeWidth={4} strokeLinejoin="round" /> : null}
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r={10} fill={i < (route.when === "아침" ? doneN : doneN - 1) ? "var(--color-ink)" : "var(--color-surface)"} stroke="var(--color-ink)" strokeWidth={2} />
          <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={i < (route.when === "아침" ? doneN : doneN - 1) ? "white" : "var(--color-ink)"}>
            {going[i].n}
          </text>
        </g>
      ))}
      <rect x={center.x - 13} y={center.y - 13} width={26} height={26} rx={7} fill="var(--color-brand)" />
      <text x={center.x} y={center.y + 30} textAnchor="middle" fontSize={12} fontWeight={600} fill="var(--color-ink)">
        센터
      </text>
      {car ? (
        <g transform={`translate(${car.x} ${car.y})`}>
          <circle r={11} fill="var(--color-brand-strong)" stroke="white" strokeWidth={3} />
        </g>
      ) : null}
    </svg>
  );
}
