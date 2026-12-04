"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { NOW, PLACE, TODAY, minutesBetween, needsContact, type Elder } from "@/lib/dummy";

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

/** 어르신 목록: 연락이 필요한 어르신 / 그 밖의 어르신. 위치를 못 받는 분은 그 밖의 어르신에 「위치 없음」으로. */
export function ElderList({ groups, selectedId, onSelect }: Props) {
  const waiting = groups.urgent.filter((x) => x.item?.status === "확인 필요").length;
  const total = groups.urgent.length + groups.rest.length;
  const [place, setPlace] = useState<PlaceFilter>(PLACE_FILTERS[0]);
  const [sort, setSort] = useState<SortKey>("name");
  const rest = groups.rest.filter(place.has).sort(SORTS[sort].fn);
  return (
    <section className="flex w-[392px] shrink-0 flex-col overflow-hidden border-r border-ink/10 pt-4" aria-label="어르신 목록">
      <p className="flex items-baseline justify-between pt-1 pr-6 pb-3 pl-2 text-[13px] text-ink-3">
        <span>
          담당 어르신 <span className="font-semibold text-ink-2 tabular-nums">{total}명</span>
        </span>
        <span className="tabular-nums">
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

/** 가로로 넘기는 줄. 넘칠 때만 양쪽에 넘기기 버튼이 보인다. */
function Scroller({ label, children }: { label: string; children: React.ReactNode }) {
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

function FilterButton({ label }: { label: string }) {
  return (
    <button type="button" className="flex h-8 items-center gap-1 rounded-control bg-surface px-2.5 text-[14px] text-ink-2 transition-colors hover:bg-surface/70 hover:text-ink">
      {label}
      <ChevronDown size={15} className="text-ink-3" />
    </button>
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

/** 기준 시각까지 이어진 시간: 「15분째」 · 「2시간 14분째」 */
const lasting = (since: string) => {
  const m = minutesBetween(since, NOW);
  return m < 60 ? `${m}분째` : `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ""}째`;
};

/**
 * 어르신 한 줄. 연락이 필요한 분도 나머지 분도 같은 틀:
 *   이름 나이 (태그: 지금 상황 · 미착용 · 연결 끊김)        BPM
 *   있는 곳 · 머문 시간
 * 심박 주의는 맨 위에 「13:57부터 15분째 주의」, BPM은 빨강. 확인 필요는 옅은 빨강 면, 고른 줄은 검은 면.
 */
function ElderRow({ elder: x, selected, onSelect }: { elder: Elder; selected: boolean; onSelect: (id: string) => void }) {
  const it = needsContact(x) ? x.item : undefined;
  const wait = it?.status === "확인 필요";
  const caution = !!it && it.status !== "무사하심";
  const look = selected
    ? "bg-plate text-on-plate"
    : wait
      ? "bg-caution-tint hover:bg-[#f9e1dc]"
      : "bg-surface hover:bg-surface/70";
  const sub = selected ? "text-on-plate-2" : "text-ink-3";
  const tag = "self-center rounded-full px-1.5 text-[12px] font-semibold whitespace-nowrap";
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(x.id)}
        aria-pressed={selected}
        className={`grid w-full grid-cols-[1fr_auto] items-center gap-x-3 rounded-xl px-3 py-2.5 text-left transition-colors ${look}`}
      >
        {caution ? (
          <span className={`col-span-2 mb-0.5 text-[12px] font-semibold ${selected ? "text-caution-on-dark" : "text-caution"}`}>
            {it.since}부터 {lasting(it.since)} 주의
          </span>
        ) : null}
        <span className="flex min-w-0 items-baseline gap-1.5">
          <span className={`text-[15px] font-semibold ${selected || it ? "" : "text-ink-2"}`}>{x.name}</span>
          <span className={`text-[12px] ${sub}`}>{x.age}세</span>
          {it ? (
            <span className={`${tag} ${selected ? "bg-plate-2 text-on-plate" : wait ? "bg-surface text-caution" : "bg-sunken text-ink-2"}`}>
              {it.status}
            </span>
          ) : null}
          {x.heart === "off" ? <span className={`${tag} bg-off-tint text-off`}>미착용</span> : null}
          {x.heart === "lost" ? <span className={`${tag} bg-sunken text-ink-2`}>연결 끊김</span> : null}
        </span>
        <span className={`row-span-2 flex items-baseline gap-1 tabular-nums ${selected ? "" : "text-ink-2"}`}>
          <span className={caution ? `text-[20px] font-bold ${selected ? "text-caution-on-dark" : "text-caution"}` : "text-[14px] font-semibold"}>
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
