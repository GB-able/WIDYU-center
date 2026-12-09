"use client";

import { useEffect, useState } from "react";
import { Check, Phone, X } from "lucide-react";
import { ManagerSelect, NameSearch } from "@/components/records/toolbar";
import { TabButton, Tag } from "@/components/ui";
import { NOW, TODAY, toMin, type Elder } from "@/lib/dummy";
import { NOW_MIN, hm, type Att } from "@/lib/attendance";
import { ROUTES, centerAt, legOf, routeName, routeState, stopsOf, type Leg, type Ride, type Route, type RouteState, type Stop, type When } from "@/lib/transport";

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
  return (
    <main className="relative -ml-4 flex min-w-0 flex-1 flex-col overflow-hidden pl-4">
      <div role="tablist" aria-label="송영" className="mt-3 mr-4 mb-4 flex shrink-0 gap-7 border-b border-line-strong">
        <TabButton on onClick={() => {}} label="오늘 송영" />
      </div>
      <Today {...props} />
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
  const listed = pick ? scoped.filter((l) => l.route.id === pick) : scoped.filter((l) => !(l.leg.out === "결석" && l.route.when === "귀가"));
  const rows = pick ? listed : [...listed].sort((a, b) => rank(a, stOf[a.route.id]) - rank(b, stOf[b.route.id]));
  // 노선 카드: 고른 노선, 없으면 운행 중인 노선, 그것도 없으면 다음에 출발할 노선
  const side = all.find((g) => g.route.id === pick) ?? all.find((g) => g.st === "운행 중") ?? all.find((g) => g.st === "대기") ?? all[0];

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
  const batch = (lines: Line[]) => {
    lines.forEach((l) => apply(l, "down", NOW_MIN));
    const morning = lines[0].route.when === "등원";
    setToast(`${lines.length}명 ${morning ? `센터 하차 체크했어요 · 입실 ${NOW}` : "하차 체크했어요"}`);
  };

  return (
    <div className="flex min-h-0 flex-1 items-start gap-4 overflow-y-auto">
      {/* 12/9: 스크롤은 화면 오른쪽 끝 하나. 왼쪽 노선 목록 · 카드는 제자리에 붙어 있고, 넘치면 표와 함께 내려간다 */}
      {/* 왼쪽: 노선 목록(등원 · 귀가 묶음) + 고른 노선 카드 */}
      <div className="sticky top-0 flex w-[264px] shrink-0 flex-col gap-2 pb-4">
        <nav aria-label="노선 고르기" className="rounded-xl bg-surface p-2">
          <RouteButton on={!pick} onClick={() => setPick(null)} name="전체 노선" sub={`${listed.length}명`} />
          {(["등원", "귀가"] as When[]).map((w) => (
            <div key={w} className="mt-2">
              <p className="px-2.5 pb-1 text-[13px] text-ink-3">
                {w} <span className="text-ink-3/80">· {w === "등원" ? "집 → 센터" : "센터 → 집"}</span>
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
                    sub={`${STATE_TEXT(route, st)} · ${lines.filter((l) => !l.leg.out).length}명`}
                  />
                ))}
            </div>
          ))}
        </nav>
        <RouteCard route={side.route} st={side.st} lines={side.lines} onBatch={batch} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex shrink-0 items-center gap-2 pr-4 pb-3">
          <NameSearch value={query} onChange={setQuery} />
          <ManagerSelect value={manager} onChange={setManager} />
          <p className="ml-auto text-[13px] whitespace-nowrap text-ink-3 tabular-nums">
            {TODAY} {NOW} 기준
          </p>
        </div>

        <div className="pr-4 pb-4">
          {/* overflow-clip: 모서리는 둥글게 자르되 머리글 줄은 화면 위에 붙도록 (hidden이면 sticky가 안 됨) */}
          <div className="overflow-clip rounded-xl bg-surface">
            <table className="w-full table-fixed border-collapse text-[14px] tabular-nums">
              <thead className="sticky top-0 z-10 bg-surface">
                <tr className="text-left text-[13px] text-ink-3 [&>th]:h-10 [&>th]:shadow-[inset_0_-1px_0_var(--color-line)] [&>th]:px-3.5 [&>th]:font-medium [&>th]:whitespace-nowrap">
                  <th className="w-[124px]">어르신</th>
                  <th className="w-[124px]">노선 · 순서</th>
                  <th>타고 내리는 곳</th>
                  <th className="w-[236px]">승차</th>
                  <th className="w-[196px]">하차</th>
                  <th className="w-[140px]">출결</th>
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
      {st ? <StateDot st={st} on={on} /> : null}
      {name}
      <span className={`ml-auto text-[13px] font-normal tabular-nums ${on ? "text-on-plate-2" : "text-ink-3"}`}>{sub}</span>
    </button>
  );
}

