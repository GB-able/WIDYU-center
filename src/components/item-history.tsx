"use client";

import { createContext, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  Clock,
  HeartPulse,
  Info,
  Maximize2,
  Minimize2,
} from "lucide-react";
import {
  HeartChart,
  HeartRange,
  WINDOW,
  type HeartPt,
} from "@/components/heart-chart";
import { HeartBadge } from "@/components/heart-badge";
import { REASON, useSeconds } from "@/components/ui";
import {
  EVERY,
  KIND_LABEL,
  NOW,
  PAST_ITEMS,
  USUAL_BPM,
  clockAt,
  heartAt,
  isHit,
  lastingOf,
  minutesBetween,
  sinceText,
  statusLabel,
  type Elder,
  type Note,
} from "@/lib/dummy";

/**
 * 오른쪽 페이지: 지도 오른쪽 끝에서 밀려 나와 위에서 아래까지 채운다. 정보 창(왼쪽)은 그대로 둔다.
 * 처리 기록 · 심박 기록이 같은 틀을 쓴다. ← 또는 Esc로 닫는다.
 * 지도 위 안내 배너(h-10)까지 덮도록 -top-10으로 올린다. 배너 높이를 바꾸면 같이 바꾼다.
 */
export const PanelWide = createContext(false);

/** 열린 오른쪽 페이지들 (겹쳐 열리면 Esc는 맨 위 것만 닫는다) */
const openPages: object[] = [];
// 크게 보기는 다른 어르신 · 다른 페이지를 눌러 새로 열려도 그대로 둔다. 작게 보기를 눌러야 작아진다.
let lastWide = false;

export function SidePage({
  title,
  sub,
  onClose,
  children,
  top = "-top-10",
  wideMax,
}: {
  title: string;
  sub?: string;
  onClose: () => void;
  children: React.ReactNode;
  /** 위 끝. 기본은 지도(안내 배너까지 덮음) */
  top?: string;
  /** 크게 볼 때 내용 폭(왼쪽 정렬). 크게 보면 짜임이 바뀌는 페이지(심박 기록 · 센터 기록)만 준다. 없으면 크게 보기 버튼도 없다 */
  wideMax?: string;
}) {
  const [wide, setWideState] = useState(!!wideMax && lastWide);
  const setWide = (f: (v: boolean) => boolean) => setWideState((v) => (lastWide = f(v)));
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const me = {};
    openPages.push(me);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && openPages.at(-1) === me && close.current();
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("keydown", esc);
      openPages.splice(openPages.indexOf(me), 1);
    };
  }, []);
  const Icon = wide ? Minimize2 : Maximize2;
  return (
    <aside
      aria-label={title}
      className={`absolute bottom-0 right-0 z-30 flex ${top} ${wide ? "left-0 border-l border-line" : "w-[min(440px,calc(100%-376px))] shadow-float"} flex-col bg-canvas transition-transform duration-250 ease-out starting:translate-x-full motion-reduce:transition-none`}
    >
      <header className="flex items-center gap-2 border-b border-line px-3 py-3">
        <button
          type="button"
          onClick={onClose}
          aria-label={`${title} 닫기`}
          title="닫기 (Esc)"
          className="grid size-9 shrink-0 place-items-center rounded-control text-ink-2 hover:bg-surface hover:text-ink"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="min-w-0">
          <h2 className="text-[16px] font-bold tracking-[-0.02em]">{title}</h2>
          {sub ? <p className="truncate text-[13px] text-ink-3">{sub}</p> : null}
        </div>
        {wideMax ? (
          <button
            type="button"
            onClick={() => setWide((v) => !v)}
            aria-pressed={wide}
            className="ml-auto flex h-8 shrink-0 items-center gap-1.5 rounded-control bg-surface px-2.5 text-[13px] font-medium text-ink-2 hover:bg-line hover:text-ink"
          >
            <Icon size={14} />
            {wide ? "작게 보기" : "크게 보기"}
          </button>
        ) : null}
      </header>
      <PanelWide.Provider value={wide}>
        {wide ? <div className={`flex min-h-0 w-full flex-1 flex-col ${wideMax}`}>{children}</div> : children}
      </PanelWide.Provider>
    </aside>
  );
}

type Item = NonNullable<Elder["item"]>;

