"use client";

import { useEffect, useState } from "react";
import { MonthlySheets } from "@/components/records/monthly-sheets";
import { ManagerSelect, NameSearch } from "@/components/records/toolbar";
import { HandoverList, type HandoverActions } from "@/components/records/handover-list";
import { RecordDetail } from "@/components/records/record-detail";
import { RecordSheet } from "@/components/records/record-sheet";
import { WeekPicker } from "@/components/records/week-picker";
import { Tag } from "@/components/ui";
import { elders, type Elder } from "@/lib/dummy";
import { isUnread, type Handover } from "@/lib/handover";
import { FIELD_KEYS, FIELDS, isBad, recDate, startWeek, type Field, type Rec } from "@/lib/records";

type Props = { records: Record<string, Rec[]>; onSave: (id: string, rec: Rec) => void };
type View = "all" | "missing" | "bad";

/** 그 주에 기록이 있어야 하는 분(이용 시작 뒤)과 그중 안 쓴 분 수 */
const weekCount = (records: Props["records"], week: number) => {
  const due = elders.filter((x) => startWeek[x.id] >= week);
  return { due: due.length, missing: due.filter((x) => !records[x.id].some((r) => r.week === week)).length };
};

/**
 * 센터 기록 (structure.md 7절). 탭: 상태변화기록(미작성 수) · 인수인계(안 읽음 수).
 * 상태변화기록: 주 넘기기 + 그 주 작성 요약 한 줄 + 표 한 판. 안 쓴 줄은 옅은 빨강으로 맨 위(평가 대비, 8절 44). 작성은 오른쪽 페이지.
 */
export function RecordsScreen({ records, onSave, handovers, ...handoverActions }: Props & { handovers: Handover[] } & HandoverActions) {
  const [tab, setTab] = useState<"state" | "handover" | "month">("state");
  const { missing } = weekCount(records, 0);
  const unread = handovers.filter(isUnread).length;
  return (
    <main className="relative -ml-4 flex min-w-0 flex-1 flex-col overflow-hidden pl-4">
      <div role="tablist" aria-label="센터 기록" className="mt-3 mr-4 mb-4 flex shrink-0 gap-7 border-b border-line-strong">
        <TabButton on={tab === "state"} onClick={() => setTab("state")} label="상태변화기록" count={missing} countLabel="미작성" caution />
        <TabButton on={tab === "handover"} onClick={() => setTab("handover")} label="인수인계" count={unread} countLabel="안 읽음" />
        <TabButton on={tab === "month"} onClick={() => setTab("month")} label="월별 기록지" />
      </div>
      {tab === "state" ? (
        <StateRecords records={records} onSave={onSave} />
      ) : tab === "handover" ? (
        <HandoverList list={handovers} {...handoverActions} />
      ) : (
        <MonthlySheets records={records} />
      )}
    </main>
  );
}

/** 밑줄 탭 (12/7 시안 A): 화면 폭 전체에 옅은 선, 고른 탭만 굵게 + 아래 검은 2px 줄. 개수는 작은 배지(미작성은 빨강). */
function TabButton({ on, onClick, label, count = 0, countLabel, caution }: { on: boolean; onClick: () => void; label: string; count?: number; countLabel?: string; caution?: boolean }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={on}
      onClick={onClick}
      className={`-mb-px flex items-center gap-1.5 px-0.5 py-3 text-[16px] transition-colors ${on ? "font-bold text-ink shadow-[inset_0_-2px_0_var(--color-ink)]" : "text-ink-3 hover:text-ink"}`}
    >
      {label}
      {count ? (
        <span className={`rounded-full px-[7px] text-[13px] leading-5 font-semibold tabular-nums ${caution ? "bg-caution-tint text-caution" : "bg-line text-ink-2"}`}>
          <span className="sr-only">{countLabel} </span>
          {count}
        </span>
      ) : null}
    </button>
  );
}

