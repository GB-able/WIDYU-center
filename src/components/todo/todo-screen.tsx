"use client";

import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { NoticeBanner } from "@/components/notice-banner";
import { TodoDetail } from "@/components/todo/todo-detail";
import { KIND_LABEL, NOW, STATUSES, TODAY, evalTodo, lasting, minutesBetween, statusLabel, type Elder, type Kind, type Status } from "@/lib/dummy";

/** 연락 중이 이만큼 넘으면 지난 시간을 주의로 보인다 (기능정의서 8절 43) */
const LONG_CONTACT_MIN = 15;

/** 거르기: 지금 상황 넷을 처리 단계 셋으로 */
const FILTERS = [
  { key: "all", label: "전체", has: () => true },
  { key: "wait", label: "처리 전", has: (s: Status) => s === "확인 필요" },
  { key: "contact", label: "처리 중", has: (s: Status) => s === "본인에게 연락 중" || s === "가족에게 연락 중" },
  { key: "done", label: "처리 끝", has: (s: Status) => s === "무사하심" },
] as const;
type Filter = (typeof FILTERS)[number];

const EMPTY: Record<Filter["key"], string> = {
  all: "오늘 확인할 일이 없어요",
  wait: "처리 전인 일이 없어요",
  contact: "처리 중인 일이 없어요",
  done: "오늘 처리를 마친 일이 없어요",
};

type Props = {
  elders: Elder[];
  now: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onStatus: (id: string, status: Status) => void;
  onLog: (id: string, text: string) => void;
  onMap: (id: string) => void;
};

/** 확인할 일: 제목 · 거르기 / 표 | 처리 정보. 표는 처리 전 → 처리 중 → 처리 끝, 평가 대비는 늘 마지막. */
export function TodoScreen({ elders, selectedId, onSelect, onStatus, onLog, onMap }: Props) {
  const [filter, setFilter] = useState<Filter>(FILTERS[0]);
  const all = elders
    .filter((x) => x.item)
    .sort((a, b) => {
      const p = a.item!, q = b.item!;
      // 처리 전 → 처리 중 → 처리 끝, 같은 단계 안에서는 심박 주의 먼저, 그다음 먼저 생긴 일
      const stage = (s: Status) => FILTERS.findIndex((f) => f.key !== "all" && f.has(s));
      return stage(p.status) - stage(q.status) || Number(q.kind === "heart") - Number(p.kind === "heart") || (p.day ? 1 : 0) - (q.day ? 1 : 0) || p.since.localeCompare(q.since) || STATUSES.indexOf(p.status) - STATUSES.indexOf(q.status);
    });
  const count = (f: Filter) => all.filter((x) => f.has(x.item!.status)).length + (f.has(evalTodo.status) ? 1 : 0);
  const rows = all.filter((x) => filter.has(x.item!.status));
  const showEval = filter.has(evalTodo.status);
  const selected = elders.find((x) => x.id === selectedId && x.item) ?? null;
  // 닫히는 동안에도 내용이 남아 있도록 마지막으로 연 일을 기억한다
  const [shown, setShown] = useState(selected);
  if (selected && selected !== shown) setShown(selected);
  const open = !!selected;
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onSelect(null);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open, onSelect]);

  return (
    <main className="-ml-4 flex min-w-0 flex-1 flex-col overflow-hidden">
      <NoticeBanner />
      <div className="flex min-h-0 flex-1 p-4 pl-8">

        {/* 처리 정보: 고르면 표 왼쪽에서 열리고(지도 정보 창과 같은 쪽), ✕ · Esc · 같은 줄 다시 누르기로 닫힌다. 닫히면 표가 넓어진다 */}
        <aside
          aria-label="처리 정보"
          aria-hidden={!open}
          inert={!open}
          className={`shrink-0 overflow-hidden transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${open ? "w-[376px] min-[1600px]:w-[436px]" : "w-0"}`}
        >
          <div
            className={`mr-4 flex h-full w-[360px] min-[1600px]:w-[420px] flex-col overflow-hidden rounded-[14px] bg-surface ring-1 ring-line transition-[translate,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
              open ? "translate-x-0 opacity-100" : "-translate-x-10 opacity-0"
            }`}
          >
            {shown ? <TodoDetail key={shown.id} elder={shown} onStatus={onStatus} onLog={onLog} onMap={onMap} onClose={() => onSelect(null)} /> : null}
          </div>
        </aside>
        <section className="@container flex min-w-0 flex-1 flex-col" aria-labelledby="todo-h">
          <header className="flex flex-wrap items-end gap-x-6 gap-y-3 pb-4">
            <div className="mr-auto">
              <h1 id="todo-h" className="text-[22px] font-bold tracking-[-0.02em]">
                확인할 일
              </h1>
              <p className="mt-0.5 text-[14px] text-ink-2">알림이 생긴 일을 한 줄씩 모았어요. 처리 전인 일이 위에 와요.</p>
            </div>
            <span className="text-[13px] text-ink-3 tabular-nums">
              {TODAY} {NOW} 기준
            </span>
          </header>

          <div role="tablist" aria-label="처리 단계" className="mb-3 flex w-max gap-0.5 rounded-[10px] bg-line/70 p-[3px]">
            {FILTERS.map((f) => {
              const on = filter.key === f.key;
              const n = count(f);
              return (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setFilter(f)}
                  className={`flex h-8 items-center gap-1.5 rounded-[8px] px-3.5 text-[14px] whitespace-nowrap transition-colors ${
                    on ? "bg-surface font-semibold text-ink shadow-[0_1px_2px_rgb(30_30_29/0.12)]" : "font-medium text-ink-2 hover:text-ink"
                  }`}
                >
                  {f.label}
                  <span className={`tabular-nums ${f.key === "wait" && n ? "font-bold text-caution" : "text-ink-3"}`}>{n}</span>
                </button>
              );
            })}
          </div>

          <div className="min-h-0 overflow-auto rounded-[14px] bg-surface ring-1 ring-line">
            <table className="w-full border-separate border-spacing-0 text-left text-[14px]">
              <thead className="sticky top-0 z-[1] bg-surface">
                <tr className="text-[12px] text-ink-3 [&>th]:border-b [&>th]:border-line [&>th]:px-4 [&>th]:py-2.5 [&>th]:font-semibold [&>th]:whitespace-nowrap">
                  <th scope="col" className="!pl-5">
                    어르신
                  </th>
                  <th scope="col">무슨 일</th>
                  <th scope="col">생긴 때</th>
                  <th scope="col">지금 상황</th>
                  <th scope="col" className="hidden @min-[880px]:table-cell">
                    가족 확인
                  </th>
                  <th scope="col" className="hidden !pr-5 @min-[880px]:table-cell">
                    담당
                  </th>
                </tr>
              </thead>
              <tbody className="[&>tr:last-child>td]:border-b-0">
                {rows.map((x) => (
                  <TodoRow key={x.id} elder={x} selected={x.id === selectedId} onSelect={onSelect} />
                ))}
                {showEval ? <EvalRow /> : null}
                {!rows.length && !showEval ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-[14px] text-ink-3">
                      {EMPTY[filter.key]}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>

      </div>
    </main>
  );
}

