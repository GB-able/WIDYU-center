"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { KIND_LABEL, type Elder, type Note } from "@/lib/dummy";

/** 처리 기록 창: 메모 쓰기 + 기록(최근 것이 위). 빈 메모는 남기지 않는다. 정보 창 「처리 기록 보기」로 연다. */
export function LogDialog({ elder: x, onLog, onClose }: { elder: Elder; onLog: (id: string, text: string) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const memo = text.trim();
  const log = [...x.item!.log].reverse();
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      aria-labelledby="log-h"
      className="m-auto flex max-h-[min(640px,calc(100%-64px))] w-[440px] flex-col overflow-hidden rounded-[18px] bg-surface text-ink shadow-float backdrop:bg-ink/30"
    >
      <header className="flex items-start justify-between border-b border-line px-5 pt-4 pb-3.5">
        <div>
          <h2 id="log-h" className="text-[18px] font-bold tracking-[-0.02em]">
            처리 기록
          </h2>
          <p className="mt-0.5 text-[13px] text-ink-3">
            {x.name} · {KIND_LABEL[x.item!.kind]}
          </p>
        </div>
        <button type="button" onClick={() => ref.current?.close()} aria-label="닫기" title="닫기 (Esc)" className="-mr-2 grid size-9 place-items-center rounded-control text-ink-3 hover:bg-sunken hover:text-ink">
          <X size={18} />
        </button>
      </header>
      <form
        className="px-5 pt-4"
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
          autoFocus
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
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-3 pb-6">
        {log.length ? <Timeline notes={log} /> : <p className="text-[14px] text-ink-3">아직 처리 기록이 없어요</p>}
      </div>
    </dialog>
  );
}

/** 점과 선으로 이은 기록 */
function Timeline({ notes }: { notes: Note[] }) {
  return (
    <ol className="text-[14px]">
      {notes.map((n, i) => {
        const last = i === notes.length - 1;
        return (
          <li key={i} className="relative grid grid-cols-[16px_1fr] gap-x-3 pb-3.5 last:pb-0">
            {!last ? <span className="absolute top-[18px] bottom-0 left-[7px] w-px bg-line" aria-hidden /> : null}
            <span className="mt-[5px] size-[15px] rounded-full border-2 border-ink-3 bg-surface" aria-hidden />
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
