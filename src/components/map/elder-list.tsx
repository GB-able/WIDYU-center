"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ChevronDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { FilterButton, Scroller, Tag } from "@/components/ui";
import { KIND_LABEL, LONG_CONTACT_MIN, NOW, PLACE, TODAY, contactMinutes, lasting, needsContact, statusLabel, type Elder } from "@/lib/dummy";

/** 있는 곳 거르기. 안심구역 = 센터와 집처럼 등록된 안심구역 안에 계신 분. */
const PLACE_FILTERS = [
  { key: "all", label: "전체", title: "그 밖의 어르신", has: () => true },
  { key: "zone", label: "안심구역", title: "안심구역에 계신 어르신", has: (x: Elder) => x.place === "center" || x.place === "home" },
  { key: "center", label: "센터", title: "센터에 계신 어르신", has: (x: Elder) => x.place === "center" },
  { key: "van", label: "송영 중", title: "송영 중인 어르신", has: (x: Elder) => x.place === "van" },
  { key: "home", label: "집", title: "집에 계신 어르신", has: (x: Elder) => x.place === "home" },
  { key: "out", label: "외출", title: "외출 중인 어르신", has: (x: Elder) => x.place === "out" },
] as const;
type PlaceFilter = (typeof PLACE_FILTERS)[number];

const SORTS = {
  name: { label: "이름순", fn: (a: Elder, b: Elder) => a.name.localeCompare(b.name, "ko") },
  age: { label: "나이 많은 순", fn: (a: Elder, b: Elder) => b.age - a.age },
  manager: { label: "담당자순", fn: (a: Elder, b: Elder) => a.manager.localeCompare(b.manager, "ko") || a.name.localeCompare(b.name, "ko") },
} as const;
type SortKey = keyof typeof SORTS;

type Groups = { urgent: Elder[]; rest: Elder[] };
type Props = { groups: Groups; selectedId: string | null; onSelect: (id: string) => void };

/** 화면이 이만큼 넓으면 목록을 늘 펼쳐 두고, 좁으면 접어 둔다 */
const WIDE = "(min-width: 1600px)";
const watchWide = (fn: () => void) => {
  const m = matchMedia(WIDE);
  m.addEventListener("change", fn);
  return () => m.removeEventListener("change", fn);
};

/**
 * 어르신 목록. 넓은 화면에서는 늘 펼쳐 둔다.
 * 좁은 화면에서는 64px 띠로 접히고, 띠에는 연락이 필요한 어르신만 이름 두 글자로 남는다(누르면 그분을 고름).
 * 띠의 펼치기 버튼을 누르면 목록이 지도 위로 펼쳐지고, 어르신을 고르거나 접기 · Esc로 다시 접힌다.
 */
export function ElderList(props: Props) {
  const wide = useSyncExternalStore(watchWide, () => matchMedia(WIDE).matches, () => true);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);
  if (wide) return <ListPanel {...props} />;
  const { groups, selectedId, onSelect } = props;
  return (
    <div className="relative z-40 flex w-16 shrink-0 flex-col items-center gap-2 border-r border-ink/10 pt-4">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="어르신 목록 펼치기"
        aria-expanded={open}
        title="어르신 목록 펼치기"
        className="mb-2 grid size-10 place-items-center rounded-control text-ink-2 hover:bg-surface/60 hover:text-ink"
      >
        <PanelLeftOpen size={18} />
      </button>
      {groups.urgent.map((x) => {
        const on = x.id === selectedId;
        const wait = x.item?.status === "확인 필요";
        return (
          <button
            key={x.id}
            type="button"
            onClick={() => onSelect(x.id)}
            aria-pressed={on}
            aria-label={`${x.name} 어르신${wait ? " · 확인 필요" : ""}`}
            title={x.name}
            className={`relative grid size-11 place-items-center rounded-full text-[13px] font-semibold transition-colors ${
              on ? "bg-plate text-on-plate" : wait ? "bg-caution-tint text-caution hover:bg-caution-tint-hover" : "bg-surface text-ink-2 hover:text-ink"
            }`}
          >
            {x.name.slice(1)}
            {wait ? <span className="absolute top-0 right-0 size-2.5 rounded-full bg-caution ring-2 ring-canvas" aria-hidden /> : null}
          </button>
        );
      })}
      {open ? (
        <ListPanel
          {...props}
          onSelect={(id) => {
            onSelect(id);
            setOpen(false);
          }}
          onFold={() => setOpen(false)}
          className="absolute inset-y-0 left-0 bg-canvas pl-3 shadow-float"
        />
      ) : null}
    </div>
  );
}

