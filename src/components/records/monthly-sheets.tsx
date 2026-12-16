"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Printer } from "lucide-react";
import { ManagerSelect, NameSearch } from "@/components/records/toolbar";
import { scopeOf, type Staff } from "@/lib/staff";
import { FIELD_KEYS, FIELDS, OLDEST, recDay, weekStart, type Rec, type RecElder } from "@/lib/records";

const ROWS = 6; // 기록지 날짜 칸 (한 달 최대 5주 + 여유)
const DOW = "일월화수목금토";
const THIS_MONTH = { y: weekStart(0).getFullYear(), m: weekStart(0).getMonth() };
const OLDEST_MONTH = { y: weekStart(OLDEST).getFullYear(), m: weekStart(OLDEST).getMonth() };
const ym = (a: { y: number; m: number }) => a.y * 12 + a.m;

/** 그 달 주(월요일이 그 달인 주) 중 기록해야 하는 주와 그 주 기록 */
function monthOf(x: RecElder, list: Rec[], month: { y: number; m: number }) {
  const weeks: number[] = [];
  for (let w = 0; w <= Math.min(OLDEST, x.from); w++) {
    const d = weekStart(w);
    if (d.getFullYear() === month.y && d.getMonth() === month.m) weeks.push(w);
  }
  const recs = list.filter((r) => weeks.includes(r.week)).sort((a, b) => b.week - a.week);
  return { due: weeks.length, recs };
}

/**
 * 월별 기록지 (12/7 시안): 어르신 한 분의 그 달 상태변화 기록지를 종이 서식(A4) 그대로 보고 인쇄한다.
 * 왼쪽 명단(그 달 쓴 주/써야 할 주, 모자라면 빨강 · 모자란 분이 먼저), 오른쪽 A4 미리보기.
 * 급여제공자 서명 칸은 비워 둔다: 인쇄해서 직접 서명.
 */
