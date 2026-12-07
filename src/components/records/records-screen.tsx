"use client";

import { useEffect, useState } from "react";
import { RecordSheet } from "@/components/records/record-sheet";
import { Tag } from "@/components/ui";
import { elders, type Elder } from "@/lib/dummy";
import { FIELD_KEYS, FIELDS, weekRange, type Rec } from "@/lib/records";

type Props = { records: Record<string, Rec[]>; onSave: (id: string, rec: Rec) => void };

/**
 * 센터 기록 (structure.md 7절). 탭: 상태변화기록(미작성 수) · 인수인계(안 읽음 수).
 * 상태변화기록: 이번 주 작성 요약 한 줄 + 표. 미작성 줄은 옅은 빨강으로 맨 위(평가 대비, 8절 44). 작성은 오른쪽 페이지.
 */
export function RecordsScreen({ records, onSave }: Props) {
  const [tab, setTab] = useState<"state" | "handover">("state");
  const missing = elders.filter((x) => records[x.id][0]?.week !== 0).length;
  return (
    <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
      <div role="tablist" aria-label="센터 기록" className="flex shrink-0 gap-1 pt-5 pb-4">
        <TabButton on={tab === "state"} onClick={() => setTab("state")} label="상태변화기록" count={missing ? `미작성 ${missing}` : null} />
        <TabButton on={tab === "handover"} onClick={() => setTab("handover")} label="인수인계" count="안 읽음 2" />
      </div>
      {tab === "state" ? (
        <StateRecords records={records} missing={missing} onSave={onSave} />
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

function StateRecords({ records, missing, onSave }: Props & { missing: number }) {
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [editing, setEditing] = useState<{ id: string; week: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const total = elders.length;
  // 미작성인 분이 먼저, 그 안에서는 명단 순서
  const rows = elders
    .map((x) => ({ x, list: records[x.id] }))
    .map((r) => ({ ...r, now: r.list[0]?.week === 0 ? r.list[0] : null }))
    .filter((r) => !onlyMissing || !r.now)
    .sort((a, b) => Number(!!a.now) - Number(!!b.now));
  const editingElder = editing ? elders.find((x) => x.id === editing.id)! : null;

  return (
    <>
      <div className="flex shrink-0 flex-wrap items-baseline gap-x-4 gap-y-1 pr-4 pb-3">
        <h1 className="text-[20px] font-bold tracking-[-0.02em]">상태변화기록</h1>
        <p className="text-[15px] text-ink-2 tabular-nums">
          이번 주 <b className="text-ink">{total - missing}</b>/{total}명 작성 ·{" "}
          {missing ? <b className="text-caution">미작성 {missing}명</b> : <b className="text-ink">미작성 없음</b>}
        </p>
        <p className="text-[13px] text-ink-3">주 1회 쓰는 서식 · 이번 주 {weekRange(0)}</p>
        <button
          type="button"
          aria-pressed={onlyMissing}
          onClick={() => setOnlyMissing((v) => !v)}
          className={`ml-auto h-8 self-center rounded-full px-3 text-[13px] transition-colors ${onlyMissing ? "bg-plate text-on-plate" : "bg-surface text-ink-2 hover:text-ink"}`}
        >
          미작성자만 보기 <span className={onlyMissing ? "text-on-plate-2" : "text-ink-3"}>{missing}</span>
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-4 pb-4 [scrollbar-gutter:stable]">
        {rows.length ? (
          <table className="w-full border-separate border-spacing-y-1.5 text-[14px] tabular-nums">
            <thead className="sticky top-0 z-10 bg-canvas">
              <tr className="text-left text-[13px] text-ink-3 [&>th]:px-3 [&>th]:pb-1 [&>th]:font-normal [&>th]:whitespace-nowrap">
                <th>어르신</th>
                <th>담당</th>
                <th>이번 주</th>
                {FIELD_KEYS.map((f) => (
                  <th key={f}>{FIELDS[f].label}</th>
                ))}
                <th className="w-full">특이사항</th>
                <th>마지막 작성</th>
                <th>
                  <span className="sr-only">동작</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ x, list, now }) => (
                <Row
                  key={x.id}
                  elder={x}
                  now={now}
                  last={list[0]}
                  picked={editing?.id === x.id}
                  onWrite={() => setEditing({ id: x.id, week: 0 })}
                />
              ))}
            </tbody>
          </table>
        ) : (
          <p className="grid h-60 place-items-center text-[15px] text-ink-3">이번 주 기록을 모두 썼어요</p>
        )}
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

/** 표 한 줄. 미작성은 옅은 빨강, 쓰고 있는 줄은 검은 판, 나머지는 흰 줄. 나쁨 값만 빨강 글자. */
function Row({ elder: x, now, last, picked, onWrite }: { elder: Elder; now: Rec | null; last?: Rec; picked: boolean; onWrite: () => void }) {
  const tone = picked ? "bg-plate text-on-plate" : now ? "bg-surface" : "bg-caution-tint";
  const dim = picked ? "text-on-plate-2" : "text-ink-3";
  const cell = `h-11 px-3 whitespace-nowrap ${tone} first:rounded-l-xl last:rounded-r-xl`;
  return (
    <tr>
      <td className={cell}>
        <span className="text-[15px] font-semibold">{x.name}</span> <span className={`text-[13px] ${dim}`}>{x.age}</span>
      </td>
      <td className={`${cell} ${picked ? "" : "text-ink-2"}`}>{x.manager}</td>
      <td className={cell}>{now ? <Tag tone={picked ? "picked" : "plain"}>작성함</Tag> : <Tag tone={picked ? "picked" : "caution"}>미작성</Tag>}</td>
      {FIELD_KEYS.map((f) => (
        <td key={f} className={cell}>
          {now ? (
            <span className={now[f] === FIELDS[f].bad ? `font-semibold ${picked ? "text-caution-on-dark" : "text-caution"}` : picked ? "" : "text-ink-2"}>{now[f]}</span>
          ) : (
            <span className={dim}>—</span>
          )}
        </td>
      ))}
      <td className={`${cell} max-w-0`}>
        <span className="block truncate" title={now?.note || undefined}>
          {now?.note || <span className={dim}>—</span>}
          {now?.edited ? <span className={`ml-1 text-[12px] ${dim}`}>(수정)</span> : null}
        </span>
      </td>
      <td className={`${cell} text-[13px] ${dim}`}>{last ? `${last.date} · ${last.by}` : "없음"}</td>
      <td className={`${cell} text-right`}>
        <span className="inline-flex items-center gap-1">
          <a href={`#record-${x.id}`} className={`rounded-control px-2 py-1 text-[13px] ${picked ? "text-on-plate-2 hover:text-on-plate" : "text-ink-3 hover:bg-sunken hover:text-ink"}`}>
            상세
          </a>
          {now ? (
            <button type="button" onClick={onWrite} className={`h-8 rounded-control px-3 text-[13px] font-medium transition-colors ${picked ? "bg-plate-2 text-on-plate" : "bg-sunken text-ink-2 hover:text-ink"}`}>
              수정
            </button>
          ) : (
            <button type="button" onClick={onWrite} className="h-8 rounded-control bg-brand-strong px-3 text-[13px] font-bold text-white transition-colors hover:bg-brand-strong-hover">
              작성
            </button>
          )}
        </span>
      </td>
    </tr>
  );
}
