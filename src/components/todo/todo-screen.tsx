"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { NoticeBanner } from "@/components/notice-banner";
import { TodoDetail } from "@/components/todo/todo-detail";
import { Tag } from "@/components/ui";
import { KIND_LABEL, NOW, STATUSES, TODAY, evalTodo, lasting, minutesBetween, statusLabel, type Elder, type Status } from "@/lib/dummy";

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

/** 표의 칸: 지금 상황 | 무슨 일 | 어르신 | 생긴 때 | 가족 확인 | 담당. 좁으면 가족 확인 · 담당은 처리 정보에서만 */
const COLS = "grid grid-cols-[112px_minmax(0,1fr)_96px_164px] @min-[860px]:grid-cols-[112px_minmax(0,1fr)_96px_164px_128px_64px] items-center gap-x-4";
const WIDE = "hidden @min-[860px]:block";

type Props = {
  elders: Elder[];
  now: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onStatus: (id: string, status: Status) => void;
  onLog: (id: string, text: string) => void;
  onMap: (id: string) => void;
};

/** 확인할 일: 메뉴 | 전체 표 | 처리 정보. 표는 처리 전 → 처리 중 → 처리 끝, 평가 대비는 늘 마지막. */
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

  return (
    <main className="-ml-4 flex min-w-0 flex-1 flex-col overflow-hidden">
      <NoticeBanner />
      <div className="flex min-h-0 flex-1">
        <section className="@container flex min-w-0 flex-1 flex-col overflow-hidden pt-4 pl-4" aria-label="확인할 일 표">
          <div className="flex items-center gap-3 pr-6 pb-3 pl-4">
            <h1 className="text-[20px] font-bold tracking-[-0.02em]">확인할 일</h1>
            <div role="radiogroup" aria-label="처리 단계" className="flex gap-1">
              {FILTERS.map((f) => {
                const on = filter.key === f.key;
                const n = count(f);
                return (
                  <button
                    key={f.key}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setFilter(f)}
                    className={`flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-[13px] whitespace-nowrap transition-colors ${
                      on ? "bg-ink font-semibold text-on-plate" : "text-ink-2 hover:bg-surface"
                    }`}
                  >
                    {f.label}
                    <span className={on ? "text-on-plate-2" : f.key === "wait" && n ? "font-semibold text-caution" : "text-ink-3"}>{n}</span>
                  </button>
                );
              })}
            </div>
            <span className="ml-auto text-[13px] text-ink-3 tabular-nums">
              {TODAY} {NOW} 기준
            </span>
          </div>

          <div className={`${COLS} pr-[30px] pb-2 pl-6 text-[12px] font-semibold text-ink-3`} aria-hidden>
            <span>지금 상황</span>
            <span>무슨 일</span>
            <span>어르신</span>
            <span>생긴 때</span>
            <span className={WIDE}>가족 확인</span>
            <span className={WIDE}>담당</span>
          </div>

          <div className="flex-1 overflow-y-auto pr-1.5 pb-4 pl-2 [scrollbar-gutter:stable]">
            {rows.length || showEval ? (
              <ul className="flex flex-col gap-2">
                {rows.map((x) => (
                  <TodoRow key={x.id} elder={x} selected={x.id === selectedId} onSelect={onSelect} />
                ))}
                {showEval ? <EvalRow /> : null}
              </ul>
            ) : (
              <p className="rounded-2xl bg-surface/70 px-4 py-8 text-center text-[14px] text-ink-3">
                {filter.key === "all" ? "오늘 확인할 일이 없어요" : filter.key === "wait" ? "처리 전인 일이 없어요" : filter.key === "contact" ? "처리 중인 일이 없어요" : "오늘 처리를 마친 일이 없어요"}
              </p>
            )}
          </div>
        </section>

        <aside className="flex w-[400px] shrink-0 flex-col overflow-hidden border-l border-ink/10" aria-label="처리 정보">
          {selected ? (
            <TodoDetail key={selected.id} elder={selected} onStatus={onStatus} onLog={onLog} onMap={onMap} />
          ) : (
            <p className="grid flex-1 place-items-center px-8 text-center text-[15px] text-ink-3">표에서 일을 고르면 처리 정보가 보여요</p>
          )}
        </aside>
      </div>
    </main>
  );
}

