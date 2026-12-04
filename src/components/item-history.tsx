"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronRight, Info } from "lucide-react";
import { REASON } from "@/components/ui";
import { HEART_PAST, KIND_LABEL, NOW, PAST_ITEMS, TODAY, lasting, sinceText, statusLabel, type Elder, type Note } from "@/lib/dummy";

/**
 * 오른쪽 페이지: 지도 오른쪽 끝에서 밀려 나와 위에서 아래까지 채운다. 정보 창(왼쪽)은 그대로 둔다.
 * 처리 기록 · 심박 기록이 같은 틀을 쓴다. ← 또는 Esc로 닫는다.
 * 지도 위 안내 배너(h-10)까지 덮도록 -top-10으로 올린다. 배너 높이를 바꾸면 같이 바꾼다.
 */
function SidePage({ title, sub, onClose, children }: { title: string; sub?: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <aside
      aria-label={title}
      className="absolute -top-10 bottom-0 right-0 z-30 flex w-[min(420px,calc(100%-376px))] flex-col bg-surface shadow-float transition-transform duration-250 ease-out starting:translate-x-full motion-reduce:transition-none"
    >
      <header className="flex items-center gap-2 border-b border-line px-3 py-3">
        <button type="button" onClick={onClose} aria-label={`${title} 닫기`} title="닫기 (Esc)" className="grid size-9 shrink-0 place-items-center rounded-control text-ink-2 hover:bg-sunken hover:text-ink">
          <ArrowLeft size={18} />
        </button>
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold tracking-[-0.02em]">{title}</h2>
          {sub ? <p className="truncate text-[13px] text-ink-3">{sub}</p> : null}
        </div>
      </header>
      {children}
    </aside>
  );
}

type Item = NonNullable<Elder["item"]>;

/** 타임라인 맨 처음 줄: 일이 생긴 때 */
const startText = (kind: Item["kind"]) => (kind === "heart" ? "심박 주의가 시작됐어요" : `${KIND_LABEL[kind]}으로 확인할 일이 생겼어요`);

/** 무엇을 위한 처리인지: 처리 내용 · 시작 시각 · 상황 · 어르신 · 담당자. 지금 처리 기록과 지난 처리 기록이 같이 쓴다. */
function Facts({ kind, detail, start, status, statusTerm = "지금 상황", elder: x, caution = false, wait = false }: { kind: Item["kind"]; detail: string; start: React.ReactNode; status: string; statusTerm?: string; elder: Elder; caution?: boolean; wait?: boolean }) {
  const Icon = REASON[kind].icon;
  return (
    <dl className="grid grid-cols-[72px_1fr] gap-x-3 gap-y-2.5 text-[14px] tabular-nums">
      <dt className="pt-px text-ink-3">처리 내용</dt>
      <dd>
        <span className={`flex items-center gap-1.5 text-[16px] font-bold ${caution ? "text-caution" : ""}`}>
          <Icon size={17} strokeWidth={2.4} className="shrink-0" aria-hidden />
          {KIND_LABEL[kind]}
        </span>
        <span className="mt-0.5 block text-ink-2">{detail}</span>
      </dd>
      <dt className="text-ink-3">시작 시각</dt>
      <dd className="text-ink">{start}</dd>
      <dt className="text-ink-3">{statusTerm}</dt>
      <dd className={`font-semibold ${wait ? "text-caution" : "text-ink"}`}>{status}</dd>
      <dt className="text-ink-3">어르신</dt>
      <dd className="text-ink">
        {x.name} {x.age}세 <span className="text-ink-3">· {x.service}</span>
      </dd>
      <dt className="text-ink-3">담당자</dt>
      <dd className="text-ink">{x.manager}</dd>
    </dl>
  );
}

/**
 * 처리 기록 (12/4 채팅창처럼):
 *   위: 무엇을 위한 처리인지(처리 내용 · 시작 시각 · 상황 · 어르신 · 담당자) + 「지난 처리 기록 보기」(같은 페이지 안에서 넘어감)
 *   가운데: 기록(오래된 것부터, 맨 처음은 일이 생긴 때). 열면 맨 아래 최근 기록이 보인다.
 *   아래: 메모 쓰기. Enter로 남기고 Shift+Enter로 줄을 바꾼다. 빈 메모는 남기지 않는다.
 */
