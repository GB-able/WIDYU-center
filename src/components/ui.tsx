"use client";

// 화면 여러 곳에서 같이 쓰는 작은 조각. 규칙은 DESIGN.md Components.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, HeartPulse, MapPinOff, createLucideIcon } from "lucide-react";

// 화면을 연 때부터 지난 초. 실시간 심박처럼 초마다 바뀌는 곳이 같은 시계를 본다(사전 렌더는 0).
const T0 = Date.now();
const everySecond = (fn: () => void) => {
  const t = setInterval(fn, 1000);
  return () => clearInterval(t);
};
export const useSeconds = () => useSyncExternalStore(everySecond, () => Math.floor((Date.now() - T0) / 1000), () => 0);

/** 넓은 화면(1600px 이상)인지. 좁으면 메뉴와 어르신 목록이 접힌 채로 시작한다. 첫 화면(사전 렌더)은 넓다고 본다. */
const WIDE = "(min-width: 1600px)";
const watchWide = (fn: () => void) => {
  const m = matchMedia(WIDE);
  m.addEventListener("change", fn);
  return () => m.removeEventListener("change", fn);
};
export const useWide = () => useSyncExternalStore(watchWide, () => matchMedia(WIDE).matches, () => true);

/** 화면 너비에 따라 저절로 접히고, 한 번 손으로 접거나 펴면 그대로 두는 접힘 상태 */
export function useFold() {
  const wide = useWide();
  const [pref, setPref] = useState<boolean | null>(null);
  return [pref ?? !wide, setPref] as const;
}

/** lucide Watch + 위치 아이콘(MapPinOff)처럼 빗금. lucide에 WatchOff가 없다 */
const WatchOff = createLucideIcon("WatchOff", [
  ["path", { d: "M14.05 17.64A6 6 0 0 1 6.36 9.95M9.95 6.36A6 6 0 0 1 17.64 14.05", key: "w1" }],
  ["path", { d: "m16.13 7.66-.81-4.05a2 2 0 0 0-2-1.61h-2.68a2 2 0 0 0-2 1.61l-.38 1.97", key: "w2" }],
  ["path", { d: "m7.88 16.36.8 4a2 2 0 0 0 2 1.61h2.72a2 2 0 0 0 2-1.61l.3-1.5", key: "w3" }],
  ["path", { d: "m2 2 20 20", key: "w4" }],
]);

/** 연락이 필요한 이유(확인할 일 종류)의 아이콘과 짧은 이름. 목록 줄 · 태그에서 같이 쓴다. */
export const REASON = {
  heart: { icon: HeartPulse, label: "심박 주의" },
  off: { icon: WatchOff, label: "미착용" },
  lost: { icon: MapPinOff, label: "위치 확인 안 됨" },
} as const;

const TAG_TONE = {
  plain: "bg-sunken text-ink-2",
  caution: "bg-surface text-caution",
  off: "bg-off-tint text-off",
  picked: "bg-plate-2 text-on-plate",
  /** 상태변화기록의 나쁨 쪽 값 (흰 줄 · 검은 판 위) */
  bad: "bg-brand-tint text-brand-ink",
  pickedBad: "bg-plate-2 text-brand-on-dark",
  /** 어르신 명단의 이용 종료 (12/12: 다른 상태와 확실히 다르게) */
  ended: "bg-ink-3 text-surface",
  /** 인수인계 글의 어르신 태그 (누르면 지도로) */
  brand: "bg-brand-tint text-brand-ink",
} as const;

