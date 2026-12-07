"use client";

import { Fragment, useContext, useEffect, useState } from "react";
import { ChevronDown, X } from "lucide-react";
import { PanelWide, SidePage } from "@/components/item-history";
import { Tag } from "@/components/ui";
import type { Elder } from "@/lib/dummy";
import { FIELD_KEYS, FIELDS, OLDEST, isBad, recDate, startWeek, weekSpan, weekStart, type Field, type Rec } from "@/lib/records";

type View = "all" | "bad" | "missing";
const SPANS = [
  [13, "3개월"],
  [26, "6개월"],
  [52, "1년"],
] as const;

/**
 * 상태변화기록 상세 (structure.md 8절, 12/7 시안 N · W): 오른쪽 페이지(440). 크게 보면 화면 가득.
 *   위: 이번 주 작성 상태
 *   흐름: 항목 네 줄 × 한 주 한 칸 (평소 회색 · 나쁨 빨강 · 안 씀 빈 칸). 작게 볼 땐 3개월, 크게 볼 땐 1년으로 시작
 *   목록: 해 · 내용 거르기, 20건씩. 작게 볼 땐 세 줄 목록, 크게 볼 땐 표
 * 흐름에서 한 주를 누르면 목록의 그 줄이 검은 판이 된다. 다시 누르면 푼다.
 */
export function RecordDetail({ elder: x, list, pick = null, onClose, onEdit }: { elder: Elder; list: Rec[]; pick?: number | null; onClose: () => void; onEdit: (week: number) => void }) {
  const last = Math.min(startWeek[x.id], OLDEST);
  const byWeek = new Map(list.map((r) => [r.week, r]));
  const weeks = Array.from({ length: last + 1 }, (_, w) => ({ w, rec: byWeek.get(w) ?? null }));
  const from = weekStart(last);
  return (
    <SidePage title={x.name} sub={`${x.age}세 · 담당 ${x.manager} · ${x.service}`} onClose={onClose} top="top-0" wideMax="max-w-none">
      <Body weeks={weeks} pick={pick} onEdit={onEdit} since={`${from.getFullYear()}년 ${from.getMonth() + 1}월부터`} />
    </SidePage>
  );
}

type Week = { w: number; rec: Rec | null };

