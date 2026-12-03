import { ChevronDown, HandHelping, HeartPulse, MapPin, WatchIcon, WifiOff } from "lucide-react";
import { NOW, TODAY, type Elder } from "@/lib/dummy";

const KIND = {
  heart: { icon: HeartPulse, tag: "주의" },
  zone: { icon: MapPin, tag: "안심구역 이탈" },
  help: { icon: HandHelping, tag: "도움 요청" },
  off: { icon: WatchIcon, tag: "벗어 두심" },
  lost: { icon: WifiOff, tag: "연결 끊김" },
} as const;

type Groups = { check: Elder[]; other: Elder[]; offline: Elder[] };
type Props = { groups: Groups; selectedId: string | null; onSelect: (id: string) => void };

/** 어르신 목록 (기능정의서 6-3): 확인할 일 있는 분(처리 전 먼저) / 그 밖(마지막 수신 오래된 순) / 지도에 없는 분 */
export function ElderList({ groups, selectedId, onSelect }: Props) {
  const waiting = groups.check.filter((x) => x.item?.stage === "처리 전").length;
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
        <Group title="확인할 일이 있는 분" count={groups.check.length} hint={`연락 전 ${waiting}분`}>
          {groups.check.map((x) => (
            <CheckRow key={x.id} elder={x} selected={x.id === selectedId} onSelect={onSelect} />
          ))}
        </Group>

        <Group title="그 밖의 분" count={groups.other.length} hint="심박을 늦게 받은 분이 위에" quiet>
          {groups.other.map((x) => (
            <QuietRow key={x.id} elder={x} selected={x.id === selectedId} onSelect={onSelect} />
          ))}
        </Group>

        <Group title="지도에 없는 분" count={groups.offline.length} hint="위치를 못 받고 있어요">
          {groups.offline.map((x) => (
            <CheckRow key={x.id} elder={x} selected={x.id === selectedId} onSelect={onSelect} />
          ))}
        </Group>
      </div>

      <p className="bg-sunken px-5 py-2.5 text-[13px] text-ink-3">
        {TODAY} {NOW} 기준 · 맡으신 어르신 {groups.check.length + groups.other.length + groups.offline.length}분
      </p>
    </section>
  );
}

function FilterButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="flex h-8 items-center gap-1 rounded-control bg-sunken px-2.5 text-[14px] text-ink-2 transition-colors hover:bg-line hover:text-ink"
    >
      {label}
      <ChevronDown size={15} className="text-ink-3" />
    </button>
  );
}

function Group({ title, count, hint, quiet, children }: { title: string; count: number; hint?: string; quiet?: boolean; children: React.ReactNode }) {
  return (
    <div className="pt-4">
      <h2 className="flex items-baseline gap-2 px-2 pb-2 text-[16px] font-bold tracking-[-0.01em]">
        {title}
        <span className="text-ink-3">{count}</span>
        {hint ? <span className="ml-auto text-[13px] font-normal text-ink-3">{hint}</span> : null}
      </h2>
      <ul className={`flex flex-col ${quiet ? "rounded-2xl bg-sunken/70 p-1" : "gap-1.5"}`}>{children}</ul>
    </div>
  );
}

/** 확인할 일 있는 줄. 연락 전(처리 전)은 반전 판에 문장으로, 연락 중(처리 중)은 옅은 면에 한 줄로. */
function CheckRow({ elder: x, selected, onSelect }: { elder: Elder; selected: boolean; onSelect: (id: string) => void }) {
  const it = x.item!;
  const plate = it.stage === "처리 전";
  const { icon: Icon, tag } = KIND[it.kind];
  const surface = plate
    ? "bg-plate text-on-plate hover:bg-plate-2"
    : it.kind === "lost"
      ? "hatch-lost bg-sunken hover:bg-line"
      : it.kind === "off"
        ? "bg-off-tint hover:bg-[#e3ebf8]"
        : "bg-sunken hover:bg-line";
  const tagLook = plate
    ? it.kind === "heart"
      ? "bg-caution text-white"
      : "bg-plate-2 text-on-plate"
    : it.kind === "off"
      ? "bg-surface text-off"
      : "bg-surface text-ink-2";

  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(x.id)}
        aria-pressed={selected}
        className={`w-full rounded-2xl px-4 py-3 text-left transition-colors ${surface} ${
          selected ? "ring-2 ring-brand ring-offset-2 ring-offset-surface" : ""
        }`}
      >
        <span className="flex items-center gap-2">
          <span className="text-[16px] font-bold">{x.name}</span>
          <span className={`text-[13px] ${plate ? "text-on-plate-2" : "text-ink-3"}`}>{x.age}세</span>
          <span className={`ml-auto flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold ${tagLook}`}>
            <Icon size={13} strokeWidth={2.2} />
            {tag}
          </span>
        </span>

        {plate ? (
          <>
            <span className="mt-1.5 flex items-end justify-between gap-3">
              <span className="text-[15px] leading-snug font-semibold">{it.say}</span>
              {it.figure ? (
                <span className="flex shrink-0 items-baseline gap-1">
                  <span className={`text-[26px] leading-none font-bold tracking-[-0.03em] ${it.kind === "heart" ? "text-caution-on-dark" : ""}`}>
                    {it.figure.value}
                  </span>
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

/** 정상인 줄: 흐리게. 숫자에는 무엇인지 붙인다. */
function QuietRow({ elder: x, selected, onSelect }: { elder: Elder; selected: boolean; onSelect: (id: string) => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(x.id)}
        aria-pressed={selected}
        className={`grid w-full grid-cols-[1fr_auto] items-center gap-x-3 rounded-xl px-3 py-2 text-left transition-colors ${
          selected ? "bg-brand-tint" : "hover:bg-surface"
        }`}
      >
        <span className="flex items-baseline gap-1.5">
          <span className={`text-[15px] ${selected ? "font-bold text-ink" : "font-semibold text-ink-2"}`}>{x.name}</span>
          <span className="text-[12px] text-ink-3">{x.age}세</span>
        </span>
        <span className="text-[13px] text-ink-3">
          심박 <span className="font-semibold text-ink-2">{x.bpm}</span> · {x.lastRx} 받음
        </span>
        <span className="col-span-2 truncate text-[13px] text-ink-3">{x.placeLine}</span>
      </button>
    </li>
  );
}
