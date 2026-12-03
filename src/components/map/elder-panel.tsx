import { ChevronRight, MapPin, Phone, WatchIcon, X } from "lucide-react";
import type { Elder } from "@/lib/dummy";

/** 고른 어르신: 심박 요약 + 현위치 정보 */
export function ElderPanel({ elder: x, onClose }: { elder: Elder; onClose: () => void }) {
  return (
    <aside
      className="absolute top-4 left-4 z-20 w-[340px] overflow-hidden rounded-panel bg-surface shadow-float"
      aria-label={`${x.name} 어르신 정보`}
    >
      <header className="flex items-start justify-between px-5 pt-4 pb-3">
        <div>
          <h2 className="flex items-baseline gap-1.5 text-[20px] font-bold tracking-[-0.02em]">
            {x.name}
            <span className="text-[14px] font-normal text-ink-3">{x.age}세</span>
          </h2>
          <p className="text-[13px] text-ink-3">
            담당 {x.manager} · {x.service}
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="닫기" className="-mr-2 grid size-9 place-items-center rounded-control text-ink-3 hover:bg-sunken hover:text-ink">
          <X size={18} />
        </button>
      </header>

      <HeartSummary elder={x} />

      <dl className="flex flex-col gap-3 px-5 py-4 text-[14px]">
        <Row icon={<MapPin size={16} />} term="지금 위치">
          <span className="text-ink">{x.placeLine}</span>
          {x.address ? <span className="block text-[13px] text-ink-3">{x.address}</span> : null}
        </Row>
        <Row icon={<WatchIcon size={16} />} term="워치">
          <span className="text-ink">
            {x.heart === "off" ? `벗어 두심 · ${x.heartSince}부터` : x.heart === "lost" ? "연결 끊김" : "착용 중"}
          </span>
          <span className="text-ink-3"> · {x.lastRx} 수신</span>
        </Row>
      </dl>

      {x.item ? (
        <div className="mx-5 mb-4 flex items-center justify-between rounded-control border border-line px-3 py-2.5 text-[14px]">
          <span className="font-medium">{x.item.label}</span>
          <span className="text-[13px] text-ink-3">{x.item.stage}</span>
        </div>
      ) : null}

      <footer className="flex gap-2 border-t border-line px-5 py-4">
        {x.item ? (
          <button type="button" className="h-10 flex-1 rounded-control bg-brand px-3 text-[14px] font-semibold text-ink transition-colors hover:bg-[#F26A0E]">
            확인할 일에서 처리
          </button>
        ) : (
          <button type="button" className="h-10 flex-1 rounded-control bg-ink px-3 text-[14px] font-semibold text-on-plate hover:bg-plate-2">
            상세 보기
          </button>
        )}
        <button type="button" className="flex h-10 items-center gap-1.5 rounded-control border border-line px-3 text-[14px] font-medium text-ink-2 hover:border-line-strong hover:text-ink">
          <Phone size={15} />
          가족 연락처
        </button>
      </footer>
    </aside>
  );
}

function HeartSummary({ elder: x }: { elder: Elder }) {
  if (x.heart === "caution")
    return (
      <button type="button" className="mx-3 flex w-[calc(100%-24px)] items-end justify-between rounded-control bg-plate px-4 py-3.5 text-left text-on-plate hover:bg-plate-2">
        <span>
          <span className="block text-[14px] font-semibold text-caution-on-dark">주의 · 평소와 다른 심박</span>
          <span className="mt-0.5 block text-[13px] text-on-plate-2">{x.heartSince}부터 · 15분째</span>
        </span>
        <span className="flex items-baseline gap-1">
          <span className="text-[40px] leading-none font-bold tracking-[-0.03em]">{x.bpm}</span>
          <span className="text-[13px] text-on-plate-2">BPM</span>
          <ChevronRight size={16} className="ml-1 self-center text-on-plate-2" />
        </span>
      </button>
    );
  if (x.heart === "off" || x.heart === "lost")
    return (
      <div
        className={`mx-3 rounded-control px-4 py-3.5 ${
          x.heart === "off" ? "border border-dashed border-off/60 bg-off-tint" : "hatch-lost border border-line-strong"
        }`}
      >
        <span className="block text-[14px] font-semibold text-ink">지금은 심박을 볼 수 없어요</span>
        <span className={`block text-[13px] ${x.heart === "off" ? "text-off" : "text-ink-2"}`}>
          {x.heart === "off" ? `워치를 벗어 두셨어요 · ${x.heartSince}부터` : `워치 연결이 끊겼어요 · 마지막 수신 ${x.lastRx}`}
        </span>
      </div>
    );
  return (
    <button type="button" className="mx-3 flex w-[calc(100%-24px)] items-center justify-between rounded-control bg-sunken px-4 py-3 text-left hover:bg-line/60">
      <span className="text-[13px] text-ink-3">심박 · {x.lastRx} 수신</span>
      <span className="flex items-baseline gap-1">
        <span className="text-[28px] leading-none font-bold tracking-[-0.02em]">{x.bpm}</span>
        <span className="text-[13px] text-ink-3">BPM</span>
        <ChevronRight size={16} className="ml-1 self-center text-ink-3" />
      </span>
    </button>
  );
}

function Row({ icon, term, children }: { icon: React.ReactNode; term: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[20px_64px_1fr] items-start gap-2">
      <span className="mt-0.5 text-ink-3">{icon}</span>
      <dt className="text-ink-3">{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}
