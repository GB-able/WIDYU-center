"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { RecordSheet } from "@/components/records/record-sheet";
import { Tag } from "@/components/ui";
import { elders, type Elder } from "@/lib/dummy";
import { FIELD_KEYS, FIELDS, OLDEST, startWeek, weekSpan, type Field, type Rec } from "@/lib/records";

type Props = { records: Record<string, Rec[]>; onSave: (id: string, rec: Rec) => void };

/** 그 주에 기록이 있어야 하는 분(이용 시작 뒤)과 그중 안 쓴 분 수 */
const weekCount = (records: Props["records"], week: number) => {
  const due = elders.filter((x) => startWeek[x.id] >= week);
  return { due: due.length, missing: due.filter((x) => !records[x.id].some((r) => r.week === week)).length };
};

/**
 * 센터 기록 (structure.md 7절). 탭: 상태변화기록(미작성 수) · 인수인계(안 읽음 수).
 * 상태변화기록: 주 넘기기 + 그 주 작성 요약 한 줄 + 표 한 판. 안 쓴 줄은 옅은 빨강으로 맨 위(평가 대비, 8절 44). 작성은 오른쪽 페이지.
 */
export function RecordsScreen({ records, onSave }: Props) {
  const [tab, setTab] = useState<"state" | "handover">("state");
  const { missing } = weekCount(records, 0);
  return (
    <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
      <div role="tablist" aria-label="센터 기록" className="flex shrink-0 gap-1 pt-5 pb-4">
        <TabButton on={tab === "state"} onClick={() => setTab("state")} label="상태변화기록" count={missing ? `미작성 ${missing}` : null} />
        <TabButton on={tab === "handover"} onClick={() => setTab("handover")} label="인수인계" count="안 읽음 2" />
      </div>
      {tab === "state" ? (
        <StateRecords records={records} onSave={onSave} />
      ) : (
        <p className="grid flex-1 place-items-center text-[15px] text-ink-3">인수인계는 다음 단계에서 만들어요</p>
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
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [editing, setEditing] = useState<{ id: string; week: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const now = week === 0;
  const { due, missing } = weekCount(records, week);
  const missWord = now ? "미작성" : "안 씀";
  // 그 주에 기록이 있어야 하는 분만. 안 쓴 분이 먼저, 그 안에서는 명단 순서
  const rows = elders
    .filter((x) => startWeek[x.id] >= week)
    .map((x) => ({ x, rec: records[x.id].find((r) => r.week === week) ?? null }))
    .filter((r) => !onlyMissing || !r.rec)
    .sort((a, b) => Number(!!a.rec) - Number(!!b.rec));
  const editingElder = editing ? elders.find((x) => x.id === editing.id)! : null;
  const step = "grid size-8 place-items-center rounded-[6px] text-ink-2 hover:bg-sunken hover:text-ink disabled:pointer-events-none disabled:text-line-strong";

  return (
    <>
      <div className="flex shrink-0 items-center gap-3 pr-4 pb-3">
        <div className="flex h-10 items-center rounded-control bg-surface px-1">
          <button type="button" onClick={() => setWeek((w) => w + 1)} disabled={week >= OLDEST} aria-label="앞 주" className={step}>
            <ChevronLeft size={18} />
          </button>
          <span className="min-w-[184px] px-1.5 text-center text-[15px] font-semibold tabular-nums">
            {now ? "이번 주 " : ""}
            {weekSpan(week)}
          </span>
          <button type="button" onClick={() => setWeek((w) => w - 1)} disabled={now} aria-label="다음 주" className={step}>
            <ChevronRight size={18} />
          </button>
        </div>
        {!now ? (
          <button type="button" onClick={() => setWeek(0)} className="h-10 rounded-control bg-surface px-3 text-[14px] text-ink-2 hover:text-ink">
            이번 주로
          </button>
        ) : null}
        <p className="ml-1 text-[15px] text-ink-2 tabular-nums">
          <b className="text-ink">{due - missing}</b>/{due}명 작성
          {missing ? (
            <>
              {" · "}
              <b className="text-caution">
                {now ? "미작성" : "안 쓴 분"} {missing}명
              </b>
            </>
          ) : null}
        </p>
        <button
          type="button"
          aria-pressed={onlyMissing}
          onClick={() => setOnlyMissing((v) => !v)}
          className={`ml-auto h-8 rounded-full px-3 text-[13px] transition-colors ${onlyMissing ? "bg-plate text-on-plate" : "bg-surface text-ink-2 hover:text-ink"}`}
        >
          {now ? "미작성자만 보기" : "안 쓴 분만 보기"} <span className={onlyMissing ? "text-on-plate-2" : "text-ink-3"}>{missing}</span>
        </button>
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
                <th className="w-[80px] text-right">관리</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ x, rec }) => (
                <Row key={x.id} elder={x} rec={rec} missWord={missWord} picked={editing?.id === x.id} onWrite={() => setEditing({ id: x.id, week })} />
              ))}
            </tbody>
          </table>
          {rows.length ? null : <p className="grid h-40 place-items-center text-[15px] text-ink-3">{now ? "이번 주 기록을 모두 썼어요" : "이 주 기록을 모두 썼어요"}</p>}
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
      <td className={`${cell} text-right`}>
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