function Body({ weeks, pick, onEdit, since }: { weeks: Week[]; pick: number | null; onEdit: (week: number) => void; since: string }) {
  const wide = useContext(PanelWide);
  const [span, setSpan] = useState<number | null>(null);
  const [sel, setSel] = useState<number | null>(pick);
  const [year, setYear] = useState<number | null>(null);
  const [view, setView] = useState<View>("all");
  const [more, setMore] = useState(Math.max(20, Math.ceil(((pick ?? 0) + 1) / 20) * 20));

  const choose = (w: number | null) => {
    setSel(w);
    if (w === null) return;
    setYear(null);
    setView("all");
    setMore((m) => Math.max(m, Math.ceil((w + 1) / 20) * 20));
  };
  useEffect(() => {
    if (sel !== null) document.getElementById(`rec-week-${sel}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [sel, wide]);

  const yearOf = (w: number) => weekStart(w).getFullYear();
  const years = [...new Set(weeks.map((r) => yearOf(r.w)))];
  const count = { bad: weeks.filter((r) => r.rec && isBad(r.rec)).length, missing: weeks.filter((r) => !r.rec).length };
  const rows = weeks.filter((r) => (year === null || yearOf(r.w) === year) && (view === "all" || (view === "bad" ? r.rec && isBad(r.rec) : !r.rec)));
  const shown = rows.slice(0, more);
  const now = weeks[0];

  const nowBox = now.rec ? (
    <div className={`rounded-xl bg-surface px-3.5 py-3 text-[14px] ${wide ? "w-[200px] shrink-0" : ""}`}>
      <b className="block font-semibold">이번 주 작성함</b>
      <span className="text-[13px] text-ink-3 tabular-nums">
        {recDate(now.rec)} · {now.rec.by}
      </span>
    </div>
  ) : (
    <div className={`flex justify-between gap-2.5 rounded-xl bg-caution-tint ${wide ? "w-[200px] shrink-0 flex-col items-start p-3.5" : "items-center py-2.5 pr-2.5 pl-3.5"}`}>
      <div>
        <b className="block text-[14px] font-semibold text-caution">이번 주 미작성</b>
        <span className="text-[13px] text-ink-2 tabular-nums">{weekSpan(0)}</span>
      </div>
      <button type="button" onClick={() => onEdit(0)} className="h-10 rounded-control bg-brand-strong px-4 text-[14px] font-bold text-white transition-colors hover:bg-brand-strong-hover">
        이번 주 작성
      </button>
    </div>
  );

  const views = (
    <div role="radiogroup" aria-label="내용 거르기" className={`gap-0.5 rounded-control bg-line p-[3px] ${wide ? "flex" : "grid grid-cols-[1fr_1.35fr_1.15fr]"}`}>
      {(
        [
          ["all", "전체", null],
          ["bad", "나쁨 있는 주", count.bad],
          ["missing", "안 쓴 주", count.missing],
        ] as const
      ).map(([v, label, n]) => {
        const on = view === v;
        return (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => setView(v)}
            className={`flex h-[30px] items-center justify-center gap-1.5 rounded-[6px] px-3 text-[13px] transition-colors ${on ? "bg-plate font-semibold text-on-plate" : "text-ink-2 hover:bg-surface/60 hover:text-ink"}`}
          >
            {label}
            {n !== null ? <span className={`tabular-nums ${v === "missing" && n ? `font-semibold ${on ? "text-caution-on-dark" : "text-caution"}` : on ? "text-on-plate-2" : "text-ink-3"}`}>{n}</span> : null}
          </button>
        );
      })}
    </div>
  );

  const yearPick =
    years.length > 1 ? (
      <label className="relative flex h-[36px] items-center rounded-control bg-surface text-[13px] text-ink-2">
        <span className="sr-only">해 거르기</span>
        <select value={year ?? ""} onChange={(e) => setYear(e.target.value ? Number(e.target.value) : null)} className="h-full appearance-none bg-transparent pr-7 pl-3 outline-none">
          <option value="">모든 해</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}년
            </option>
          ))}
        </select>
        <ChevronDown size={14} className="pointer-events-none absolute right-2.5 text-ink-3" />
      </label>
    ) : null;

  const picked =
    sel !== null ? (
      <p className="flex items-center gap-2 text-[13px] text-ink-2 tabular-nums">
        {weekSpan(sel)} 주를 골랐어요
        <button type="button" onClick={() => setSel(null)} className="flex h-7 items-center gap-1 rounded-[6px] bg-surface px-2 text-ink-2 hover:text-ink">
          풀기 <X size={13} />
        </button>
      </p>
    ) : null;

  return (
    <div className={`min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable] ${wide ? "px-6 py-5" : "px-4 py-4"}`}>
      <div className={wide ? "flex items-stretch gap-4" : "flex flex-col gap-3.5"}>
        {nowBox}
        <Flow weeks={weeks} span={span ?? (wide ? 52 : 13)} setSpan={setSpan} sel={sel} onPick={(w) => choose(sel === w ? null : w)} wide={wide} />
      </div>

      <section aria-label="기록 목록" className="mt-5">
        <div className="mb-2.5 flex flex-wrap items-center gap-2.5">
          <h3 className="mr-auto text-[15px] font-bold tabular-nums">
            기록 {weeks.filter((r) => r.rec).length}건 <span className="text-[13px] font-normal text-ink-3">· {since}</span>
          </h3>
          {wide ? (
            <>
              {picked}
              {yearPick}
              {views}
            </>
          ) : (
            yearPick
          )}
        </div>
        {wide ? null : (
          <div className="mb-2 flex flex-col gap-2">
            {views}
            {picked}
          </div>
        )}
        {shown.length ? (
          <div className={`overflow-hidden rounded-xl bg-surface ${wide ? "" : "px-2 py-1"}`}>
            {wide ? <Table rows={shown} sel={sel} onEdit={onEdit} yearOf={yearOf} /> : <List rows={shown} sel={sel} onEdit={onEdit} yearOf={yearOf} />}
          </div>
        ) : <p className="grid h-28 place-items-center rounded-xl bg-surface text-[14px] text-ink-3">{view === "bad" ? "나쁨 있는 주가 없어요" : "안 쓴 주가 없어요"}</p>}
        {rows.length > more ? (
          <button type="button" onClick={() => setMore((m) => m + 20)} className="mt-2 flex h-10 w-full items-center justify-center rounded-xl text-[14px] font-semibold text-ink-2 hover:bg-surface hover:text-ink">
            더 보기 <span className="ml-1 font-normal text-ink-3 tabular-nums">{rows.length - more}</span>
          </button>
        ) : null}
      </section>
    </div>
  );
}

/** 흐름: 항목 네 줄. 한 주가 버튼 하나(네 칸을 세로로), 줄 끝에 그 기간 나쁨 주 수. */
function Flow({ weeks, span, setSpan, sel, onPick, wide }: { weeks: Week[]; span: number; setSpan: (n: number) => void; sel: number | null; onPick: (w: number) => void; wide: boolean }) {
  const cols = weeks.slice(0, span).reverse(); // 왼쪽이 오래된 주
  const badOf = (f: Field) => cols.filter((r) => r.rec?.[f] === FIELDS[f].bad).length;
  const badWeeks = cols.filter((r) => r.rec && isBad(r.rec)).length;
  const missing = cols.filter((r) => !r.rec).length;
  const grid = { gridTemplateColumns: `repeat(${cols.length}, minmax(0, 1fr))` };
  const twoYears = new Set(cols.map((r) => weekStart(r.w).getFullYear())).size > 1;
  const cellH = wide ? "h-[18px]" : "h-[22px]";
  const label = (r: Week, i: number, what: "y" | "m") => {
    const d = weekStart(r.w);
    const p = i ? weekStart(cols[i - 1].w) : null;
    if (what === "y") return !p || p.getFullYear() !== d.getFullYear() ? d.getFullYear() : "";
    return !p || p.getMonth() !== d.getMonth() ? `${d.getMonth() + 1}월` : "";
  };
  return (
    <section aria-label="기록 흐름" className="min-w-0 flex-1 rounded-xl bg-surface px-3.5 py-3">
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <h3 className="text-[15px] font-bold">기록 흐름</h3>
        <div role="radiogroup" aria-label="기간" className={`flex gap-0.5 rounded-control bg-line p-[3px] ${wide ? "" : "ml-auto"}`}>
          {SPANS.map(([n, t]) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={span === n}
              onClick={() => setSpan(n)}
              className={`h-7 rounded-[6px] px-2.5 text-[13px] transition-colors ${span === n ? "bg-plate font-semibold text-on-plate" : "text-ink-2 hover:bg-surface/60 hover:text-ink"}`}
            >
              {t}
            </button>
          ))}
        </div>
        {wide ? (
          <>
            <Legend />
            <p className="ml-auto text-[13px] text-ink-2 tabular-nums">
              나쁨 있는 주 <b className="text-ink">{badWeeks}번</b> · 안 쓴 주 <b className={missing ? "text-caution" : "text-ink"}>{missing}주</b>
            </p>
          </>
        ) : null}
      </div>

      <div className="flex gap-2">
        <div className="flex w-10 shrink-0 flex-col gap-[3px] text-[12px] font-semibold text-ink-2">
          {twoYears ? <span className="h-4" /> : null}
          {FIELD_KEYS.map((f) => (
            <span key={f} className={`flex items-center ${cellH}`}>
              {FIELDS[f].label}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          {twoYears ? (
            <div className="grid h-4 text-[11px] font-bold tabular-nums" style={grid}>
              {cols.map((r, i) => (
                <span key={r.w} className="overflow-visible whitespace-nowrap">
                  {label(r, i, "y")}
                </span>
              ))}
            </div>
          ) : null}
          <div className={`grid ${span > 26 ? "gap-0.5" : "gap-[3px]"}`} style={grid}>
            {cols.map((r) => {
              const on = sel === r.w;
              return (
                <button
                  key={r.w}
                  type="button"
                  onClick={() => onPick(r.w)}
                  aria-pressed={on}
                  aria-label={`${weekSpan(r.w)} 주${r.rec ? (isBad(r.rec) ? ", 나쁨 있음" : "") : ", 안 씀"}`}
                  title={`${weekSpan(r.w)}${r.rec ? "" : " · 기록을 안 썼어요"}`}
                  className={`flex flex-col gap-[3px] rounded-[4px] ${on ? "outline-2 outline-offset-1 outline-ink" : "hover:opacity-70"}`}
                >
                  {FIELD_KEYS.map((f) => (
                    <span
                      key={f}
                      className={`${cellH} rounded-[3px] ${
                        !r.rec ? (r.w === 0 ? "bg-caution-tint ring-1 ring-caution ring-inset" : "bg-surface ring-1 ring-line-strong ring-inset") : r.rec[f] === FIELDS[f].bad ? "bg-caution" : "bg-line-strong"
                      }`}
                    />
                  ))}
                </button>
              );
            })}
          </div>
          <div className="mt-1 grid h-4 text-[11px] text-ink-3 tabular-nums" style={grid}>
            {cols.map((r, i) => (
              <span key={r.w} className="overflow-visible whitespace-nowrap">
                {label(r, i, "m")}
              </span>
            ))}
          </div>
        </div>
        <div className="flex w-[52px] shrink-0 flex-col gap-[3px] text-right text-[12px] tabular-nums">
          {twoYears ? <span className="h-4" /> : null}
          {FIELD_KEYS.map((f) => {
            const n = badOf(f);
            return (
              <span key={f} className={`flex items-center justify-end ${cellH} ${n ? "font-semibold text-caution" : "text-ink-3"}`}>
                나쁨 {n}주
              </span>
            );
          })}
        </div>
      </div>
      {wide ? null : (
        <p className="mt-2 text-[13px] text-ink-2 tabular-nums">
          나쁨 있는 주 <b className="text-ink">{badWeeks}번</b> · 안 쓴 주 <b className={missing ? "text-caution" : "text-ink"}>{missing}주</b>
        </p>
      )}
    </section>
  );
}

function Legend() {
  const dot = "size-2.5 rounded-[3px]";
  return (
    <span className="flex items-center gap-1.5 text-[12px] text-ink-3">
      <span className={`${dot} bg-line-strong`} />
      평소
      <span className={`${dot} ml-1.5 bg-caution`} />
      나쁨
      <span className={`${dot} ml-1.5 bg-surface ring-1 ring-line-strong ring-inset`} />안 씀
    </span>
  );
}

const editBtn = (on: boolean) => `h-8 rounded-control px-3 text-[13px] font-medium transition-colors ${on ? "bg-plate-2 text-on-plate" : "bg-sunken text-ink-2 hover:text-ink"}`;
const writeBtn = "h-8 rounded-control bg-brand-strong px-3 text-[13px] font-bold text-white transition-colors hover:bg-brand-strong-hover";
const missWord = (w: number) => (w === 0 ? "미작성" : "안 씀");

function ValueTag({ f, r, on, named }: { f: Field; r: Rec; on: boolean; named?: boolean }) {
  const bad = r[f] === FIELDS[f].bad;
  return (
    <Tag tone={on ? (bad ? "pickedBad" : "picked") : bad ? "bad" : "plain"}>
      {named ? <span className="mr-0.5 font-medium opacity-75">{FIELDS[f].label}</span> : null}
      {r[f]}
    </Tag>
  );
}

type RowsProps = { rows: Week[]; sel: number | null; onEdit: (w: number) => void; yearOf: (w: number) => number };

/** 작게 볼 때: 한 건이 세 줄 (날짜 · 작성자 · 수정 / 이름 붙은 태그 / 특이사항) */
function List({ rows, sel, onEdit, yearOf }: RowsProps) {
  return (
    <ul className="flex flex-col">
      {rows.map(({ w, rec }, i) => {
        const on = sel === w;
        const yr = i > 0 && yearOf(rows[i - 1].w) !== yearOf(w) ? <li className="bg-sunken/60 px-2 py-1.5 text-[13px] font-bold tabular-nums">{yearOf(w)}년</li> : null;
        const tone = on ? "rounded-control bg-plate text-on-plate" : rec ? "border-b border-line/70" : "bg-caution-tint border-b border-surface";
        return (
          <Fragment key={w}>
            {yr}
            <li id={`rec-week-${w}`} className={`scroll-mt-2 px-2 py-2.5 text-[14px] ${tone}`}>
              <div className="flex items-center gap-2 tabular-nums">
                <b className="font-semibold">{rec ? recDate(rec) : `${weekSpan(w).split(" ~ ")[0]} 주`}</b>
                {rec ? (
                  <span className={`text-[13px] ${on ? "text-on-plate-2" : "text-ink-3"}`}>
                    {rec.by}
                    {rec.edited ? " (수정)" : ""}
                  </span>
                ) : (
                  <Tag tone={on ? "picked" : "caution"}>{missWord(w)}</Tag>
                )}
                <button type="button" onClick={() => onEdit(w)} className={`ml-auto ${rec ? editBtn(on) : writeBtn}`}>
                  {rec ? "수정" : "작성"}
                </button>
              </div>
              {rec ? (
                <>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {FIELD_KEYS.map((f) => (
                      <ValueTag key={f} f={f} r={rec} on={on} named />
                    ))}
                  </div>
                  <p className="mt-1 leading-relaxed">{rec.note}</p>
                </>
              ) : null}
            </li>
          </Fragment>
        );
      })}
    </ul>
  );
}

/** 크게 볼 때: 센터 기록과 같은 표 */
function Table({ rows, sel, onEdit, yearOf }: RowsProps) {
  return (
    <table className="w-full table-fixed border-collapse text-[14px] tabular-nums">
      <thead>
        <tr className="text-left text-[13px] text-ink-3 [&>th]:h-10 [&>th]:border-b [&>th]:border-line [&>th]:px-3.5 [&>th]:font-medium">
          <th className="w-[120px]">날짜</th>
          <th className="w-[84px]">작성자</th>
          {FIELD_KEYS.map((f) => (
            <th key={f} className="w-[96px]">
              {FIELDS[f].label}
            </th>
          ))}
          <th>특이사항</th>
          <th className="w-[84px]">관리</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ w, rec }, i) => {
          const on = sel === w;
          const cell = `px-3.5 py-3 border-b border-line/70 ${on ? "bg-plate text-on-plate" : rec ? "" : "bg-caution-tint"}`;
          const yr =
            i > 0 && yearOf(rows[i - 1].w) !== yearOf(w) ? (
              <tr>
                <td colSpan={8} className="bg-sunken/60 px-3.5 py-1.5 text-[13px] font-bold">
                  {yearOf(w)}년
                </td>
              </tr>
            ) : null;
          return (
            <Fragment key={w}>
              {yr}
              <tr id={`rec-week-${w}`} className="scroll-mt-12">
                <td className={`${cell} font-semibold`}>{rec ? recDate(rec) : `${weekSpan(w).split(" ~ ")[0]} 주`}</td>
                <td className={`${cell} ${on ? "" : "text-ink-2"}`}>{rec?.by}</td>
                {FIELD_KEYS.map((f) => (
                  <td key={f} className={cell}>
                    {rec ? <ValueTag f={f} r={rec} on={on} /> : null}
                  </td>
                ))}
                <td className={`${cell} leading-relaxed`}>
                  {rec ? (
                    <>
                      {rec.note}
                      {rec.edited ? <span className={`ml-1 text-[12px] ${on ? "text-on-plate-2" : "text-ink-3"}`}>(수정)</span> : null}
                    </>
                  ) : (
                    <Tag tone={on ? "picked" : "caution"}>{missWord(w)}</Tag>
                  )}
                </td>
                <td className={cell}>
                  <button type="button" onClick={() => onEdit(w)} className={rec ? editBtn(on) : writeBtn}>
                    {rec ? "수정" : "작성"}
                  </button>
                </td>
              </tr>
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}
