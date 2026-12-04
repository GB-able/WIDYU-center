"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { KIND_LABEL, type Elder, type Note } from "@/lib/dummy";

/**
 * 처리 기록: 메모 쓰기 + 기록(최근 것이 위). 빈 메모는 남기지 않는다.
 * 어르신 정보 창 오른쪽에 붙어 옆으로 펼쳐진다. 정보 창 「처리 기록 보기」로 열고 닫는다. Esc로도 닫힌다.
 */
export function LogSheet({ elder: x, onLog, onClose }: { elder: Elder; onLog: (id: string, text: string) => void; onClose: () => void }) {
  const [text, setText] = useState("");
  const memo = text.trim();
  const log = [...x.item!.log].reverse();
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <aside
      aria-labelledby="log-h"
      className="absolute top-4 left-[372px] z-20 flex max-h-[calc(100%-32px)] w-[min(360px,calc(100%-388px))] flex-col overflow-hidden rounded-[18px] bg-surface shadow-float transition-[translate,opacity] duration-200 ease-out starting:-translate-x-6 starting:opacity-0 motion-reduce:transition-none"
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
        <button type="button" onClick={onClose} aria-label="처리 기록 닫기" title="닫기 (Esc)" className="-mr-2 grid size-9 place-items-center rounded-control text-ink-3 hover:bg-sunken hover:text-ink">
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
    </aside>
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
