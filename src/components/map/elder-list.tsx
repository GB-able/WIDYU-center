"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, PanelLeftClose } from "lucide-react";
import { FilterButton, REASON, Scroller, Tag } from "@/components/ui";
import { NOW, PLACE, TODAY, lasting, needsContact, sinceText, statusLabel, type Elder } from "@/lib/dummy";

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
/** asOf: live는 실제 시각(「12월 14일 15:02」), demo는 기준 시각 */
type Props = { groups: Groups; selectedId: string | null; onSelect: (id: string) => void; asOf?: string };

/**
 * 어르신 목록. 메뉴처럼 접고 편다: 접으면 폭이 0이 되어 지도가 메뉴 바로 옆까지 넓어지고,
 * 펼치기는 지도 왼쪽 아래 동그란 버튼(MapScreen)이 맡는다.
 */
export function ElderList({ folded, onFold, ...props }: Props & { folded: boolean; onFold: () => void }) {
  return (
    <section
      aria-label="어르신 목록"
      // 접으면 메뉴의 오른쪽 여백(mr-4)까지 -ml-4로 거둬 지도가 메뉴 선에 붙는다
      className={`shrink-0 overflow-hidden transition-[width,margin] duration-200 motion-reduce:transition-none ${folded ? "-ml-4 w-0" : "w-[392px] border-r border-ink/10"}`}
    >
      <ListPanel {...props} folded={folded} onFold={onFold} />
    </section>
  );
}

/** 어르신 목록: 연락이 필요한 어르신(확인할 일이 있는 분, 종류 상관없이) / 그 밖의 어르신. */
function ListPanel({ groups, selectedId, onSelect, folded, onFold, asOf }: Props & { folded: boolean; onFold: () => void }) {
  const waiting = groups.urgent.filter((x) => x.item?.status === "확인 필요").length;
  const total = groups.urgent.length + groups.rest.length;
  const [place, setPlace] = useState<PlaceFilter>(PLACE_FILTERS[0]);
  const [sort, setSort] = useState<SortKey>("name");
  const rest = groups.rest.filter(place.has).sort(SORTS[sort].fn);
  return (
    // 접혀도 폭은 그대로 두고 잘려 보이지 않게만 한다(줄바꿈·자리 바뀜 없음)
    <div inert={folded} className={`flex h-full w-[392px] flex-col pt-4 transition-opacity duration-200 ${folded ? "opacity-0" : ""}`}>
      <p className="flex items-center gap-3 pt-1 pr-6 pb-3 pl-2 text-[13px] text-ink-3">
        <button type="button" onClick={onFold} aria-label="어르신 목록 접기" title="어르신 목록 접기" className="-my-2 -ml-1 grid size-9 place-items-center rounded-control text-ink-3 hover:bg-surface hover:text-ink">
          <PanelLeftClose size={18} />
        </button>
        <span>
          담당 어르신 <span className="font-semibold text-ink-2 tabular-nums">{total}명</span>
        </span>
        <span className="ml-auto tabular-nums">
          {asOf ?? `${TODAY} ${NOW}`} 기준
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
        {/* 맡은 어르신이 0명인 담당자 (기능정의서 2-3) */}
        {total === 0 ? (
          <p className="rounded-box bg-surface/70 px-4 py-8 text-center text-[14px] text-ink-3">센터장이 배정하면 보여요</p>
        ) : (
          <>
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
            <p className="rounded-box bg-surface/70 px-4 py-6 text-center text-[14px] text-ink-3">지금 여기에 계신 어르신이 없어요</p>
          )}
        </Group>
          </>
        )}

      </div>

    </div>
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
 *   이유(굵게) 언제부터 · 연락 N분째       예) 「심박 주의 13:20부터 52분째」 · 「미착용 1일 2시간째」
 *   이름 나이 (태그: 이유 아이콘 + 지금 상황 · 미착용 · 위치 모름)        BPM
 * 이유 색: 심박 주의는 빨강, 미착용은 파랑(미착용 색), 위치 확인 안 됨은 검정. 「24시간 이상」은 「1일 2시간째」가 말해 준다.
 *   있는 곳 · 머문 시간
 * 빨강은 심박 주의(맨 윗줄 · BPM)만. 확인 필요는 옅은 빨강 면, 고른 줄은 검은 면.
 */
