import { ChevronDown, HandHelping, HeartPulse, MapPin, WatchIcon, WifiOff } from "lucide-react";
import type { Elder } from "@/lib/dummy";

type Props = {
  groups: { check: Elder[]; other: Elder[]; offline: Elder[] };
  selectedId: string | null;
  onSelect: (id: string) => void;
};

export function ElderList({ groups, selectedId, onSelect }: Props) {
  const total = groups.check.length + groups.other.length + groups.offline.length;
  return (
    <section className="flex w-[392px] shrink-0 flex-col border-r border-line bg-surface" aria-label="어르신 목록">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <FilterButton label="담당자 전체" />
        <FilterButton label="서비스 전체" />
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-[14px] text-ink-2">
          <input type="checkbox" className="size-4 accent-brand" />
          오늘 오시는 분
        </label>
      </div>

      <div className="flex-1 overflow-y-auto pb-6">
        <Group title="확인할 일이 있는 분" count={groups.check.length}>
          <ul className="flex flex-col gap-1.5 px-3">
            {groups.check.map((x) => (
              <CheckRow key={x.id} elder={x} selected={x.id === selectedId} onSelect={onSelect} />
            ))}
          </ul>
        </Group>

        <Group title="그 밖의 분" count={groups.other.length} hint="마지막 수신 오래된 순">
          <ul className="px-3">
            {groups.other.map((x) => (
              <QuietRow key={x.id} elder={x} selected={x.id === selectedId} onSelect={onSelect} />
            ))}
          </ul>
        </Group>

        <Group title="지도에 없는 분" count={groups.offline.length} hint="위치를 못 받고 있어요">
          <ul className="flex flex-col gap-1.5 px-3">
            {groups.offline.map((x) => (
              <CheckRow key={x.id} elder={x} selected={x.id === selectedId} onSelect={onSelect} />
            ))}
          </ul>
        </Group>

        <p className="px-7 pt-5 text-[13px] text-ink-3">맡으신 어르신 {total}분</p>
      </div>
    </section>
  );
}

function FilterButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="flex h-8 items-center gap-1 rounded-control border border-line px-2.5 text-[14px] text-ink-2 transition-colors hover:border-line-strong hover:text-ink"
    >
      {label}
      <ChevronDown size={15} className="text-ink-3" />
    </button>
  );
}

function Group({ title, count, hint, children }: { title: string; count: number; hint?: string; children: React.ReactNode }) {
  return (
    <div className="pt-5">
      <h2 className="flex items-baseline gap-2 px-7 pb-2.5 text-[14px] font-semibold text-ink">
        {title}
        <span className="font-medium text-ink-3">{count}</span>
        {hint ? <span className="ml-auto text-[13px] font-normal text-ink-3">{hint}</span> : null}
      </h2>
      {children}
    </div>
  );
}

/** 확인할 일 있는 줄. 처리 전은 반전 판, 처리 중은 흰 바탕. */
function CheckRow({ elder: x, selected, onSelect }: { elder: Elder; selected: boolean; onSelect: (id: string) => void }) {
  const plate = x.item?.stage === "처리 전";
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(x.id)}
        aria-pressed={selected}
        className={`group grid w-full grid-cols-[1fr_auto] items-center gap-x-3 rounded-panel px-4 py-3 text-left transition-[background-color,box-shadow] ${
          plate
            ? "bg-plate text-on-plate hover:bg-plate-2"
            : x.heart === "lost"
              ? "hatch-lost border border-line-strong bg-surface hover:bg-sunken/70"
              : x.heart === "off"
                ? "border border-dashed border-off/60 bg-surface hover:bg-off-tint/60"
                : "border border-line bg-surface hover:bg-sunken/70"
        } ${selected ? "ring-2 ring-brand ring-offset-2 ring-offset-surface" : ""}`}
      >
        <span className="flex items-baseline gap-1.5">
          <span className="text-[16px] font-semibold">{x.name}</span>
          <span className={`text-[13px] ${plate ? "text-on-plate-2" : "text-ink-3"}`}>{x.age}세</span>
        </span>
        <StateTag elder={x} plate={plate} />
        <span className={`col-span-2 mt-1 flex items-center justify-between gap-2 text-[13px] ${plate ? "text-on-plate-2" : "text-ink-3"}`}>
          <span className="truncate">{x.placeLine}</span>
          <span className="shrink-0">
            {x.item?.stage} · {x.item?.since}부터
          </span>
        </span>
      </button>
    </li>
  );
}

function StateTag({ elder: x, plate }: { elder: Elder; plate: boolean }) {
  const base = "flex items-center gap-1.5 text-[14px] font-semibold";
  if (x.heart === "caution")
    return (
      <span className={`${base} ${plate ? "text-caution-on-dark" : "text-caution"}`}>
        <HeartPulse size={16} strokeWidth={2.2} />
        주의 · <span className="text-[16px]">{x.bpm}</span> BPM
      </span>
    );
  if (x.heart === "off")
    return (
      <span className={`${base} text-off`}>
        <WatchIcon size={16} strokeWidth={2} />
        벗어 두심
      </span>
    );
  if (x.heart === "lost")
    return (
      <span className={`${base} text-ink-2`}>
        <WifiOff size={16} strokeWidth={2} />
        연결 끊김
      </span>
    );
  const Icon = x.place === "out" ? MapPin : HandHelping;
  return (
    <span className={`${base} ${plate ? "text-on-plate" : "text-ink"}`}>
      <Icon size={16} strokeWidth={2} />
      {x.place === "out" ? "안심구역 이탈" : "도움 요청"}
    </span>
  );
}

/** 정상인 줄: 흐리게, 한 줄로. */
function QuietRow({ elder: x, selected, onSelect }: { elder: Elder; selected: boolean; onSelect: (id: string) => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(x.id)}
        aria-pressed={selected}
        className={`grid h-10 w-full grid-cols-[96px_1fr_auto] items-center gap-2 rounded-control px-4 text-left text-[14px] transition-colors ${
          selected ? "bg-brand-tint text-ink" : "text-ink-3 hover:bg-sunken/70 hover:text-ink-2"
        }`}
      >
        <span className="flex items-baseline gap-1">
          <span className={`text-[15px] ${selected ? "font-semibold text-ink" : "font-medium text-ink-2"}`}>{x.name}</span>
          <span className="text-[12px]">{x.age}</span>
        </span>
        <span className="truncate">{x.placeLine}</span>
        <span className="flex w-[72px] items-baseline justify-end gap-1">
          <span className="text-ink-2">{x.bpm}</span>
          <span className="text-[12px]">{x.lastRx}</span>
        </span>
      </button>
    </li>
  );
}
