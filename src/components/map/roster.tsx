import { House } from "lucide-react";
import type { Elder } from "@/lib/dummy";

/** 센터에 계신 분: 출석판처럼 이름표로. 정상인 분은 흐리게, 확인할 일 있는 분은 상태가 보이게. */
export function Roster({ present, absent }: { present: Elder[]; absent: Elder[] }) {
  return (
    <section aria-labelledby="present-h" className="flex min-h-0 flex-col rounded-[20px] bg-surface p-5">
      <header className="flex items-baseline gap-3 pb-3">
        <h2 id="present-h" className="text-[22px] font-bold tracking-[-0.02em]">
          센터에 계신 분 {present.length}
        </h2>
        <p className="text-[14px] text-ink-3">오늘 출석 기준 · 심박을 늦게 받은 분이 앞에</p>
      </header>

      <ul className="grid flex-1 auto-rows-min grid-cols-[repeat(auto-fill,minmax(168px,1fr))] gap-2 overflow-y-auto">
        {present.map((x) => (
          <Tag key={x.id} elder={x} />
        ))}
      </ul>

      <div className="mt-3 flex items-center gap-3 rounded-2xl bg-sunken px-4 py-3">
        <h3 className="text-[14px] font-semibold text-ink-2">
          오늘 안 오신 분 <span className="text-ink-3">{absent.length}</span>
        </h3>
        {absent.map((x) => (
          <span key={x.id} className="flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-[14px] text-ink-2">
            <House size={14} className="text-ink-3" />
            {x.name}
            <span className="text-[13px] text-ink-3">집에 계심</span>
          </span>
        ))}
      </div>
    </section>
  );
}

function Tag({ elder: x }: { elder: Elder }) {
  const k = x.item?.kind;
  const base = "flex h-14 w-full flex-col justify-center rounded-xl px-3 text-left transition-colors";
  const look =
    x.item?.stage === "처리 전"
      ? "bg-plate text-on-plate hover:bg-plate-2"
      : k === "off"
        ? "bg-off-tint outline outline-1 -outline-offset-1 outline-dashed outline-off/50 hover:bg-[#e3ebf8]"
        : k === "lost"
          ? "hatch-lost bg-sunken hover:bg-line"
          : k === "help"
            ? "bg-sunken hover:bg-line"
            : "bg-sunken/60 hover:bg-sunken";

  const dark = x.item?.stage === "처리 전";
  const quiet = !x.item;
  return (
    <li>
      <button type="button" className={`${base} ${look}`}>
        <span className="flex items-baseline gap-1">
          <span className={`text-[15px] font-semibold ${quiet ? "text-ink-2" : ""}`}>{x.name}</span>
          <span className={`text-[12px] ${dark ? "text-on-plate-2" : "text-ink-3"}`}>{x.age}</span>
        </span>
        <span className={`text-[13px] ${dark ? "text-on-plate-2" : "text-ink-3"}`}>
          <TagLine elder={x} />
        </span>
      </button>
    </li>
  );
}

function TagLine({ elder: x }: { elder: Elder }) {
  switch (x.item?.kind) {
    case "heart":
      return (
        <>
          <b className="font-semibold text-caution-on-dark">주의 · 심박 {x.bpm}</b>
        </>
      );
    case "zone":
      return <>밖에 계심 · 24분째</>;
    case "help":
      return <b className="font-semibold text-ink-2">도움 요청 · 13:31</b>;
    case "off":
      return <b className="font-semibold text-off">벗어 두심 · 11:58부터</b>;
    case "lost":
      return <b className="font-semibold text-ink-2">연결 끊김 · 11:40</b>;
    default:
      return (
        <>
          심박 {x.bpm} · {x.lastRx} 받음
        </>
      );
  }
}