export function LogSheet({ elder: x, onLog, onClose }: { elder: Elder; onLog: (id: string, text: string) => void; onClose: () => void }) {
  const it = x.item!;
  const [text, setText] = useState("");
  // 지난 처리 기록: null = 지금 처리 기록, "list" = 지난 기록 목록, 숫자 = 그 기록의 타임라인. ←와 Esc는 한 단계씩 돌아온다.
  const [past, setPast] = useState<null | "list" | number>(null);
  const memo = text.trim();
  const done = it.status === "무사하심";
  const caution = it.kind === "heart" && !done;
  const start: Note = { at: sinceText(it), text: startText(it.kind) };
  const notes = [start, ...it.log];
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [notes.length]);
  const box = useRef<HTMLTextAreaElement>(null);
  // 빈 메모는 남기지 않고 메모 칸으로 커서만 옮긴다(버튼은 늘 주황으로 켜 둔다)
  const send = () => {
    if (!memo) return box.current?.focus();
    onLog(x.id, memo);
    setText("");
  };
  if (typeof past === "number") {
    const p = PAST_ITEMS[past];
    return (
      <SidePage title="지난 처리 기록" onClose={() => setPast("list")}>
        <section aria-label="무엇을 위한 처리였나요" className="border-b border-line px-5 py-4">
          <Facts kind={p.kind as Item["kind"]} detail={p.note} start={`${p.day} ${p.at}`} status={p.end} statusTerm="결과" elder={x} />
        </section>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <Timeline notes={[{ at: p.at, text: startText(p.kind as Item["kind"]) }, ...p.log.map((n) => ({ ...n, by: n.by ?? x.manager }))]} />
        </div>
      </SidePage>
    );
  }
  if (past === "list")
    return (
      <SidePage title="지난 처리 기록" onClose={() => setPast(null)}>
        <ul className="min-h-0 flex-1 overflow-y-auto px-3 py-2 text-[14px] tabular-nums">
          {PAST_ITEMS.map((p, i) => {
            const PastIcon = REASON[p.kind as Item["kind"]].icon;
            return (
              <li key={p.day + p.kind} className="border-b border-line last:border-b-0">
                <button type="button" onClick={() => setPast(i)} className="flex w-full items-center gap-3 rounded-control px-2 py-3.5 text-left transition-colors hover:bg-sunken">
                  <PastIcon size={18} className="shrink-0 text-ink-3" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{KIND_LABEL[p.kind]}</span>
                    <span className="block text-[13px] text-ink-3">
                      {p.day} · {p.note}
                    </span>
                  </span>
                  <span className="shrink-0 text-[13px] text-ink-2">{p.end}</span>
                  <ChevronRight size={16} className="shrink-0 text-ink-3" />
                </button>
              </li>
            );
          })}
        </ul>
      </SidePage>
    );
  return (
    <SidePage title="처리 기록" onClose={onClose}>
      <section aria-label="무엇을 위한 처리인가요" className="border-b border-line px-5 py-4">
        <Facts
          kind={it.kind}
          caution={caution}
          detail={it.kind === "heart" ? (done ? it.sub : `${x.bpm ?? "—"} BPM · ${it.sub}`) : `${it.say} · ${it.sub}`}
          start={
            <>
              {sinceText(it)}
              {done ? "" : <span className="text-ink-3"> · {lasting(it.since, it.day)}</span>}
            </>
          }
          status={statusLabel(it.status, it.kind)}
          wait={it.status === "확인 필요"}
          elder={x}
        />
        <button
          type="button"
          onClick={() => setPast("list")}
          className="mt-4 flex h-9 w-full items-center justify-center gap-0.5 rounded-control bg-sunken text-[13px] font-semibold text-ink-2 transition-colors hover:bg-line hover:text-ink"
        >
          지난 처리 기록 보기
          <span className="ml-1 font-normal text-ink-3 tabular-nums">{PAST_ITEMS.length}</span>
          <ChevronRight size={15} />
        </button>
      </section>

      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <Timeline notes={notes} />
      </div>

      <form
        className="flex items-end gap-2 border-t border-line p-3"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <label htmlFor="memo" className="sr-only">
          메모
        </label>
        <textarea
          id="memo"
          ref={box}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            // 한글 조합 중 Enter는 글자 확정이라 넘긴다
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
          rows={1}
          placeholder="통화 내용이나 한 일을 적어 주세요"
          // 한 줄일 때는 버튼(h-10)과 같은 높이로 가운데, 길어지면 위로 늘어난다(최대 8줄쯤)
          className="block max-h-40 min-h-10 min-w-0 flex-1 resize-none rounded-control bg-sunken px-3 py-2.5 text-[14px] leading-5 field-sizing-content placeholder:text-ink-3 focus:bg-surface focus:outline-2 focus:outline-ink"
        />
        <button type="submit" className="h-10 shrink-0 rounded-control bg-brand px-3 text-[13px] font-bold text-white transition-colors hover:bg-brand-hover">
          메모 남기기
        </button>
      </form>
    </SidePage>
  );
}

