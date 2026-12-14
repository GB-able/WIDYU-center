"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronRight, Plus, Search, X } from "lucide-react";
import { SidePage } from "@/components/item-history";
import { AddressPicker } from "@/components/elders/address-picker";
import { SeniorPick } from "@/components/elders/senior-pick";
import { LIVE } from "@/lib/supabase";
import { NameSearch, SortSelect } from "@/components/records/toolbar";
import { FIELD, RADIO, SAVE, TABLE, TD, Tag, Toast } from "@/components/ui";
import {
  CERT_SOON_DAYS,
  END_REASONS,
  COPAYS,
  MEALS,
  WALKS,
  TAGS,
  type Meal,
  type Walk,
  GRADES,
  SERVICES,
  STATES,
  TODAY_DAY,
  TOMORROW,
  TODAY_ISO,
  WEEK,
  daysLeft,
  daysText,
  type Copay,
  type Grade,
  type LL,
  type Person,
} from "@/lib/elders";
import { llOf, vanOf } from "@/lib/transport";
import { scopeOf, type Staff } from "@/lib/staff";

const opts = (
  all: string,
  list: readonly string[],
  fmt = (v: string) => v,
) => ({ "": all, ...Object.fromEntries(list.map((v) => [v, fmt(v)])) });

const SORTS = {
  state: "상태순",
  name: "이름순",
  old: "나이 많은 순",
  young: "나이 적은 순",
  grade: "등급순",
  manager: "담당자순",
  start: "최근 시작한 순",
  cert: "인정 만료 빠른 순",
} as const;
const rank = (p: Person) => STATES.indexOf(p.state);
const gradeRank = (p: Person) => (p.grade ? GRADES.indexOf(p.grade) : 99);
const compare: Record<keyof typeof SORTS, (a: Person, b: Person) => number> = {
  state: (a, b) => rank(a) - rank(b),
  name: () => 0,
  old: (a, b) => b.age - a.age,
  young: (a, b) => a.age - b.age,
  grade: (a, b) => gradeRank(a) - gradeRank(b),
  manager: (a, b) => (a.manager ?? "힣").localeCompare(b.manager ?? "힣", "ko"),
  start: (a, b) => (b.startedOn ?? "").localeCompare(a.startedOn ?? ""),
  cert: (a, b) => (a.cert?.until ?? "9").localeCompare(b.cert?.until ?? "9"),
};
const certSoon = (p: Person) =>
  p.state !== "이용 종료" &&
  !!p.cert &&
  daysLeft(p.cert.until) <= CERT_SOON_DAYS;

/** 필터 종류. 노션처럼 「＋ 필터 추가」로 필요한 것만 더한다(12/12 사용자 결정) */
type Kind = "state" | "manager" | "grade" | "service" | "day" | "tag" | "cert";
const KIND_LABEL: Record<Kind, string> = {
  state: "상태",
  manager: "담당자",
  grade: "등급",
  service: "서비스",
  day: "이용 요일",
  tag: "특이사항",
  cert: "인정 기간",
};
const MATCH: Record<Kind, (p: Person, v: string) => boolean> = {
  state: (p, v) => p.state === v,
  manager: (p, v) => p.manager === v,
  grade: (p, v) => p.grade === v,
  service: (p, v) => p.service === v,
  day: (p, v) => p.days.includes(v),
  tag: (p, v) => p.tags.includes(v),
  cert: (p) => certSoon(p),
};
type Filters = Partial<Record<Kind, string>>;

const HEAD =
  "text-left text-[13px] text-ink-3 [&_th]:h-10 [&_th]:border-b [&_th]:border-line [&_th]:px-3.5 [&_th]:font-medium";

/**
 * 어르신 명단 (structure.md 10절).
 * 12/12 사용자 결정: 평범한 표 + 오른쪽 세부 페이지. 이용 중 · 이용 종료 탭 대신 상태 태그 한 칸, 워치 · 심박은 보이지 않는다.
 * 기본은 상태순(이용 중 → 시작 전 → 이용 종료, 이용 종료도 지우지 않고 보인다), 같은 상태 안은 가나다. 새 분은 「어르신 등록」에서 바로 넣는다.
 */