/** 표 한 줄. 처리 전은 옅은 빨강 면, 고른 줄은 검은 면, 처리 끝은 흐리게. */
function TodoRow({ elder: x, selected, onSelect }: { elder: Elder; selected: boolean; onSelect: (id: string) => void }) {
  const it = x.item!;
  const wait = it.status === "확인 필요";
  const done = it.status === "무사하심";
  const contact = !wait && !done;
  const heart = it.kind === "heart" && !done;
  // 연락 중은 상황을 바꾼 때부터 센다. 화면에서 방금 바꾼 일은 0분.
  const contactMin = contact && it.changed && !it.changed.ms && !it.changed.at.includes(" ") ? minutesBetween(it.changed.at, NOW) : 0;
  const look = selected
    ? "bg-plate text-on-plate"
    : wait
      ? "bg-caution-tint hover:bg-caution-tint-hover"
      : `bg-surface hover:bg-surface/70 ${done ? "opacity-60 hover:opacity-100" : ""}`;
  const sub = selected ? "text-on-plate-2" : "text-ink-3";
  const body = selected ? "text-on-plate" : "text-ink-2";
  const when = done ? `${it.day ? `${it.day} ` : ""}${it.since}` : `${it.since}부터 ${lasting(it.since)}`;
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(x.id)}
        aria-pressed={selected}
        className={`${COLS} min-h-14 w-full rounded-xl px-4 py-2.5 text-left text-[14px] transition-[background-color,opacity] ${look}`}
      >
        <span className="flex flex-col items-start gap-0.5">
          <Tag tone={selected ? "picked" : wait ? "caution" : undefined}>{statusLabel(it.status, it.kind)}</Tag>
          {contactMin > LONG_CONTACT_MIN ? (
            <span className={`pl-1.5 text-[12px] font-semibold ${selected ? "text-caution-on-dark" : "text-caution"}`}>연락 {lasting(it.changed!.at)}</span>
          ) : null}
        </span>
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="truncate text-[15px] font-semibold">{KIND_LABEL[it.kind]}</span>
          {heart ? (
            <span className="shrink-0 tabular-nums">
              <span className={`text-[15px] font-bold ${selected ? "text-caution-on-dark" : "text-caution"}`}>{x.bpm ?? "—"}</span>
              <span className={`text-[12px] ${sub}`}> BPM</span>
            </span>
          ) : null}
        </span>
        <span className="truncate">
          <span className="font-semibold">{x.name}</span> <span className={`text-[12px] ${sub}`}>{x.age}세</span>
        </span>
        <span className={`whitespace-nowrap tabular-nums ${body}`}>{when}</span>
        <span className={`${WIDE} truncate ${body}`}>{it.family}</span>
        <span className={`${WIDE} truncate ${body}`}>{x.manager}</span>
      </button>
    </li>
  );
}

/** 평가 대비(센터 전체). 누르면 센터 기록 › 상태변화기록 「미작성자만 보기」로 간다. */
function EvalRow() {
  const wait = evalTodo.status === "확인 필요";
  return (
    <li>
      <a
        href="#records"
        className={`${COLS} min-h-14 rounded-xl px-4 py-2.5 text-[14px] transition-colors ${
          wait ? "bg-caution-tint hover:bg-caution-tint-hover" : "bg-surface opacity-60 hover:opacity-100"
        }`}
      >
        <span>
          <Tag tone={wait ? "caution" : undefined}>{statusLabel(evalTodo.status, "eval")}</Tag>
        </span>
        <span className="flex min-w-0 items-center gap-1">
          <span className="truncate text-[15px] font-semibold">평가 대비 · 상태변화기록 미작성 {evalTodo.missing.length}명</span>
          <ChevronRight size={16} className="shrink-0 text-ink-3" aria-hidden />
        </span>
        <span className="font-semibold">센터 전체</span>
        <span className="text-ink-2">이번 주</span>
        <span className={`${WIDE} text-ink-3`}>—</span>
        <span className={`${WIDE} text-ink-3`}>—</span>
      </a>
    </li>
  );
}