/** 타임라인 맨 처음 줄: 일이 생긴 때 */
const startText = (kind: Item["kind"]) =>
  kind === "heart"
    ? "심박 주의가 시작됐어요"
    : `${KIND_LABEL[kind]}으로 확인할 일이 생겼어요`;

/** 무엇을 위한 처리인지: 처리 내용 · 시작 시각 · 상황 · 어르신 · 담당자. 지금 처리 기록과 지난 처리 기록이 같이 쓴다. */
function Facts({
  kind,
  detail,
  start,
  status,
  statusTerm = "지금 상황",
  elder: x,
  caution = false,
  wait = false,
}: {
  kind: Item["kind"];
  detail: string;
  start: React.ReactNode;
  status: string;
  statusTerm?: string;
  elder: Elder;
  caution?: boolean;
  wait?: boolean;
}) {
  const Icon = REASON[kind].icon;
  return (
    <dl className="grid grid-cols-[72px_1fr] gap-x-3 gap-y-2.5 text-[14px] tabular-nums">
      <dt className="pt-px text-ink-3">처리 내용</dt>
      <dd>
        <span
          className={`flex items-center gap-1.5 text-[16px] font-bold ${caution ? "text-caution" : ""}`}
        >
          <Icon size={17} strokeWidth={2.4} className="shrink-0" aria-hidden />
          {KIND_LABEL[kind]}
        </span>
        <span className="mt-0.5 block text-ink-2">{detail}</span>
      </dd>
      <dt className="text-ink-3">시작 시각</dt>
      <dd className="text-ink">{start}</dd>
      <dt className="text-ink-3">{statusTerm}</dt>
      <dd className={`font-semibold ${wait ? "text-caution" : "text-ink"}`}>
        {status}
      </dd>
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
export function LogSheet({
  elder: x,
  onLog,
  onClose,
}: {
  elder: Elder;
  onLog: (id: string, text: string) => void;
  onClose: () => void;
}) {
  const it = x.item!;
  const [text, setText] = useState("");
  // 지난 처리 기록: null = 지금 처리 기록, "list" = 지난 기록 목록, 숫자 = 그 기록의 타임라인. ←와 Esc는 한 단계씩 돌아온다.
  const [past, setPast] = useState<null | "list" | number>(null);
  const memo = text.trim();
  const pasts = x.past ?? PAST_ITEMS; // live는 이분의 끝난 일, demo는 고정 예시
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
    const p = pasts[past];
    return (
      <SidePage title="지난 처리 기록" onClose={() => setPast("list")}>
        <section
          aria-label="무엇을 위한 처리였나요"
          className="mx-3 mt-3 rounded-box bg-surface px-4 py-4"
        >
          <Facts
            kind={p.kind as Item["kind"]}
            detail={p.note}
            start={`${p.day} ${p.at}`}
            status={p.end}
            statusTerm="결과"
            elder={x}
          />
        </section>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <Timeline
            notes={[
              { at: p.at, text: startText(p.kind as Item["kind"]) },
              ...p.log.map((n) => ({ ...n, by: n.by ?? x.manager })),
            ]}
          />
        </div>
      </SidePage>
    );
  }
  if (past === "list")
    return (
      <SidePage title="지난 처리 기록" onClose={() => setPast(null)}>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
        <ul className="rounded-box bg-surface px-2 py-1 text-[14px] tabular-nums">
          {pasts.map((p, i) => {
            const PastIcon = REASON[p.kind as Item["kind"]].icon;
            return (
              <li
                key={p.day + p.at + p.kind}
                className="border-b border-line last:border-b-0"
              >
                <button
                  type="button"
                  onClick={() => setPast(i)}
                  className="flex w-full items-center gap-3 rounded-control px-2 py-3.5 text-left transition-colors hover:bg-sunken"
                >
                  <PastIcon
                    size={18}
                    className="shrink-0 text-ink-3"
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">
                      {KIND_LABEL[p.kind]}
                    </span>
                    <span className="block text-[13px] text-ink-3">
                      {p.day} · {p.note}
                    </span>
                  </span>
                  <span className="shrink-0 text-[13px] text-ink-2">
                    {p.end}
                  </span>
                  <ChevronRight size={16} className="shrink-0 text-ink-3" />
                </button>
              </li>
            );
          })}
        </ul>
        </div>
      </SidePage>
    );
  return (
    <SidePage title="처리 기록" onClose={onClose}>
      <section
        aria-label="무엇을 위한 처리인가요"
        className="mx-3 mt-3 rounded-box bg-surface px-4 py-4"
      >
        <Facts
          kind={it.kind}
          caution={caution}
          detail={
            it.kind === "heart"
              ? done
                ? it.sub
                : `${x.bpm ?? "—"} BPM · ${it.sub}`
              : `${it.say} · ${it.sub}`
          }
          start={
            <>
              {sinceText(it)}
              {done ? (
                ""
              ) : (
                <span className="text-ink-3">
                  {" "}
                  · {lastingOf(it)}
                </span>
              )}
            </>
          }
          status={statusLabel(it.status, it.kind)}
          wait={it.status === "확인 필요"}
          elder={x}
        />
        {pasts.length ? <button
          type="button"
          onClick={() => setPast("list")}
          className="mt-4 flex h-9 w-full items-center justify-center gap-0.5 rounded-control bg-sunken text-[13px] font-semibold text-ink-2 transition-colors hover:bg-line hover:text-ink"
        >
          지난 처리 기록 보기
          <span className="ml-1 font-normal text-ink-3 tabular-nums">
            {pasts.length}
          </span>
          <ChevronRight size={15} />
        </button> : null}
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
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              send();
            }
          }}
          rows={1}
          placeholder="통화 내용이나 한 일을 적어 주세요"
          // 한 줄일 때는 버튼(h-10)과 같은 높이로 가운데, 길어지면 위로 늘어난다(최대 8줄쯤)
          className="block max-h-40 min-h-10 min-w-0 flex-1 resize-none rounded-control bg-surface px-3 py-2.5 text-[14px] leading-5 field-sizing-content placeholder:text-ink-3 focus:outline-2 focus:outline-ink"
        />
        <button
          type="submit"
          className="h-10 shrink-0 rounded-control bg-brand-strong px-3 text-[13px] font-bold text-white transition-colors hover:bg-brand-strong-hover"
        >
          메모 남기기
        </button>
      </form>
    </SidePage>
  );
}