export function EldersScreen({
  me,
  people,
  onPeople: setPeople,
  openFirst,
  onOpenMap,
  onZone,
  staff,
}: {
  me: Staff;
  /** 담당자 후보(거르기 · 정보 수정)는 직원 계정 하나에서: 활성 담당자 이름 */
  staff: Staff[];
  /** 명단은 App에 있다: 송영 주소가 노선 관리 경유지로 이어진다 */
  people: Person[];
  onPeople: (p: Person[]) => void;
  /** 들어오자마자 세부 페이지를 열 분 (지도 「상세 보기」) */
  openFirst?: string | null;
  onOpenMap: (id: string) => void;
  /** 「안심구역」: 지도로 가서 그분 안심구역 창을 연다 */
  onZone: (id: string) => void;
}) {
  // 담당자는 맡은 분만 보고, 등록 · 정보 수정 · 이용 종료는 센터장만 (기능정의서 2-3)
  const only = scopeOf(me);
  const managers = staff.filter((s) => s.active && s.role === "담당자").map((s) => s.name);
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(openFirst ?? null);
  const [editing, setEditing] = useState<"info" | "end" | "link" | false>(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const [query, setQuery] = useState("");
  const [f, setF] = useState<Filters>({});
  const [sort, setSort] = useState<keyof typeof SORTS>("state");
  const set = (k: Kind) => (v: string) => setF({ ...f, [k]: v });
  const drop = (k: Kind) =>
    setF(Object.fromEntries(Object.entries(f).filter(([key]) => key !== k)));
  const active = Object.keys(f) as Kind[];
  const tags = [...new Set(people.flatMap((p) => p.tags))].sort((a, b) =>
    a.localeCompare(b, "ko"),
  );
  const q = query.trim();
  const choices: Record<Kind, Record<string, string>> = {
    state: opts("", STATES),
    manager: opts("", managers),
    grade: opts("", GRADES),
    service: opts("", SERVICES),
    day: opts("", WEEK, (d) => `${d}요일${d === TODAY_DAY ? " · 오늘" : ""}`),
    tag: opts("", tags, (t) => `#${t}`),
    cert: { soon: `${CERT_SOON_DAYS}일 안에 끝남` },
  };
  const firstOf = (k: Kind) => Object.keys(choices[k]).find(Boolean)!;
  const rows = people
    .filter(
      (p) =>
        (!only || p.manager === only) &&
        (!q || p.name.includes(q) || !!p.manager?.includes(q)) &&
        active.every((k) => MATCH[k](p, f[k]!)),
    )
    .sort((a, b) => compare[sort](a, b) || a.name.localeCompare(b.name, "ko"));

  const open = people.find((p) => p.id === openId);
  const update = (p: Person, msg: string) => {
    setPeople(people.map((x) => (x.id === p.id ? p : x)));
    setOpenId(null);
    setToast(msg);
  };

  return (
    <main className="relative -ml-4 flex min-w-0 flex-1 flex-col overflow-hidden pl-4">
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto pt-4 pr-4 pb-6">
        <div className="mb-3 flex shrink-0 items-center gap-2">
          <NameSearch
            value={query}
            onChange={setQuery}
            placeholder="이름 · 담당자"
            label="어르신 · 담당자 검색"
          />
          {/* 필터가 많아지면 가로로 넘긴다(12/12 사용자 결정). p-1 -m-1은 포커스 테두리가 잘리지 않게 */}
          <div className="-m-1 flex min-w-0 flex-1 items-center gap-2 overflow-x-auto p-1 [scrollbar-width:thin]">
            {active.map((k) => (
              <FilterChip
                key={k}
                label={KIND_LABEL[k]}
                value={f[k]!}
                options={choices[k]}
                onChange={set(k)}
                onRemove={() => drop(k)}
              />
            ))}
            {active.length < 7 ? (
              <label className="relative flex h-10 shrink-0 items-center gap-1 rounded-control px-2.5 text-[14px] text-ink-2 outline-offset-2 transition-colors hover:bg-surface hover:text-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink">
                <Plus size={16} aria-hidden />
                필터 추가
                <select
                  value=""
                  onChange={(e) =>
                    set(e.target.value as Kind)(firstOf(e.target.value as Kind))
                  }
                  aria-label="필터 추가"
                  className="absolute inset-0 cursor-pointer opacity-0 focus-visible:outline-none"
                >
                  <option value="" disabled>
                    필터 추가
                  </option>
                  {(Object.keys(KIND_LABEL) as Kind[])
                    .filter((k) => !(k in f))
                    .map((k) => (
                      <option key={k} value={k}>
                        {KIND_LABEL[k]}
                      </option>
                    ))}
                </select>
              </label>
            ) : null}
            {active.length > 1 ? (
              <button
                type="button"
                onClick={() => setF({})}
                className="h-10 shrink-0 whitespace-nowrap rounded-control px-2.5 text-[14px] text-ink-3 hover:text-ink"
              >
                필터 모두 지우기
              </button>
            ) : null}
          </div>
          <span className="flex shrink-0 items-center gap-3">
            <span className="text-[14px] text-ink-3">{rows.length}명</span>
            <SortSelect value={sort} onChange={setSort} options={SORTS} />
            {only ? null : (
              <button
                type="button"
                onClick={() => (setToast(null), setOpenId(null), setAdding(true))}
                className="h-10 rounded-control bg-brand-strong px-3.5 text-[14px] font-bold text-white transition-colors hover:bg-brand-strong-hover"
              >
                어르신 등록
              </button>
            )}
          </span>
        </div>

        <div className="overflow-clip rounded-box bg-surface">
          <table className={TABLE}>
            <colgroup>
              <col className="w-[112px]" />
              <col className="w-[100px]" />
              <col className="w-[80px]" />
              <col className="w-[76px]" />
              <col className="w-[100px]" />
              <col className="w-[150px]" />
              <col className="w-[72px]" />
              <col />
              <col className="w-[132px]" />
              <col className="w-[108px]" />
            </colgroup>
            <thead className={HEAD}>
              <tr>
                <th scope="col">상태</th>
                <th scope="col">이름</th>
                <th scope="col">나이</th>
                <th scope="col" title="장기요양등급">
                  등급
                </th>
                <th scope="col">서비스</th>
                <th scope="col">이용 요일</th>
                <th scope="col">담당자</th>
                <th scope="col">특이사항</th>
                <th scope="col">가족 대표</th>
                <th scope="col">이용 시작일</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => (setToast(null), setEditing(false), setOpenId(p.id))}
                  className={`cursor-pointer transition-colors ${openId === p.id ? "bg-sunken" : "hover:bg-sunken/60"} ${p.state === "이용 종료" ? "text-ink-3" : ""}`}
                >
                  <td className={TD}>
                    <StateTag p={p} />
                  </td>
                  <td className={TD}>
                    <button
                      type="button"
                      onClick={() => (setEditing(false), setOpenId(p.id))}
                      className="font-semibold outline-offset-4"
                    >
                      {p.name}
                    </button>
                  </td>
                  <td className={TD}>
                    {p.age}세<span className="text-ink-3"> · {p.sex}</span>
                  </td>
                  <td className={TD}>{p.grade ?? <Dash />}</td>
                  <td className={TD}>{p.service ?? <Dash />}</td>
                  <td className={TD}>
                    <DayTags days={p.days} />
                  </td>
                  <td className={TD}>{p.manager ?? <Dash />}</td>
                  <td className={`${TD} truncate`}>
                    {p.tags.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={(e) => (
                          e.stopPropagation(),
                          f.tag === t ? drop("tag") : set("tag")(t)
                        )}
                        aria-pressed={f.tag === t}
                        className="mr-1 rounded-full transition-opacity hover:opacity-75"
                      >
                        <Tag tone={f.tag === t ? "picked" : "plain"}>#{t}</Tag>
                      </button>
                    ))}
                  </td>
                  <td className={TD}>
                    {p.family.name}
                    <span className="text-ink-3">({p.family.relation})</span>
                  </td>
                  <td className={TD}>{p.startedOn}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length ? null : (
            <p className="grid h-32 place-items-center text-[15px] text-ink-3">
              {q
                ? `「${q}」 어르신을 찾지 못했어요`
                : only && !people.some((x) => x.manager === only)
                  ? "센터장이 배정하면 보여요"
                  : "고른 필터에 맞는 분이 없어요"}
            </p>
          )}
        </div>
      </div>

      {adding ? (
        <RegisterPage
          managers={managers}
          onClose={() => setAdding(false)}
          onSave={(p) => {
            setPeople([...people, p]);
            setAdding(false);
            setToast(LIVE ? `${p.name} 님을 등록했어요. 위듀 계정을 이으면 지도에 나와요` : `${p.name} 님은 내일부터 출결 · 송영에 나와요`);
          }}
        />
      ) : open?.state === "이용 종료" ? (
        <EndedPage
          key={open.id}
          p={open}
          onClose={() => setOpenId(null)}
          onBack={() =>
            update(
              {
                ...open,
                state: "시작 전",
                startedOn: TOMORROW,
                end: undefined,
              },
              `${open.name} 님은 내일부터 출결에 나와요. 송영 노선은 노선 관리에서 넣어 주세요`,
            )
          }
        />
      ) : open && editing === "link" ? (
        <SidePage title="위듀 계정 잇기" sub={open.name} onClose={() => setEditing(false)} top="top-0">
          <SeniorPick
            taken={new Set(people.flatMap((x) => (x.widyuId ? [x.widyuId] : [])))}
            onPick={(s) => {
              setPeople(people.map((x) => (x.id === open.id ? { ...x, widyuId: s.memberId } : x)));
              setEditing(false);
              setToast(`${open.name} 님을 위듀 「${s.name}」 계정과 이었어요. 이제 지도에 나와요`);
            }}
          />
        </SidePage>
      ) : open && editing === "end" ? (
        <EndPage
          key={`end-${open.id}`}
          p={open}
          onClose={() => setEditing(false)}
          onSave={(end) => {
            setPeople(
              people.map((x) =>
                x.id === open.id ? { ...x, state: "이용 종료", end } : x,
              ),
            );
            setEditing(false);
            setToast(`${open.name} 님 이용을 종료했어요`);
          }}
        />
      ) : open && editing ? (
        <RegisterPage
          key={`edit-${open.id}`}
          managers={managers}
          init={open}
          onClose={() => setEditing(false)}
          onSave={(p) => {
            setPeople(people.map((x) => (x.id === p.id ? p : x)));
            setEditing(false);
            setToast(`${p.name} 님 정보를 고쳤어요`);
          }}
        />
      ) : open ? (
        <PersonPage
          key={open.id}
          p={open}
          onClose={() => setOpenId(null)}
          onEdit={only ? undefined : () => (setToast(null), setEditing("info"))}
          onEnd={only ? undefined : () => (setToast(null), setEditing("end"))}
          // live: 위듀를 이은 분만 지도에 나온다 (12/14)
          onOpenMap={
            open.state === "이용 중" && (!LIVE || open.widyuId) ? () => onOpenMap(open.id) : undefined
          }
          onZone={open.state === "이용 중" && (!LIVE || open.widyuId) ? () => onZone(open.id) : undefined}
          onLink={LIVE && !only ? () => (setToast(null), setEditing("link")) : undefined}
          onUnlink={
            LIVE && !only && open.widyuId
              ? () => {
                  setPeople(people.map((x) => (x.id === open.id ? { ...x, widyuId: undefined } : x)));
                  setToast(`${open.name} 님의 위듀 계정 잇기를 풀었어요. 지도에서 빠져요`);
                }
              : undefined
          }
        />
      ) : null}
      <Toast msg={toast} fixed />
    </main>
  );
}