/** 칸 하나의 공통 여백과 줄 */
const TD = "border-b border-line px-4 py-3 align-middle whitespace-nowrap";

/** 지금 상황 칩. 처리 전만 빨강, 처리 중은 회색 면, 처리 끝은 빈 점 */
function StatusChip({ status, kind }: { status: Status; kind: Kind }) {
  const wait = status === "확인 필요";
  const done = status === "무사하심";
  return (
    <span
      className={`inline-flex h-6 items-center gap-1.5 rounded-[6px] px-2 text-[13px] font-semibold whitespace-nowrap ${
        wait ? "bg-caution-tint text-caution" : done ? "-ml-2 text-ink-3" : "bg-sunken text-ink"
      }`}
    >
      <span className={`size-1.5 rounded-full ${wait ? "bg-caution" : done ? "ring-[1.5px] ring-ink-3" : "bg-ink"}`} />
      {statusLabel(status, kind)}
    </span>
  );
}

/**
 * 표 한 줄. 어르신 | 무슨 일(+어디) | 생긴 때(지난 시간) | 지금 상황(바꾼 사람) | 가족 확인 | 담당
 * 처리 전은 왼쪽 빨간 막대, 고른 줄은 옅은 면 + 검은 막대, 처리 끝은 흐리게. 고른 줄을 다시 누르면 닫힌다.
 */
