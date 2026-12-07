"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { SidePage } from "@/components/item-history";
import { ME, NOW, type Elder } from "@/lib/dummy";
import { FIELD_KEYS, FIELDS, isBad, recDate, recentSummary, weekLabel, weekRange, type Field, type Rec } from "@/lib/records";

/** 최근 3개월 = 13주 (이번 주 포함) */
const SPAN = 13;
const MY_NAME = ME.split(" ")[0];

/**
 * 기록 작성 창 (structure.md 7-1). 센터 기록 오른쪽 끝에서 나오는 페이지.
 *   위: 어떤 기록인지 · 작성자 · 담당자
 *   가운데: 네 항목 고르기 + 특이사항, 그 아래 지난 기록 요약(13주 흐름 · 숫자 한 줄 · 최근 3줄)
 *   아래: 닫기 · 저장 (네 항목과 특이사항이 있어야 저장된다. 변화가 없어도 특이사항은 쓴다: 평가 기준)
 */
export function RecordSheet({ elder: x, list, week, onClose, onSave }: { elder: Elder; list: Rec[]; week: number; onClose: () => void; onSave: (rec: Rec) => void }) {
  const old = list.find((r) => r.week === week);
  const [vals, setVals] = useState<Partial<Record<Field, string>>>(old ? Object.fromEntries(FIELD_KEYS.map((f) => [f, old[f]])) : {});
  const [note, setNote] = useState(old?.note ?? "");
  const ready = FIELD_KEYS.every((f) => vals[f]) && note.trim() !== "";
  const picked = FIELD_KEYS.every((f) => vals[f]);
  const draft = picked ? ({ ...vals, note: note.trim(), week } as Rec) : null;

  const save = () => {
    if (!draft || !ready) return;
    const today = { ...draft, day: 3 }; // 오늘 = 이번 주 목요일
    onSave(old ? { ...old, ...draft, edited: `${MY_NAME} · ${recDate({ ...today, week: 0 })} ${NOW}` } : { ...today, by: MY_NAME });
  };

  const past = list.filter((r) => r.week !== week);
  const sum = recentSummary(past, SPAN);
  return (
    <SidePage title={x.name} sub={`${x.age}세 · 담당 ${x.manager} · ${x.service}`} onClose={onClose} place="top-0 w-[440px]">
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <p className="text-[15px] font-semibold">{week === 0 ? "이번 주" : "지난"} 기록 · {weekRange(week)}</p>
        <p className="text-[13px] text-ink-3">
          작성 {old ? old.by : MY_NAME}
          {old ? ` · ${recDate(old)} 씀` : ""}
          {old?.edited ? ` · ${old.edited} 수정` : ""}
        </p>

        <div className="mt-4 flex flex-col gap-3">
          {FIELD_KEYS.map((f) => (
            <div key={f} role="radiogroup" aria-label={FIELDS[f].label} className="flex items-center gap-1.5">
              <span className="w-16 shrink-0 text-[14px] font-semibold text-ink-2">{FIELDS[f].label}</span>
              {FIELDS[f].options.map((o) => {
                const on = vals[f] === o;
                return (
                  <button
                    key={o}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setVals((v) => ({ ...v, [f]: o }))}
                    className={`h-10 min-w-[84px] rounded-control px-3 text-[14px] transition-colors ${on ? "bg-plate font-semibold text-on-plate" : "bg-sunken text-ink-2 hover:bg-line hover:text-ink"}`}
                  >
                    {o}
                  </button>
                );
              })}
            </div>
          ))}
          <label className="flex items-start gap-1.5">
            <span className="w-16 shrink-0 pt-2.5 text-[14px] font-semibold text-ink-2">
              특이사항<span className="sr-only"> (필수)</span>
            </span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              required
              placeholder="변화가 없으면 오늘 지내신 모습을 적어 주세요"
              className="block min-h-24 min-w-0 flex-1 resize-none rounded-control bg-sunken px-3 py-2.5 text-[14px] leading-5 field-sizing-content placeholder:text-ink-3 focus:bg-surface focus:outline-2 focus:outline-ink"
            />
          </label>
        </div>

        <section aria-label="지난 기록" className="mt-6 rounded-xl bg-sunken px-4 py-3.5">
          <p className="text-[12px] text-ink-3">최근 3개월</p>
          <Flow list={past} draft={draft} week={week} />
          <p className="mt-2 text-[13px] text-ink-2 tabular-nums">
            나쁨 있는 주 {sum.bad}번 · 안 쓴 주 {sum.missing - (week < SPAN ? 1 : 0)}주
          </p>
          <ul className="mt-3 flex flex-col gap-1">
            {past.slice(0, 3).map((r) => (
              <li key={r.week}>
                <a href={`#record-${x.id}`} className="-mx-2 block rounded-control px-2 py-1.5 text-[13px] hover:bg-surface">
                  <span className="font-semibold tabular-nums">{recDate(r)}</span> <span className="text-ink-3">{r.by}</span>{" "}
                  {FIELD_KEYS.map((f, i) => (
                    <span key={f} className={r[f] === FIELDS[f].bad ? "font-semibold text-caution" : "text-ink-2"}>
                      {i ? " · " : ""}
                      {r[f]}
                    </span>
                  ))}
                  <span className="mt-0.5 block truncate text-ink-3">{r.note}</span>
                </a>
              </li>
            ))}
          </ul>
          <a href={`#record-${x.id}`} className="mt-1 inline-flex items-center gap-0.5 text-[13px] font-medium text-ink-2 hover:text-ink">
            상세보기 ({list.length}건) <ChevronRight size={14} />
          </a>
        </section>
      </div>

      <footer className="flex items-center justify-end gap-2 border-t border-line p-3">
        <button type="button" onClick={onClose} className="h-10 rounded-control px-3 text-[14px] font-medium text-ink-2 hover:bg-sunken">
          닫기
        </button>
        <button
          type="button"
          disabled={!ready}
          onClick={save}
          className="h-10 rounded-control bg-brand-strong px-4 text-[14px] font-bold text-white transition-colors hover:bg-brand-strong-hover disabled:bg-sunken disabled:font-medium disabled:text-ink-3"
        >
          {ready ? "저장" : picked ? "특이사항을 써 주세요" : "네 항목을 골라 주세요"}
        </button>
      </footer>
    </SidePage>
  );
}