const Dash = () => <span className="text-ink-3">—</span>;

/** 인정 유효기간. 90일 안에 끝나면 남은 날을 안내 태그로 (갱신 신청 때) */
function Cert({ p }: { p: Person }) {
  if (!p.cert) return null;
  const left = daysLeft(p.cert.until);
  return (
    <span className="flex items-center gap-1.5">
      {p.cert.until}
      {certSoon(p) ? <Tag tone="brand">{left}일 남음</Tag> : null}
    </span>
  );
}

/** 상태 태그 (12/12): 이용 중은 옅은 회색(조용히), 시작 전은 옅은 주황(안내), 이용 종료는 진한 회색 캡슐로 확실히 */
function StateTag({ p }: { p: Person }) {
  if (p.state === "이용 중") return <Tag>이용 중</Tag>;
  if (p.state === "시작 전") return <Tag tone="brand">시작 전</Tag>;
  return <Tag tone="ended">이용 종료</Tag>;
}

/** 이용 요일 태그 (12/12 사용자 결정): 오는 날마다 하나, 다섯 날 다면 「매일」 하나 */
function DayTags({ days }: { days: string[] }) {
  const list =
    days.length === 5 ? ["매일"] : WEEK.filter((d) => days.includes(d));
  return (
    <span className="flex gap-1" aria-label={daysText(days)}>
      {list.map((d) => (
        <Tag key={d}>{d}</Tag>
      ))}
    </span>
  );
}