function TodoRow({ elder: x, selected: on, onSelect }: { elder: Elder; selected: boolean; onSelect: (id: string | null) => void }) {
  const it = x.item!;
  const wait = it.status === "확인 필요";
  const done = it.status === "무사하심";
  const contact = !wait && !done;
  const heart = it.kind === "heart" && !done;
  // 연락 중은 상황을 바꾼 때부터 센다. 화면에서 방금 바꾼 일은 0분.
  const contactMin = contact && it.changed && !it.changed.ms && !it.changed.at.includes(" ") ? minutesBetween(it.changed.at, NOW) : 0;
  const long = contactMin > LONG_CONTACT_MIN;
  const toggle = () => onSelect(on ? null : x.id);
  return (
    <tr
      tabIndex={0}
      aria-selected={on}
      onClick={toggle}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggle();
        }
      }}
      className={`cursor-pointer transition-colors outline-none focus-visible:bg-sunken ${on ? "bg-sunken" : "hover:bg-canvas/60"} ${done && !on ? "text-ink-3" : ""}`}
    >
      <td className={`${TD} relative !pl-5`}>
        <span className={`absolute inset-y-0 left-0 w-[3px] ${on ? "bg-ink" : wait ? "bg-caution" : ""}`} aria-hidden />
        <span className="text-[15px] font-semibold">{x.name}</span> <span className="hidden text-[13px] text-ink-3 @min-[1000px]:inline">{x.age}세</span>
      </td>
      <td className={`${TD} w-full max-w-0 overflow-hidden`}>
        <span className="flex items-baseline gap-2">
          <span className={`shrink-0 text-[15px] ${done ? "" : "font-semibold"}`}>{KIND_LABEL[it.kind]}</span>
          {heart ? <span className="shrink-0 text-[14px] font-bold text-caution tabular-nums">{x.bpm ?? "—"} BPM</span> : null}
          <span className="hidden min-w-0 truncate text-[13px] text-ink-3 @min-[1000px]:inline">· {it.sub}</span>
        </span>
      </td>
      <td className={`${TD} tabular-nums`}>
        {done ? (
          <>
            {it.day ? <span className="text-ink-3">{it.day} </span> : null}
            {it.since}
          </>
        ) : (
          <>
            <span className="hidden text-[13px] text-ink-3 @min-[1000px]:inline">{it.since}부터 </span><span className="font-semibold">{lasting(it.since)}</span>
          </>
        )}
      </td>
      <td className={TD}>
        <span className="flex flex-col items-start gap-0.5 @min-[1000px]:flex-row @min-[1000px]:items-center @min-[1000px]:gap-2">
          <StatusChip status={it.status} kind={it.kind} />
          <span className={`text-[13px] tabular-nums ${long ? "" : "hidden @min-[1000px]:inline"} ${long ? "font-semibold text-caution" : "text-ink-3"}`}>
            {long ? `연락 ${lasting(it.changed!.at)}` : it.changed ? `${it.changed.at} ${it.changed.by}` : ""}
          </span>
        </span>
      </td>
      <td className={`${TD} hidden text-[13px] @min-[880px]:table-cell ${it.family === "아무도 확인 안 함" && !done ? "text-ink" : "text-ink-2"}`}>
        {it.family === "—" ? <span className="text-ink-3">가족 알림 없음</span> : it.family}
      </td>
      <td className={`${TD} hidden !pr-5 text-[13px] text-ink-2 @min-[880px]:table-cell`}>{x.manager}</td>
    </tr>
  );
}

/** 평가 대비(센터 전체). 늘 마지막 줄. 누르면 센터 기록 › 상태변화기록 「미작성자만 보기」로 간다. */
function EvalRow() {
  const wait = evalTodo.status === "확인 필요";
  return (
    <tr onClick={() => (location.hash = "#records")} className={`cursor-pointer transition-colors hover:bg-canvas/60 ${wait ? "" : "text-ink-3"}`}>
      <td className={`${TD} relative !pl-5`}>
        <span className={`absolute inset-y-0 left-0 w-[3px] ${wait ? "bg-caution" : ""}`} aria-hidden />
        <span className="text-[15px] font-semibold">센터 전체</span>
      </td>
      <td className={`${TD} w-full max-w-0 overflow-hidden`}>
        <span className="flex items-baseline gap-2">
          <a href="#records" onClick={(e) => e.stopPropagation()} className="flex min-w-0 items-center gap-0.5 text-[15px] font-semibold hover:underline">
            평가 대비 · 상태변화기록 미작성 {evalTodo.missing.length}명
            <ChevronRight size={15} className="text-ink-3" />
          </a>
          <span className="hidden min-w-0 truncate text-[13px] text-ink-3 @min-[1000px]:inline">{evalTodo.missing.join(", ")}</span>
        </span>
      </td>
      <td className={TD}>
        <span className="text-[13px] text-ink-3">{evalTodo.since}부터</span>
      </td>
      <td className={TD}>
        <StatusChip status={evalTodo.status} kind="eval" />
      </td>
      <td className={`${TD} hidden text-[13px] text-ink-3 @min-[880px]:table-cell`}>가족 알림 없음</td>
      <td className={`${TD} hidden !pr-5 text-[13px] text-ink-3 @min-[880px]:table-cell`}>—</td>
    </tr>
  );
}
