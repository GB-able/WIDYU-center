"use client";

import { useState } from "react";
import type { Elder, Note } from "@/lib/dummy";

/** 알림이 간 순서. 심박은 가족 대표·담당자 → 3분 뒤 가족 모두·센터, 나머지는 센터 알림 없이 목록에만. */
export function AlertOrder({ elder: x }: { elder: Elder }) {
  const it = x.item!;
  return (
    <section className="border-t border-line px-5 py-4" aria-labelledby="alerts-h">
      <h3 id="alerts-h" className="text-[13px] font-semibold text-ink-3">
        알림이 간 순서
      </h3>
      <p className="mt-0.5 mb-3 text-[13px] text-ink-3">
        {it.kind === "heart"
          ? "가족 대표와 담당자가 같은 때에 받고, 3분 동안 둘 다 확인하지 않으면 가족 모두와 센터가 받아요."
          : "센터에는 알림 없이 지도 목록 위에만 올라와요."}
      </p>
      <Timeline notes={it.alerts} live={it.status === "확인 필요"} />
    </section>
  );
}

/** 처리 기록: 메모 쓰기 + 기록(최근 것이 위). 빈 메모는 남기지 않는다. */
export function Log({ elder: x, onLog }: { elder: Elder; onLog: (id: string, text: string) => void }) {
  const [text, setText] = useState("");
  const memo = text.trim();
  const log = [...x.item!.log].reverse();
  return (
    <section className="border-t border-line px-5 pt-4 pb-6" aria-labelledby="log-h">
      <h3 id="log-h" className="text-[13px] font-semibold text-ink-3">
        처리 기록
      </h3>
      <form
        className="mt-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!memo) return;
          onLog(x.id, memo);
          setText("");
        }}
      >
        <label htmlFor="memo" className="sr-only">
          메모
        </label>
        <textarea
          id="memo"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={2}
          placeholder="통화 내용이나 한 일을 적어 주세요"
          className="block w-full resize-none rounded-control bg-sunken px-3 py-2 text-[14px] placeholder:text-ink-3 focus:bg-surface focus:outline-2 focus:outline-ink"
        />
        <div className="mt-1.5 flex justify-end">
          <button type="submit" disabled={!memo} className="h-9 rounded-control bg-ink px-3 text-[13px] font-semibold text-on-plate transition-colors hover:bg-plate-2 disabled:bg-sunken disabled:text-ink-3">
            메모 남기기
          </button>
        </div>
      </form>
      {log.length ? <div className="mt-4"><Timeline notes={log} /></div> : <p className="mt-3 text-[14px] text-ink-3">아직 처리 기록이 없어요</p>}
    </section>
  );
}

/** 점과 선으로 이은 기록. live면 마지막 점이 아직 진행 중(빨강) */
function Timeline({ notes, live = false }: { notes: Note[]; live?: boolean }) {
  return (
    <ol className="text-[14px]">
      {notes.map((n, i) => {
        const last = i === notes.length - 1;
        const now = live && last;
        return (
          <li key={i} className="relative grid grid-cols-[16px_1fr] gap-x-3 pb-3.5 last:pb-0">
            {!last ? <span className="absolute top-[18px] bottom-0 left-[7px] w-px bg-line" aria-hidden /> : null}
            <span className={`mt-[5px] size-[15px] rounded-full border-2 ${now ? "border-caution bg-caution-tint" : "border-ink-3 bg-surface"}`} aria-hidden>
              {now ? <span className="m-auto mt-[3px] block size-[5px] rounded-full bg-caution" /> : null}
            </span>
            <span>
              <span className="text-[12.5px] text-ink-3 tabular-nums">
                {n.at}
                {n.by ? ` · ${n.by}` : ""}
              </span>
              <span className={`block ${n.by && !n.text.startsWith("상황을") ? "mt-1 rounded-control bg-sunken px-3 py-2 text-ink" : "text-ink-2"}`}>{n.text}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
