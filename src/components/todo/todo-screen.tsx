"use client";

import { useEffect, useState } from "react";
import { ChevronRight, ClipboardPen } from "lucide-react";
import { NoticeBanner } from "@/components/notice-banner";
import { TodoDetail } from "@/components/todo/todo-detail";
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

/** 표의 칸: 이름 두 글자 | 무슨 일 · 어르신 | 지금 상황 | 지난 시간 */
const COLS = "grid grid-cols-[40px_minmax(0,1fr)_144px_116px] items-center gap-x-4";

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

          {/* 표: 흰 판 하나에 줄이 끝에서 끝까지 이어지고 얇은 선으로만 나뉜다. 줄이 적으면 판도 짧다 */}
          <div className="mr-4 mb-4 flex min-h-0 flex-col overflow-hidden rounded-[18px] bg-surface">
            <div className={`${COLS} border-b border-line px-5 py-2.5 text-[12px] font-semibold text-ink-3`} aria-hidden>
              <span />
              <span>무슨 일 · 어르신</span>
              <span>지금 상황</span>
              <span className="text-right">지난 시간</span>
            </div>
            <div className="min-h-0 overflow-y-auto">
              {rows.length || showEval ? (
                <ul className="divide-y divide-line">
                  {rows.map((x) => (
                    <TodoRow key={x.id} elder={x} selected={x.id === selectedId} onSelect={onSelect} />
                  ))}
                  {showEval ? <EvalRow /> : null}
                </ul>
              ) : (
                <p className="px-5 py-8 text-center text-[14px] text-ink-3">
                  {filter.key === "all" ? "오늘 확인할 일이 없어요" : filter.key === "wait" ? "처리 전인 일이 없어요" : filter.key === "contact" ? "처리 중인 일이 없어요" : "오늘 처리를 마친 일이 없어요"}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* 처리 정보: 고르면 오른쪽에서 열리고, ✕ · Esc · 같은 줄 다시 누르기로 닫힌다. 닫히면 표가 넓어진다 */}
        <aside
          aria-label="처리 정보"
          aria-hidden={!open}
          inert={!open}
          className={`shrink-0 overflow-hidden transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${open ? "w-[400px]" : "w-0"}`}
        >
          <div
            className={`flex h-full w-[400px] flex-col border-l border-ink/10 transition-[translate,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
              open ? "translate-x-0 opacity-100" : "translate-x-10 opacity-0"
            }`}
          >
            {shown ? <TodoDetail key={shown.id} elder={shown} onStatus={onStatus} onLog={onLog} onMap={onMap} onClose={() => onSelect(null)} /> : null}
          </div>
        </aside>
      </div>
    </main>
  );
}

/**
 * 표 한 줄:  (이름 두 글자)  무슨 일  BPM            ● 지금 상황        지난 시간
 *                           어르신 · 어디 · 담당 · 가족 확인     바꾼 시각 사람     생긴 시각부터
 * 처리 전은 옅은 빨강 면, 고른 줄은 검은 면, 처리 끝은 흐리게. 고른 줄을 다시 누르면 닫힌다.
 */
