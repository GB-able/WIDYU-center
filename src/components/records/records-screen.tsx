"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { HandoverList, type HandoverActions } from "@/components/records/handover-list";
import { RecordSheet } from "@/components/records/record-sheet";
import { WeekPicker } from "@/components/records/week-picker";
import { Tag } from "@/components/ui";
import { elders, type Elder } from "@/lib/dummy";
import { isUnread, type Handover } from "@/lib/handover";
import { FIELD_KEYS, FIELDS, isBad, startWeek, type Field, type Rec } from "@/lib/records";

type Props = { records: Record<string, Rec[]>; onSave: (id: string, rec: Rec) => void };
type View = "all" | "missing" | "bad";
const MANAGERS = [...new Set(elders.map((x) => x.manager))];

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
  const [tab, setTab] = useState<"state" | "handover">("state");
  const { missing } = weekCount(records, 0);
  const unread = handovers.filter(isUnread).length;
  return (
    <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
      <div role="tablist" aria-label="센터 기록" className="flex shrink-0 gap-1 pt-5 pb-4">
        <TabButton on={tab === "state"} onClick={() => setTab("state")} label="상태변화기록" count={missing ? `미작성 ${missing}` : null} />
        <TabButton on={tab === "handover"} onClick={() => setTab("handover")} label="인수인계" count={unread ? `안 읽음 ${unread}` : null} />
      </div>
      {tab === "state" ? (
        <StateRecords records={records} onSave={onSave} />
      ) : (
        <HandoverList list={handovers} {...handoverActions} />
      )}
    </main>
  );
}

function TabButton({ on, onClick, label, count }: { on: boolean; onClick: () => void; label: string; count: string | null }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={on}
      onClick={onClick}
      className={`flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[14px] transition-colors ${on ? "bg-plate font-semibold text-on-plate" : "text-ink-2 hover:bg-surface/60 hover:text-ink"}`}
    >
      {label}
      {count ? <span className={`text-[13px] font-normal ${on ? "text-on-plate-2" : "text-ink-3"}`}>{count}</span> : null}
    </button>
  );
}

function StateRecords({ records, onSave }: Props) {
  const [week, setWeek] = useState(0);
  const [view, setView] = useState<View>("all");
  const [query, setQuery] = useState("");
  const [manager, setManager] = useState("");
  const [editing, setEditing] = useState<{ id: string; week: number } | null>(null);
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
  const empty = q ? `「${q}」 어르신을 찾지 못했어요` : view === "bad" ? "나쁨 있는 기록이 없어요" : now ? "이번 주 기록을 모두 썼어요" : "이 주 기록을 모두 썼어요";

  return (
    <>
      {/* 도구 줄 (12/7 시안 T1): 주 고르기 · 이름 검색 · 담당자 · 보기 거르기 … 작성 수 */}
      <div className="flex shrink-0 items-center gap-2 pr-4 pb-3">
        <WeekPicker week={week} onWeek={setWeek} missingOf={(w) => weekCount(records, w).missing} />
        <label className="flex h-10 w-[200px] items-center gap-2 rounded-control bg-surface px-3 focus-within:outline-2 focus-within:outline-ink">
          <Search size={16} className="shrink-0 text-ink-3" />
          <span className="sr-only">어르신 이름 검색</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="어르신 이름"
            className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-ink-3"
          />
        </label>
        {/* ponytail: 담당자 고르기는 센터장 화면에만. 역할 바꾸기가 생기면 담당자에게는 숨긴다(담당자는 맡은 분만 본다). */}
        <label className="relative flex h-10 items-center rounded-control bg-surface text-[14px] text-ink-2 focus-within:outline-2 focus-within:outline-ink">
          <span className="sr-only">담당자</span>
          <select value={manager} onChange={(e) => setManager(e.target.value)} className="h-full appearance-none bg-transparent pr-8 pl-3 outline-none">
            <option value="">담당자 전체</option>
            {MANAGERS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          <ChevronDown size={14} className="pointer-events-none absolute right-3 text-ink-3" />
        </label>
        <div role="radiogroup" aria-label="보기" className="flex gap-0.5 rounded-control bg-line p-[3px]">
          {(
            [
              ["all", "전체", count.all],
              ["missing", missWord, count.missing],
              ["bad", "나쁨 있음", count.bad],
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
                className={`flex h-[34px] items-center gap-1.5 rounded-[6px] px-3 text-[14px] transition-colors ${on ? "bg-plate font-semibold text-on-plate" : "text-ink-2 hover:bg-surface/60 hover:text-ink"}`}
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
                <Row key={x.id} elder={x} rec={rec} missWord={missWord} picked={editing?.id === x.id} onWrite={() => setEditing({ id: x.id, week })} />
              ))}
            </tbody>
          </table>
          {rows.length ? null : <p className="grid h-40 place-items-center text-[15px] text-ink-3">{empty}</p>}
        </div>
      </div>

      {editing && editingElder ? (
        <RecordSheet
          key={`${editing.id}-${editing.week}`}
          elder={editingElder}
          list={records[editing.id]}
          week={editing.week}
          onClose={() => setEditing(null)}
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
function Row({ elder: x, rec, missWord, picked, onWrite }: { elder: Elder; rec: Rec | null; missWord: string; picked: boolean; onWrite: () => void }) {
  const tone = picked ? "bg-plate text-on-plate" : rec ? "" : "bg-caution-tint";
  const dim = picked ? "text-on-plate-2" : "text-ink-3";
  const sub = picked ? "text-on-plate" : "text-ink-2";
  const cell = `h-12 px-3.5 whitespace-nowrap border-b border-line/70 ${tone}`;
  return (
    <tr className="[&:last-child>td]:border-b-0">
      <td className={cell}>
        <span className="text-[15px] font-semibold">{x.name}</span> <span className={`text-[13px] ${dim}`}>{x.age}세</span>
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
      <td className={`${cell} ${sub}`}>{rec ? rec.date : <Tag tone={picked ? "picked" : "caution"}>{missWord}</Tag>}</td>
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