export function MonthlySheets({ me, elders, centerName, records }: { me: Staff; elders: RecElder[]; centerName: string; records: Record<string, Rec[]> }) {
  const only = scopeOf(me);
  const [month, setMonth] = useState(THIS_MONTH);
  const [query, setQuery] = useState("");
  const [manager, setManager] = useState(only ?? "");
  const [sel, setSel] = useState<string | null>(null);
  const [printing, setPrinting] = useState<string[] | null>(null);
  // ponytail: 기타사항은 화면 안에서만 들고 있다. 저장이 필요하면 목업 서버로 옮긴다.
  const [etc, setEtc] = useState<Record<string, string>>({});
  const etcKey = (id: string) => `${id}-${month.y}-${month.m}`;

  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(null);
    window.addEventListener("afterprint", done, { once: true });
    window.print();
    return () => window.removeEventListener("afterprint", done);
  }, [printing]);

  const all = elders
    .filter((x) => !manager || x.manager === manager)
    .map((x) => ({ x, ...monthOf(x, records[x.id] ?? [], month) }))
    .filter((r) => r.due > 0)
    .sort((a, b) => Number(a.recs.length >= a.due) - Number(b.recs.length >= b.due));
  const q = query.trim();
  const shown = all.filter((r) => !q || r.x.name.includes(q));
  const cur = shown.find((r) => r.x.id === sel) ?? shown[0];
  const done = all.reduce((n, r) => n + r.recs.length, 0);
  const due = all.reduce((n, r) => n + r.due, 0);
  const go = (n: number) => (setMonth(({ y, m }) => ({ y: y + Math.floor((m + n) / 12), m: (m + n + 12) % 12 })), setSel(null));
  const arrow = "grid size-8 place-items-center rounded-control text-ink-2 hover:bg-sunken hover:text-ink disabled:pointer-events-none disabled:text-line-strong";
  const byId = new Map(all.map((r) => [r.x.id, r]));

  return (
    <>
      <div className="flex shrink-0 items-center gap-2 pr-4 pb-3">
        <div className="flex h-10 items-center rounded-control bg-surface px-1">
          <button type="button" onClick={() => go(-1)} disabled={ym(month) <= ym(OLDEST_MONTH)} aria-label="앞 달" className={arrow}>
            <ChevronLeft size={18} />
          </button>
          <b className="min-w-[112px] text-center text-[14px] font-semibold tabular-nums">
            {month.y}년 {month.m + 1}월
          </b>
          <button type="button" onClick={() => go(1)} disabled={ym(month) >= ym(THIS_MONTH)} aria-label="다음 달" className={arrow}>
            <ChevronRight size={18} />
          </button>
        </div>
        <NameSearch value={query} onChange={setQuery} />
        {only ? null : <ManagerSelect managers={elders.map((x) => x.manager)} value={manager} onChange={setManager} />}
        <p className="ml-auto text-[14px] text-ink-2 tabular-nums">
          {month.m + 1}월 기록 <b className="text-ink">{done}</b>/{due}건
        </p>
        <button type="button" disabled={!all.length} onClick={() => setPrinting(all.map((r) => r.x.id))} className="flex h-10 items-center gap-1.5 rounded-control bg-surface px-3 text-[14px] text-ink-2 hover:text-ink disabled:text-ink-3">
          이 달 전체 인쇄 ({all.length}명)
        </button>
        <button
          type="button"
          disabled={!cur}
          onClick={() => cur && setPrinting([cur.x.id])}
          className="flex h-10 items-center gap-1.5 rounded-control bg-brand-strong px-3.5 text-[14px] font-bold text-white transition-colors hover:bg-brand-strong-hover disabled:bg-sunken disabled:font-medium disabled:text-ink-3"
        >
          <Printer size={16} />
          {cur ? `${cur.x.name} 기록지 인쇄` : "인쇄"}
        </button>
      </div>

      <div className="flex min-h-0 flex-1 gap-4 pr-4 pb-4">
        <ul aria-label="어르신" className="w-[260px] shrink-0 overflow-y-auto rounded-box bg-surface p-1.5">
          {shown.map(({ x, due, recs }) => {
            const on = x.id === cur?.x.id;
            const short = recs.length < due;
            return (
              <li key={x.id}>
                <button
                  type="button"
                  aria-current={on || undefined}
                  onClick={() => setSel(x.id)}
                  className={`flex h-[42px] w-full items-center gap-1.5 rounded-control px-2.5 text-left text-[14px] transition-colors ${on ? "bg-plate text-on-plate" : "hover:bg-sunken"}`}
                >
                  <b className="font-semibold">{x.name}</b>
                  <span className={`text-[13px] ${on ? "text-on-plate-2" : "text-ink-3"}`}>{x.age}세</span>
                  <span className={`ml-auto text-[13px] tabular-nums ${short ? `font-semibold ${on ? "text-caution-on-dark" : "text-caution"}` : on ? "text-on-plate-2" : "text-ink-3"}`}>
                    {short ? <span className="sr-only">모자람 </span> : null}
                    {recs.length}/{due}주
                  </span>
                </button>
              </li>
            );
          })}
          {!shown.length ? <li className="grid h-24 place-items-center text-[14px] text-ink-3">{q ? `「${q}」 어르신을 찾지 못했어요` : "이 달에 기록할 어르신이 없어요"}</li> : null}
        </ul>

        <section aria-label="기록지 미리보기" className="flex min-w-0 flex-1 justify-center overflow-y-auto rounded-box bg-line p-5">
          {cur ? (
            <div className="h-[calc(297mm*0.78)] w-[calc(210mm*0.78)] shrink-0">
              <div className="origin-top-left scale-[0.78] shadow-float">
                <Sheet centerName={centerName} x={cur.x} recs={cur.recs} month={month} etc={etc[etcKey(cur.x.id)] ?? ""} onEtc={(v) => setEtc((e) => ({ ...e, [etcKey(cur.x.id)]: v }))} />
              </div>
            </div>
          ) : null}
        </section>
      </div>

      {printing
        ? createPortal(
            <div className="print-area">
              {printing.map((id) => {
                const r = byId.get(id)!;
                return <Sheet key={id} centerName={centerName} x={r.x} recs={r.recs} month={month} etc={etc[etcKey(id)] ?? ""} />;
              })}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

/** 상태변화 기록지 한 장 (A4, 종이 서식 그대로). 내용 칸: 네 항목 한 줄 + 특이사항. 서명 칸은 비운다. */
function Sheet({ centerName, x, recs, month, etc, onEtc }: { centerName: string; x: RecElder; recs: Rec[]; month: { y: number; m: number }; etc: string; onEtc?: (v: string) => void }) {
  return (
    <article className="sheet">
      <h1>
        {month.y}년 {month.m + 1}월 상태변화 기록지
      </h1>
      <table className="head">
        <tbody>
          <tr>
            <th>수급자명</th>
            <td>{x.name}</td>
            <th>장기요양인정번호</th>
            <td>{x.care}</td>
            <th>고유번호</th>
            <td>{x.no}</td>
          </tr>
        </tbody>
      </table>
      <table className="body">
        <thead>
          <tr>
            <th className="w-[24mm]">날짜</th>
            <th>내용</th>
            <th className="w-[26mm]">
              급여제공자
              <br />
              서명
            </th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: ROWS }, (_, i) => {
            const r = recs[i];
            const d = r ? recDay(r) : null;
            return (
              <tr key={i}>
                <td className="date">
                  {d ? d.getMonth() + 1 : " "} 월 {d ? d.getDate() : " "} 일
                  <br />
                  {d ? DOW[d.getDay()] : " "}요일
                </td>
                <td>
                  {r ? (
                    <>
                      <p className="vals">{FIELD_KEYS.map((f) => `${FIELDS[f].label} ${r[f]}`).join(" · ")}</p>
                      <p>{r.note}</p>
                    </>
                  ) : null}
                </td>
                <td />
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="foot">※ 담당 요양보호사는 주1회 이상 수급자의 상태변화, 특이사항, 급여제공 결과 등을 자세히 기록합니다.</p>
      <table className="body etc">
        <tbody>
          <tr>
            <th className="w-[24mm]">기타사항</th>
            <td>
              {onEtc ? (
                <textarea value={etc} onChange={(e) => onEtc(e.target.value)} aria-label="기타사항" placeholder="눌러서 적으면 인쇄에 함께 나와요" className="etc-input" />
              ) : (
                <p className="whitespace-pre-line">{etc}</p>
              )}
            </td>
          </tr>
        </tbody>
      </table>
      <p className="center">{centerName}</p>
    </article>
  );
}
