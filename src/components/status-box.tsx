"use client";

import { useState } from "react";
import { STATUSES, STATUS_MEANS, statusLabel, type Elder, type Status } from "@/lib/dummy";

/** 받침 있으면 「으로」, 없거나 ㄹ이면 「로」 */
export const ro = (w: string) => {
  const c = w.charCodeAt(w.length - 1) - 0xac00;
  return c < 0 || c > 11171 || c % 28 === 0 || c % 28 === 8 ? "로" : "으로";
};

type Props = { elder: Elder; onStatus: (id: string, status: Status) => void; className?: string; children?: React.ReactNode; footer?: React.ReactNode };

/**
 * 확인할 일의 지금 상황. 지도 정보 창에서 쓴다.
 * 바꾸기는 「상황 바꾸기」 → 고르기 → 「○○로 바꾸기」 두 번을 거친다.
 */
export function StatusBox({ elder: x, onStatus, className = "", children, footer }: Props) {
  const it = x.item!;
  const [picking, setPicking] = useState(false);
  const [pick, setPick] = useState<Status | null>(null);
  const close = () => {
    setPicking(false);
    setPick(null);
  };
  const label = (s: Status) => statusLabel(s, it.kind);
  const plate = it.status === "확인 필요";

  return (
    <section className={`rounded-box bg-sunken px-4 py-3 ${className}`} aria-label="지금 상황">
      {children}

      {!picking ? (
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-ink-3">지금 상황</p>
            <p className={`text-[15px] font-bold ${plate ? "text-caution" : "text-ink"}`}>{label(it.status)}</p>
            <p className="truncate text-[12px] text-ink-3">{it.changed ? `${it.changed.at} · ${it.changed.by} 바꿈` : "아직 바꾼 사람 없음"}</p>
          </div>
          <button type="button" onClick={() => setPicking(true)} className="h-9 shrink-0 rounded-control bg-brand-strong px-3 text-[13px] font-bold text-white transition-colors hover:bg-brand-strong-hover">
            상황 바꾸기
          </button>
        </div>
      ) : (
        <div className="-mx-2 rounded-control bg-surface p-2">
          <p className="px-1 pb-1.5 text-[13px] text-ink-2">
            지금 상황은 <span className="font-semibold text-ink">{label(it.status)}</span>. 어떤 상황으로 바꿀까요?
          </p>
          <div role="radiogroup" aria-label="바꿀 상황" className="flex flex-col gap-1">
            {STATUSES.filter((s) => s !== it.status).map((s) => {
              const on = pick === s;
              return (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setPick(s)}
                  className={`flex items-center gap-2.5 rounded-control px-2.5 py-2 text-left transition-colors ${on ? "bg-plate text-on-plate" : "hover:bg-sunken"}`}
                >
                  <span className={`grid size-4 shrink-0 place-items-center rounded-full border-2 ${on ? "border-on-plate" : "border-line-strong"}`}>
                    {on ? <span className="size-2 rounded-full bg-on-plate" /> : null}
                  </span>
                  <span>
                    <span className="block text-[14px] font-semibold">{label(s)}</span>
                    <span className={`block text-[12px] ${on ? "text-on-plate-2" : "text-ink-3"}`}>
                      {STATUS_MEANS[label(s)]}
                      {s === "무사하심" && it.kind === "heart" ? " · 주의가 풀려요" : ""}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex gap-1.5">
            <button type="button" onClick={close} className="h-9 rounded-control px-3 text-[13px] font-medium text-ink-2 hover:bg-sunken">
              취소
            </button>
            <button
              type="button"
              disabled={!pick}
              onClick={() => {
                onStatus(x.id, pick!);
                close();
              }}
              className="h-9 flex-1 rounded-control bg-brand-strong text-[13px] font-bold text-white transition-colors hover:bg-brand-strong-hover disabled:bg-sunken disabled:text-ink-3"
            >
              {pick ? `「${label(pick)}」${ro(label(pick))} 바꾸기` : "바꿀 상황을 골라 주세요"}
            </button>
          </div>
        </div>
      )}
      {!picking ? footer : null}
    </section>
  );
}