function ElderRow({ elder: x, selected, onSelect }: { elder: Elder; selected: boolean; onSelect: (id: string) => void }) {
  const it = needsContact(x) ? x.item : undefined;
  const wait = it?.status === "확인 필요";
  const open = !!it && it.status !== "무사하심";
  const caution = open && it.kind === "heart";
  const red = selected ? "text-caution-on-dark" : "text-caution";
  const look = selected
    ? "bg-plate text-on-plate"
    : wait
      ? "bg-caution-tint hover:bg-caution-tint-hover"
      : "bg-surface hover:bg-surface/70";
  const sub = selected ? "text-on-plate-2" : "text-ink-3";
  // 지도 · 센터 묶음에서 골라도 목록에서 그 줄이 보이게 스크롤(이미 보이면 그대로)
  const ref = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (selected) ref.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [selected]);
  return (
    <li ref={ref}>
      <button
        type="button"
        onClick={() => onSelect(x.id)}
        aria-pressed={selected}
        className={`grid w-full grid-cols-[1fr_auto] items-center gap-x-3 rounded-row px-3 py-2.5 text-left transition-colors ${look}`}
      >
        {open ? (
          <span className="col-span-2 mb-1 flex min-w-0 items-baseline gap-1.5 tabular-nums">
            <span className={`shrink-0 text-[14px] font-bold ${caution ? red : it.kind === "off" && !selected ? "text-off" : ""}`}>{REASON[it.kind].label}</span>
            <span className={`truncate text-[12px] ${sub}`}>
              {it.kind === "heart" ? `${sinceText(it)}부터 ` : ""}
              {lasting(it.since, it.day)}
            </span>
          </span>
        ) : null}
        <span className="flex min-w-0 items-baseline gap-1.5">
          <span className={`text-[15px] font-semibold ${selected || it ? "" : "text-ink-2"}`}>{x.name}</span>
          <span className={`text-[12px] ${sub}`}>{x.age}세</span>
          {it ? (
            <Tag tone={selected ? "picked" : wait ? "caution" : undefined} className="self-center">
              <Reason kind={it.kind} />
              {statusLabel(it.status, it.kind)}
            </Tag>
          ) : null}
          {/* 이유가 이미 말하는 미착용 · 위치 모름 태그는 겹쳐 쓰지 않는다 */}
          {x.heart === "off" && it?.kind !== "off" ? <Tag tone="off" className="self-center">미착용</Tag> : null}
          {x.place === "last" && it?.kind !== "lost" ? <Tag className="self-center">위치 모름</Tag> : null}
        </span>
        <span className={`row-span-2 flex items-baseline gap-1 tabular-nums ${selected ? "" : "text-ink-2"}`}>
          <span className={caution ? `text-[20px] font-bold ${red}` : "text-[14px] font-semibold"}>
            {x.bpm ?? "—"}
          </span>
          <span className={`text-[12px] ${sub}`}>BPM</span>
        </span>
        <span className={`truncate text-[13px] ${sub}`}>
          {x.place === "last" ? (x.locRx ? `위치 없음 · 마지막 ${x.locRx}` : "위치 없음") : [PLACE[x.place], x.placeNote].filter(Boolean).join(" · ")}
        </span>
      </button>
    </li>
  );
}

/** 태그 안 이유 아이콘 */
function Reason({ kind }: { kind: keyof typeof REASON }) {
  const Icon = REASON[kind].icon;
  return <Icon size={12} strokeWidth={2.4} aria-label={REASON[kind].label} />;
}