/** 태그: 상황 · 착용 · 안심구역 같은 짧은 말. 캡슐 12px 600. */
export function Tag({ tone = "plain", className = "", children }: { tone?: keyof typeof TAG_TONE; className?: string; children: React.ReactNode }) {
  return <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 text-[12px] leading-5 font-semibold whitespace-nowrap ${TAG_TONE[tone]} ${className}`}>{children}</span>;
}

/** 가로로 넘기는 줄. 넘칠 때만 양쪽에 넘기기 버튼이 보인다. */
export function Scroller({ label, children, className = "mb-2", gap = "gap-1" }: { label: string; children: React.ReactNode; className?: string; gap?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ l: false, r: false });
  const check = () => {
    const el = ref.current;
    if (!el) return;
    const l = el.scrollLeft > 1;
    const r = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setEdge((e) => (e.l === l && e.r === r ? e : { l, r }));
  };
  useEffect(() => {
    const ro = new ResizeObserver(check);
    ro.observe(ref.current!);
    return () => ro.disconnect();
  }, []);
  // 안의 칸이 늘거나 줄어도(노선 추가 등) 다시 잰다
  useEffect(check);
  const go = (d: number) => ref.current?.scrollBy({ left: d * 160, behavior: "smooth" });
  const arrow = "absolute inset-y-0 grid w-12 items-center from-canvas from-50% to-transparent";
  const btn = "grid size-7 place-items-center rounded-full bg-surface text-ink-2 hover:text-ink";
  return (
    <div className={`relative min-w-0 ${className}`}>
      <div ref={ref} onScroll={check} role="radiogroup" aria-label={label} className={`flex overflow-x-auto [scrollbar-width:none] ${gap}`}>
        {children}
      </div>
      {edge.l ? (
        <span className={`${arrow} left-0 justify-start bg-gradient-to-r`}>
          <button type="button" onClick={() => go(-1)} aria-label="앞으로 넘기기" className={btn}>
            <ChevronLeft size={16} />
          </button>
        </span>
      ) : null}
      {edge.r ? (
        <span className={`${arrow} right-0 justify-end bg-gradient-to-l`}>
          <button type="button" onClick={() => go(1)} aria-label="뒤로 넘기기" className={btn}>
            <ChevronRight size={16} />
          </button>
        </span>
      ) : null}
    </div>
  );
}

export function FilterButton({ label }: { label: string }) {
  return (
    <button type="button" className="flex h-8 items-center gap-1 rounded-control bg-surface px-2.5 text-[14px] text-ink-2 transition-colors hover:bg-surface/70 hover:text-ink">
      {label}
      <ChevronDown size={15} className="text-ink-3" />
    </button>
  );
}


/** 밑줄 탭 줄: 화면 맨 위, 폭 전체에 옅은 선. 안에 TabButton을 넣는다. */
export function Tabs({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="tablist" aria-label={label} className="mt-3 mr-4 mb-4 flex shrink-0 gap-7 border-b border-line-strong">
      {children}
    </div>
  );
}

/** 표(DESIGN.md Table): 고정 칸 너비, 숫자 tabular. TD는 48px 줄 + 아래 옅은 선. */
export const TABLE = "w-full table-fixed border-collapse text-[14px] tabular-nums";
export const TD = "h-12 px-3.5 whitespace-nowrap border-b border-line/70";

/** 밑줄 탭 (12/7 시안 A): 화면 폭 전체에 옅은 선, 고른 탭만 굵게 + 아래 검은 2px 줄. 개수는 작은 배지(미작성은 빨강). */
export function TabButton({ on, onClick, label, count = 0, countLabel, caution }: { on: boolean; onClick: () => void; label: string; count?: number; countLabel?: string; caution?: boolean }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={on}
      onClick={onClick}
      className={`-mb-px flex items-center gap-1.5 px-0.5 py-3 text-[16px] transition-colors ${on ? "font-bold text-ink shadow-[inset_0_-2px_0_var(--color-ink)]" : "text-ink-3 hover:text-ink"}`}
    >
      {label}
      {count ? (
        <span className={`rounded-full px-[7px] text-[13px] leading-5 font-semibold tabular-nums ${caution ? "bg-caution-tint text-caution" : "bg-line text-ink-2"}`}>
          <span className="sr-only">{countLabel} </span>
          {count}
        </span>
      ) : null}
    </button>
  );
}

/** 아래 가운데 토스트. 사라지는 동안에도 마지막 글을 들고 있어 빈 알약이 보이지 않는다. fixed는 오른쪽 페이지 위에서도 보이게 */
export function Toast({ msg, fixed = false }: { msg: string | null; fixed?: boolean }) {
  const [last, setLast] = useState(msg);
  if (msg && msg !== last) setLast(msg);
  return (
    <p role="status" className={`pointer-events-none ${fixed ? "fixed" : "absolute"} bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-plate px-4 py-2 text-[14px] text-on-plate transition-opacity duration-200 ${msg ? "opacity-100" : "opacity-0"}`}>
      {msg ?? last}
    </p>
  );
}

/** 오른쪽 페이지 맨 아래 저장 (오른쪽 정렬, 글자 너비만큼). 막혔으면 회색 + 이유를 글자로 */
export const SAVE = "h-12 rounded-control bg-brand-strong px-8 text-[15px] font-bold text-white transition-colors hover:bg-brand-strong-hover disabled:bg-line disabled:font-medium disabled:text-ink-3";
/** 고르기 칸 (라디오). 고른 칸은 진한 판, blocked는 흐리게 두고 누르면 토스트로 이유 */
export const RADIO = (on: boolean, blocked = false) =>
  `h-10 rounded-control px-3.5 text-[14px] transition-colors ${on ? "bg-plate font-semibold text-on-plate" : blocked ? "cursor-not-allowed bg-surface text-ink-3/60" : "bg-surface text-ink-2 hover:text-ink"}`;
/** 입력 칸 */
export const FIELD = "h-10 rounded-control bg-surface px-3 text-[14px] tabular-nums outline-none focus:outline-2 focus:outline-ink";