/** 어르신 목록: 연락이 필요한 어르신(확인할 일이 있는 분, 종류 상관없이) / 그 밖의 어르신. */
function ListPanel({ groups, selectedId, onSelect, onFold, className = "" }: Props & { onFold?: () => void; className?: string }) {
  const waiting = groups.urgent.filter((x) => x.item?.status === "확인 필요").length;
  const total = groups.urgent.length + groups.rest.length;
  const [place, setPlace] = useState<PlaceFilter>(PLACE_FILTERS[0]);
  const [sort, setSort] = useState<SortKey>("name");
  const rest = groups.rest.filter(place.has).sort(SORTS[sort].fn);
  return (
    <section className={`flex w-[392px] shrink-0 flex-col overflow-hidden border-r border-ink/10 pt-4 ${className}`} aria-label="어르신 목록">
      <p className="flex items-center gap-3 pt-1 pr-6 pb-3 pl-2 text-[13px] text-ink-3">
        {onFold ? (
          <button type="button" onClick={onFold} aria-label="어르신 목록 접기" title="접기 (Esc)" className="-my-2 -ml-2 grid size-9 place-items-center rounded-control text-ink-2 hover:bg-surface hover:text-ink">
            <PanelLeftClose size={18} />
          </button>
        ) : null}
        <span>
          담당 어르신 <span className="font-semibold text-ink-2 tabular-nums">{total}명</span>
        </span>
        <span className="ml-auto tabular-nums">
          {TODAY} {NOW} 기준
        </span>
      </p>
      <div className="flex items-center gap-2 pr-4 pb-1 pl-1">
        <FilterButton label="담당자 전체" />
        <FilterButton label="서비스 전체" />
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-[14px] text-ink-2">
          <input type="checkbox" className="size-4 accent-brand" />
          오늘 오시는 분
        </label>
      </div>
      <div className="flex-1 overflow-y-auto pr-1.5 pb-4 [scrollbar-gutter:stable]">
        {groups.urgent.length ? (
          <Group title="연락이 필요한 어르신" count={groups.urgent.length} hint={waiting ? `${waiting}명 확인 필요` : undefined}>
            <ul className="flex flex-col gap-2">
              {groups.urgent.map((x) => (
                <ElderRow key={x.id} elder={x} selected={x.id === selectedId} onSelect={onSelect} />
              ))}
            </ul>
          </Group>
        ) : null}

        <Group
          title={place.title}
          count={rest.length}
          aside={
            <label className="relative ml-auto flex items-center text-[13px] font-normal text-ink-2">
              <span className="sr-only">정렬</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                className="h-7 cursor-pointer appearance-none rounded-control bg-transparent pr-6 pl-2 hover:bg-surface"
              >
                {Object.entries(SORTS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-1 text-ink-3" />
            </label>
          }
        >
          <Scroller label="있는 곳">
            {PLACE_FILTERS.map((f) => {
              const n = groups.rest.filter(f.has).length;
              const on = place.key === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setPlace(f)}
                  className={`flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-[13px] whitespace-nowrap transition-colors ${
                    on ? "bg-ink font-semibold text-on-plate" : "text-ink-2 hover:bg-surface"
                  }`}
                >
                  {f.label}
                  <span className={on ? "text-on-plate-2" : "text-ink-3"}>{n}</span>
                </button>
              );
            })}
          </Scroller>
          {rest.length ? (
            <Rows elders={rest} selectedId={selectedId} onSelect={onSelect} />
          ) : (
            <p className="rounded-2xl bg-surface/70 px-4 py-6 text-center text-[14px] text-ink-3">지금 여기에 계신 어르신이 없어요</p>
          )}
        </Group>

      </div>

    </section>
  );
}