function TodoRow({ elder: x, selected: on, onSelect }: { elder: Elder; selected: boolean; onSelect: (id: string | null) => void }) {
  const it = x.item!;
  const wait = it.status === "확인 필요";
  const done = it.status === "무사하심";
  const contact = !wait && !done;
  const heart = it.kind === "heart" && !done;
  // 연락 중은 상황을 바꾼 때부터 센다. 화면에서 방금 바꾼 일은 0분.
  const contactMin = contact && it.changed && !it.changed.ms && !it.changed.at.includes(" ") ? minutesBetween(it.changed.at, NOW) : 0;
  const long = contactMin > LONG_CONTACT_MIN ? `연락 ${lasting(it.changed!.at)}` : null;
  const time = `${it.day ? `${it.day} ` : ""}${it.since}`;
  const sub = on ? "text-on-plate-2" : "text-ink-3";
  const red = on ? "text-caution-on-dark" : "text-caution";
  const dot = wait ? "bg-caution" : contact ? (on ? "bg-on-plate" : "bg-ink") : "border-[1.5px] border-ink-3";
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(on ? null : x.id)}
        aria-pressed={on}
        className={`${COLS} w-full px-5 py-3 text-left transition-[background-color,opacity] ${
          on ? "bg-plate text-on-plate" : wait ? "bg-caution-tint hover:bg-caution-tint-hover" : "hover:bg-sunken"
        } ${done && !on ? "opacity-60 hover:opacity-100" : ""}`}
      >
        <span className={`grid size-10 place-items-center rounded-full text-[13px] font-semibold ${on ? "bg-plate-2" : wait ? "bg-surface" : "bg-sunken text-ink-2"}`} aria-hidden>
          {x.name.slice(1)}
        </span>
        <span className="min-w-0">
          <span className="flex items-baseline gap-2">
            <span className="truncate text-[16px] font-bold tracking-[-0.01em]">{KIND_LABEL[it.kind]}</span>
            {heart ? <span className={`shrink-0 text-[15px] font-bold tabular-nums ${red}`}>{x.bpm ?? "—"} BPM</span> : null}
          </span>
          <span className={`block truncate text-[13px] ${sub}`}>
            <span className={on ? "text-on-plate" : "text-ink-2"}>
              {x.name} {x.age}세
            </span>{" "}
            · {it.sub} · 담당 {x.manager}
            {it.family === "—" ? "" : ` · ${it.family}`}
          </span>
        </span>
        <span>
          <span className="flex items-center gap-1.5 text-[14px] font-semibold">
            <span className={`size-2 shrink-0 rounded-full ${dot}`} />
            <span className={wait ? red : ""}>{statusLabel(it.status, it.kind)}</span>
          </span>
          <span className={`block pl-3.5 text-[12px] ${long ? `font-semibold ${red}` : sub}`}>{long ?? (it.changed ? `${it.changed.at} ${it.changed.by}` : "아직 아무도")}</span>
        </span>
        <span className="text-right tabular-nums">
          <span className="block text-[20px] leading-tight font-bold tracking-[-0.02em]">{done ? time : lasting(it.since)}</span>
          <span className={`block text-[12px] ${sub}`}>{done ? "생긴 때" : `${time}부터`}</span>
        </span>
      </button>
    </li>
  );
}

/** 평가 대비(센터 전체). 늘 마지막 줄. 누르면 센터 기록 › 상태변화기록 「미작성자만 보기」로 간다. */
function EvalRow() {
  const wait = evalTodo.status === "확인 필요";
  return (
    <li>
      <a href="#records" className={`${COLS} px-5 py-3 transition-colors ${wait ? "bg-caution-tint hover:bg-caution-tint-hover" : "opacity-60 hover:bg-sunken hover:opacity-100"}`}>
        <span className={`grid size-10 place-items-center rounded-full text-ink-2 ${wait ? "bg-surface" : "bg-sunken"}`} aria-hidden>
          <ClipboardPen size={18} />
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-1 text-[16px] font-bold tracking-[-0.01em]">
            상태변화기록 미작성 {evalTodo.missing.length}명 <ChevronRight size={16} className="shrink-0 text-ink-3" />
          </span>
          <span className="block truncate text-[13px] text-ink-3">
            <span className="text-ink-2">센터 전체</span> · 평가 대비 · {evalTodo.missing.join(", ")}
          </span>
        </span>
        <span className="flex items-center gap-1.5 text-[14px] font-semibold">
          <span className={`size-2 rounded-full ${wait ? "bg-caution" : "border-[1.5px] border-ink-3"}`} />
          <span className={wait ? "text-caution" : ""}>{statusLabel(evalTodo.status, "eval")}</span>
        </span>
        <span className="text-right text-[20px] font-bold tracking-[-0.02em]">이번 주</span>
      </a>
    </li>
  );
}
