import { ChevronRight, MapPin, Phone, WatchIcon, X } from "lucide-react";
import { PLACE, STATUSES, type Elder, type Status } from "@/lib/dummy";

type Props = { elder: Elder; onClose: () => void; onStatus: (id: string, status: Status) => void };

/** 고른 어르신: 심박 요약 + 위치·워치·연락처 + 확인할 일 지금 상황 */
export function ElderPanel({ elder: x, onClose, onStatus }: Props) {
  const it = x.item;
  return (
    <aside className="absolute top-3 left-3 z-20 max-h-[calc(100%-24px)] w-[344px] overflow-y-auto rounded-[18px] bg-surface shadow-float" aria-label={`${x.name} 어르신 정보`}>
      <header className="flex items-start justify-between px-5 pt-4 pb-3">
        <div>
          <h2 className="flex items-baseline gap-1.5 text-[20px] font-bold tracking-[-0.02em]">
            {x.name}
            <span className="text-[14px] font-normal text-ink-3">{x.age}세</span>
          </h2>
          <p className="mt-1 flex gap-1.5">
            <span className="rounded-full bg-sunken px-2 py-0.5 text-[12px] text-ink-2">담당 {x.manager}</span>
            <span className="rounded-full bg-sunken px-2 py-0.5 text-[12px] text-ink-2">{x.service}</span>
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="닫기" className="-mr-2 grid size-9 place-items-center rounded-control text-ink-3 hover:bg-sunken hover:text-ink">
          <X size={18} />
        </button>
      </header>

      <HeartSummary elder={x} />

      {it ? (
        <section className="mx-3 mt-2 rounded-xl bg-sunken p-3" aria-label="지금 상황">
          <p className="px-1 text-[14px] font-semibold">{it.say}</p>
          <p className="px-1 text-[13px] text-ink-3">{it.sub}</p>
          <div className="mt-2.5 grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="지금 상황">
            {STATUSES.map((s) => {
              const on = it.status === s;
              return (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => onStatus(x.id, s)}
                  className={`h-9 rounded-control text-[13px] font-semibold transition-colors ${
                    on ? (s === "확인 필요" ? "bg-plate text-on-plate" : "bg-ink text-on-plate") : "bg-surface text-ink-2 hover:text-ink"
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      <dl className="flex flex-col gap-3 px-5 py-4 text-[14px]">
        <Row icon={<MapPin size={16} />} term="지금 위치">
          <span className="text-ink">
            {PLACE[x.place]} · {x.placeNote}
          </span>
          {x.address ? <span className="block text-[13px] text-ink-3">{x.address}</span> : null}
          <span className="block text-[13px] text-ink-3">{x.locRx}에 받음</span>
        </Row>
        <Row icon={<WatchIcon size={16} />} term="워치">
          <span className="text-ink">{x.heart === "off" ? `벗어 두심 · ${x.heartSince}부터` : x.heart === "lost" ? "연결 끊김" : "차고 계심"}</span>
        </Row>
        <Row icon={<Phone size={16} />} term="연락처">
          <span className="block text-ink">{x.phone}</span>
          <span className="block text-[13px] text-ink-3">본인</span>
          <span className="mt-1.5 block text-ink">{x.family.phone}</span>
          <span className="block text-[13px] text-ink-3">
            가족 대표 · {x.family.name} ({x.family.relation})
          </span>
        </Row>
      </dl>

      <footer className="bg-sunken/60 px-3 py-3">
        <button type="button" className="flex h-10 w-full items-center justify-center gap-1 rounded-control bg-surface text-[14px] font-semibold text-ink-2 hover:text-ink">
          상세 보기
          <ChevronRight size={16} />
        </button>
      </footer>
    </aside>
  );
}

function HeartSummary({ elder: x }: { elder: Elder }) {
  if (x.heart === "caution")
    return (
      <button type="button" className="mx-3 flex w-[calc(100%-24px)] items-end justify-between rounded-xl bg-plate px-4 py-3.5 text-left text-on-plate hover:bg-plate-2">
        <span>
          <span className="block text-[14px] font-semibold text-caution-on-dark">주의 · 평소와 다른 심박</span>
          <span className="mt-0.5 block text-[13px] text-on-plate-2">{x.lastRx}에 받음</span>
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
      <div className={`mx-3 rounded-xl px-4 py-3.5 ${x.heart === "off" ? "bg-off-tint" : "hatch-lost bg-sunken"}`}>
        <span className="block text-[14px] font-semibold text-ink">지금은 심박을 볼 수 없어요</span>
        <span className={`block text-[13px] ${x.heart === "off" ? "text-off" : "text-ink-2"}`}>
          {x.heart === "off" ? `워치를 벗어 두셨어요 · ${x.heartSince}부터` : `워치 연결이 끊겼어요 · 마지막 수신 ${x.lastRx}`}
        </span>
      </div>
    );
  return (
    <button type="button" className="mx-3 flex w-[calc(100%-24px)] items-center justify-between rounded-xl bg-sunken px-4 py-3 text-left hover:bg-line/60">
      <span className="text-[13px] text-ink-3">심박 · {x.lastRx}에 받음</span>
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