/** 더한 필터 하나: 「담당자 박지훈 ▾」 + 빼기. 고르기는 기본 select, 키보드 테두리는 칩 전체 모양으로 */
function FilterChip({
  label,
  value,
  options,
  onChange,
  onRemove,
}: {
  label: string;
  value: string;
  options: Record<string, string>;
  onChange: (v: string) => void;
  onRemove: () => void;
}) {
  return (
    <span className="flex h-10 shrink-0 items-center rounded-control bg-plate text-[14px] text-on-plate outline-offset-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink">
      <label className="relative flex h-full items-center gap-1.5 pr-7 pl-3">
        <span className="text-on-plate-2">{label}</span>
        <span className="font-semibold">{options[value]}</span>
        <ChevronDown
          size={14}
          className="absolute right-2 text-on-plate-2"
          aria-hidden
        />
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={label}
          className="absolute inset-0 cursor-pointer opacity-0 focus-visible:outline-none"
        >
          {Object.entries(options).map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`${label} 필터 빼기`}
        className="grid h-full w-8 place-items-center rounded-r-control text-on-plate-2 hover:text-on-plate focus-visible:outline-none"
      >
        <X size={15} />
      </button>
    </span>
  );
}

/** 오른쪽 페이지 안의 「이름표 | 값」 줄 */
function Rows({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[112px_1fr] gap-x-3 gap-y-3.5 text-[15px]">
      {items.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="pt-px text-[14px] text-ink-3">{k}</dt>
          <dd className="min-w-0">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

const Section = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <section className="rounded-box bg-surface p-4">
    <h3 className="mb-3.5 text-[16px] font-bold">{title}</h3>
    {children}
  </section>
);

const family = (p: Person) => (
  <>
    {p.family.name}({p.family.relation})
    <span className="block text-[14px] text-ink-2">{p.family.phone}</span>
  </>
);

/** 이용 중 · 시작 전인 분의 세부 페이지 (structure.md 11-1 프로필) */
function PersonPage({
  p,
  onClose,
  onEdit,
  onEnd,
  onOpenMap,
  onZone,
  onLink,
  onUnlink,
}: {
  p: Person;
  /** live · 센터장: 위듀 계정 잇기 / 풀기 (12/14: 등록과 따로) */
  onLink?: () => void;
  onUnlink?: () => void;
  onClose: () => void;
  /** 센터장만. 담당자에게는 버튼이 없다 */
  onEdit?: () => void;
  onEnd?: () => void;
  onOpenMap?: () => void;
  onZone?: () => void;
}) {
  const van = vanOf(p.id);
  const spot = p.ride ?? (p.homeAt ? { name: "집 앞" } : null);
  return (
    <SidePage
      title={p.name}
      sub={`${p.age}세 · ${p.grade} · ${p.service}`}
      onClose={onClose}
      top="top-0"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-4">
        <Section title="이용">
          <Rows
            items={[
              ["상태", <StateTag key="s" p={p} />],
              ["서비스", p.service],
              ["이용 시작일", p.startedOn],
              ["이용 요일", <Days key="d" days={p.days} />],
              ["담당자", p.manager],
              ...(LIVE
                ? [
                    [
                      "위듀 계정",
                      p.widyuId ? (
                        <span key="w" className="flex items-center gap-2">
                          <span className="tabular-nums">위듀 {p.widyuId}</span>
                          {onUnlink ? (
                            <button type="button" onClick={onUnlink} className="text-[14px] text-ink-3 underline-offset-4 hover:text-ink hover:underline">
                              잇기 풀기
                            </button>
                          ) : null}
                        </span>
                      ) : onLink ? (
                        <button key="w" type="button" onClick={onLink} className="inline-flex items-center gap-0.5 font-semibold text-ink-2 underline-offset-4 hover:text-ink hover:underline">
                          위듀 계정 잇기
                          <ChevronRight size={15} className="text-ink-3" />
                        </button>
                      ) : (
                        <span key="w" className="text-ink-3">잇지 않았어요</span>
                      ),
                    ] as [string, React.ReactNode],
                  ]
                : []),
              [
                "송영",
                van ? (
                  `등원 ${van}${spot ? ` · 승차 ${spot.name}` : ""}`
                ) : (
                  <span className="text-ink-3">노선 없음</span>
                ),
              ],
              // 「안심구역」: 지도로 가서 그분 안심구역 창을 연다 (structure.md 11-1). 이용 종료한 분은 안심구역이 없다
              ...(onZone
                ? [
                    [
                      "안심구역",
                      <button key="z" type="button" onClick={onZone} className="inline-flex items-center gap-0.5 font-semibold text-ink-2 underline-offset-4 hover:text-ink hover:underline">
                        집 · 센터{p.ride ? ` · ${p.ride.name}` : ""}
                        <ChevronRight size={15} className="text-ink-3" />
                      </button>,
                    ] as [string, React.ReactNode],
                  ]
                : []),
            ]}
          />
        </Section>
        <Recipient p={p} />
        <Section title="건강 · 돌봄">
          <Rows
            items={[
              [
                "특이사항",
                p.tags.length ? (
                  <span className="flex flex-wrap gap-1">
                    {p.tags.map((t) => (
                      <Tag key={t}>#{t}</Tag>
                    ))}
                  </span>
                ) : (
                  <None />
                ),
              ],
              ["앓는 병", p.health.ills.join(", ") || <None />],
              ["먹는 약", p.health.meds.join(", ") || <None />],
              ["식사", p.health.meal],
              ["거동", p.health.walk],
              ["다니는 병원", p.health.hospital || <None />],
            ]}
          />
        </Section>
        <Section title="연락처">
          <Rows
            items={[
              ["집 주소", <Spot key="h" name={p.homeName} addr={p.address} />],
              ...(p.ride
                ? [["송영 주소", <Spot key="r" name={p.ride.name} addr={p.ride.addr} />] as [string, React.ReactNode]]
                : []),
              ["가족 대표", family(p)],
              ...p.guardians.map((g, i): [string, React.ReactNode] => [
                i ? "보호자" : "급할 때 연락",
                <>
                  {g.name}({g.relation})
                  <span className="block text-[14px] text-ink-2">
                    {g.phone}
                  </span>
                </>,
              ]),
            ]}
          />
        </Section>
      </div>
      <footer className="flex justify-end gap-2 px-5 py-4">
        {onEnd ? (
          <button
            type="button"
            onClick={onEnd}
            className="mr-auto h-12 rounded-control bg-surface px-4 text-[15px] font-semibold text-caution transition-colors hover:bg-caution-tint"
          >
            이용 종료
          </button>
        ) : null}
        {onEdit ? (
          <button
            type="button"
            onClick={onEdit}
            className="h-12 rounded-control bg-surface px-6 text-[15px] font-semibold text-ink-2 transition-colors hover:bg-line hover:text-ink"
          >
            정보 수정
          </button>
        ) : null}
        {onOpenMap ? (
          <button type="button" onClick={onOpenMap} className={SAVE}>
            지도에서 보기
          </button>
        ) : null}
      </footer>
    </SidePage>
  );
}

const None = () => <span className="text-ink-3">없음</span>;

/** 이름이 있으면 이름 아래에 주소 */
const Spot = ({ name, addr }: { name?: string; addr: string }) =>
  name ? (
    <>
      {name}
      <span className="block text-[14px] text-ink-2">{addr}</span>
    </>
  ) : (
    addr
  );

/** 수급자 정보 (12/12 더함): 성별 · 생년월일도 등록할 때 센터가 넣는다 */
function Recipient({ p }: { p: Person }) {
  return (
    <Section title="수급자 정보">
      <Rows
        items={[
          ["성별 · 생년월일", `${p.sex} · ${p.birth}`],
          ["장기요양등급", p.grade],
          ["인정번호", p.cert?.no ?? <None />],
          ["인정 유효기간", p.cert ? <Cert p={p} /> : <None />],
          ["본인부담", p.copay ?? <None />],
        ]}
      />
    </Section>
  );
}

/** 월~금 다섯 칸, 오는 날만 진하게 */
function Days({ days }: { days: string[] }) {
  return (
    <span className="flex items-center gap-1" aria-label={daysText(days)}>
      {WEEK.map((d) => (
        <span
          key={d}
          aria-hidden
          className={`grid size-7 place-items-center rounded-mark text-[13px] font-semibold ${days.includes(d) ? "bg-plate text-on-plate" : "bg-sunken text-ink-3"}`}
        >
          {d}
        </span>
      ))}
    </span>
  );
}

/** 이용 종료한 분 (structure.md 11-2). 센터장에게만 「다시 이용」 */
function EndedPage({
  p,
  onClose,
  onBack,
}: {
  p: Person;
  onClose: () => void;
  onBack: () => void;
}) {
  return (
    <SidePage
      title={p.name}
      sub="이용 종료 · 위치를 보지 않아요"
      onClose={onClose}
      top="top-0"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-4">
        <Section title="이용 종료">
          <Rows
            items={[
              ["이용 종료일", p.end?.on],
              ["사유", p.end?.reason],
              ["메모", p.end?.memo ?? <span className="text-ink-3">없음</span>],
              ["처리한 사람", p.end?.by],
            ]}
          />
        </Section>
        <Section title="이용하시던 동안">
          <Rows
            items={[
              ["이용 시작일", p.startedOn],
              ["마지막 담당자", p.manager],
              ["장기요양등급", p.grade],
              ["서비스", p.service],
              ["이용 요일", daysText(p.days)],
              ["가족 대표", family(p)],
            ]}
          />
        </Section>
      </div>
      <footer className="flex px-5 py-4">
        <button type="button" onClick={onBack} className={`${SAVE} ml-auto`}>
          다시 이용
        </button>
      </footer>
    </SidePage>
  );
}

/** 이용 종료 창 (structure.md 11절, 센터장). 종료일은 오늘까지 */
function EndPage({
  p,
  onClose,
  onSave,
}: {
  p: Person;
  onClose: () => void;
  onSave: (end: NonNullable<Person["end"]>) => void;
}) {
  const [on, setOn] = useState(TODAY_ISO);
  const [reason, setReason] = useState<(typeof END_REASONS)[number] | null>(
    null,
  );
  const [memo, setMemo] = useState("");
  const bad = !on
    ? "이용 종료일을 넣어 주세요"
    : !reason
      ? "사유를 골라 주세요"
      : null;
  return (
    <SidePage title="이용 종료" sub={p.name} onClose={onClose} top="top-0">
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
        <label className="flex items-center gap-2">
          <span className={LABEL}>이용 종료일</span>
          <input
            type="date"
            value={on}
            min={p.startedOn}
            max={TODAY_ISO}
            onChange={(e) => setOn(e.target.value)}
            className={`${FIELD} w-44`}
          />
        </label>
        <div
          role="radiogroup"
          aria-label="사유"
          className="flex items-start gap-2"
        >
          <span className={LABEL}>사유</span>
          <div className="flex flex-wrap gap-1.5">
            {END_REASONS.map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={reason === v}
                onClick={() => setReason(v)}
                className={RADIO(reason === v)}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
        <label className="flex items-start gap-2">
          <span className={LABEL}>메모</span>
          <textarea
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            rows={3}
            placeholder="햇살요양원 입소"
            className={`${FIELD} h-auto min-w-0 flex-1 resize-none py-2.5 leading-normal`}
          />
        </label>
      </div>
      <footer className="flex px-5 py-4">
        <button
          type="button"
          disabled={!!bad}
          onClick={() =>
            onSave({
              on,
              reason: reason!,
              memo: memo.trim() || undefined,
              by: "이서윤",
            })
          }
          className={`${SAVE} ml-auto`}
        >
          {bad ?? "이용 종료"}
        </button>
      </footer>
    </SidePage>
  );
}

const RELATIONS = [
  "아들",
  "딸",
  "며느리",
  "사위",
  "손자",
  "손녀",
  "배우자",
  "기타",
] as const;
const LABEL =
  "flex h-10 w-24 shrink-0 items-center text-[14px] font-semibold text-ink-2";

/** 어르신 등록 (structure.md 11절 「센터 정보 넣기」). 12/12: 이 사이트에서 바로 넣는다(위듀와 잇는 방식은 사용자 인터뷰로 정함, 기능정의서 8절 33). 송영은 노선 관리에서 */
function RegisterPage({
  init,
  managers,
  onClose,
  onSave,
}: {
  managers: string[];
  /** 있으면 정보 수정(structure.md 11절 「어르신 정보 창」): 그분 값으로 채워 열고, 칸에 없는 정보(상태 · 시작일 · 보호자)는 그대로 둔다 */
  init?: Person;
  onClose: () => void;
  onSave: (p: Person) => void;
}) {
  return (
    <SidePage
      title={init ? "정보 수정" : "어르신 등록"}
      sub={init?.name}
      onClose={onClose}
      top="top-0"
    >
      <RegisterForm init={init} managers={managers} onSave={onSave} />
    </SidePage>
  );
}

/** 기준일(11/19) 나이 */
const ageOf = (birth: string) =>
  2026 - Number(birth.slice(0, 4)) - (birth.slice(5) > "11-19" ? 1 : 0);

function RegisterForm({
  init: o,
  managers,
  onSave,
}: {
  init?: Person;
  managers: string[];
  onSave: (p: Person) => void;
}) {
  const [name, setName] = useState(o?.name ?? "");
  const [sex, setSex] = useState<Person["sex"]>(o?.sex ?? "여");
  const [birth, setBirth] = useState(o?.birth ?? "");
  const [grade, setGrade] = useState<Grade | null>(o?.grade ?? null);
  const [service, setService] = useState<(typeof SERVICES)[number]>(
    o?.service ?? "주간보호",
  );
  const [days, setDays] = useState<string[]>(o?.days ?? [...WEEK]);
  const [manager, setManager] = useState(o?.manager ?? managers[0]);
  // 더미 분들은 집 이름 · 핀이 없어 「집」 · 주소 자리로 채운다
  const [home, setHome] = useState<Draft>(
    o
      ? {
          name: o.homeName ?? "집",
          addr: o.address,
          at: o.homeAt ?? llOf(o.address),
        }
      : { name: "", addr: "", at: null },
  );
  const [rideSame, setRideSame] = useState(!o?.ride);
  const [ride, setRide] = useState<Draft>(
    o?.ride ?? { name: "", addr: "", at: null },
  );
  const [picking, setPicking] = useState<"home" | "ride" | null>(null);
  const [fam, setFam] = useState(
    o?.family ?? { name: "", relation: "", phone: "" },
  );
  const [certNo, setCertNo] = useState(o?.cert?.no ?? "");
  const [until, setUntil] = useState(o?.cert?.until ?? "");
  const [copay, setCopay] = useState<Copay>(o?.copay ?? "일반 15%");
  const [tags, setTags] = useState<string[]>(o?.tags ?? []);
  const [ills, setIlls] = useState(o?.health.ills.join(", ") ?? "");
  const [meds, setMeds] = useState(o?.health.meds.join(", ") ?? "");
  const [meal, setMeal] = useState<Meal | null>(o?.health.meal ?? null);
  const [walk, setWalk] = useState<Walk | null>(o?.health.walk ?? null);
  const [hospital, setHospital] = useState(o?.health.hospital ?? "");
  const list = (v: string) =>
    v
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
  const bad = !name.trim()
    ? "이름을 넣어 주세요"
    : !birth
      ? "생년월일을 넣어 주세요"
      : !grade
        ? "장기요양등급을 골라 주세요"
        : !/^L\d{10}$/.test(certNo.trim())
          ? "인정번호를 L과 숫자 10자리로 넣어 주세요"
          : !until
            ? "인정 유효기간을 넣어 주세요"
            : !days.length
              ? "이용 요일을 하나 이상 골라 주세요"
              : !home.name.trim()
                ? "집 이름을 넣어 주세요"
                : !home.at
                  ? "집 주소를 찾아 주세요"
                  : !rideSame && !ride.name.trim()
                    ? "송영 주소 이름을 넣어 주세요"
                    : !rideSame && !ride.at
                      ? "송영 주소를 찾아 주세요"
                : !fam.name.trim()
                  ? "가족 대표 이름을 넣어 주세요"
                  : !fam.relation
                    ? "가족 대표 관계를 골라 주세요"
                    : !fam.phone.trim()
                      ? "가족 대표 휴대폰을 넣어 주세요"
                      : !meal
                        ? "식사를 골라 주세요"
                        : !walk
                          ? "거동을 골라 주세요"
                          : null;
  const radios = <T extends string>(
    label: string,
    list: readonly T[],
    on: (v: T) => boolean,
    pick: (v: T) => void,
  ) => (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex items-start gap-2"
    >
      <span className={LABEL}>{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {list.map((v) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={on(v)}
            onClick={() => pick(v)}
            className={RADIO(on(v))}
          >
            {v}
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
        <label className="flex items-center gap-2">
          <span className={LABEL}>이름</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="홍길동"
            className={`${FIELD} w-40`}
          />
        </label>
        {radios("성별", ["여", "남"] as const, (v) => sex === v, setSex)}
        <label className="flex items-center gap-2">
          <span className={LABEL}>생년월일</span>
          <input
            type="date"
            value={birth}
            max="1976-12-31"
            onChange={(e) => setBirth(e.target.value)}
            className={`${FIELD} w-44`}
          />
          {birth ? (
            <span className="text-[14px] text-ink-3 tabular-nums">
              {ageOf(birth)}세
            </span>
          ) : null}
        </label>
        {radios("장기요양등급", GRADES, (v) => grade === v, setGrade)}
        <label className="flex items-center gap-2">
          <span className={LABEL}>인정번호</span>
          <input
            value={certNo}
            onChange={(e) => setCertNo(e.target.value.toUpperCase())}
            placeholder="L1234567890"
            className={`${FIELD} min-w-0 flex-1`}
          />
        </label>
        <label className="flex items-center gap-2">
          <span className={LABEL}>인정 유효기간</span>
          <input
            type="date"
            value={until}
            min={TOMORROW}
            onChange={(e) => setUntil(e.target.value)}
            className={`${FIELD} w-44`}
          />
          <span className="text-[14px] text-ink-3">까지</span>
        </label>
        {radios("본인부담", COPAYS, (v) => copay === v, setCopay)}
        {radios("서비스", SERVICES, (v) => service === v, setService)}
        <div
          role="group"
          aria-label="이용 요일"
          className="flex items-start gap-2"
        >
          <span className={LABEL}>이용 요일</span>
          <div className="flex gap-1.5">
            {WEEK.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={days.includes(d)}
                onClick={() =>
                  setDays(
                    days.includes(d)
                      ? days.filter((x) => x !== d)
                      : [...days, d],
                  )
                }
                className={`${RADIO(days.includes(d))} w-10 px-0`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
        {radios("담당자", managers, (v) => manager === v, setManager)}
        <PlaceFields
          title="집 주소"
          v={home}
          set={setHome}
          namePlaceholder="집"
          onFind={() => setPicking("home")}
        />
        <div className="flex flex-col gap-4 border-t border-line pt-4">
          <span className="text-[15px] font-bold text-ink">송영 주소</span>
          {radios(
            "타시는 곳",
            ["집과 같아요", "따로 넣기"] as const,
            (v) => rideSame === (v === "집과 같아요"),
            (v) => setRideSame(v === "집과 같아요"),
          )}
          {rideSame ? null : (
            <PlaceFields
              v={ride}
              set={setRide}
              namePlaceholder="새봄경로당 앞"
              onFind={() => setPicking("ride")}
            />
          )}
        </div>
        <div
          role="group"
          aria-label="건강 · 돌봄"
          className="flex flex-col gap-4 border-t border-line pt-4"
        >
          <span className="text-[15px] font-bold text-ink">건강 · 돌봄</span>
          <div
            role="group"
            aria-label="특이사항"
            className="flex items-start gap-2"
          >
            <span className={LABEL}>특이사항</span>
            <div className="flex flex-wrap gap-1.5">
              {TAGS.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={tags.includes(t)}
                  onClick={() =>
                    setTags(
                      tags.includes(t)
                        ? tags.filter((x) => x !== t)
                        : [...tags, t],
                    )
                  }
                  className={RADIO(tags.includes(t))}
                >
                  #{t}
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2">
            <span className={LABEL}>앓는 병</span>
            <input
              value={ills}
              onChange={(e) => setIlls(e.target.value)}
              placeholder="고혈압, 당뇨"
              className={`${FIELD} min-w-0 flex-1`}
            />
          </label>
          <label className="flex items-center gap-2">
            <span className={LABEL}>먹는 약</span>
            <input
              value={meds}
              onChange={(e) => setMeds(e.target.value)}
              placeholder="아모디핀"
              className={`${FIELD} min-w-0 flex-1`}
            />
          </label>
          {radios("식사", MEALS, (v) => meal === v, setMeal)}
          {radios("거동", WALKS, (v) => walk === v, setWalk)}
          <label className="flex items-center gap-2">
            <span className={LABEL}>다니는 병원</span>
            <input
              value={hospital}
              onChange={(e) => setHospital(e.target.value)}
              placeholder="가람중앙병원 내과"
              className={`${FIELD} min-w-0 flex-1`}
            />
          </label>
        </div>
        <div
          role="group"
          aria-label="가족 대표"
          className="flex flex-col gap-4 border-t border-line pt-4"
        >
          <span className="text-[15px] font-bold text-ink">가족 대표</span>
          <label className="flex items-center gap-2">
            <span className={LABEL}>이름</span>
            <input
              value={fam.name}
              onChange={(e) => setFam({ ...fam, name: e.target.value })}
              aria-label="가족 대표 이름"
              placeholder="홍길동"
              className={`${FIELD} w-40`}
            />
          </label>
          {radios(
            "관계",
            RELATIONS,
            (v) => fam.relation === v,
            (v) => setFam({ ...fam, relation: v }),
          )}
          <label className="flex items-center gap-2">
            <span className={LABEL}>휴대폰</span>
            <input
              value={fam.phone}
              onChange={(e) => setFam({ ...fam, phone: e.target.value })}
              aria-label="가족 대표 휴대폰"
              inputMode="tel"
              placeholder="010-0000-0000"
              className={`${FIELD} w-44`}
            />
          </label>
        </div>
      </div>
      <footer className="flex px-5 py-4">
        <button
          type="button"
          disabled={!!bad}
          onClick={() =>
            onSave({
              id: `n${Date.now()}`,
              guardians: [],
              // live는 고른 날부터 바로 이용 중(지도에 나옴). demo는 내일부터 (12/12)
              state: LIVE ? "이용 중" : "시작 전",
              startedOn: LIVE ? TODAY_ISO : TOMORROW,
              ...o,
              name: name.trim(),
              age: ageOf(birth),
              sex,
              birth,
              tags,
              health: {
                ills: list(ills),
                meds: list(meds),
                meal: meal!,
                walk: walk!,
                hospital: hospital.trim(),
              },
              grade: grade!,
              service,
              days,
              manager,
              family: fam,
              address: home.addr,
              homeName: home.name.trim(),
              homeAt: home.at!,
              ride: rideSame
                ? undefined
                : { name: ride.name.trim(), addr: ride.addr, at: ride.at! },
              cert: { no: certNo.trim(), until },
              copay,
            })
          }
          className={`${SAVE} ml-auto`}
        >
          {bad ?? (o ? "저장" : "저장하고 출결에 넣기")}
        </button>
      </footer>
      {picking ? (
        <AddressPicker
          title={picking === "home" ? "집 주소" : "송영 주소"}
          zone={picking === "home"}
          start={(() => {
            const v = picking === "home" ? home : ride;
            return v.at ? { addr: v.addr, at: v.at } : null;
          })()}
          onBack={() => setPicking(null)}
          onPick={(x) => {
            (picking === "home" ? setHome : setRide)((v) => ({ ...v, ...x }));
            setPicking(null);
          }}
        />
      ) : null}
    </>
  );
}

type Draft = { name: string; addr: string; at: LL | null };

/** 이름(20자) + 주소 찾기. 주소 칸을 누르면 검색 · 핀 맞추기가 열린다 */
function PlaceFields({
  title,
  v,
  set,
  namePlaceholder,
  onFind,
}: {
  title?: string;
  v: Draft;
  set: (f: (v: Draft) => Draft) => void;
  namePlaceholder: string;
  onFind: () => void;
}) {
  return (
    <div
      role="group"
      aria-label={title}
      className={`flex flex-col gap-4 ${title ? "border-t border-line pt-4" : ""}`}
    >
      {title ? (
        <span className="text-[15px] font-bold text-ink">{title}</span>
      ) : null}
      <label className="flex items-center gap-2">
        <span className={LABEL}>이름</span>
        <input
          value={v.name}
          maxLength={20}
          onChange={(e) => {
            const name = e.target.value;
            set((x) => ({ ...x, name }));
          }}
          placeholder={namePlaceholder}
          className={`${FIELD} min-w-0 flex-1`}
        />
        <span className="w-12 shrink-0 text-right text-[13px] text-ink-3 tabular-nums">
          {v.name.length}/20
        </span>
      </label>
      <div className="flex items-center gap-2">
        <span className={LABEL}>주소</span>
        <button
          type="button"
          onClick={onFind}
          className={`${FIELD} flex min-w-0 flex-1 items-center gap-2 text-left`}
        >
          <Search size={15} className="shrink-0 text-ink-3" />
          {v.at ? (
            <span className="truncate">{v.addr}</span>
          ) : (
            <span className="text-ink-3">주소 검색</span>
          )}
        </button>
      </div>
    </div>
  );
}
