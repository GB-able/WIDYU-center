"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Elder, Note } from "@/lib/dummy";

/** 처음에 보이는 처리 기록 수. 넘으면 「모두 보기」로 편다. */
const SHOWN = 2;

/** 처리 기록: 메모 쓰기 + 기록(최근 것이 위). 빈 메모는 남기지 않는다. */
export function Log({ elder: x, onLog }: { elder: Elder; onLog: (id: string, text: string) => void }) {
  const [text, setText] = useState("");
  const memo = text.trim();
  const log = [...x.item!.log].reverse();
  const [all, setAll] = useState(false);
  const more = log.length - SHOWN;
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
      {log.length ? (
        <div className="mt-4">
          <Timeline notes={all ? log : log.slice(0, SHOWN)} />
          {/* 심박 기록 보기와 같은 꼴의 더보기 */}
          {more > 0 ? (
            <button
              type="button"
              onClick={() => setAll((v) => !v)}
              aria-expanded={all}
              className="mt-3 flex h-9 w-full items-center justify-center gap-0.5 rounded-control bg-sunken text-[13px] font-semibold text-ink-2 transition-colors hover:bg-line hover:text-ink"
            >
              {all ? "접기" : `처리 기록 ${more}건 더 보기`}
              <ChevronDown size={15} className={all ? "rotate-180" : ""} />
            </button>
          ) : null}
        </div>
      ) : (
        <p className="mt-3 text-[14px] text-ink-3">아직 처리 기록이 없어요</p>
      )}
    </section>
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
