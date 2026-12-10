"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Clock, FileDown } from "lucide-react";
import { SidePage, Timeline } from "@/components/item-history";
import { Tag } from "@/components/ui";
import { ManagerSelect, NameSearch } from "@/components/records/toolbar";
import { ME, NOW, elders, type Elder } from "@/lib/dummy";
import {
  ABSENT_WHY,
  THIS_MONTH,
  TODAY_DAY,
  band,
  bandShort,
  dayKey,
  daysIn,
  dow,
  dur,
  hm,
  lastFix,
  seedMonths,
  toMin,
  visitDays,
  visitDaysLabel,
  usedMin,
  type Att,
  type DayRec,
  type Month,
} from "@/lib/attendance";

const MY_NAME = ME.split(" ")[0];
const STAMP = `11/${TODAY_DAY} ${NOW}`;
const OLDEST: Month = { y: 2026, m: 9 };
const DOW = "일월화수목금토";
const same = (a: Month, b: Month) => a.y === b.y && a.m === b.m;

type Cell =
  | { kind: "weekend" }
  | { kind: "off" }
  | { kind: "past"; rec?: DayRec }
  | { kind: "today"; text: string; title: string }
  | { kind: "future"; plan?: DayRec };

/** 오늘 칸은 오늘 출결에서: 입실 → 중, 송영 중 → 송, 결석 → 결, 퇴실 → 구간, 예정 → · */
function todayCell(a: Att): Cell {
  if (a.st === "입실") return { kind: "today", text: "중", title: `이용 중 · ${hm(a.inn!)}부터` };
  if (a.st === "송영 중") return { kind: "today", text: "송", title: "송영 중" };
  if (a.st === "결석") return { kind: "today", text: "결", title: `결석 · ${a.why}` };
  if (a.st === "퇴실") return { kind: "today", text: bandShort(usedMin(a)), title: `${band(usedMin(a))} · ${dur(usedMin(a))} · ${hm(a.inn!)}~${hm(a.out!)}` };
  return { kind: "today", text: "·", title: "이용 예정" };
}

/**
 * 월간 출결 (structure.md 5-3, 12/7 시안 A 「글자 칸」): 어르신 × 날짜 표, 칸마다 구간 약어.
 * 지난 평일 칸 → 출결 고치기, 오늘 칸 → 오늘 출결 탭, 앞날 이용 요일 칸 → 결석 예정. 주말은 반응 없음.
 */