/** 노선 상태 점: 운행 중은 주황, 완료는 검정, 대기는 옅게. 글(완료 · 운행 중 · 17:30 출발)이 늘 같이 붙는다 */
function StateDot({ st, on }: { st: RouteState; on?: boolean }) {
  const c = st === "운행 중" ? "bg-brand-strong" : st === "완료" ? (on ? "bg-on-plate" : "bg-ink") : "bg-line-strong";
  return <i aria-hidden className={`size-2 shrink-0 rounded-full ${c}`} />;
}

const BTN_MAIN = "h-8 rounded-control bg-brand-strong px-3 text-[13px] font-bold text-white transition-colors hover:bg-brand-strong-hover";
const BTN_SUB = "h-8 rounded-control bg-sunken px-3 text-[13px] font-medium text-ink-2 transition-colors hover:bg-line hover:text-ink";

type Edit = { which: Which } | { which: "miss" };

function Row({ l, a, done, next, onCheck, onFix, onMiss, onBlocked }: { l: Line; a: Att; done: boolean; next: boolean; onCheck: (w: Which) => void; onFix: (w: Which, m: number | undefined) => void; onMiss: (on: boolean) => void; onBlocked: (why: string) => void }) {
  const [edit, setEdit] = useState<Edit | null>(null);
  const { route, stop, n, leg } = l;
  const x = stop.elder;
  const label = LABEL[route.when];
  const tone = leg.riding ? "bg-brand-tint" : "";
  const quiet = done || !!leg.out || !!leg.miss;
  const cell = `h-12 px-3.5 whitespace-nowrap border-b border-line/70 ${tone}`;
  // 체크 풀기는 한 단계씩: 하차를 먼저 풀어야 승차를 풀 수 있다
  const undoBlock = (w: Which) => (w === "up" ? (leg.down ? "하차 체크를 먼저 풀어 주세요" : leg.up?.filled ? "입실로 채운 승차예요. 시각만 고칠 수 있어요" : undefined) : undefined);
  const open = (w: Which) => setEdit({ which: w });
  return (
    <tr className={`[&:last-child>td]:border-b-0 ${quiet ? "text-ink-3" : ""}`}>
      <td className={cell}>
        <span className={`text-[15px] font-semibold ${quiet ? "text-ink-2" : ""}`}>{x.name}</span> <span className="text-[13px] text-ink-3">{x.age}세</span>
      </td>
      <td className={cell}>
        {routeName(route)} <span className="text-ink-3">· {n}</span>
      </td>
      {leg.out ? (
        <td className={cell} colSpan={3}>
          {leg.out === "결석" ? "오늘 노선에서 빠졌어요" : "센터 안심구역을 벗어나 먼저 나가셨어요"}
        </td>
      ) : (
        <>
          <td className={`${cell} truncate`} title={`${stop.spot.place} · ${stop.spot.addr}`}>
            {stop.spot.place} <span className="text-[13px] text-ink-3">{stop.spot.addr}</span>
          </td>
          <td className={cell}>
            <Plan m={l.plan.up} />
            {leg.miss ? (
              <button type="button" onClick={() => setEdit({ which: "miss" })} title="미탑승 풀기" className="-mx-1.5 h-8 rounded-control px-1.5 hover:bg-sunken">
                <Tag>미탑승</Tag>
              </button>
            ) : leg.up ? (
              <Checked v={leg.up} quiet={quiet} label={label.up} onClick={() => open("up")} />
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
          <td className={cell}>
            <Plan m={l.plan.down} />
            {leg.down ? (
              <Checked v={leg.down} quiet={quiet} label={label.down} onClick={() => open("down")} />
            ) : leg.downBlock ? (
              <Blocked why={leg.downBlock} onBlocked={onBlocked} />
            ) : (
              <button type="button" onClick={() => onCheck("down")} className={leg.riding ? BTN_MAIN : BTN_SUB}>
                {label.down}
              </button>
            )}
          </td>
        </>
      )}
      <td className={`${cell} relative`}>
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
    </tr>
  );
}

/** 체크 칸 앞의 예정 시각 (12/9: 따로 있던 「예정」 칸이 승차인지 하차인지 헷갈려 칸마다 넣음) */
function Plan({ m }: { m: number }) {
  return <span className="inline-block w-[76px] align-middle text-[13px] text-ink-3">예정 {hm(m)}</span>;
}

/** 체크한 칸: ✓ 시각. 누르면 시각 고치기 · 체크 풀기 */
function Checked({ v, quiet, label, onClick }: { v: NonNullable<Leg["up"]>; quiet: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} title={`${label} 시각 고치기`} className="-mx-1.5 inline-flex h-8 items-center gap-1.5 rounded-control px-1.5 align-middle hover:bg-sunken">
      <span className={`grid size-4 place-items-center rounded-[5px] text-white ${quiet ? "bg-ink-3" : "bg-ink"}`}>
        <Check size={12} strokeWidth={3} />
      </span>
      {hm(v.at)}
      {v.filled ? <span className="text-[12px] text-ink-3">입실로 채움</span> : null}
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

/** 노선 카드: 상태 · 기사님 · 차량 · 인원 + 노선 그림 + 한꺼번에 하차 */
function RouteCard({ route, st, lines, onBatch }: { route: Route; st: RouteState; lines: Line[]; onBatch: (lines: Line[]) => void }) {
  const riding = lines.filter((l) => l.leg.riding);
  const going = lines.filter((l) => !l.leg.out);
  return (
    <section aria-label={`${routeName(route)} 노선`} className="flex flex-col gap-3 rounded-xl bg-surface p-4">
      <div className="flex items-center gap-2">
        <h2 className="text-[17px] font-bold">{routeName(route)}</h2>
        <Tag tone={st === "운행 중" ? "brand" : "plain"}>{STATE_TEXT(route, st)}</Tag>
        <span className="ml-auto text-[13px] text-ink-2 tabular-nums">{st === "운행 중" ? `탑승 ${riding.length}/${route.seats}명` : `${going.length}명 · 정원 ${route.seats}`}</span>
      </div>
      <dl className="grid grid-cols-[48px_1fr] gap-y-1 text-[14px] tabular-nums">
        <dt className="text-ink-3">기사님</dt>
        <dd>
          {route.driver}{" "}
          <a href={`tel:${route.phone}`} className="inline-flex items-center gap-1 text-[13px] text-ink-2 hover:text-ink hover:underline">
            <Phone size={12} />
            {route.phone}
          </a>
        </dd>
        <dt className="text-ink-3">차량</dt>
        <dd>
          {route.car}호차 · {route.plate}
        </dd>
      </dl>
      <RouteSketch route={route} lines={lines} />
      {riding.length ? (
        <button type="button" onClick={() => onBatch(riding)} className={`${BTN_MAIN} h-10 text-[14px]`}>
          {riding.length}명 모두 {LABEL[route.when].down}
        </button>
      ) : null}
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