/**
 * 심박 기록 (structure.md 4-4): 지금 사건(심박 주의 하나)만 보인다. 버튼 없음.
 *   위: 지금 심박(5초마다 바뀜, 하트가 그 박자로 뜀. 주의면 빨강, 평소 범위면 보라) | 최초 심박 주의 정보(BPM · 시각)
 *       그 아래 범위 막대: 평소 범위 · 이번 사건의 최저~최고 · 지금
 *   가운데: 심박 그래프(1분 30초 창, 5초마다 한 점을 곡선으로, 좌우로 끌기)
 *   아래: 주의 심박 이력 타일(주의로 판별된 심박 · 시각 · 그때 위치). 누르면 그래프가 그 심박을 가운데로
 */
export function HeartSheet({
  elder: x,
  onClose,
}: {
  elder: Elder;
  onClose: () => void;
}) {
  const since = x.heartSince ?? NOW;
  const s = useSeconds();
  const bpm0 = x.bpm ?? 0;
  const t0 = minutesBetween(since, NOW) * 60; // 기준 시각은 사건 시작 뒤 몇 초인지
  // 사건 시작부터 지금까지 5초에 한 점(새 심박이 올 때만 숫자 · 그래프가 바뀐다)
  const pts: HeartPt[] = Array.from(
    { length: Math.floor((t0 + s) / EVERY) + 1 },
    (_, i) => {
      const t = i * EVERY;
      const v = heartAt(bpm0, since, t);
      return { t, at: clockAt(since, t), bpm: v, hit: isHit(v) };
    },
  );
  const now = pts[pts.length - 1].bpm;
  const over = now > USUAL_BPM[1];
  const bpms = pts.map((p) => p.bpm);
  // 이번 사건 안에서 주의로 잡힌 심박. 최근 것부터
  const hits = pts.filter((p) => p.hit).reverse();
  // 그래프 창의 끝(null = 지금을 따라감)과 이력에서 고른 점. 이력 타일을 누르면 그 점이 그래프 가운데로 온다.
  const [viewEnd, setViewEnd] = useState<number | null>(null);
  const [mark, setMark] = useState<number | null>(null);
  const [more, setMore] = useState(20); // 이력은 최근 것부터 20개씩
  const chart = useRef<HTMLDivElement>(null);
  const focus = (t: number) => {
    setMark(t);
    const e = t + WINDOW / 2;
    setViewEnd(e >= pts[pts.length - 1].t ? null : Math.max(e, WINDOW));
    chart.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  return (
    <SidePage title="심박 기록" sub={`${x.name} · 실시간`} onClose={onClose} wideMax="max-w-[1240px]">
      <div className="@container min-h-0 flex-1 overflow-y-auto px-5 pt-5 pb-6">
        {/* 크게 볼 때: 왼쪽 지금 심박 · 그래프(그래프 글자가 커지지 않게 폭 고정), 오른쪽 주의 심박 이력 두 줄 */}
        <div className="@4xl:grid @4xl:grid-cols-[minmax(0,480px)_minmax(0,1fr)] @4xl:items-start @4xl:gap-10">
        <div className="rounded-box bg-surface p-4">
        {/* 지금 심박 | 최초 심박 주의 정보, 아래에 이번 사건의 범위 막대 (12/4 시안 확정) */}
        <section
          aria-label="지금 심박"
          className="grid grid-cols-[1fr_136px] items-center gap-5"
        >
          <div className="flex items-center gap-[18px]">
            <HeartBadge state="caution" bpm={now} size={76} />
            <span className="flex items-baseline gap-1.5">
              <span
                className={`text-[44px] leading-none font-bold tracking-[-0.03em] tabular-nums ${over ? "text-caution" : "text-ink"}`}
              >
                {now}
              </span>
              <span className="text-[14px] text-ink-3">BPM</span>
              <span className="sr-only">{over ? "주의" : "평소 범위"}</span>
            </span>
          </div>
          <dl className="grid grid-cols-[16px_1fr] items-center gap-x-2 gap-y-1.5 text-[15px] leading-[22px] text-ink-2 tabular-nums">
            <dt className="col-span-2 mb-0.5 text-[12px] leading-4 text-ink-3">
              최초 심박 주의 정보
            </dt>
            <HeartPulse
              size={16}
              strokeWidth={1.8}
              className="text-ink-3"
              aria-hidden
            />
            <dd>
              {pts[0].bpm} <span className="text-[12px] text-ink-3">BPM</span>
            </dd>
            <Clock
              size={16}
              strokeWidth={1.8}
              className="text-ink-3"
              aria-hidden
            />
            <dd>{clockAt(since, 0)}</dd>
          </dl>
        </section>
        <HeartRange
          now={now}
          low={Math.min(...bpms)}
          high={Math.max(...bpms)}
        />

        <div
          ref={chart}
          className="mt-7 mb-1 flex h-7 scroll-mt-4 items-center justify-between"
        >
          <h3 className="text-[16px] font-bold">심박 그래프</h3>
          {viewEnd === null ? (
            <span className="flex items-center gap-1.5 text-[12px] text-ink-3">
              <span className="relative flex size-2">
                <span className="absolute inset-0 rounded-full bg-caution/50 motion-safe:animate-ping" />
                <span className="relative size-2 rounded-full bg-caution" />
              </span>
              실시간
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setViewEnd(null)}
              className="flex h-7 items-center gap-0.5 rounded-full bg-plate pr-2 pl-3 text-[12px] font-semibold text-on-plate"
            >
              지금으로
              <ChevronRight size={14} />
            </button>
          )}
        </div>
        <HeartChart
          pts={pts}
          viewEnd={viewEnd}
          onView={setViewEnd}
          mark={mark}
          label={`심박 그래프. 이번 사건 ${since}부터, 평소 범위 60~90, 지금 ${now} BPM. 좌우 버튼이나 끌기, 가로 스크롤로 앞쪽을 볼 수 있어요`}
        />

        </div>
        <div>
        <div className="mt-6 mb-2 flex items-baseline justify-between @4xl:mt-0">
          <h3 className="text-[16px] font-bold">주의 심박 이력</h3>
          <span className="text-[12px] text-ink-3 tabular-nums">
            총 주의 <b className="font-semibold text-ink-2">{hits.length}회</b>
          </span>
        </div>
        {/* 주의로 잡힌 심박 하나가 타일 하나: 배지 · BPM · 시각 / 그때 위치 · 주소 */}
        <ol className="flex flex-col gap-1.5 text-[14px] tabular-nums @4xl:grid @4xl:grid-cols-2">
          {hits.slice(0, more).map((h) => {
            const sub = mark === h.t ? "text-on-plate-2" : "text-ink-3";
            return (
              <li key={h.t}>
                <button
                  type="button"
                  onClick={() => focus(h.t)}
                  aria-pressed={mark === h.t}
                  title="그래프에서 보기"
                  className={`block w-full rounded-row px-3.5 py-3 text-left transition-colors ${mark === h.t ? "bg-plate text-on-plate" : "bg-surface hover:bg-line"}`}
                >
                  {/* 12/7 시안 E5: 빨강은 느낌표 배지만(움직임 없음), 숫자 · 글자는 먹색. 숫자 · 시각 한 줄 / 위치 한 줄(길면 두 줄까지) */}
                  <span className="flex items-center gap-3">
                    <HeartBadge state="caution" bpm={h.bpm} size={44} still dark={mark === h.t} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-1">
                        <b className="text-[20px] leading-none font-bold tracking-[-0.01em]">{h.bpm}</b>
                        <span className={`text-[12px] ${sub}`}>BPM</span>
                        <span className={`ml-auto text-[13px] ${mark === h.t ? "text-on-plate" : "text-ink-2"}`}>{h.at}</span>
                      </span>
                      <span className={`mt-1.5 flex items-start gap-1.5 text-[12px] leading-[18px] ${sub}`}>
                        <svg width="15" height="15" viewBox="0 0 24 24" className="mt-px shrink-0 opacity-80" aria-hidden>
                          <path fill="currentColor" fillRule="evenodd" d="M12 1.5a8.5 8.5 0 0 0-8.5 8.5c0 5.4 5.9 10.9 7.7 12.4a1.25 1.25 0 0 0 1.6 0c1.8-1.5 7.7-7 7.7-12.4A8.5 8.5 0 0 0 12 1.5Zm0 5.25a3.25 3.25 0 1 0 0 6.5 3.25 3.25 0 0 0 0-6.5Z" />
                        </svg>
                        <span className="line-clamp-2">
                          {x.item?.sub} · {x.address}
                        </span>
                      </span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        {hits.length > more ? (
          <button
            type="button"
            onClick={() => setMore((m) => m + 20)}
            className="mt-2 flex h-10 w-full items-center justify-center rounded-box text-[14px] font-semibold text-ink-2 hover:bg-surface hover:text-ink"
          >
            이전 이력 더 보기{" "}
            <span className="ml-1 font-normal text-ink-3 tabular-nums">
              {hits.length - more}
            </span>
          </button>
        ) : null}

        <p className="mt-4 flex gap-1.5 text-[13px] text-ink-3">
          <Info size={14} className="mt-0.5 shrink-0" />
          진단이 아니에요. 그분의 평소 심박과 다른 흐름을 알려 드려요.
        </p>
        </div>
        </div>
      </div>
    </SidePage>
  );
}

/** 점과 선으로 이은 기록. 사람이 쓴 메모(「~했어요」로 끝나지 않는 글)는 흰 상자. 출결 히스토리도 같이 쓴다 */
const isMemo = (n: Note) => !!n.by && !n.text.startsWith("상황을") && !/(했어요|고쳤어요|넣었어요|뺐어요|바꿨어요)( · .*)?$/.test(n.text);

export function Timeline({ notes }: { notes: Note[] }) {
  return (
    <ol className="text-[14px]">
      {notes.map((n, i) => {
        const last = i === notes.length - 1;
        return (
          <li
            key={i}
            className="relative grid grid-cols-[16px_1fr] gap-x-3 pb-3.5 last:pb-0"
          >
            {!last ? (
              <span
                className="absolute top-5 -bottom-[5px] left-[7px] w-px bg-line"
                aria-hidden
              />
            ) : null}
            <span
              className="relative mt-[5px] size-[15px] rounded-full border-2 border-ink-3 bg-surface"
              aria-hidden
            />
            <span>
              <span className="text-[13px] text-ink-3 tabular-nums">
                {n.at}
                {n.by ? ` · ${n.by}` : ""}
              </span>
              <span
                className={`block ${isMemo(n) ? "mt-1 rounded-control bg-surface px-3 py-2 text-ink" : "text-ink-2"}`}
              >
                {n.text}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
