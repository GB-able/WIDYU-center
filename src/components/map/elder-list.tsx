"use client";

import { useState } from "react";
import { ChevronDown, HeartPulse } from "lucide-react";
import { NOW, PLACE, TODAY, minutesBetween, type Elder, type Place } from "@/lib/dummy";

const PLACE_FILTERS: { key: Place | "all"; label: string }[] = [
  { key: "all", label: "전체" },
  { key: "center", label: "센터" },
  { key: "van", label: "송영 중" },
  { key: "home", label: "집" },
  { key: "out", label: "외출" },
];

const SORTS = {
  name: { label: "이름순", fn: (a: Elder, b: Elder) => a.name.localeCompare(b.name, "ko") },
  age: { label: "나이 많은 순", fn: (a: Elder, b: Elder) => b.age - a.age },
  manager: { label: "담당자순", fn: (a: Elder, b: Elder) => a.manager.localeCompare(b.manager, "ko") || a.name.localeCompare(b.name, "ko") },
} as const;
type SortKey = keyof typeof SORTS;

type Groups = { urgent: Elder[]; rest: Elder[]; offline: Elder[] };
type Props = { groups: Groups; selectedId: string | null; onSelect: (id: string) => void };

/** 어르신 목록: 연락이 필요한 어르신 / 나머지(워치·있는 곳·심박 표) / 위치를 못 받는 어르신 */
export function ElderList({ groups, selectedId, onSelect }: Props) {
  const waiting = groups.urgent.filter((x) => x.item?.status === "확인 필요").length;
  const total = groups.urgent.length + groups.rest.length + groups.offline.length;
  const [place, setPlace] = useState<Place | "all">("all");
  const [sort, setSort] = useState<SortKey>("name");
  const rest = groups.rest.filter((x) => place === "all" || x.place === place).sort(SORTS[sort].fn);
  return (
    <section className="flex w-[392px] shrink-0 flex-col overflow-hidden border-r border-ink/10 pt-4 pr-4 pb-3" aria-label="어르신 목록">
      <div className="flex items-center gap-2 px-1 pt-1 pb-1">
        <FilterButton label="담당자 전체" />
        <FilterButton label="서비스 전체" />
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-[14px] text-ink-2">
          <input type="checkbox" className="size-4 accent-brand" />
          오늘 오시는 분
        </label>
      </div>
      <div className="flex-1 overflow-y-auto pb-4">
        {groups.urgent.length ? (
          <Group title="연락이 필요한 어르신" count={groups.urgent.length} hint={waiting ? `${waiting}명 확인 필요` : undefined}>
            <ul className="flex flex-col gap-1.5">
              {groups.urgent.map((x) => (
                <UrgentRow key={x.id} elder={x} selected={x.id === selectedId} onSelect={onSelect} />
              ))}
            </ul>
          </Group>
        ) : null}

        {groups.offline.length ? (
          <button
            type="button"
            onClick={() => onSelect(groups.offline[0].id)}
            className="hatch-lost mt-3 flex w-full items-center justify-between rounded-xl bg-surface/60 px-4 py-2.5 text-left text-[14px] hover:bg-surface"
          >
            <span className="rounded bg-surface px-1.5 font-semibold text-ink">위치를 못 받는 어르신 {groups.offline.length}명</span>
            <span className="rounded bg-surface px-1.5 text-[13px] text-ink-2">
              {groups.offline.map((x) => `${x.name} ${x.lastRx}부터`).join(" · ")}
            </span>
          </button>
        ) : null}

        <Group
          title={place === "all" ? "나머지 어르신" : `${PLACE_FILTERS.find((f) => f.key === place)!.label}에 계신 어르신`}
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
          <div className="flex gap-1 px-1 pb-2" role="radiogroup" aria-label="있는 곳">
            {PLACE_FILTERS.map((f) => {
              const n = f.key === "all" ? groups.rest.length : groups.rest.filter((x) => x.place === f.key).length;
              const on = place === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setPlace(f.key)}
                  className={`flex h-8 items-center gap-1 rounded-full px-3 text-[13px] transition-colors ${
                    on ? "bg-ink font-semibold text-on-plate" : "text-ink-2 hover:bg-surface"
                  }`}
                >
                  {f.label}
                  <span className={on ? "text-on-plate-2" : "text-ink-3"}>{n}</span>
                </button>
              );
            })}
          </div>
          {rest.length ? (
            <Rows elders={rest} selectedId={selectedId} onSelect={onSelect} />
          ) : (
            <p className="rounded-2xl bg-surface/70 px-4 py-6 text-center text-[14px] text-ink-3">지금 여기에 계신 어르신이 없어요</p>
          )}
        </Group>

        {groups.offline.length ? (
          <Group title="위치를 못 받는 어르신" count={groups.offline.length} hint="워치 연결 끊김">
            <Rows elders={groups.offline} selectedId={selectedId} onSelect={onSelect} />
          </Group>
        ) : null}
      </div>

      <p className="px-2 pt-2 text-[13px] text-ink-3">
        {TODAY} {NOW} 기준 · 맡으신 어르신 {total}명
      </p>
    </section>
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

