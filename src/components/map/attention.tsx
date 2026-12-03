import { ClipboardPen, HandHelping, HeartPulse, MapPin, Phone, WatchIcon, WifiOff } from "lucide-react";
import { NOW, TODAY, centerTodo, type Elder } from "@/lib/dummy";

const KIND = {
  heart: { icon: HeartPulse, tag: "주의" },
  zone: { icon: MapPin, tag: "안심구역 이탈" },
  help: { icon: HandHelping, tag: "도움 요청" },
  off: { icon: WatchIcon, tag: "벗어 두심" },
  lost: { icon: WifiOff, tag: "연결 끊김" },
} as const;

/** 확인할 일: 아직 아무도 연락하지 않은 일(크게) + 센터가 연락하기로 한 일(작게) */
export function Attention({ waiting, handling }: { waiting: Elder[]; handling: Elder[] }) {
  const count = waiting.length + 1; // + 어르신과 상관없는 일(평가 대비)
  return (
    <section aria-labelledby="todo-h" className="rounded-[20px] bg-surface p-5">
      <header className="flex items-baseline gap-3 pb-3">
        <h2 id="todo-h" className="text-[22px] font-bold tracking-[-0.02em]">
          아직 연락 전인 일 <span className="text-caution">{count}</span>
        </h2>
        <p className="text-[14px] text-ink-3">먼저 생긴 일부터 · 「기관이 연락할게요」를 누르면 「연락 중인 일」로 옮겨져요</p>
        <p className="ml-auto text-[14px] text-ink-3">
          {TODAY} {NOW} 기준
        </p>
      </header>

      <ul className="grid grid-cols-[1fr_1fr_1fr_212px] gap-3">
        {waiting.map((x) => (
          <WaitingCard key={x.id} elder={x} />
        ))}
        <li className="flex flex-col rounded-2xl bg-sunken px-4 py-3.5">
          <span className="flex w-fit items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-[13px] font-semibold text-ink-2">
            <ClipboardPen size={14} />
            평가 대비
          </span>
          <p className="mt-2.5 text-[15px] leading-snug font-semibold">{centerTodo.say}</p>
          <p className="mt-1 flex items-baseline gap-1">
            <span className="text-[32px] leading-none font-bold tracking-[-0.03em]">{centerTodo.figure}</span>
            <span className="text-[14px] text-ink-3">{centerTodo.unit}</span>
          </p>
          <p className="mt-1 text-[13px] text-ink-3">{centerTodo.sub}</p>
          <a href="#records" className="mt-auto pt-3 text-[14px] font-semibold text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
            기록 쓰러 가기
          </a>
        </li>
      </ul>

      <div className="mt-3 flex items-center gap-4 rounded-2xl bg-sunken py-2 pr-2 pl-4">
        <h3 className="shrink-0 text-[14px] font-semibold text-ink-2">
          연락 중인 일 <span className="text-ink-3">{handling.length}</span>
        </h3>
        <ul className="grid flex-1 grid-cols-3 gap-2">
          {handling.map((x) => (
            <HandlingRow key={x.id} elder={x} />
          ))}
        </ul>
      </div>
    </section>
  );
}

function WaitingCard({ elder: x }: { elder: Elder }) {
  const it = x.item!;
  const { icon: Icon, tag } = KIND[it.kind];
  return (
    <li className="flex flex-col rounded-2xl bg-plate px-4 py-3.5 text-on-plate">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-baseline gap-1.5">
          <span className="text-[19px] font-bold tracking-[-0.02em]">{x.name}</span>
          <span className="text-[14px] text-on-plate-2">{x.age}세</span>
        </span>
        <span className="flex gap-1.5">
          <span
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-semibold ${
              it.kind === "heart" ? "bg-caution text-white" : "bg-plate-2 text-on-plate"
            }`}
          >
            <Icon size={14} strokeWidth={2.2} />
            {tag}
          </span>
          <span className="rounded-full bg-plate-2 px-2.5 py-1 text-[13px] text-on-plate-2">
            {x.place === "out" ? "외출 중" : "센터에 계심"}
          </span>
        </span>
      </div>

      <div className="mt-2.5 flex items-end justify-between gap-3">
        <p className="text-[16px] leading-snug font-semibold">{it.say}</p>
        {it.figure ? (
          <p className="flex shrink-0 items-baseline gap-1">
            <span className={`text-[36px] leading-none font-bold tracking-[-0.03em] ${it.kind === "heart" ? "text-caution-on-dark" : ""}`}>
              {it.figure.value}
            </span>
            <span className="text-[13px] text-on-plate-2">{it.figure.unit}</span>
          </p>
        ) : null}
      </div>
      <p className="mt-1 text-[13px] text-on-plate-2">{it.sub} · 담당 {x.manager}</p>

      <div className="mt-3 flex gap-2">
        <button type="button" className="h-10 flex-1 rounded-control bg-brand px-3 text-[14px] font-semibold text-ink transition-colors hover:bg-[#F26A0E]">
          기관이 연락할게요
        </button>
        <button type="button" className="flex h-10 items-center gap-1.5 rounded-control bg-plate-2 px-3 text-[14px] font-medium text-on-plate transition-colors hover:bg-[#4a4842]">
          <Phone size={15} />
          가족
        </button>
      </div>
    </li>
  );
}

function HandlingRow({ elder: x }: { elder: Elder }) {
  const it = x.item!;
  const { icon: Icon, tag } = KIND[it.kind];
  const tone =
    it.kind === "off" ? "bg-off-tint text-off" : it.kind === "lost" ? "bg-sunken text-ink-2" : "bg-sunken text-ink-2";
  return (
    <li className="flex items-center gap-3 rounded-xl bg-surface px-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2">
          <span className="text-[15px] font-semibold">{x.name}</span>
          <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold ${tone}`}>
            <Icon size={12} strokeWidth={2.2} />
            {tag}
          </span>
        </p>
        <p className="truncate text-[13px] text-ink-3">{it.say}</p>
      </div>
      <button type="button" className="h-8 shrink-0 rounded-control bg-sunken px-3 text-[13px] font-semibold text-ink-2 transition-colors hover:bg-line hover:text-ink">
        연락함
      </button>
    </li>
  );
}