function StateRecords({ records, onSave }: Props) {
  const [week, setWeek] = useState(0);
  const [view, setView] = useState<View>("all");
  const [query, setQuery] = useState("");
  const [manager, setManager] = useState("");
  const [editing, setEditing] = useState<{ id: string; week: number } | null>(null);
  const [detail, setDetail] = useState<{ id: string; pick: number | null } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const now = week === 0;
  const missWord = now ? "미작성" : "안 씀";
  // 그 주에 기록이 있어야 하는 분(이용 시작 뒤) 중 고른 담당자의 분. 안 쓴 분이 먼저, 그 안에서는 명단 순서
  const scope = elders
    .filter((x) => startWeek[x.id] >= week && (!manager || x.manager === manager))
    .map((x) => ({ x, rec: records[x.id].find((r) => r.week === week) ?? null }))
    .sort((a, b) => Number(!!a.rec) - Number(!!b.rec));
  const count = { all: scope.length, missing: scope.filter((r) => !r.rec).length, bad: scope.filter((r) => r.rec && isBad(r.rec)).length };
  const q = query.trim();
  const rows = scope.filter((r) => (view === "all" || (view === "missing" ? !r.rec : r.rec && isBad(r.rec))) && (!q || r.x.name.includes(q)));
  const editingElder = editing ? elders.find((x) => x.id === editing.id)! : null;
  const empty = q ? `「${q}」 어르신을 찾지 못했어요` : view === "bad" ? "관찰 필요한 기록이 없어요" : now ? "이번 주 기록을 모두 썼어요" : "이 주 기록을 모두 썼어요";

  return (
    <>
      {/* 도구 줄 (12/7 시안 T1): 주 고르기 · 이름 검색 · 담당자 · 보기 거르기 … 작성 수 */}
      <div className="flex shrink-0 items-center gap-2 pr-4 pb-3">
        <WeekPicker week={week} onWeek={setWeek} missingOf={(w) => weekCount(records, w).missing} />
        <NameSearch value={query} onChange={setQuery} />
        <ManagerSelect value={manager} onChange={setManager} />
        <div role="radiogroup" aria-label="보기" className="flex gap-0.5 rounded-control bg-surface p-[3px]">
          {(
            [
              ["all", "전체", count.all],
              ["missing", missWord, count.missing],
              ["bad", "관찰 필요", count.bad],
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
                className={`flex h-[34px] items-center gap-1.5 rounded-[6px] px-3 text-[14px] transition-colors ${on ? "bg-plate font-semibold text-on-plate" : "text-ink-2 hover:bg-sunken hover:text-ink"}`}
              >
                {label}
                <span className={`text-[13px] tabular-nums ${v === "missing" && n ? `font-semibold ${on ? "text-caution-on-dark" : "text-caution"}` : on ? "text-on-plate-2" : "text-ink-3"}`}>{n}</span>
              </button>
            );
          })}
        </div>
        <p className="ml-auto text-[15px] text-ink-2 tabular-nums">
          <b className="text-ink">{count.all - count.missing}</b>/{count.all}명 작성
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-4 pb-4 [scrollbar-gutter:stable]">
        <div className="overflow-hidden rounded-xl bg-surface">
          <table className="w-full table-fixed border-collapse text-[14px] tabular-nums">
            <thead className="sticky top-0 z-10 bg-surface">
              <tr className="text-left text-[13px] text-ink-3 [&>th]:h-10 [&>th]:border-b [&>th]:border-line [&>th]:px-3.5 [&>th]:font-medium [&>th]:whitespace-nowrap">
                <th className="w-[148px]">어르신</th>
                <th className="w-[76px]">담당</th>
                {FIELD_KEYS.map((f) => (
                  <th key={f} className="w-[96px]">
                    {FIELDS[f].label}
                  </th>
                ))}
                <th>특이사항</th>
                <th className="w-[104px]">작성일</th>
                <th className="w-[80px]">작성자</th>
                <th className="w-[80px]">관리</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ x, rec }) => (
                <Row key={x.id} elder={x} rec={rec} missWord={missWord} picked={(editing ?? detail)?.id === x.id} onWrite={() => setEditing({ id: x.id, week })} onOpen={() => (setEditing(null), setDetail({ id: x.id, pick: null }))} />
              ))}
            </tbody>
          </table>
          {rows.length ? null : <p className="grid h-40 place-items-center text-[15px] text-ink-3">{empty}</p>}
        </div>
      </div>

      {detail ? (
        <RecordDetail
          key={`${detail.id}-${detail.pick}`}
          elder={elders.find((x) => x.id === detail.id)!}
          list={records[detail.id]}
          pick={detail.pick}
          onClose={() => setDetail(null)}
          onEdit={(w) => setEditing({ id: detail.id, week: w })}
        />
      ) : null}
      {editing && editingElder ? (
        <RecordSheet
          key={`${editing.id}-${editing.week}`}
          elder={editingElder}
          list={records[editing.id]}
          week={editing.week}
          onClose={() => setEditing(null)}
          onDetail={detail?.id === editing.id ? undefined : (w) => (setEditing(null), setDetail({ id: editing.id, pick: w ?? null }))}
          onSave={(rec) => {
            onSave(editing.id, rec);
            setEditing(null);
            setToast(`${editingElder.name} 님 기록을 저장했어요`);
          }}
        />
      ) : null}

      <p role="status" className={`pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-plate px-4 py-2 text-[14px] text-on-plate transition-opacity duration-200 ${toast ? "opacity-100" : "opacity-0"}`}>
        {toast}
      </p>
    </>
  );
}

