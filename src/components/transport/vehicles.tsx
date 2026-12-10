"use client";

import { useEffect, useState } from "react";
import { SidePage } from "@/components/item-history";
import { RemoveButton } from "@/components/transport/routes-board";
import { NameSearch, SortSelect } from "@/components/records/toolbar";
import { TABLE, TD, Tag } from "@/components/ui";
import type { Att } from "@/lib/attendance";
import { ROUTES, legOf, routeName, stopsOf, type Ride, type Route, type Vehicle } from "@/lib/transport";

/**
 * 차량 (structure.md 6-3, 12/10 시안 A 「차량 표 + 오른쪽 페이지」).
 * 줄을 누르면 수정, 「＋ 차량 등록」은 등록. 12/10: 보험 만기는 뺐다.
 * 차량 목록은 송영 화면이 들고 있어 노선 관리의 차량 고르기와 같이 쓴다.
 */
export function Vehicles({ att, rides, vehicles: list, setVehicles: setList, routes }: {
  att: Record<string, Att>;
  rides: Record<string, Ride>;
  vehicles: Vehicle[];
  setVehicles: (v: Vehicle[]) => void;
  routes: Route[];
}) {
  const [open, setOpen] = useState<number | "add" | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  // 노선 = 노선 관리에서 이 차량을 고른 노선
  const routesOf = (car: number) => routes.filter((r) => r.car === car);
  // 지금 운행 중(오늘 노선에 차에 계신 분이 있음)인 차량
  const running = (car: number) => ROUTES.filter((r) => r.car === car).some((r) => stopsOf(r, att).some((s) => legOf(r, s.elder, att[s.elder.id], rides[s.elder.id]).riding));
  const editing = typeof open === "number" ? list.find((v) => v.car === open) : undefined;
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<keyof typeof V_SORTS>("car");
  const q = query.trim();
  const rows = list
    .filter((v) => !q || [`${v.car}호차`, v.plate, v.model, ...routesOf(v.car).map(routeName)].some((t) => t.includes(q)))
    .sort((a, b) =>
      sort === "plate" ? a.plate.localeCompare(b.plate, "ko")
      : sort === "model" ? a.model.localeCompare(b.model, "ko") || a.car - b.car
      : sort === "seats" ? b.seats - a.seats || a.car - b.car
      : sort === "state" ? Number(a.state === "정비 중") - Number(b.state === "정비 중") || a.car - b.car
      : a.car - b.car,
    );

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto pr-4 pb-6">
      <div className="mb-3 flex shrink-0 items-center gap-2">
        <NameSearch value={query} onChange={setQuery} placeholder="호차 · 번호 · 차종" label="차량 검색" />
        <SortSelect value={sort} onChange={setSort} options={V_SORTS} />
        <button type="button" onClick={() => setOpen("add")} className="ml-auto h-10 rounded-control bg-brand-strong px-3.5 text-[14px] font-bold text-white transition-colors hover:bg-brand-strong-hover">
          차량 등록
        </button>
      </div>
      <div className="overflow-clip rounded-box bg-surface">
        <table className={TABLE}>
          <colgroup>
            <col className="w-[96px]" />
            <col className="w-[132px]" />
            <col className="w-[160px]" />
            <col className="w-[120px]" />
            <col className="w-[120px]" />
            <col />
          </colgroup>
          <thead className="text-left text-[13px] text-ink-3 [&_th]:h-10 [&_th]:border-b [&_th]:border-line [&_th]:px-3.5 [&_th]:font-medium">
            <tr>
              <th scope="col">호차</th>
              <th scope="col">차량 번호</th>
              <th scope="col">차종</th>
              <th scope="col">휠체어 리프트</th>
              <th scope="col">상태</th>
              <th scope="col">노선</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((v) => {
              const routes = routesOf(v.car);
              const on = open === v.car;
              return (
                <tr key={v.car} onClick={() => setOpen(v.car)} className={`cursor-pointer transition-colors ${on ? "bg-sunken" : "hover:bg-sunken/60"} ${v.state === "정비 중" ? "text-ink-3" : ""}`}>
                  <td className={TD}>
                    <button type="button" onClick={() => setOpen(v.car)} className="font-semibold outline-offset-4">
                      {v.car}호차
                    </button>
                  </td>
                  <td className={TD}>{v.plate}</td>
                  <td className={TD}>
                    {v.model} <span className="text-ink-3">{v.seats}인승</span>
                  </td>
                  <td className={`${TD} ${v.lift ? "" : "text-ink-3"}`}>{v.lift ? "있음" : "없음"}</td>
                  <td className={TD}>{v.state}</td>
                  <td className={TD}>{routes.length ? <RouteTags routes={routes} /> : <span className="text-ink-3">없음</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length ? null : <p className="grid h-32 place-items-center text-[15px] text-ink-3">「{q}」 차량을 찾지 못했어요</p>}
      </div>

      {open !== null ? (
        <VehiclePage
          key={open}
          v={editing}
          nextCar={Math.max(...list.map((v) => v.car)) + 1}
          running={editing ? running(editing.car) : false}
          onClose={() => setOpen(null)}
          inUse={editing ? routesOf(editing.car).length > 0 : false}
          onBlocked={setToast}
          onRemove={(v) => {
            setList(list.filter((x) => x.car !== v.car));
            setToast(`${v.car}호차를 삭제했어요`);
            setOpen(null);
          }}
          onSave={(v) => {
            setList(editing ? list.map((x) => (x.car === v.car ? v : x)) : [...list, v]);
            setToast(editing ? `${v.car}호차를 고쳤어요` : `${v.car}호차로 등록했어요`);
            setOpen(null);
          }}
        />
      ) : null}

      <p role="status" className={`pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-plate px-4 py-2 text-[14px] text-on-plate transition-opacity duration-200 ${toast ? "opacity-100" : "opacity-0"}`}>
        {toast}
      </p>
    </div>
  );
}

const V_SORTS = { car: "호차순", plate: "차량 번호순", model: "차종순", seats: "인승 많은 순", state: "운행 가능 먼저" } as const;

const FIELD = "h-10 rounded-control bg-surface px-3 text-[14px] tabular-nums outline-none focus:outline-2 focus:outline-ink";
const LABEL = "w-24 shrink-0 text-[14px] font-semibold text-ink-2";
const RADIO = (on: boolean) => `h-10 rounded-control px-3.5 text-[14px] transition-colors disabled:cursor-not-allowed disabled:text-ink-3/60 ${on ? "bg-plate font-semibold text-on-plate" : "bg-surface text-ink-2 hover:text-ink"}`;
const SAVE = "h-12 rounded-control bg-brand-strong px-8 text-[15px] font-bold text-white transition-colors hover:bg-brand-strong-hover disabled:bg-line disabled:font-medium disabled:text-ink-3";

/** 차량 창 (등록 · 수정). 번호 · 차종 필요, 운행 중인 차량은 정비 중으로 못 바꾼다(6-3). 새 차량은 다음 호차 번호 */
function VehiclePage({ v, nextCar, running, inUse, onClose, onSave, onRemove, onBlocked }: {
  v?: Vehicle;
  nextCar: number;
  running: boolean;
  inUse: boolean;
  onClose: () => void;
  onSave: (v: Vehicle) => void;
  onRemove: (v: Vehicle) => void;
  onBlocked: (why: string) => void;
}) {
  const [f, setF] = useState<Vehicle>(v ?? { car: nextCar, plate: "", model: "", seats: 12, lift: false, state: "운행 가능" });
  const set = (p: Partial<Vehicle>) => setF({ ...f, ...p });
  const bad = !f.plate.trim() ? "차량 번호를 넣어 주세요" : !f.model.trim() ? "차종을 넣어 주세요" : !(f.seats > 1) ? "인승을 넣어 주세요" : null;
  return (
    <SidePage title={v ? `${v.car}호차` : "차량 등록"} sub={v ? undefined : `${nextCar}호차로 등록해요`} onClose={onClose} top="top-0">
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
        <label className="flex items-center gap-2">
          <span className={LABEL}>차량 번호</span>
          <input value={f.plate} onChange={(e) => set({ plate: e.target.value })} placeholder="예) 34나 7812" className={`${FIELD} min-w-0 flex-1`} />
        </label>
        <label className="flex items-center gap-2">
          <span className={LABEL}>차종</span>
          <input value={f.model} onChange={(e) => set({ model: e.target.value })} placeholder="예) 쏠라티" className={`${FIELD} min-w-0 flex-1`} />
        </label>
        <label className="flex items-center gap-2">
          <span className={LABEL}>인승</span>
          <input type="number" min={2} max={45} value={f.seats || ""} onChange={(e) => set({ seats: Number(e.target.value) })} className={`${FIELD} w-24`} />
          <span className="text-[14px] text-ink-3">인승</span>
        </label>
        <div role="radiogroup" aria-label="휠체어 리프트" className="flex items-center gap-1.5">
          <span className={`${LABEL} mr-0.5`}>휠체어 리프트</span>
          <button type="button" role="radio" aria-checked={f.lift} onClick={() => set({ lift: true })} className={RADIO(f.lift)}>
            있음
          </button>
          <button type="button" role="radio" aria-checked={!f.lift} onClick={() => set({ lift: false })} className={RADIO(!f.lift)}>
            없음
          </button>
        </div>
        <div role="radiogroup" aria-label="상태" className="flex flex-wrap items-center gap-1.5">
          <span className={`${LABEL} mr-0.5`}>상태</span>
          <button type="button" role="radio" aria-checked={f.state === "운행 가능"} onClick={() => set({ state: "운행 가능" })} className={RADIO(f.state === "운행 가능")}>
            운행 가능
          </button>
          <button type="button" role="radio" aria-checked={f.state === "정비 중"} disabled={running} onClick={() => set({ state: "정비 중" })} className={RADIO(f.state === "정비 중")}>
            정비 중
          </button>
          {running ? <span className="basis-full pl-[104px] text-[13px] text-ink-3">지금 운행 중이라 정비 중으로 바꿀 수 없어요</span> : null}
        </div>
      </div>
      <footer className="flex items-center gap-2 px-5 py-4">
        {v ? <RemoveButton label="차량 삭제" blocked={inUse ? `${v.car}호차는 노선에 있어 삭제할 수 없어요` : null} onBlocked={onBlocked} onRemove={() => onRemove(v)} /> : null}
        <button type="button" disabled={!!bad} onClick={() => onSave({ ...f, plate: f.plate.trim(), model: f.model.trim() })} className={`${SAVE} ml-auto`}>
          {bad ?? "저장"}
        </button>
      </footer>
    </SidePage>
  );
}

/** 노선 · 노선: 노선마다 태그 하나 */
export function RouteTags({ routes }: { routes: Route[] }) {
  return (
    <span className="flex flex-wrap gap-1">
      {routes.map((r) => (
        <Tag key={r.id}>{routeName(r)}</Tag>
      ))}
    </span>
  );
}
