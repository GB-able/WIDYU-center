"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { SidePage } from "@/components/item-history";
import { ME, NOW, type Elder } from "@/lib/dummy";
import { FIELD_KEYS, FIELDS, recDate, weekLabel, weekRange, type Field, type Rec } from "@/lib/records";

/** 최근 3개월 = 13주 (이번 주 포함) */
const SPAN = 13;
const MY_NAME = ME.split(" ")[0];

/**
 * 기록 작성 창 (structure.md 7-1). 센터 기록 오른쪽 끝에서 나오는 페이지.
 *   위: 어떤 기록인지 · 작성자 · 담당자
 *   가운데: 네 항목 고르기 + 특이사항, 그 아래 지난 기록 요약(13주 흐름 · 숫자 한 줄 · 최근 3줄)
 *   아래: 닫기 · 저장 (네 항목과 특이사항이 있어야 저장된다. 변화가 없어도 특이사항은 쓴다: 평가 기준)
 */
/** onDetail: 상세 열기(지난 기록 한 줄을 누르면 그 주를 골라 연다). 상세 위에서 열렸으면 없다. */
export function RecordSheet({ elder: x, list, week, onClose, onSave, onDetail }: { elder: Elder; list: Rec[]; week: number; onClose: () => void; onSave: (rec: Rec) => void; onDetail?: (week?: number) => void }) {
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
  return (
    <SidePage title={x.name} sub={`${x.age}세 · 담당 ${x.manager} · ${x.service}`} onClose={onClose} top="top-0" wideMax="max-w-none">
      <div className="@container min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {/* 크게 보면 왼쪽 쓰기 · 오른쪽 지난 기록 두 칸 */}
        <div className="grid gap-6 @3xl:grid-cols-2 @3xl:items-start">
        <div>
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
                    className={`h-10 min-w-[84px] rounded-control px-3 text-[14px] transition-colors ${on ? "bg-plate font-semibold text-on-plate" : "bg-surface text-ink-2 hover:bg-line hover:text-ink"}`}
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
              className="block min-h-24 min-w-0 flex-1 resize-none rounded-control bg-surface px-3 py-2.5 text-[14px] leading-5 field-sizing-content placeholder:text-ink-3 focus:outline-2 focus:outline-ink"
            />
          </label>
        </div>
        </div>

        <section aria-label="지난 기록" className="rounded-xl bg-surface px-4 py-3.5">
          <p className="text-[12px] text-ink-3">최근 3개월</p>
          <Flow list={past} draft={draft} week={week} />
          <ul className="mt-3 flex flex-col gap-1">
            {past.slice(0, 3).map((r) => {
              const line = (
                <>
                  <span className="font-semibold tabular-nums">{recDate(r)}</span> <span className="text-ink-3">{r.by}</span>{" "}
                  {FIELD_KEYS.map((f, i) => (
                    <span key={f} className={r[f] === FIELDS[f].bad ? "font-semibold text-caution" : "text-ink-2"}>
                      {i ? " · " : ""}
                      {r[f]}
                    </span>
                  ))}
                  <span className="mt-0.5 block truncate text-ink-3">{r.note}</span>
                </>
              );
              return (
                <li key={r.week}>
                  {onDetail ? (
                    <button type="button" onClick={() => onDetail(r.week)} className="-mx-2 block w-[calc(100%+16px)] rounded-control px-2 py-1.5 text-left text-[13px] hover:bg-sunken">
                      {line}
                    </button>
                  ) : (
                    <div className="py-1.5 text-[13px]">{line}</div>
                  )}
                </li>
              );
            })}
          </ul>
          {onDetail ? (
            // 처리 기록 보기와 같은 꼴
            <button type="button" onClick={() => onDetail()} className="mt-2.5 flex h-9 w-full items-center justify-center gap-0.5 rounded-control bg-sunken text-[13px] font-semibold text-ink-2 transition-colors hover:bg-line hover:text-ink">
              전체 기록 보기
              <span className="ml-1 font-normal text-ink-3 tabular-nums">{list.length}</span>
              <ChevronRight size={15} />
            </button>
          ) : null}
        </section>
        </div>
      </div>

      <footer className="flex items-center justify-end gap-2 border-t border-line p-3">
        <button type="button" onClick={onClose} className="h-10 rounded-control px-3 text-[14px] font-medium text-ink-2 hover:bg-surface">
          닫기
        </button>
        <button
          type="button"
          disabled={!ready}
          onClick={save}
          className="h-10 rounded-control bg-brand-strong px-4 text-[14px] font-bold text-white transition-colors hover:bg-brand-strong-hover disabled:bg-line disabled:font-medium disabled:text-ink-3"
        >
          {ready ? "저장" : picked ? "특이사항을 써 주세요" : "네 항목을 골라 주세요"}
        </button>
      </footer>
    </SidePage>
  );
}

/** 나쁨 개수(0~4)별 칸 색: 같은 주황 계열, 밝기만 고르게 내려간다(투명도로 하면 회색 바탕에 섞여 탁해진다) */
const BAD_FILL = ["bg-[#fde7d6]", "bg-[#fcc89e]", "bg-[#f9a466]", "bg-[#f2802f]", "bg-[#d9600f]"];
const badCount = (r: Rec) => FIELD_KEYS.filter((f) => r[f] === FIELDS[f].bad).length;

/** 13주 흐름: 한 주 한 칸, 오른쪽이 최근. 나쁨이 많을수록 진한 주황, 기록 없는 주는 검정. 고르고 있는 주 칸은 지금 고른 값으로 바뀐다. */
function Flow({ list, draft, week }: { list: Rec[]; draft: Rec | null; week: number }) {
  const byWeek = new Map(list.map((r) => [r.week, r]));
  const cells = Array.from({ length: SPAN }, (_, i) => SPAN - 1 - i);
  return (
    <div className="mt-2">
      <div className="flex gap-1">
        {cells.map((w) => {
          const r = w === week ? draft : byWeek.get(w);
          const cur = w === week;
          const n = r ? badCount(r) : 0;
          const fill = r ? BAD_FILL[n] : cur ? "bg-surface ring-1 ring-line-strong ring-inset" : "bg-ink";
          return (
            <span
              key={w}
              title={`${weekLabel(w)} 주 · ${!r ? (cur ? "쓰는 중" : "기록 없음") : n ? `나쁨 ${n}개` : "나쁨 없음"}`}
              className={`h-5 flex-1 rounded-[4px] ${fill} ${cur ? "outline-2 outline-offset-1 outline-ink" : ""}`}
            />
          );
        })}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-ink-3 tabular-nums">
        <span>{weekLabel(SPAN - 1)}</span>
        <span>이번 주</span>
      </div>
      <div className="mt-2 flex items-center gap-3 text-[12px] text-ink-3">
        <span className="flex items-center gap-1">
          좋음
          <span className="flex gap-0.5" aria-hidden>
            {BAD_FILL.map((c) => (
              <span key={c} className={`size-2.5 rounded-[3px] ${c}`} />
            ))}
          </span>
          나쁨
        </span>
        <Legend className="bg-ink">기록 없음</Legend>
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
