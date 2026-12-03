import { ChevronDown, HandHelping, HeartPulse } from "lucide-react";
import { NOW, PLACE, TODAY, type Elder } from "@/lib/dummy";

type Groups = { urgent: Elder[]; rest: Elder[]; offline: Elder[] };
type Props = { groups: Groups; selectedId: string | null; onSelect: (id: string) => void };

/** 어르신 목록: 연락이 필요한 어르신 / 나머지(워치·있는 곳·심박 표) / 위치를 못 받는 어르신 */
export function ElderList({ groups, selectedId, onSelect }: Props) {
  const waiting = groups.urgent.filter((x) => x.item?.stage === "처리 전").length;
  const total = groups.urgent.length + groups.rest.length + groups.offline.length;
  return (
    <section className="flex w-[400px] shrink-0 flex-col overflow-hidden rounded-[20px] bg-surface" aria-label="어르신 목록">
      <div className="flex items-center gap-2 px-4 pt-4 pb-3">
        <FilterButton label="담당자 전체" />
        <FilterButton label="서비스 전체" />
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-[14px] text-ink-2">
          <input type="checkbox" className="size-4 accent-brand" />
          오늘 오시는 분
        </label>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-4">
        {groups.urgent.length ? (
          <Group title="연락이 필요한 어르신" count={groups.urgent.length} hint={waiting ? `${waiting}명은 아직 연락 전` : undefined}>
            <ul className="flex flex-col gap-1.5">
              {groups.urgent.map((x) => (
                <UrgentRow key={x.id} elder={x} selected={x.id === selectedId} onSelect={onSelect} />
              ))}
            </ul>
          </Group>
        ) : null}

        <Group title="나머지 어르신" count={groups.rest.length} hint="심박을 늦게 받은 순">
          <Table elders={groups.rest} selectedId={selectedId} onSelect={onSelect} />
        </Group>

        {groups.offline.length ? (
          <Group title="위치를 못 받는 어르신" count={groups.offline.length} hint="워치 연결 끊김">
            <Table elders={groups.offline} selectedId={selectedId} onSelect={onSelect} />
          </Group>
        ) : null}
      </div>

      <p className="bg-sunken px-5 py-2.5 text-[13px] text-ink-3">
        {TODAY} {NOW} 기준 · 맡으신 어르신 {total}명
      </p>
    </section>
  );
}

function FilterButton({ label }: { label: string }) {
  return (
    <button type="button" className="flex h-8 items-center gap-1 rounded-control bg-sunken px-2.5 text-[14px] text-ink-2 transition-colors hover:bg-line hover:text-ink">
      {label}
      <ChevronDown size={15} className="text-ink-3" />
    </button>
  );
}

function Group({ title, count, hint, children }: { title: string; count: number; hint?: string; children: React.ReactNode }) {
  return (
    <div className="pt-4">
      <h2 className="flex items-baseline gap-1.5 px-2 pb-2 text-[16px] font-bold tracking-[-0.01em]">
        {title}
        <span className="text-ink-3">{count}명</span>
        {hint ? <span className="ml-auto text-[13px] font-normal text-ink-3">{hint}</span> : null}
      </h2>
      {children}
    </div>
  );
}