/** 13주 흐름: 한 주 한 칸, 오른쪽이 최근. 고르고 있는 주 칸은 지금 고른 값으로 바뀐다. */
function Flow({ list, draft, week }: { list: Rec[]; draft: Rec | null; week: number }) {
  const byWeek = new Map(list.map((r) => [r.week, r]));
  const cells = Array.from({ length: SPAN }, (_, i) => SPAN - 1 - i);
  return (
    <div className="mt-2">
      <div className="flex gap-1">
        {cells.map((w) => {
          const r = w === week ? draft : byWeek.get(w);
          const cur = w === week;
          const fill = !r ? "bg-surface" : isBad(r) ? "bg-ink-2" : "bg-line-strong";
          return (
            <span
              key={w}
              title={`${weekLabel(w)} 주 · ${!r ? (cur ? "쓰는 중" : "안 씀") : isBad(r) ? "나쁨 있음" : "작성함"}`}
              className={`h-5 flex-1 rounded-[4px] ${fill} ${cur ? "outline-2 outline-offset-1 outline-ink" : ""}`}
            />
          );
        })}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-ink-3 tabular-nums">
        <span>{weekLabel(SPAN - 1)}</span>
        <span>이번 주</span>
      </div>
      <div className="mt-2 flex gap-3 text-[12px] text-ink-3">
        <Legend className="bg-line-strong">작성함</Legend>
        <Legend className="bg-ink-2">나쁨 있음</Legend>
        <Legend className="bg-surface">안 씀</Legend>
      </div>
    </div>
  );
}

function Legend({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1">
      <span className={`size-2.5 rounded-[3px] ${className}`} />
      {children}
    </span>
  );
}
