"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Clock, Plus, Repeat, UserRound } from "lucide-react";
import { SidePage } from "@/components/item-history";
import { Tag } from "@/components/ui";
import { elders } from "@/lib/dummy";
import { DOW, NOW_HM, SEED_PROGRAMS, TODAY_ISO, addDays, dowOf, happens, isPast, md, monday, type Program } from "@/lib/programs";

/** 담당으로 고를 수 있는 활성 계정 */
const STAFF = ["이서윤", ...new Set(elders.map((x) => x.manager))];
const H0 = 9;
const H1 = 17;
const top = (t: string) => `${((Number(t.slice(0, 2)) + Number(t.slice(3, 5)) / 60 - H0) / (H1 - H0)) * 100}%`;
const weekName = (w: number) => (w === 0 ? "이번 주" : w === -1 ? "지난주" : w === 1 ? "다음 주" : w < 0 ? `${-w}주 전` : `${w}주 뒤`);
const dayLabel = (day: string) => `${md(day)} (${DOW[dowOf(day)]})`;

type Open = { kind: "view"; id: string; day: string } | { kind: "edit"; id: string; day: string } | { kind: "add" };

/**
 * 프로그램 (structure.md 5-2, 12/7 시안 B 「시간 축 주간 달력」 + 타일 1안 · 2안):
 * 월~금 열 × 09~17시 세로 축, 프로그램은 시각 자리에 한 시간 타일. 지난 건 회색, 남은 건 옅은 주황.
 * 오늘 열은 검은 테두리 + 날짜 동그라미, 지금 시각은 주황 선. 참여 체크는 하지 않는다(12/7).
 */