/** 심박 주의. 확인 필요는 옅은 빨강 면에 문장으로, 연락 중은 흰 면에 한 줄로, 무사하심은 더 옅게. 고른 줄은 검은 면. */
function UrgentRow({ elder: x, selected, onSelect }: { elder: Elder; selected: boolean; onSelect: (id: string) => void }) {
  const it = x.item!;
  const wait = it.status === "확인 필요";
  const done = it.status === "무사하심";
  const sub = selected ? "text-on-plate-2" : "text-ink-3";
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(x.id)}
        aria-pressed={selected}
        className={`w-full rounded-2xl px-4 py-3 text-left transition-colors ${
          selected ? "bg-plate text-on-plate" : wait ? "bg-caution-tint hover:bg-[#f9e1dc]" : done ? "bg-surface/60 text-ink-3 hover:bg-surface" : "bg-surface hover:bg-surface/70"
        }`}
      >
        <span className="flex items-center gap-2">
          <span className={`text-[16px] font-bold ${done && !selected ? "text-ink-2" : ""}`}>{x.name}</span>
          <span className={`text-[13px] ${sub}`}>{x.age}세</span>
          <span
            className={`ml-auto rounded-full px-2 py-0.5 text-[12px] font-semibold ${
              selected ? "bg-plate-2 text-on-plate" : wait ? "bg-surface text-caution" : "bg-sunken text-ink-2"
            }`}
          >
            {it.status}
            {!wait && !done && it.changed ? ` · ${elapsed(it.changed.at)}` : ""}
          </span>
        </span>
        {wait ? (
          <>
            <span className="mt-1.5 flex items-end justify-between gap-3">
              <span className="flex items-center gap-1.5 text-[15px] leading-snug font-semibold">
                <span className="flex items-center gap-1 rounded-full bg-caution px-2 py-0.5 text-[12px] text-white">
                  <HeartPulse size={13} strokeWidth={2.2} />
                  주의
                </span>
                {it.say}
              </span>
              {it.figure ? (
                <span className="flex shrink-0 items-baseline gap-1">
                  <span className={`text-[26px] leading-none font-bold tracking-[-0.03em] tabular-nums ${selected ? "text-caution-on-dark" : "text-caution"}`}>{it.figure.value}</span>
                  <span className={`text-[12px] ${sub}`}>{it.figure.unit}</span>
                </span>
              ) : null}
            </span>
            <span className={`mt-1 block text-[13px] ${sub}`}>{it.sub}</span>
          </>
        ) : (
          <span className={`mt-0.5 block text-[13px] ${sub}`}>
            {done ? it.say : <>주의 · <span className={`font-semibold ${selected ? "text-on-plate" : "text-ink-2"}`}>{x.bpm}</span> BPM · {it.sub}</>}
          </span>
        )}
      </button>
    </li>
  );
}

/** 나머지: 흐리게. 이름 · 심박 / 있는 곳. 받은 시각은 정보 패널에만. 워치를 벗으셨거나 끊기면 심박은 — */
function Rows({ elders, selectedId, onSelect }: { elders: Elder[]; selectedId: string | null; onSelect: (id: string) => void }) {
  return (
    <ul className="flex flex-col gap-1">
      {elders.map((x) => (
        <QuietRow key={x.id} elder={x} selected={x.id === selectedId} onSelect={onSelect} />
      ))}
    </ul>
  );
}

/** 상황이 바뀐 뒤 지난 시간 (기준 시각 NOW) */
const elapsed = (at: string) => {
  const m = minutesBetween(at, NOW);
  return m < 1 ? "방금" : `${m}분째`;
};

function QuietRow({ elder: x, selected, onSelect }: { elder: Elder; selected: boolean; onSelect: (id: string) => void }) {
  const look = selected ? "bg-plate text-on-plate" : x.heart === "lost" ? "hatch-lost bg-surface/60" : "bg-surface hover:bg-surface/70";
  const sub = selected ? "text-on-plate-2" : "text-ink-3";
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(x.id)}
        aria-pressed={selected}
        className={`grid w-full grid-cols-[1fr_auto] items-center gap-x-3 rounded-xl px-3 py-2 text-left transition-colors ${look}`}
      >
        <span className="flex items-baseline gap-1.5">
          <span className={`text-[15px] font-semibold ${selected ? "" : "text-ink-2"}`}>{x.name}</span>
          <span className={`text-[12px] ${sub}`}>{x.age}세</span>
          {x.heart === "off" ? <span className="self-center rounded-full bg-off-tint px-1.5 text-[12px] font-semibold text-off">미착용</span> : null}
          {x.heart === "lost" ? <span className="self-center rounded-full bg-sunken px-1.5 text-[12px] font-semibold text-ink-2">연결 끊김</span> : null}
        </span>
        <span className={`row-span-2 text-[14px] tabular-nums ${selected ? "" : "text-ink-2"}`}>
          <span className="font-semibold">{x.bpm ?? "—"}</span> <span className={`text-[12px] ${sub}`}>BPM</span>
        </span>
        <span className={`truncate text-[13px] ${sub}`}>
          {PLACE[x.place]} · {x.placeNote}
        </span>
      </button>
    </li>
  );
}
