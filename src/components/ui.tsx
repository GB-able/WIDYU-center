"use client";

// 화면 여러 곳에서 같이 쓰는 작은 조각. 규칙은 DESIGN.md Components.
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

const TAG_TONE = {
  plain: "bg-sunken text-ink-2",
  caution: "bg-surface text-caution",
  off: "bg-off-tint text-off",
  picked: "bg-plate-2 text-on-plate",
} as const;

/** 태그: 상황 · 착용 · 안심구역 같은 짧은 말. 캡슐 12px 600. */
export function Tag({ tone = "plain", className = "", children }: { tone?: keyof typeof TAG_TONE; className?: string; children: React.ReactNode }) {
  return <span className={`rounded-full px-1.5 text-[12px] leading-5 font-semibold whitespace-nowrap ${TAG_TONE[tone]} ${className}`}>{children}</span>;
}

/** 가로로 넘기는 줄. 넘칠 때만 양쪽에 넘기기 버튼이 보인다. */
export function Scroller({ label, children }: { label: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ l: false, r: false });
  const check = () => {
    const el = ref.current;
    if (el) setEdge({ l: el.scrollLeft > 1, r: el.scrollLeft + el.clientWidth < el.scrollWidth - 1 });
  };
  useEffect(() => {
    const ro = new ResizeObserver(check);
    ro.observe(ref.current!);
    return () => ro.disconnect();
  }, []);
  const go = (d: number) => ref.current?.scrollBy({ left: d * 160, behavior: "smooth" });
  const arrow = "absolute top-0 grid h-8 w-12 items-center from-canvas from-50% to-transparent";
  const btn = "grid size-7 place-items-center rounded-full bg-surface text-ink-2 hover:text-ink";
  return (
    <div className="relative mb-2">
      <div ref={ref} onScroll={check} role="radiogroup" aria-label={label} className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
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