/** 값 태그: 나쁨 쪽 값만 빨강. 쓰고 있는 줄(검은 판) 위에서는 어두운 태그 */
function ValueTag({ field, value, picked }: { field: Field; value: string; picked: boolean }) {
  const bad = value === FIELDS[field].bad;
  return <Tag tone={picked ? (bad ? "pickedBad" : "picked") : bad ? "bad" : "plain"}>{value}</Tag>;
}

/** 표 한 줄. 안 쓴 줄은 옅은 빨강, 쓰고 있는 줄은 검은 판, 나머지는 흰 줄. 안 쓴 줄은 작성일 자리에 「미작성」(M1, 12/7). */
function Row({ elder: x, rec, missWord, picked, onWrite, onOpen }: { elder: Elder; rec: Rec | null; missWord: string; picked: boolean; onWrite: () => void; onOpen: () => void }) {
  const tone = picked ? "bg-plate text-on-plate" : rec ? "" : "bg-caution-tint";
  const dim = picked ? "text-on-plate-2" : "text-ink-3";
  const sub = picked ? "text-on-plate" : "text-ink-2";
  const cell = `h-12 px-3.5 whitespace-nowrap border-b border-line/70 ${tone}`;
  return (
    <tr className="[&:last-child>td]:border-b-0">
      <td className={cell}>
        <button type="button" onClick={onOpen} title="지난 기록 보기" className="-mx-1.5 rounded-control px-1.5 py-1 text-left hover:underline">
          <span className="text-[15px] font-semibold">{x.name}</span> <span className={`text-[13px] ${dim}`}>{x.age}세</span>
        </button>
      </td>
      <td className={`${cell} ${sub}`}>{x.manager}</td>
      {FIELD_KEYS.map((f) => (
        <td key={f} className={cell}>
          {rec ? <ValueTag field={f} value={rec[f]} picked={picked} /> : null}
        </td>
      ))}
      <td className={`${cell} truncate ${sub}`} title={rec?.note}>
        {rec?.note}
        {rec?.edited ? <span className={`ml-1 text-[12px] ${dim}`}>(수정)</span> : null}
      </td>
      <td className={`${cell} ${sub}`}>{rec ? recDate(rec) : <Tag tone={picked ? "picked" : "caution"}>{missWord}</Tag>}</td>
      <td className={`${cell} ${sub}`}>{rec?.by}</td>
      <td className={cell}>
        {rec ? (
          <button type="button" onClick={onWrite} className={`h-8 rounded-control px-3 text-[13px] font-medium transition-colors ${picked ? "bg-plate-2 text-on-plate" : "bg-sunken text-ink-2 hover:text-ink"}`}>
            수정
          </button>
        ) : (
          <button type="button" onClick={onWrite} className="h-8 rounded-control bg-brand-strong px-3 text-[13px] font-bold text-white transition-colors hover:bg-brand-strong-hover">
            작성
          </button>
        )}
      </td>
    </tr>
  );
}