function Group({ title, count, hint, aside, children }: { title: string; count: number; hint?: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="pt-4">
      <h2 className="flex items-baseline gap-1.5 px-2 pb-2 text-[16px] font-bold tracking-[-0.01em]">
        {title}
        <span className="text-ink-3">{count}명</span>
        {hint ? <span className="ml-auto text-[13px] font-normal text-ink-3">{hint}</span> : null}
        {aside}
      </h2>
      {children}
    </div>
  );
}

/** 나머지: 흐리게. 이름 · 심박 / 있는 곳. 받은 시각은 정보 패널에만. 워치를 벗으셨거나 끊기면 심박은 — */
function Rows({ elders, selectedId, onSelect }: { elders: Elder[]; selectedId: string | null; onSelect: (id: string) => void }) {
  return (
    <ul className="flex flex-col gap-2">
      {elders.map((x) => (
        <ElderRow key={x.id} elder={x} selected={x.id === selectedId} onSelect={onSelect} />
      ))}
    </ul>
  );
}

/**
 * 어르신 한 줄. 확인할 일이 있는 분도 나머지 분도 같은 틀:
 *   (언제부터 · 무슨 일 · 연락 N분째)
 *   이름 나이 (태그: 지금 상황 · 미착용 · 연결 끊김)        BPM
 *   있는 곳 · 머문 시간
 * 빨강은 심박 주의(맨 윗줄 · BPM)와 15분 넘은 연락만. 확인 필요는 옅은 빨강 면, 고른 줄은 검은 면.
 */
function ElderRow({ elder: x, selected, onSelect }: { elder: Elder; selected: boolean; onSelect: (id: string) => void }) {
  const it = needsContact(x) ? x.item : undefined;
  const wait = it?.status === "확인 필요";
  const open = !!it && it.status !== "무사하심";
  const caution = open && it.kind === "heart";
  const long = !!it && contactMinutes(it) > LONG_CONTACT_MIN;
  const red = selected ? "text-caution-on-dark" : "text-caution";
  const look = selected
    ? "bg-plate text-on-plate"
    : wait
      ? "bg-caution-tint hover:bg-caution-tint-hover"
      : "bg-surface hover:bg-surface/70";
  const sub = selected ? "text-on-plate-2" : "text-ink-3";
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(x.id)}
        aria-pressed={selected}
        className={`grid w-full grid-cols-[1fr_auto] items-center gap-x-3 rounded-xl px-3 py-2.5 text-left transition-colors ${look}`}
      >
        {open ? (
          <span className={`col-span-2 mb-0.5 truncate text-[12px] font-semibold tabular-nums ${caution ? red : selected ? "text-on-plate-2" : "text-ink-2"}`}>
            {it.since}부터 {lasting(it.since)} {caution ? "주의" : `· ${KIND_LABEL[it.kind]}`}
            {long ? <span className={red}> · 연락 {lasting(it.changed!.at)}</span> : null}
          </span>
        ) : null}
        <span className="flex min-w-0 items-baseline gap-1.5">
          <span className={`text-[15px] font-semibold ${selected || it ? "" : "text-ink-2"}`}>{x.name}</span>
          <span className={`text-[12px] ${sub}`}>{x.age}세</span>
          {it ? (
            <Tag tone={selected ? "picked" : wait ? "caution" : undefined} className="self-center">
              {statusLabel(it.status, it.kind)}
            </Tag>
          ) : null}
          {x.heart === "off" ? <Tag tone="off" className="self-center">미착용</Tag> : null}
          {x.heart === "lost" ? <Tag className="self-center">연결 끊김</Tag> : null}
        </span>
        <span className={`row-span-2 flex items-baseline gap-1 tabular-nums ${selected ? "" : "text-ink-2"}`}>
          <span className={caution ? `text-[20px] font-bold ${red}` : "text-[14px] font-semibold"}>
            {x.bpm ?? "—"}
          </span>
          <span className={`text-[12px] ${sub}`}>BPM</span>
        </span>
        <span className={`truncate text-[13px] ${sub}`}>
          {x.heart === "lost" ? `위치 없음 · 마지막 ${x.locRx}` : `${PLACE[x.place]} · ${x.placeNote}`}
        </span>
      </button>
    </li>
  );
}
