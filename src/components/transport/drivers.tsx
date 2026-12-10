"use client";

import { useEffect, useState } from "react";
import { SidePage } from "@/components/item-history";
import { RemoveButton } from "@/components/transport/routes-board";
import { TABLE, TD } from "@/components/ui";
import { RouteTags } from "@/components/transport/vehicles";
import { NameSearch, SortSelect } from "@/components/records/toolbar";
import { routeName, type Driver, type Route } from "@/lib/transport";

const LICENSES: Driver["license"][] = ["1종 보통", "1종 대형", "2종 보통"];
const STATES: Driver["state"][] = ["근무", "휴무", "퇴사"];
const D_SORTS = { default: "등록순", name: "이름순", state: "근무 먼저", routes: "노선 많은 순", license: "운전면허순" } as const;

/**
 * 기사님 (structure.md 6-4). 차량 탭과 같은 짜임(표 + 오른쪽 페이지).
 * 노선 = 노선 관리에서 이 기사님을 고른 노선. 퇴사한 분은 줄을 흐리게, 노선 관리에서 고를 수 없다.
 */
export function Drivers({ drivers: list, setDrivers: setList, routes, setRoutes }: {
  drivers: Driver[];
  setDrivers: (d: Driver[]) => void;
  routes: Route[];
  setRoutes: (r: Route[]) => void;
}) {
  const [open, setOpen] = useState<string | "add" | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const routesOf = (name: string) => routes.filter((r) => r.driver === name);
  const editing = open && open !== "add" ? list.find((d) => d.name === open) : undefined;
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<keyof typeof D_SORTS>("default");
  const q = query.trim();
  const qd = q.replace(/\D/g, "");
  const rows = list
    .filter((d) => !q || d.name.includes(q) || d.memo.includes(q) || (qd.length > 0 && d.phone.replace(/\D/g, "").includes(qd)) || routesOf(d.name).some((r) => routeName(r).includes(q)))
    .sort((a, b) =>
      sort === "name" ? a.name.localeCompare(b.name, "ko")
      : sort === "state" ? STATES.indexOf(a.state) - STATES.indexOf(b.state) || a.name.localeCompare(b.name, "ko")
      : sort === "routes" ? routesOf(b.name).length - routesOf(a.name).length || a.name.localeCompare(b.name, "ko")
      : sort === "license" ? LICENSES.indexOf(a.license) - LICENSES.indexOf(b.license) || a.name.localeCompare(b.name, "ko")
      : 0,
    );

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto pr-4 pb-6">
      <div className="mb-3 flex shrink-0 items-center gap-2">
        <NameSearch value={query} onChange={setQuery} placeholder="이름 · 연락처 · 노선" label="기사 검색" />
        <SortSelect value={sort} onChange={setSort} options={D_SORTS} />
        <button type="button" onClick={() => setOpen("add")} className="ml-auto h-10 rounded-control bg-brand-strong px-3.5 text-[14px] font-bold text-white transition-colors hover:bg-brand-strong-hover">
          기사 등록
        </button>
      </div>
      <div className="overflow-clip rounded-box bg-surface">
        <table className={TABLE}>
          <colgroup>
            <col className="w-[120px]" />
            <col className="w-[150px]" />
            <col className="w-[120px]" />
            <col className="w-[96px]" />
            <col className="w-[240px]" />
            <col />
          </colgroup>
          <thead className="text-left text-[13px] text-ink-3 [&_th]:h-10 [&_th]:border-b [&_th]:border-line [&_th]:px-3.5 [&_th]:font-medium">
            <tr>
              <th scope="col">이름</th>
              <th scope="col">연락처</th>
              <th scope="col">운전면허</th>
              <th scope="col">상태</th>
              <th scope="col">노선</th>
              <th scope="col">메모</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((d) => {
              const rs = routesOf(d.name);
              return (
                <tr
                  key={d.name}
                  onClick={() => setOpen(d.name)}
                  className={`cursor-pointer transition-colors ${open === d.name ? "bg-sunken" : "hover:bg-sunken/60"} ${d.state === "퇴사" ? "text-ink-3" : ""}`}
                >
                  <td className={TD}>
                    <button type="button" onClick={() => setOpen(d.name)} className="font-semibold outline-offset-4">
                      {d.name}
                    </button>
                  </td>
                  <td className={`${TD} tabular-nums`}>{d.phone}</td>
                  <td className={TD}>{d.license}</td>
                  <td className={TD}>{d.state}</td>
                  <td className={TD}>{rs.length ? <RouteTags routes={rs} /> : <span className="text-ink-3">없음</span>}</td>
                  <td className={`${TD} truncate text-ink-2`}>{d.memo}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length ? null : <p className="grid h-32 place-items-center text-[15px] text-ink-3">「{q}」 기사를 찾지 못했어요</p>}
      </div>

      {open !== null ? (
        <DriverPage
          key={open}
          d={editing}
          taken={list.map((d) => d.name).filter((n) => n !== editing?.name)}
          assigned={editing ? routesOf(editing.name).length > 0 : false}
          onBlocked={setToast}
          onClose={() => setOpen(null)}
          onRemove={(d) => {
            setList(list.filter((x) => x.name !== d.name));
            setToast(`${d.name} 기사를 삭제했어요`);
            setOpen(null);
          }}
          onSave={(d) => {
            setList(editing ? list.map((x) => (x.name === editing.name ? d : x)) : [...list, d]);
            // 이름을 바꾸면 노선도 따라간다
            if (editing && editing.name !== d.name) setRoutes(routes.map((r) => (r.driver === editing.name ? { ...r, driver: d.name, phone: d.phone } : r)));
            else if (editing) setRoutes(routes.map((r) => (r.driver === d.name ? { ...r, phone: d.phone } : r)));
            setToast(editing ? `${d.name} 기사를 고쳤어요` : `${d.name} 기사를 등록했어요`);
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

/** 숫자만 받아 하이픈을 넣는다: 010-1234-5678 · 02-123-4567 · 031-123-4567 */
export const phoneFmt = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 11);
  const a = d.startsWith("02") ? 2 : 3;
  const b = d.length - a > 7 ? 4 : 3;
  return [d.slice(0, a), d.slice(a, a + b), d.slice(a + b)].filter(Boolean).join("-");
};

const FIELD = "h-10 rounded-control bg-surface px-3 text-[14px] tabular-nums outline-none focus:outline-2 focus:outline-ink";
const LABEL = "w-20 shrink-0 text-[14px] font-semibold text-ink-2";
const RADIO = (on: boolean) => `h-10 rounded-control px-3.5 text-[14px] transition-colors disabled:cursor-not-allowed disabled:text-ink-3/60 ${on ? "bg-plate font-semibold text-on-plate" : "bg-surface text-ink-2 hover:text-ink"}`;
const SAVE = "h-12 rounded-control bg-brand-strong px-8 text-[15px] font-bold text-white transition-colors hover:bg-brand-strong-hover disabled:bg-line disabled:font-medium disabled:text-ink-3";

/** 기사님 창 (등록 · 수정). 이름 · 연락처 필요, 노선이 있으면 퇴사로 못 바꾼다(6-4) */
function DriverPage({ d, taken, assigned, onClose, onSave, onRemove, onBlocked }: {
  d?: Driver;
  taken: string[];
  assigned: boolean;
  onClose: () => void;
  onSave: (d: Driver) => void;
  onRemove: (d: Driver) => void;
  onBlocked: (why: string) => void;
}) {
  const [f, setF] = useState<Driver>(d ?? { name: "", phone: "", license: "1종 보통", state: "근무", memo: "" });
  const set = (p: Partial<Driver>) => setF({ ...f, ...p });
  const name = f.name.trim();
  const bad = !name ? "이름을 넣어 주세요" : taken.includes(name) ? "같은 이름의 기사가 있어요" : !f.phone ? "연락처를 넣어 주세요" : f.phone.replace(/\D/g, "").length < 9 ? "연락처를 끝까지 넣어 주세요" : null;
  return (
    <SidePage title={d ? `${d.name} 기사` : "기사 등록"} onClose={onClose} top="top-0">
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
        <label className="flex items-center gap-2">
          <span className={LABEL}>이름</span>
          <input value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder="예) 장현수" className={`${FIELD} min-w-0 flex-1`} />
        </label>
        <label className="flex items-center gap-2">
          <span className={LABEL}>연락처</span>
          <input type="tel" inputMode="numeric" value={f.phone} onChange={(e) => set({ phone: phoneFmt(e.target.value) })} placeholder="예) 010-4417-2290" className={`${FIELD} min-w-0 flex-1`} />
        </label>
        <div role="radiogroup" aria-label="운전면허" className="flex items-center gap-1.5">
          <span className={`${LABEL} mr-0.5`}>운전면허</span>
          {LICENSES.map((l) => (
            <button key={l} type="button" role="radio" aria-checked={f.license === l} onClick={() => set({ license: l })} className={RADIO(f.license === l)}>
              {l}
            </button>
          ))}
        </div>
        <div role="radiogroup" aria-label="상태" className="flex flex-wrap items-center gap-1.5">
          <span className={`${LABEL} mr-0.5`}>상태</span>
          {STATES.map((st) => (
            <button key={st} type="button" role="radio" aria-checked={f.state === st} disabled={st === "퇴사" && assigned} onClick={() => set({ state: st })} className={RADIO(f.state === st)}>
              {st}
            </button>
          ))}
          {assigned ? <span className="basis-full pl-[88px] text-[13px] text-ink-3">노선에 있어 퇴사로 바꿀 수 없어요</span> : null}
        </div>
        <label className="flex items-start gap-2">
          <span className={`${LABEL} pt-2.5`}>메모</span>
          <textarea value={f.memo} onChange={(e) => set({ memo: e.target.value })} rows={3} className={`${FIELD} h-auto min-w-0 flex-1 resize-none py-2.5`} />
        </label>
      </div>
      <footer className="flex items-center gap-2 px-5 py-4">
        {d ? <RemoveButton label="기사 삭제" blocked={assigned ? `${d.name} 기사는 노선에 있어 삭제할 수 없어요` : null} onBlocked={onBlocked} onRemove={() => onRemove(d)} /> : null}
        <button type="button" disabled={!!bad} onClick={() => onSave({ ...f, name, phone: f.phone.trim(), memo: f.memo.trim() })} className={`${SAVE} ml-auto`}>
          {bad ?? "저장"}
        </button>
      </footer>
    </SidePage>
  );
}