export function MonthAttendance({ att, onToday }: { att: Record<string, Att>; onToday: () => void }) {
  const [month, setMonth] = useState(THIS_MONTH);
  const [query, setQuery] = useState("");
  const [manager, setManager] = useState("");
  // ponytail: 고친 기록 · 결석 예정은 화면 안에서만. Supabase 연결 때 출결 테이블에 저장한다.
  const [recs, setRecs] = useState(seedMonthsOnce);
  const [open, setOpen] = useState<{ id: string; d: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const isNow = same(month, THIS_MONTH);
  const days = Array.from({ length: daysIn(month) }, (_, i) => i + 1);
  const q = query.trim();
  const list = elders.map((x, i) => ({ x, i })).filter(({ x }) => (!manager || x.manager === manager) && (!q || x.name.includes(q)));
  const go = (n: number) => setMonth(({ y, m }) => ({ y: y + Math.floor((m + n) / 12), m: (m + n + 12) % 12 }));
  const arrow = "grid size-8 place-items-center rounded-control text-ink-2 hover:bg-sunken hover:text-ink disabled:pointer-events-none disabled:text-line-strong";

  const cellOf = (x: Elder, i: number, d: number): Cell => {
    const w = dow(month, d);
    if (w === 0 || w === 6) return { kind: "weekend" };
    if (!visitDays(i).includes(w)) return { kind: "off" };
    const rec = recs[x.id][dayKey(month, d)];
    if (!isNow || d < TODAY_DAY) return { kind: "past", rec };
    if (d === TODAY_DAY) return todayCell(att[x.id]);
    return { kind: "future", plan: rec };
  };
  const set = (id: string, d: number, rec: DayRec | undefined, msg: string) => {
    setRecs((all) => {
      const mine = { ...all[id] };
      if (rec) mine[dayKey(month, d)] = rec;
      else delete mine[dayKey(month, d)];
      return { ...all, [id]: mine };
    });
    setOpen(null);
    setToast(msg);
  };

  const opened = open ? { x: elders.find((e) => e.id === open.id)!, d: open.d } : null;

  return (
    <>
      <div className="flex shrink-0 items-center gap-2 pr-4 pb-3">
        <div className="flex h-10 items-center rounded-control bg-surface px-1">
          <button type="button" onClick={() => go(-1)} disabled={same(month, OLDEST)} aria-label="앞 달" className={arrow}>
            <ChevronLeft size={18} />
          </button>
          <b className="min-w-[112px] text-center text-[14px] font-semibold tabular-nums">
            {month.y}년 {month.m + 1}월
          </b>
          <button type="button" onClick={() => go(1)} disabled={isNow} aria-label="다음 달" className={arrow}>
            <ChevronRight size={18} />
          </button>
        </div>
        <NameSearch value={query} onChange={setQuery} />
        <ManagerSelect value={manager} onChange={setManager} />
        <button
          type="button"
          onClick={() => setToast("엑셀로 내보냈어요 (시연 · 파일은 만들지 않아요)")}
          className="ml-auto flex h-10 items-center gap-1.5 rounded-control bg-surface px-3 text-[14px] font-medium text-ink-2 hover:text-ink"
        >
          <FileDown size={16} />
          엑셀로 내보내기
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-auto pr-4 pb-2 [scrollbar-gutter:stable]">
        <div className="w-max min-w-full rounded-box bg-surface">
          <table className="w-full border-collapse text-[12px] tabular-nums">
            <thead className="sticky top-0 z-10 bg-surface">
              <tr className="[&>th]:border-b [&>th]:border-line">
                <th className="sticky left-0 z-10 w-[132px] bg-surface" />
                {days.map((d) => {
                  const w = dow(month, d);
                  const today = isNow && d === TODAY_DAY;
                  return (
                    <th key={d} className={`h-11 min-w-[34px] text-[11px] leading-tight font-medium ${w === 0 || w === 6 ? "bg-canvas/60 text-ink-3/60" : "text-ink-3"}`}>
                      {today ? <b className="mx-auto grid size-[22px] place-items-center rounded-full bg-plate text-[12px] text-on-plate">{d}</b> : d}
                      <span className={`block ${today ? "font-bold text-ink" : ""}`}>{DOW[w]}</span>
                    </th>
                  );
                })}
                <th className="px-4 text-right text-[12px] font-medium whitespace-nowrap text-ink-3">이용일 · 시간</th>
              </tr>
            </thead>
            <tbody>
              {list.map(({ x, i }) => {
                const cells = days.map((d) => cellOf(x, i, d));
                const past = Object.entries(recs[x.id]).filter(([k]) => k.startsWith(`${month.y}-${month.m + 1}-`) && (!isNow || Number(k.split("-")[2]) < TODAY_DAY));
                const came = past.filter(([, r]) => r.inn != null);
                const absentDays = past.filter(([, r]) => r.why).length;
                const minutes = came.reduce((n, [, r]) => n + (r.out! - r.inn!), 0) + (isNow ? usedMin(att[x.id]) : 0);
                const todayIn = isNow && (att[x.id].st === "입실" || att[x.id].st === "퇴실");
                const absent = absentDays + (isNow && att[x.id].st === "결석" ? 1 : 0);
                return (
                  <tr key={x.id} className="[&>td]:border-b [&>td]:border-line/70 [&:last-child>td]:border-b-0">
                    <td className="sticky left-0 z-[1] bg-surface py-1 pr-2 pl-4 whitespace-nowrap">
                      <span className="text-[14px] font-semibold">{x.name}</span>
                      <span className="block text-[11px] text-ink-3">{visitDaysLabel(i)}</span>
                    </td>
                    {cells.map((c, j) => (
                      <DayCell key={j} c={c} onClick={c.kind === "today" ? onToday : c.kind === "past" || c.kind === "future" ? () => setOpen({ id: x.id, d: j + 1 }) : undefined} />
                    ))}
                    <td className="px-4 text-right whitespace-nowrap">
                      <span className="text-[13px]">
                        <b className="font-semibold">{came.length + (todayIn ? 1 : 0)}일</b>
                        <span className="text-ink-3"> · 결석 {absent}</span>
                      </span>
                      <span className="block text-[12px] text-ink-3">{Math.round(minutes / 60)}시간</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {list.length ? null : <p className="grid h-40 place-items-center text-[15px] text-ink-3">「{q}」 어르신을 찾지 못했어요</p>}
        </div>
      </div>
      <p className="shrink-0 pr-4 pb-3 text-[12px] text-ink-3">
        <b className="font-semibold text-ink-2">3-6 · 6-8 · 8-10 · 10-13 · 13+</b> 이용 시간 구간 · <b className="font-semibold text-ink-2">결</b> 결석 · <b className="font-semibold text-ink-2">중</b> 이용 중 ·{" "}
        <b className="font-semibold text-ink-2">송</b> 송영 중 · <b className="font-semibold text-ink-2">·</b> 이용 예정 · <i className="mb-px inline-block size-[5px] rounded-full bg-brand-strong align-middle" /> 고친 기록
      </p>

      {opened ? (
        isNow && opened.d > TODAY_DAY ? (
          <PlanPage key={`${open!.id}-${opened.d}`} elder={opened.x} month={month} d={opened.d} rec={recs[opened.x.id][dayKey(month, opened.d)]} onClose={() => setOpen(null)} onSet={(r, msg) => set(opened.x.id, opened.d, r, msg)} />
        ) : (
          <FixPage key={`${open!.id}-${opened.d}`} elder={opened.x} month={month} d={opened.d} rec={recs[opened.x.id][dayKey(month, opened.d)]} onClose={() => setOpen(null)} onSet={(r, msg) => set(opened.x.id, opened.d, r, msg)} />
        )
      ) : null}

      <p role="status" className={`pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-plate px-4 py-2 text-[14px] text-on-plate transition-opacity duration-200 ${toast ? "opacity-100" : "opacity-0"}`}>
        {toast}
      </p>
    </>
  );
}

// 시드는 한 번만 (탭을 오가도 고친 값이 남게 화면 밖에 둔다)
let seeded: ReturnType<typeof seedMonths> | null = null;
const seedMonthsOnce = () => (seeded ??= seedMonths());

function DayCell({ c, onClick }: { c: Cell; onClick?: () => void }) {
  if (c.kind === "weekend") return <td className="bg-canvas/60" />;
  if (c.kind === "off") return <td />;
  let text = "";
  let title = "";
  let tone = "text-ink-2";
  let fixed = false;
  if (c.kind === "today") {
    text = c.text;
    title = `오늘 · ${c.title} (누르면 오늘 출결)`;
    tone = "bg-sunken font-bold text-ink";
  } else if (c.kind === "past") {
    const r = c.rec;
    const fix = lastFix(r);
    fixed = !!fix;
    if (r?.inn != null) [text, title] = [bandShort(r.out! - r.inn), `${band(r.out! - r.inn)} · ${dur(r.out! - r.inn)} · ${hm(r.inn)}~${hm(r.out!)}`];
    else if (r?.why) [text, title, tone] = ["결", `결석 · ${r.why}`, "bg-sunken font-semibold text-ink"];
    else [text, title, tone] = ["", "기록 없음", ""];
    if (fix) title += ` · ${fix.by} 님이 고침(${fix.at})`;
  } else {
    const r = c.plan;
    if (r?.why) [text, title, tone] = ["결", `결석 예정(${r.why}) · ${r.plan} 등록`, "font-semibold text-ink"];
    else [text, title, tone] = ["·", "이용 예정", "text-line-strong"];
  }
  const planned = c.kind === "future" && !!c.plan;
  return (
    <td className="p-0.5 text-center">
      <button
        type="button"
        onClick={onClick}
        title={title}
        aria-label={title}
        className={`relative grid h-9 w-full place-items-center rounded-control whitespace-nowrap transition-colors hover:bg-line ${tone} ${planned ? "shadow-[inset_0_0_0_1.5px_var(--color-line-strong)]" : ""}`}
      >
        {text}
        {fixed ? <i className="absolute top-1 right-1 size-[5px] rounded-full bg-brand-strong" /> : null}
      </button>
    </td>
  );
}

/** 무엇을 고쳤는지 한 줄 (출결 히스토리) */
function changeText(rec: DayRec | undefined, kind: "in" | "absent" | "none", inn: string, out: string, why: string) {
  if (kind === "none") return "기록을 비웠어요";
  if (kind === "absent") return rec?.why ? `결석 사유를 「${why}」로 고쳤어요` : `결석(${why})으로 고쳤어요`;
  if (rec?.inn == null) return `출석(${inn}~${out})으로 고쳤어요`;
  const ch = [hm(rec.inn) !== inn ? `입실 시각을 ${inn}` : "", hm(rec.out!) !== out ? `퇴실 시각을 ${out}` : ""].filter(Boolean);
  return ch.length ? `${ch.join(", ")}으로 고쳤어요` : "출결을 다시 저장했어요";
}

const dateLabel = (mo: Month, d: number) => `${mo.m + 1}월 ${d}일 (${DOW[dow(mo, d)]})`;
const RADIO = (on: boolean) => `h-10 rounded-control px-3.5 text-[14px] transition-colors ${on ? "bg-plate font-semibold text-on-plate" : "bg-surface text-ink-2 hover:text-ink"}`;
const SAVE = "h-12 rounded-control bg-brand-strong px-8 text-[15px] font-bold text-white transition-colors hover:bg-brand-strong-hover disabled:bg-line disabled:font-medium disabled:text-ink-3";

/** 결석 사유: 목록에서 고르고, 기타면 직접 적는다. 적은 글이 그대로 사유로 남는다 */
function useWhy(init = "") {
  const preset = (ABSENT_WHY as readonly string[]).includes(init);
  const [pick, setPick] = useState(init && !preset ? "기타" : init);
  const [etc, setEtc] = useState(preset ? "" : init);
  const why = pick === "기타" ? etc.trim() : pick;
  const bad = !pick ? "사유를 골라 주세요" : !why ? "사유를 적어 주세요" : null;
  return { pick, setPick, etc, setEtc, why, bad };
}

function WhyPick({ w }: { w: ReturnType<typeof useWhy> }) {
  return (
    <>
      <div role="radiogroup" aria-label="결석 사유" className="mt-4 flex flex-wrap gap-1.5">
        {ABSENT_WHY.map((o) => (
          <button key={o} type="button" role="radio" aria-checked={w.pick === o} onClick={() => w.setPick(o)} className={RADIO(w.pick === o)}>
            {o}
          </button>
        ))}
      </div>
      {w.pick === "기타" ? (
        <input
          autoFocus
          value={w.etc}
          onChange={(e) => w.setEtc(e.target.value)}
          maxLength={40}
          aria-label="기타 사유"
          placeholder="예) 자녀 집 방문"
          className="mt-3 block h-10 w-full rounded-control bg-surface px-3 text-[14px] outline-none placeholder:text-ink-3 focus:outline-2 focus:outline-ink"
        />
      ) : null}
    </>
  );
}

/** 출결 고치기 (지난날): 출석(입실 · 퇴실) / 결석(사유) / 기록 없음. 저장하면 고친 기록(누가 · 언제)으로 남는다 */
function FixPage({ elder: x, month, d, rec, onClose, onSet }: { elder: Elder; month: Month; d: number; rec?: DayRec; onClose: () => void; onSet: (r: DayRec | undefined, msg: string) => void }) {
  const [kind, setKind] = useState<"in" | "absent" | "none">(rec?.inn != null ? "in" : rec?.why ? "absent" : "none");
  const [inn, setInn] = useState(rec?.inn != null ? hm(rec.inn) : "09:00");
  const [out, setOut] = useState(rec?.out != null ? hm(rec.out) : "17:30");
  const w = useWhy(rec?.why);
  const why = w.why;
  const bad = kind === "in" && (!inn || !out || toMin(out) <= toMin(inn)) ? "퇴실이 입실보다 늦어야 해요" : kind === "absent" ? w.bad : null;
  const save = () => {
    if (bad) return;
    const msg = `${x.name} 님 ${month.m + 1}/${d} 출결을 고쳤어요`;
    const note = { at: STAMP, by: MY_NAME, text: changeText(rec, kind, inn, out, why) };
    const log = [...(rec?.log ?? []), note];
    onSet(kind === "in" ? { inn: toMin(inn), out: toMin(out), log } : kind === "absent" ? { why, log } : { log }, msg);
  };
  const time = "h-10 rounded-control bg-surface px-3 text-[14px] tabular-nums outline-none focus:outline-2 focus:outline-ink";
  return (
    <SidePage title={x.name} sub={`${x.age}세 · 담당 ${x.manager} · ${x.service}`} onClose={onClose} top="top-0">
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <p className="text-[15px] font-semibold">{dateLabel(month, d)}</p>
        <div role="radiogroup" aria-label="출결" className="mt-4 flex gap-1.5">
          {(
            [
              ["in", "출석"],
              ["absent", "결석"],
              ["none", "기록 없음"],
            ] as const
          ).map(([v, l]) => (
            <button key={v} type="button" role="radio" aria-checked={kind === v} onClick={() => setKind(v)} className={RADIO(kind === v)}>
              {l}
            </button>
          ))}
        </div>
        {kind === "in" ? (
          <div className="mt-4 flex items-center gap-3 text-[14px] font-semibold text-ink-2">
            <label className="flex items-center gap-2">
              입실 <input type="time" value={inn} onChange={(e) => setInn(e.target.value)} className={time} />
            </label>
            <label className="flex items-center gap-2">
              퇴실 <input type="time" value={out} onChange={(e) => setOut(e.target.value)} className={time} />
            </label>
          </div>
        ) : kind === "absent" ? (
          <WhyPick w={w} />
        ) : (
          <p className="mt-4 text-[14px] text-ink-2">그날 출결을 비워요</p>
        )}
        {kind === "in" && !bad ? (
          <div className="mt-5 grid grid-cols-[20px_64px_1fr] items-center gap-2 text-[14px]">
            <Clock size={16} className="text-ink-3" />
            <span className="text-ink-3">이용 시간</span>
            <span className="flex items-center gap-1.5">
              <b className="font-semibold tabular-nums">{dur(toMin(out) - toMin(inn))}</b>
              <Tag>{band(toMin(out) - toMin(inn))}</Tag>
            </span>
          </div>
        ) : null}
        {rec?.log.length ? (
          <>
            <h3 className="mt-7 mb-3 text-[15px] font-semibold">출결 히스토리</h3>
            <Timeline notes={rec.log} />
          </>
        ) : null}
      </div>
      <footer className="flex justify-end px-5 py-4">
        <button type="button" disabled={!!bad} onClick={save} className={SAVE}>
          {bad ?? "저장"}
        </button>
      </footer>
    </SidePage>
  );
}

/** 결석 예정 (앞날): 없으면 사유 골라 넣기, 있으면 사유 · 등록한 사람과 빼기. 그날 송영 노선에서 빠진다 */
function PlanPage({ elder: x, month, d, rec, onClose, onSet }: { elder: Elder; month: Month; d: number; rec?: DayRec; onClose: () => void; onSet: (r: DayRec | undefined, msg: string) => void }) {
  const w = useWhy();
  const why = w.why;
  const has = rec?.why ? rec : null;
  return (
    <SidePage title={x.name} sub={`${x.age}세 · 담당 ${x.manager} · ${x.service}`} onClose={onClose} top="top-0">
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <p className="text-[15px] font-semibold">{dateLabel(month, d)} 결석 예정</p>
        {has ? (
          <p className="mt-3 text-[14px] text-ink-2">
            <b className="font-semibold text-ink">{has.why}</b> · {has.plan} 등록
          </p>
        ) : (
          <WhyPick w={w} />
        )}
      </div>
      <footer className="flex justify-end px-5 py-4">
        {has ? (
          <button type="button" onClick={() => onSet(undefined, `${x.name} 님 ${month.m + 1}/${d} 결석 예정을 뺐어요. 송영 노선에 다시 넣었어요`)} className={SAVE}>
            결석 예정 빼기
          </button>
        ) : (
          <button type="button" disabled={!!w.bad} onClick={() => onSet({ why, plan: MY_NAME, log: [{ at: STAMP, by: MY_NAME, text: `결석 예정으로 넣었어요 · ${why}` }] }, `${x.name} 님 ${month.m + 1}/${d} 결석 예정을 넣었어요`)} className={SAVE}>
            {w.bad ?? "결석 예정으로 넣기"}
          </button>
        )}
      </footer>
    </SidePage>
  );
}