export function ProgramWeek() {
  const [week, setWeek] = useState(0);
  // ponytail: 화면 안에서만 바뀐다. Supabase 연결 때 프로그램 테이블에 저장한다.
  const [list, setList] = useState(SEED_PROGRAMS);
  const [open, setOpen] = useState<Open | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const mon = monday(week);
  const days = [0, 1, 2, 3, 4].map((i) => addDays(mon, i));
  const arrow = "grid size-8 place-items-center rounded-control text-ink-2 hover:bg-sunken hover:text-ink";
  const done = (next: Program[], msg: string) => (setList(next), setOpen(null), setToast(msg));
  const cur = open && open.kind !== "add" ? list.find((p) => p.id === open.id) : undefined;

  return (
    <>
      <div className="flex shrink-0 items-center gap-2 pr-4 pb-3">
        <div className="flex h-10 items-center rounded-control bg-surface px-1">
          <button type="button" onClick={() => setWeek((w) => w - 1)} aria-label="앞 주" className={arrow}>
            <ChevronLeft size={18} />
          </button>
          <b className="min-w-[164px] text-center text-[14px] font-semibold tabular-nums">
            {weekName(week)} · {md(days[0])}~{md(days[4])}
          </b>
          <button type="button" onClick={() => setWeek((w) => w + 1)} aria-label="다음 주" className={arrow}>
            <ChevronRight size={18} />
          </button>
        </div>
        {week ? (
          <button type="button" onClick={() => setWeek(0)} className="h-10 rounded-control bg-surface px-3 text-[14px] font-medium text-ink-2 hover:text-ink">
            이번 주
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => setOpen({ kind: "add" })}
          className="ml-auto flex h-10 items-center gap-1.5 rounded-control bg-brand-strong px-3.5 text-[14px] font-bold text-white hover:bg-brand-strong-hover"
        >
          <Plus size={16} strokeWidth={2.5} />
          프로그램 추가
        </button>
      </div>

      <div className="flex min-h-[460px] flex-1 flex-col pr-4 pb-4">
        <div className="grid shrink-0 grid-cols-[40px_repeat(5,minmax(0,1fr))] gap-2 pb-2">
          <span />
          {days.map((day) => (
            <p key={day} className={`flex h-7 items-center gap-1.5 text-[13px] tabular-nums ${day === TODAY_ISO ? "font-bold text-ink" : "text-ink-3"}`}>
              {day === TODAY_ISO ? (
                <>
                  <b className="grid size-6 place-items-center rounded-full bg-plate text-[12px] text-on-plate">{Number(day.slice(8))}</b>
                  {DOW[dowOf(day)]} · 오늘
                </>
              ) : (
                `${DOW[dowOf(day)]} ${md(day)}`
              )}
            </p>
          ))}
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-[40px_repeat(5,minmax(0,1fr))] gap-2">
          <div className="relative">
            {Array.from({ length: H1 - H0 }, (_, i) => (
              <span key={i} className="absolute -translate-y-1/2 text-[12px] text-ink-3 tabular-nums" style={{ top: top(`${H0 + i}:00`) }}>
                {H0 + i}시
              </span>
            ))}
          </div>
          {days.map((day) => {
            const today = day === TODAY_ISO;
            return (
              <div key={day} className={`relative rounded-box bg-surface ${today ? "shadow-[inset_0_0_0_1.5px_var(--color-ink)]" : ""}`}>
                {Array.from({ length: H1 - H0 - 1 }, (_, i) => (
                  <i key={i} className="absolute inset-x-0 h-px bg-line/70" style={{ top: top(`${H0 + i + 1}:00`) }} />
                ))}
                {list
                  .filter((p) => happens(p, day))
                  .sort((a, b) => a.time.localeCompare(b.time))
                  .map((p) => {
                    const past = isPast(day, p.time);
                    const picked = open && open.kind !== "add" && open.id === p.id && open.day === day;
                    const tone = picked ? "bg-plate text-on-plate" : past ? "bg-sunken text-ink-3 hover:bg-line" : "bg-brand-tint text-brand-ink hover:bg-brand-tint-hover";
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setOpen({ kind: "view", id: p.id, day })}
                        className={`absolute inset-x-1 flex flex-col items-start overflow-hidden rounded-control px-2.5 py-1.5 text-left transition-colors ${tone}`}
                        style={{ top: `calc(${top(p.time)} + 2px)`, height: `calc(${100 / (H1 - H0)}% - 4px)` }}
                      >
                        <b className={`truncate text-[14px] font-semibold ${picked ? "" : past ? "text-ink-2" : ""}`}>{p.name}</b>
                        <span className="truncate text-[12px] tabular-nums opacity-80">
                          {p.time} · {p.by}
                          {p.date ? " · 이 날만" : ""}
                        </span>
                      </button>
                    );
                  })}
                {today ? (
                  <span aria-hidden className="pointer-events-none absolute inset-x-0 z-10 flex items-center" style={{ top: top(NOW_HM) }}>
                    <i className="-ml-1 size-2.5 rounded-full bg-brand-strong" />
                    <i className="h-0.5 flex-1 bg-brand-strong" />
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {open?.kind === "view" && cur ? (
        <ViewPage key={`${cur.id}${open.day}`} p={cur} day={open.day} onClose={() => setOpen(null)} onEdit={() => setOpen({ ...open, kind: "edit" })} list={list} done={done} />
      ) : open?.kind === "edit" && cur ? (
        <FormPage key={`e${cur.id}${open.day}`} p={cur} day={open.day} list={list} onClose={() => setOpen({ ...open, kind: "view" })} done={done} />
      ) : open?.kind === "add" ? (
        <FormPage key="add" day={days.find((d) => d >= TODAY_ISO) ?? days[0]} list={list} onClose={() => setOpen(null)} done={done} />
      ) : null}

      <p role="status" className={`pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-plate px-4 py-2 text-[14px] text-on-plate transition-opacity duration-200 ${toast ? "opacity-100" : "opacity-0"}`}>
        {toast}
      </p>
    </>
  );
}

const SAVE = "h-12 w-full rounded-control bg-brand-strong px-4 text-[15px] font-bold text-white transition-colors hover:bg-brand-strong-hover disabled:bg-line disabled:font-medium disabled:text-ink-3";
const SUB = "h-12 flex-1 rounded-control bg-surface px-4 text-[15px] font-medium text-ink-2 transition-colors hover:text-ink";
const RADIO = (on: boolean) => `h-10 rounded-control px-3.5 text-[14px] transition-colors ${on ? "bg-plate font-semibold text-on-plate" : "bg-surface text-ink-2 hover:text-ink"}`;

function Info({ icon, term, children }: { icon: React.ReactNode; term: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[20px_64px_1fr] items-start gap-2 text-[14px]">
      <span className="mt-0.5 text-ink-3">{icon}</span>
      <dt className="text-ink-3">{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** 프로그램 보기: 이름 · 날짜 · 시각 · 담당 · 반복. 아래 바꾸기 · 지우기. 매주 프로그램 지우기는 「그날만 쉬기 / 그날부터 이후 전부」 */
function ViewPage({ p, day, list, onClose, onEdit, done }: { p: Program; day: string; list: Program[]; onClose: () => void; onEdit: () => void; done: (l: Program[], msg: string) => void }) {
  const [asking, setAsking] = useState(false);
  const others = list.filter((q) => q.id !== p.id);
  const removeAll = () => done(p.weekly && day > p.weekly.from ? list.map((q) => (q.id === p.id ? { ...q, weekly: { ...q.weekly!, until: addDays(day, -1) } } : q)) : others, `${p.name}을 ${md(day)}부터 지웠어요`);
  const skip = () => done(list.map((q) => (q.id === p.id ? { ...q, weekly: { ...q.weekly!, skip: [...q.weekly!.skip, day] } } : q)), `${md(day)} ${p.name}은 쉬어요`);
  return (
    <SidePage title={p.name} sub={dayLabel(day)} onClose={onClose} top="top-0">
      <dl className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-5 py-4">
        <Info icon={<Clock size={16} />} term="시각">
          <span className="tabular-nums">
            {Number(p.time.slice(0, 2)) < 12 ? "오전" : "오후"} {p.time}
          </span>
        </Info>
        <Info icon={<UserRound size={16} />} term="담당">
          {p.by}
        </Info>
        <Info icon={<Repeat size={16} />} term="반복">
          {p.weekly ? (
            <>
              <Tag>매주 {DOW[p.weekly.dow]}</Tag>
              <span className="block text-[13px] text-ink-3 tabular-nums">
                {md(p.weekly.from)}부터{p.weekly.until ? ` ${md(p.weekly.until)}까지` : ""}
                {p.weekly.skip.length ? ` · 쉬는 날 ${p.weekly.skip.map(md).join(", ")}` : ""}
              </span>
            </>
          ) : (
            <Tag>이 날만</Tag>
          )}
        </Info>
      </dl>
      <footer className="flex flex-col gap-2 px-5 py-4">
        {asking && p.weekly ? (
          <>
            <p className="text-[14px] font-semibold">어떻게 지울까요?</p>
            <div className="flex gap-2">
              <button type="button" onClick={skip} className={SUB}>
                {md(day)}만 쉬기
              </button>
              <button type="button" onClick={removeAll} className={SUB}>
                {md(day)}부터 이후 전부
              </button>
            </div>
          </>
        ) : asking ? (
          <button type="button" onClick={() => done(others, `${p.name}을 지웠어요`)} className={SUB}>
            {md(day)} {p.name} 지우기
          </button>
        ) : (
          <div className="flex gap-2">
            <button type="button" onClick={() => setAsking(true)} className={SUB}>
              지우기
            </button>
            <button type="button" onClick={onEdit} className={`${SAVE} flex-[2]`}>
              프로그램 바꾸기
            </button>
          </div>
        )}
      </footer>
    </SidePage>
  );
}

/** 프로그램 추가 · 바꾸기. 바꾸기에서 매주 프로그램이면 「이 날만 / 그날부터 이후 전부」 */
function FormPage({ p, day, list, onClose, done }: { p?: Program; day: string; list: Program[]; onClose: () => void; done: (l: Program[], msg: string) => void }) {
  const [name, setName] = useState(p?.name ?? "");
  const [weekly, setWeekly] = useState(p ? !!p.weekly : true);
  const [dow, setDow] = useState(p?.weekly?.dow ?? dowOf(day));
  const [from, setFrom] = useState(p?.weekly?.from ?? day);
  const [until, setUntil] = useState(p?.weekly?.until ?? "");
  const [date, setDate] = useState(p?.date ?? day);
  const [time, setTime] = useState(p?.time ?? "10:00");
  const [by, setBy] = useState(p?.by ?? STAFF[1]);
  const [scope, setScope] = useState<"one" | "after">("one");
  const bad = !name.trim() ? "이름을 넣어 주세요" : !time ? "시각을 넣어 주세요" : weekly && !p && !from ? "시작일을 넣어 주세요" : weekly && !p && until && until < from ? "끝나는 날이 시작일보다 앞이에요" : !weekly && !date ? "날짜를 넣어 주세요" : null;

  const save = () => {
    if (bad) return;
    const id = `p${Date.now()}`;
    const base = { name: name.trim(), time, by };
    if (!p) {
      const add: Program = weekly ? { id, ...base, weekly: { dow, from, until: until || undefined, skip: [] } } : { id, ...base, date };
      return done([...list, add], `${base.name}을 넣었어요`);
    }
    if (!p.weekly) return done(list.map((q) => (q.id === p.id ? { ...q, ...base } : q)), `${base.name}을 바꿨어요`);
    if (scope === "one")
      return done([...list.map((q) => (q.id === p.id ? { ...q, weekly: { ...q.weekly!, skip: [...q.weekly!.skip, day] } } : q)), { id, ...base, date: day }], `${md(day)} ${base.name}만 바꿨어요`);
    if (day <= p.weekly.from) return done(list.map((q) => (q.id === p.id ? { ...q, ...base } : q)), `${base.name}을 바꿨어요`);
    return done(
      [...list.map((q) => (q.id === p.id ? { ...q, weekly: { ...q.weekly!, until: addDays(day, -1) } } : q)), { id, ...base, weekly: { ...p.weekly, from: day, skip: [] } }],
      `${md(day)}부터 ${base.name}을 바꿨어요`,
    );
  };

  const field = "h-10 rounded-control bg-surface px-3 text-[14px] tabular-nums outline-none focus:outline-2 focus:outline-ink";
  const label = "w-16 shrink-0 text-[14px] font-semibold text-ink-2";
  return (
    <SidePage title={p ? `${p.name} 바꾸기` : "프로그램 추가"} sub={p ? dayLabel(day) : undefined} onClose={onClose} top="top-0">
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
        <label className="flex items-center gap-2">
          <span className={label}>이름</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="예) 노래교실" className={`${field} min-w-0 flex-1`} />
        </label>
        {p ? null : (
          <div role="radiogroup" aria-label="반복" className="flex items-center gap-1.5">
            <span className={`${label} mr-0.5`}>반복</span>
            <button type="button" role="radio" aria-checked={weekly} onClick={() => setWeekly(true)} className={RADIO(weekly)}>
              매주
            </button>
            <button type="button" role="radio" aria-checked={!weekly} onClick={() => setWeekly(false)} className={RADIO(!weekly)}>
              이 날만
            </button>
          </div>
        )}
        {p ? null : weekly ? (
          <>
            <div role="radiogroup" aria-label="요일" className="flex items-center gap-1.5">
              <span className={`${label} mr-0.5`}>요일</span>
              {[1, 2, 3, 4, 5].map((d) => (
                <button key={d} type="button" role="radio" aria-checked={dow === d} onClick={() => setDow(d)} className={`${RADIO(dow === d)} w-10 px-0`}>
                  {DOW[d]}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2">
              <span className={label}>시작일</span>
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={field} />
            </label>
            <label className="flex items-center gap-2">
              <span className={label}>끝나는 날</span>
              <input type="date" value={until} onChange={(e) => setUntil(e.target.value)} className={field} />
              {until ? null : <span className="text-[13px] text-ink-3">계속</span>}
            </label>
          </>
        ) : (
          <label className="flex items-center gap-2">
            <span className={label}>날짜</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={field} />
          </label>
        )}
        <label className="flex items-center gap-2">
          <span className={label}>시각</span>
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={field} />
        </label>
        <label className="flex items-center gap-2">
          <span className={label}>담당</span>
          <select value={by} onChange={(e) => setBy(e.target.value)} className={field}>
            {STAFF.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        {p?.weekly ? (
          <div role="radiogroup" aria-label="바꿀 범위" className="flex items-center gap-1.5">
            <span className={`${label} mr-0.5`}>바꿀 범위</span>
            <button type="button" role="radio" aria-checked={scope === "one"} onClick={() => setScope("one")} className={RADIO(scope === "one")}>
              {md(day)}만
            </button>
            <button type="button" role="radio" aria-checked={scope === "after"} onClick={() => setScope("after")} className={RADIO(scope === "after")}>
              {md(day)}부터 이후 전부
            </button>
          </div>
        ) : null}
      </div>
      <footer className="px-5 py-4">
        <button type="button" disabled={!!bad} onClick={save} className={SAVE}>
          {bad ?? "저장"}
        </button>
      </footer>
    </SidePage>
  );
}
