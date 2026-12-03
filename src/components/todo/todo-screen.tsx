"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { NoticeBanner } from "@/components/notice-banner";
import { TodoDetail } from "@/components/todo/todo-detail";
import { Scroller, Tag } from "@/components/ui";
import { KIND_LABEL, NOW, TODAY, evalTodo, lasting, minutesBetween, statusLabel, type Elder, type Status } from "@/lib/dummy";

/** 연락 중이 이만큼 넘으면 지난 시간을 주의로 보인다 (기능정의서 8절 43) */
const LONG_CONTACT_MIN = 15;

const GROUPS = [
  { key: "wait", title: "확인 필요", has: (s: Status) => s === "확인 필요" },
  { key: "contact", title: "연락 중", has: (s: Status) => s === "본인에게 연락 중" || s === "가족에게 연락 중" },
  { key: "done", title: "무사하심 · 종료", has: (s: Status) => s === "무사하심" },
] as const;
type GroupKey = (typeof GROUPS)[number]["key"] | "all";

type Props = {
  elders: Elder[];
  now: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onStatus: (id: string, status: Status) => void;
  onLog: (id: string, text: string) => void;
  onMap: (id: string) => void;
};

/** 확인할 일: 메뉴 | 일 목록 | 처리 정보. 지도와 같은 3단. */
export function TodoScreen({ elders, selectedId, onSelect, onStatus, onLog, onMap }: Props) {
  const [filter, setFilter] = useState<GroupKey>("all");
  const withItem = elders.filter((x) => x.item);
  // 같은 상황 안에서는 심박 주의가 먼저, 그다음 먼저 생긴 일
  const ordered = (list: Elder[]) =>
    [...list].sort((a, b) => Number(b.item!.kind === "heart") - Number(a.item!.kind === "heart") || (a.item!.day ? 1 : 0) - (b.item!.day ? 1 : 0) || a.item!.since.localeCompare(b.item!.since));
  const groups = GROUPS.map((g) => ({
    ...g,
    rows: ordered(withItem.filter((x) => g.has(x.item!.status))),
    // 평가 대비(센터 전체)는 늘 그 묶음의 마지막
    center: g.has(evalTodo.status),
  }));
  const count = (g: (typeof groups)[number]) => g.rows.length + (g.center ? 1 : 0);
  const total = groups.reduce((n, g) => n + count(g), 0);
  const shown = filter === "all" ? groups : groups.filter((g) => g.key === filter);
  const selected = elders.find((x) => x.id === selectedId && x.item) ?? null;

  return (
    <>
      <section className="flex w-[392px] shrink-0 flex-col overflow-hidden border-r border-ink/10 pt-4" aria-label="확인할 일 목록">
        <p className="flex items-baseline justify-between pt-1 pr-6 pb-3 pl-2 text-[13px] text-ink-3">
          <span>
            확인할 일 <span className="font-semibold text-ink-2 tabular-nums">{total}건</span>
          </span>
          <span className="tabular-nums">
            {TODAY} {NOW} 기준
          </span>
        </p>
        <div className="pr-4 pl-1">
          <Scroller label="상황">
            {[{ key: "all" as const, title: "전체", n: total }, ...groups.map((g) => ({ key: g.key, title: g.title, n: count(g) }))].map((f) => {
              const on = filter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setFilter(f.key)}
                  className={`flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-[13px] whitespace-nowrap transition-colors ${
                    on ? "bg-ink font-semibold text-on-plate" : "text-ink-2 hover:bg-surface"
                  }`}
                >
                  {f.title}
                  <span className={on ? "text-on-plate-2" : f.key === "wait" && f.n ? "font-semibold text-caution" : "text-ink-3"}>{f.n}</span>
                </button>
              );
            })}
          </Scroller>
        </div>

        <div className="flex-1 overflow-y-auto pr-1.5 pb-4 [scrollbar-gutter:stable]">
          {total === 0 ? (
            <p className="mt-4 rounded-2xl bg-surface/70 px-4 py-8 text-center text-[14px] text-ink-3">오늘 확인할 일이 없어요</p>
          ) : (
            shown.map((g) => (
              <div key={g.key} className="pt-3">
                <h2 className="flex items-baseline gap-1.5 px-2 pb-2 text-[16px] font-bold tracking-[-0.01em]">
                  {g.title}
                  <span className="text-ink-3">{count(g)}건</span>
                </h2>
                {count(g) ? (
                  <ul className="flex flex-col gap-2">
                    {g.rows.map((x) => (
                      <TodoRow key={x.id} elder={x} selected={x.id === selectedId} onSelect={onSelect} />
                    ))}
                    {g.center ? <EvalRow /> : null}
                  </ul>
                ) : (
                  <p className="rounded-2xl bg-surface/70 px-4 py-5 text-center text-[14px] text-ink-3">
                    {g.key === "wait" ? "지금 확인이 필요한 일은 없어요" : g.key === "contact" ? "연락 중인 일이 없어요" : "오늘 끝난 일이 없어요"}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <NoticeBanner />
        {selected ? (
          <TodoDetail key={selected.id} elder={selected} onStatus={onStatus} onLog={onLog} onMap={onMap} />
        ) : (
          <p className="grid flex-1 place-items-center text-[15px] text-ink-3">왼쪽 목록에서 일을 고르면 처리 정보가 보여요</p>
        )}
      </main>
    </>
  );
}

/**
 * 확인할 일 한 줄. 사람이 아니라 일이 제목이다(지도 어르신 줄과 헷갈리지 않게):
 *   무슨 일 (태그: 지금 상황 · 오래 연락 중)        BPM(심박 주의일 때)
 *   어르신 이름 나이 · 13:57부터 15분째
 * 확인 필요는 옅은 빨강 면, 고른 줄은 검은 면, 끝난 일은 흐리게.
 */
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
  const when = done ? `${it.day ? `${it.day} ` : ""}${it.since}` : `${it.since}부터 ${lasting(it.since)}`;
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(x.id)}
        aria-pressed={selected}
        className={`grid w-full grid-cols-[1fr_auto] items-center gap-x-3 rounded-xl px-3 py-2.5 text-left transition-[background-color,opacity] ${look}`}
      >
        <span className="flex min-w-0 items-baseline gap-1.5">
          <span className="truncate text-[15px] font-semibold">{KIND_LABEL[it.kind]}</span>
          <Tag tone={selected ? "picked" : wait ? "caution" : undefined} className="self-center">
            {statusLabel(it.status, it.kind)}
          </Tag>
          {contactMin > LONG_CONTACT_MIN ? (
            <Tag tone={selected ? "picked" : "caution"} className={`self-center ${selected ? "text-caution-on-dark" : "bg-caution-tint"}`}>
              연락 {lasting(it.changed!.at)}
            </Tag>
          ) : null}
        </span>
        {heart ? (
          <span className="row-span-2 flex items-baseline gap-1 tabular-nums">
            <span className={`text-[20px] font-bold ${selected ? "text-caution-on-dark" : "text-caution"}`}>{x.bpm ?? "—"}</span>
            <span className={`text-[12px] ${sub}`}>BPM</span>
          </span>
        ) : (
          <span className="row-span-2" />
        )}
        <span className={`truncate text-[13px] ${sub}`}>
          <span className={selected ? "text-on-plate" : "text-ink-2"}>
            {x.name} {x.age}세
          </span>{" "}
          · {when}
        </span>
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
        className={`grid grid-cols-[1fr_auto] items-center gap-x-3 rounded-xl px-3 py-2.5 transition-colors ${
          wait ? "bg-caution-tint hover:bg-caution-tint-hover" : "bg-surface opacity-60 hover:opacity-100"
        }`}
      >
        <span className="flex items-baseline gap-1.5">
          <span className="text-[15px] font-semibold">상태변화기록 미작성 {evalTodo.missing.length}명</span>
          <Tag tone={wait ? "caution" : undefined} className="self-center">
            {statusLabel(evalTodo.status, "eval")}
          </Tag>
        </span>
        <ChevronRight size={18} className="row-span-2 text-ink-3" aria-hidden />
        <span className="truncate text-[13px] text-ink-3">
          <span className="text-ink-2">센터 전체</span> · 평가 대비 · 이번 주
        </span>
      </a>
    </li>
  );
}