/** 센터에 알림이 오는 일(심박 주의 · 도움 요청). 연락 전은 반전 판에 문장으로, 연락 중은 옅은 면에 한 줄로. */
function UrgentRow({ elder: x, selected, onSelect }: { elder: Elder; selected: boolean; onSelect: (id: string) => void }) {
  const it = x.item!;
  const plate = it.stage === "처리 전";
  const heart = it.kind === "heart";
  const Icon = heart ? HeartPulse : HandHelping;
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(x.id)}
        aria-pressed={selected}
        className={`w-full rounded-2xl px-4 py-3 text-left transition-colors ${plate ? "bg-plate text-on-plate hover:bg-plate-2" : "bg-sunken hover:bg-line"} ${
          selected ? "ring-2 ring-brand ring-offset-2 ring-offset-surface" : ""
        }`}
      >
        <span className="flex items-center gap-2">
          <span className="text-[16px] font-bold">{x.name}</span>
          <span className={`text-[13px] ${plate ? "text-on-plate-2" : "text-ink-3"}`}>{x.age}세</span>
          <span
            className={`ml-auto flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold ${
              plate ? (heart ? "bg-caution text-white" : "bg-plate-2 text-on-plate") : "bg-surface text-ink-2"
            }`}
          >
            <Icon size={13} strokeWidth={2.2} />
            {heart ? "주의" : "도움 요청"}
          </span>
        </span>
        {plate ? (
          <>
            <span className="mt-1.5 flex items-end justify-between gap-3">
              <span className="text-[15px] leading-snug font-semibold">{it.say}</span>
              {it.figure ? (
                <span className="flex shrink-0 items-baseline gap-1">
                  <span className={`text-[26px] leading-none font-bold tracking-[-0.03em] ${heart ? "text-caution-on-dark" : ""}`}>{it.figure.value}</span>
                  <span className="text-[12px] text-on-plate-2">{it.figure.unit}</span>
                </span>
              ) : null}
            </span>
            <span className="mt-1 block text-[13px] text-on-plate-2">{it.sub} · 아직 연락 전</span>
          </>
        ) : (
          <span className="mt-0.5 block text-[13px] text-ink-3">
            {it.say} · <span className="text-ink-2">센터에서 연락 중</span>
          </span>
        )}
      </button>
    </li>
  );
}

const COLS = "grid grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_88px] gap-x-3";

/** 나머지: 이름 · 있는 곳(위치 받은 시각) · 심박(심박 받은 시각). 워치를 벗으셨거나 끊기면 심박 칸이 그 상태를 말한다. */
function Table({ elders, selectedId, onSelect }: { elders: Elder[]; selectedId: string | null; onSelect: (id: string) => void }) {
  return (
    <div className="rounded-2xl bg-sunken/70 p-1">
      <p className={`${COLS} px-3 pt-1.5 pb-1 text-[12px] text-ink-3`}>
        <span>이름</span>
        <span>있는 곳</span>
        <span className="text-right">심박</span>
      </p>
      <ul className="flex flex-col">
        {elders.map((x) => (
          <TableRow key={x.id} elder={x} selected={x.id === selectedId} onSelect={onSelect} />
        ))}
      </ul>
    </div>
  );
}

function TableRow({ elder: x, selected, onSelect }: { elder: Elder; selected: boolean; onSelect: (id: string) => void }) {
  const look = x.heart === "off" ? "bg-off-tint" : x.heart === "lost" ? "hatch-lost bg-surface/60" : "";
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(x.id)}
        aria-pressed={selected}
        className={`${COLS} w-full items-start rounded-xl px-3 py-2 text-left transition-colors ${
          selected ? "bg-brand-tint" : look || "hover:bg-surface"
        }`}
      >
        <span className="flex min-w-0 items-baseline gap-1.5">
          <span className={`truncate text-[15px] ${selected ? "font-bold text-ink" : "font-semibold text-ink-2"}`}>{x.name}</span>
          <span className="text-[12px] text-ink-3">{x.age}세</span>
        </span>

        <span className="min-w-0">
          <span className="flex items-baseline gap-1.5 text-[14px]">
            <span className="shrink-0 font-semibold text-ink-2">{PLACE[x.place]}</span>
            <span className="truncate text-[13px] text-ink-3">{x.placeNote}</span>
          </span>
          <span className="block text-[12px] text-ink-3">{x.locRx} 받음</span>
        </span>

        <span className="text-right">
          {x.heart === "off" ? (
            <>
              <span className="block text-[14px] font-semibold text-off">벗어 두심</span>
              <span className="block text-[12px] text-off">{x.heartSince}부터</span>
            </>
          ) : x.heart === "lost" ? (
            <>
              <span className="block text-[14px] font-semibold text-ink-2">연결 끊김</span>
              <span className="block text-[12px] text-ink-3">{x.lastRx} 받음</span>
            </>
          ) : (
            <>
              <span className="block text-[14px] text-ink-2">
                <span className="font-semibold">{x.bpm}</span> <span className="text-[12px] text-ink-3">BPM</span>
              </span>
              <span className="block text-[12px] text-ink-3">{x.lastRx} 받음</span>
            </>
          )}
        </span>
      </button>
    </li>
  );
}
