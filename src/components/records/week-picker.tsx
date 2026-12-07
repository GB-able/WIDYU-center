"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { OLDEST, weekSpan, weekStart } from "@/lib/records";

const DAY = 86_400_000;
const THIS_MONDAY = weekStart(0);

/**
 * 주 고르기: ‹ [달력 이번 주 11/16 ~ 11/20 ⌄] ›. 가운데를 누르면 달력이 열린다.
 * 달력은 한 줄이 한 주(월~일). 줄을 누르면 그 주로 간다. 줄 끝에 그 주 상태(모두 씀 · 안 씀 N · 미작성 N).
 * 앞으로 올 주와 1년보다 앞 주는 고를 수 없다.
 */
export function WeekPicker({ week, onWeek, missingOf }: { week: number; onWeek: (w: number) => void; missingOf: (w: number) => number }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", off);
    document.addEventListener("keydown", off);
    return () => {
      document.removeEventListener("pointerdown", off);
      document.removeEventListener("keydown", off);
    };
  }, [open]);

  const arrow = "grid size-8 place-items-center rounded-[6px] text-ink-2 hover:bg-sunken hover:text-ink disabled:pointer-events-none disabled:text-line-strong";
  return (
    <div ref={box} className="relative flex h-10 items-center rounded-control bg-surface px-1">
      <button type="button" onClick={() => onWeek(week + 1)} disabled={week >= OLDEST} aria-label="앞 주" className={arrow}>
        <ChevronLeft size={18} />
      </button>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="flex h-8 min-w-[196px] items-center gap-2 rounded-[6px] bg-sunken px-2.5 text-[14px] tabular-nums hover:bg-line"
      >
        <CalendarDays size={16} className="text-ink-2" />
        {week === 0 ? <b className="font-semibold">이번 주</b> : null}
        <span className={week === 0 ? "text-ink-3" : "font-semibold"}>{weekSpan(week)}</span>
        <ChevronDown size={14} className="text-ink-3" />
      </button>
      <button type="button" onClick={() => onWeek(week - 1)} disabled={week === 0} aria-label="다음 주" className={arrow}>
        <ChevronRight size={18} />
      </button>
      {open ? (
        <Calendar
          week={week}
          missingOf={missingOf}
          onPick={(w) => {
            onWeek(w);
            setOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}

function Calendar({ week, missingOf, onPick }: { week: number; missingOf: (w: number) => number; onPick: (w: number) => void }) {
  const sel = weekStart(week);
  const [month, setMonth] = useState({ y: sel.getFullYear(), m: sel.getMonth() });
  const first = new Date(month.y, month.m, 1);
  const last = new Date(month.y, month.m + 1, 0);
  // 그 달 1일이 든 주의 월요일부터, 말일이 든 주까지
  const rows: Date[] = [];
  for (let d = new Date(first.getTime() - ((first.getDay() + 6) % 7) * DAY); d <= last; d = new Date(d.getTime() + 7 * DAY)) rows.push(d);
  const go = (n: number) => setMonth(({ y, m }) => ({ y: y + Math.floor((m + n) / 12), m: (m + n + 12) % 12 }));
  const oldest = weekStart(OLDEST);
  const nav = "grid size-8 place-items-center rounded-[6px] text-ink-2 hover:bg-sunken hover:text-ink disabled:pointer-events-none disabled:text-line-strong";

  return (
    <div role="dialog" aria-label="주 고르기" className="absolute top-12 left-0 z-30 w-[360px] rounded-xl bg-surface p-3.5 shadow-float">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" onClick={() => go(-1)} disabled={first <= oldest} aria-label="앞 달" className={nav}>
          <ChevronLeft size={16} />
        </button>
        <b className="text-[15px] font-semibold tabular-nums">
          {month.y}년 {month.m + 1}월
        </b>
        <button type="button" onClick={() => go(1)} disabled={last >= THIS_MONDAY} aria-label="다음 달" className={nav}>
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="grid grid-cols-[repeat(7,30px)_1fr] px-1.5 text-center text-[12px] text-ink-3">
        {"월화수목금토일".split("").map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="mt-1 flex flex-col gap-0.5">
        {rows.map((mon) => {
          const w = Math.round((THIS_MONDAY.getTime() - mon.getTime()) / (7 * DAY));
          const off = w < 0 || w > OLDEST;
          const on = w === week;
          const miss = off ? 0 : missingOf(w);
          return (
            <button
              key={mon.getTime()}
              type="button"
              disabled={off}
              onClick={() => onPick(w)}
              aria-current={on ? "date" : undefined}
              aria-label={off ? undefined : `${weekSpan(w)}${miss ? `, 안 쓴 분 ${miss}명` : ", 모두 씀"}`}
              className={`grid h-9 grid-cols-[repeat(7,30px)_1fr] items-center rounded-control px-1.5 text-center text-[14px] tabular-nums transition-colors ${
                on ? "bg-plate text-on-plate" : off ? "text-line-strong" : "hover:bg-sunken"
              }`}
            >
              {Array.from({ length: 7 }, (_, i) => {
                const d = new Date(mon.getTime() + i * DAY);
                const faint = d.getMonth() !== month.m || i > 4; // 다른 달 · 주말은 옅게
                return (
                  <span key={i} className={faint && !off ? (on ? "text-on-plate-2" : "text-ink-3/70") : ""}>
                    {d.getDate()}
                  </span>
                );
              })}
              <span className={`text-right text-[12px] font-semibold ${miss ? (on ? "text-caution-on-dark" : "text-caution") : on ? "text-on-plate-2" : "text-ink-3"}`}>
                {off ? "" : miss ? `${w === 0 ? "미작성" : "안 씀"} ${miss}` : "모두 씀"}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-2.5 flex items-center gap-2.5 border-t border-line pt-2.5">
        <button type="button" onClick={() => onPick(0)} className="h-8 rounded-control bg-sunken px-2.5 text-[13px] text-ink-2 hover:text-ink">
          이번 주
        </button>
        <span className="text-[13px] text-ink-3">주를 누르면 그 주 기록으로 바뀌어요</span>
      </div>
    </div>
  );
}