/**
 * 심박 기록 (structure.md 4-4): 지금 BPM과 주의, 평소와 다른 기록(지금 것 + 지난 두 건), 진단 아님 안내.
 * 주의일 때만 열 수 있고, 「닫고 처리하기」는 이 페이지를 닫아 정보 창의 지금 상황으로 돌아간다.
 */
export function HeartSheet({ elder: x, onClose }: { elder: Elder; onClose: () => void }) {
  const since = x.heartSince ?? NOW;
  const rows = [{ day: TODAY, at: since, bpm: x.bpm ?? 0, lasted: lasting(since), now: true }, ...HEART_PAST.map((r) => ({ ...r, now: false }))];
  return (
    <SidePage title="심박 기록" sub={`${x.name} · 마지막 수신 ${x.lastRx}`} onClose={onClose}>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-6">
        <div className="flex items-end justify-between rounded-xl bg-caution-tint px-4 py-3">
          <span>
            <span className="block text-[15px] font-bold text-caution">주의 · 평소와 달라요</span>
            <span className="block text-[13px] text-ink-3 tabular-nums">
              {since}부터 {lasting(since)}
            </span>
          </span>
          <span className="flex items-baseline gap-1">
            <span className="text-[32px] leading-none font-bold tracking-[-0.03em] text-caution tabular-nums">{x.bpm ?? "—"}</span>
            <span className="text-[13px] text-ink-3">BPM</span>
          </span>
        </div>

        <h3 className="mt-6 mb-2 text-[13px] font-semibold text-ink-3">평소와 다른 심박</h3>
        <table className="w-full text-[14px] tabular-nums">
          <thead className="sr-only">
            <tr>
              <th>날짜·시각</th>
              <th>BPM</th>
              <th>이어진 시간</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.day + r.at} className="border-b border-line last:border-b-0">
                <td className="py-2.5">
                  <span className={r.now ? "font-semibold" : "text-ink-2"}>{r.now ? "오늘" : r.day}</span> <span className="text-ink-3">{r.at}</span>
                </td>
                <td className={`py-2.5 text-right font-semibold ${r.now ? "text-caution" : "text-ink-2"}`}>
                  {r.bpm} <span className="text-[12px] font-normal text-ink-3">BPM</span>
                </td>
                <td className="w-24 py-2.5 text-right text-ink-3">{r.now ? `${r.lasted} (지금)` : r.lasted}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="mt-5 flex gap-2 rounded-xl bg-sunken px-3.5 py-3 text-[13px] text-ink-2">
          <Info size={15} className="mt-0.5 shrink-0 text-ink-3" />
          진단이 아니에요. 그분의 평소 심박과 다른 흐름을 알려 드려요.
        </p>
      </div>
      <footer className="border-t border-line p-3">
        <button type="button" onClick={onClose} className="h-10 w-full rounded-control bg-brand text-[14px] font-bold text-white transition-colors hover:bg-brand-hover">
          닫고 처리하기
        </button>
      </footer>
    </SidePage>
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
