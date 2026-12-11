"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { SidePage } from "@/components/item-history";
import { NameSearch, SortSelect } from "@/components/records/toolbar";
import { FIELD, RADIO, SAVE, TABLE, TD, TabButton, Tabs, Tag, Toast } from "@/components/ui";
import { elders } from "@/lib/dummy";
import { GRADES, WEEK, daysText, seedEnded, seedMembers, seedPending, type Ended, type Grade, type Member, type Pending } from "@/lib/elders";

const MANAGERS = [...new Set(elders.map((x) => x.manager))];
const SORTS = { name: "이름순", manager: "담당자순", age: "나이 많은 순" } as const;
const HEAD = "text-left text-[13px] text-ink-3 [&_th]:h-10 [&_th]:border-b [&_th]:border-line [&_th]:px-3.5 [&_th]:font-medium";
const ROW = (on: boolean) => `cursor-pointer transition-colors ${on ? "bg-sunken" : "hover:bg-sunken/60"}`;

type Open = { kind: "member" | "ended" | "pending"; id: string } | null;

/**
 * 어르신 명단 (structure.md 10절, 12/12 사용자 결정: 평범한 표 + 오른쪽 세부 페이지).
 * 탭: 이용 중 · 이용 종료. 줄을 누르면 오른쪽 페이지에 그분 정보.
 * 센터 정보를 아직 안 넣은 분은 표 위에 따로(센터장만).
 */
export function EldersScreen({ onOpenMap }: { onOpenMap: (id: string) => void }) {
  const [tab, setTab] = useState<"in" | "out">("in");
  // ponytail: 명단은 이 화면 안에서만 바뀐다. Supabase 연결 때 어르신 센터 정보 · 이용 종료 테이블에 저장한다.
  const [members, setMembers] = useState(seedMembers);
  const [pending, setPending] = useState(seedPending);
  const [ended, setEnded] = useState(seedEnded);
  const [open, setOpen] = useState<Open>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);
  const show = (o: Open) => (setToast(null), setOpen(o));

  const member = open?.kind === "member" ? members.find((m) => m.id === open.id) : undefined;
  const gone = open?.kind === "ended" ? ended.find((m) => m.id === open.id) : undefined;
  const newcomer = open?.kind === "pending" ? pending.find((m) => m.id === open.id) : undefined;

  return (
    <main className="relative -ml-4 flex min-w-0 flex-1 flex-col overflow-hidden pl-4">
      <Tabs label="어르신 명단">
        <TabButton on={tab === "in"} onClick={() => (setTab("in"), setOpen(null))} label="이용 중" count={members.length} countLabel="이용 중" />
        <TabButton on={tab === "out"} onClick={() => (setTab("out"), setOpen(null))} label="이용 종료" count={ended.length} countLabel="이용 종료" />
      </Tabs>
      {tab === "in" ? (
        <InUse members={members} pending={pending} open={open} onOpen={show} />
      ) : (
        <EndedList ended={ended} open={open} onOpen={show} />
      )}

      {member ? <MemberPage key={member.id} m={member} onClose={() => setOpen(null)} onOpenMap={member.from ? undefined : () => onOpenMap(member.id)} /> : null}
      {gone ? (
        <EndedPage
          key={gone.id}
          m={gone}
          onClose={() => setOpen(null)}
          onBack={() => {
            setEnded(ended.filter((x) => x.id !== gone.id));
            setMembers([...members, { ...gone, tags: [], address: "", lastRx: "—", from: "내일부터" }]);
            setOpen(null);
            setToast(`${gone.name} 님은 내일부터 출결에 나와요. 송영 노선은 노선 관리에서 넣어 주세요`);
          }}
        />
      ) : null}
      {newcomer ? (
        <CenterInfoPage
          key={newcomer.id}
          p={newcomer}
          onClose={() => setOpen(null)}
          onSave={(m) => {
            setPending(pending.filter((x) => x.id !== newcomer.id));
            setMembers([...members, m]);
            setOpen(null);
            setToast(`${m.name} 님은 내일부터 출결 · 송영에 나와요`);
          }}
        />
      ) : null}
      <Toast msg={toast} fixed />
    </main>
  );
}

function InUse({ members, pending, open, onOpen }: { members: Member[]; pending: Pending[]; open: Open; onOpen: (o: Open) => void }) {
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [sort, setSort] = useState<keyof typeof SORTS>("name");
  const q = query.trim();
  const rows = members
    .filter((m) => (!q || m.name.includes(q) || m.manager.includes(q)) && (!tag || m.tags.includes(tag)))
    .sort((a, b) => (sort === "age" ? b.age - a.age : sort === "manager" ? a.manager.localeCompare(b.manager, "ko") : 0) || a.name.localeCompare(b.name, "ko"));

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto pr-4 pb-6">
      <div className="mb-3 flex shrink-0 items-center gap-2">
        <NameSearch value={query} onChange={setQuery} placeholder="이름 · 담당자" label="어르신 · 담당자 검색" />
        <SortSelect value={sort} onChange={setSort} options={SORTS} />
        {tag ? (
          <button type="button" onClick={() => setTag(null)} className="flex h-10 items-center gap-1 rounded-control bg-plate pr-2.5 pl-3.5 text-[14px] font-semibold text-on-plate">
            #{tag}
            <X size={15} aria-label="태그 거르기 풀기" className="text-on-plate-2" />
          </button>
        ) : null}
        <span className="ml-auto text-[14px] text-ink-3">{rows.length}명</span>
      </div>

      {pending.map((p) => (
        <div key={p.id} className="mb-2 flex shrink-0 items-center gap-3 rounded-box bg-surface py-2.5 pr-2.5 pl-3.5">
          <Tag tone="brand">센터 정보 없음</Tag>
          <span className="text-[15px] font-semibold">{p.name}</span>
          <span className="min-w-0 truncate text-[13px] text-ink-3">
            {p.age}세 · {p.address} · 가족 대표 {p.family.name}({p.family.relation})
          </span>
          <button type="button" onClick={() => onOpen({ kind: "pending", id: p.id })} className="ml-auto h-9 shrink-0 rounded-control bg-brand-strong px-3.5 text-[14px] font-bold text-white transition-colors hover:bg-brand-strong-hover">
            센터 정보 넣기
          </button>
        </div>
      ))}

      <div className="overflow-clip rounded-box bg-surface">
        <table className={TABLE}>
          <colgroup>
            <col className="w-[136px]" />
            <col className="w-[60px]" />
            <col className="w-[96px]" />
            <col className="w-[100px]" />
            <col className="w-[104px]" />
            <col className="w-[76px]" />
            <col />
            <col className="w-[128px]" />
            <col className="w-[96px]" />
            <col className="w-[96px]" />
          </colgroup>
          <thead className={HEAD}>
            <tr>
              <th scope="col">이름</th>
              <th scope="col">나이</th>
              <th scope="col">장기요양등급</th>
              <th scope="col">서비스</th>
              <th scope="col">이용 요일</th>
              <th scope="col">담당자</th>
              <th scope="col">특이사항</th>
              <th scope="col">가족 대표</th>
              <th scope="col">워치</th>
              <th scope="col">마지막 수신</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id} onClick={() => onOpen({ kind: "member", id: m.id })} className={ROW(open?.id === m.id)}>
                <td className={TD}>
                  <button type="button" onClick={() => onOpen({ kind: "member", id: m.id })} className="font-semibold outline-offset-4">
                    {m.name}
                  </button>
                  {m.isNew ? <Tag tone="brand" className="ml-1.5">새로 등록</Tag> : m.from ? <Tag className="ml-1.5">{m.from}</Tag> : null}
                </td>
                <td className={TD}>{m.age}세</td>
                <td className={TD}>{m.grade}</td>
                <td className={TD}>{m.service}</td>
                <td className={TD}>{daysText(m.days)}</td>
                <td className={TD}>{m.manager}</td>
                <td className={`${TD} truncate`}>
                  {m.tags.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={(e) => (e.stopPropagation(), setTag(tag === t ? null : t))}
                      aria-pressed={tag === t}
                      className="mr-1 rounded-full transition-opacity hover:opacity-75"
                    >
                      <Tag tone={tag === t ? "picked" : "plain"}>#{t}</Tag>
                    </button>
                  ))}
                </td>
                <td className={TD}>
                  {m.family.name}
                  <span className="text-ink-3">({m.family.relation})</span>
                </td>
                <td className={TD}>
                  <Watch m={m} />
                </td>
                <td className={TD}>{m.lastRx}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length ? null : (
          <p className="grid h-32 place-items-center text-[15px] text-ink-3">
            {q ? `「${q}」 어르신을 찾지 못했어요` : `#${tag} 태그가 있는 분이 없어요`}
          </p>
        )}
      </div>
    </div>
  );
}

/** 워치: 차고 계시면 옅게 「착용」, 아니면 미착용 태그(지도와 같은 말). 언제부터는 표에선 마지막 수신이 말해 주고, 세부 페이지에만 쓴다 */
function Watch({ m, since = false }: { m: Member; since?: boolean }) {
  if (m.from) return <span className="text-ink-3">—</span>;
  if (!m.watchOffSince) return <span className="text-ink-3">착용</span>;
  return (
    <span className="flex items-center gap-1.5">
      <Tag tone="off">미착용</Tag>
      {since ? <span className="text-[14px] text-ink-2">{m.watchOffSince}부터</span> : null}
    </span>
  );
}

function EndedList({ ended, open, onOpen }: { ended: Ended[]; open: Open; onOpen: (o: Open) => void }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto pr-4 pb-6">
      <div className="overflow-clip rounded-box bg-surface">
        <table className={TABLE}>
          <colgroup>
            <col className="w-[120px]" />
            <col className="w-[60px]" />
            <col className="w-[100px]" />
            <col className="w-[110px]" />
            <col className="w-[110px]" />
            <col />
            <col className="w-[110px]" />
          </colgroup>
          <thead className={HEAD}>
            <tr>
              <th scope="col">이름</th>
              <th scope="col">나이</th>
              <th scope="col">서비스</th>
              <th scope="col">마지막 담당자</th>
              <th scope="col">이용 종료일</th>
              <th scope="col">사유</th>
              <th scope="col">처리한 사람</th>
            </tr>
          </thead>
          <tbody>
            {ended.map((m) => (
              <tr key={m.id} onClick={() => onOpen({ kind: "ended", id: m.id })} className={ROW(open?.id === m.id)}>
                <td className={TD}>
                  <button type="button" onClick={() => onOpen({ kind: "ended", id: m.id })} className="font-semibold outline-offset-4">
                    {m.name}
                  </button>
                </td>
                <td className={TD}>{m.age}세</td>
                <td className={TD}>{m.service}</td>
                <td className={TD}>{m.manager}</td>
                <td className={TD}>{m.endedOn}</td>
                <td className={`${TD} truncate`}>
                  {m.reason}
                  {m.memo ? <span className="text-ink-3"> · {m.memo}</span> : null}
                </td>
                <td className={TD}>{m.by}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {ended.length ? null : <p className="grid h-32 place-items-center text-[15px] text-ink-3">이용을 마치신 분이 없어요</p>}
      </div>
    </div>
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

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="rounded-box bg-surface p-4">
    <h3 className="mb-3.5 text-[16px] font-bold">{title}</h3>
    {children}
  </section>
);

/** 이용 중인 분의 세부 페이지 (structure.md 11-1의 프로필 · 지금) */
function MemberPage({ m, onClose, onOpenMap }: { m: Member; onClose: () => void; onOpenMap?: () => void }) {
  return (
    <SidePage title={m.name} sub={`${m.age}세 · ${m.grade} · ${m.service}`} onClose={onClose} top="top-0">
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-4">
        <Section title="프로필">
          <Rows
            items={[
              ["담당자", m.manager],
              ["이용 요일", <Days key="d" days={m.days} />],
              ["집 주소", m.address || <span className="text-ink-3">아직 없어요</span>],
              [
                "가족 대표",
                <>
                  {m.family.name}({m.family.relation})
                  <span className="block text-[14px] text-ink-2">{m.family.phone}</span>
                </>,
              ],
              ["특이사항", m.tags.length ? <span className="flex flex-wrap gap-1">{m.tags.map((t) => <Tag key={t}>#{t}</Tag>)}</span> : <span className="text-ink-3">없음</span>],
            ]}
          />
        </Section>
        {m.from ? null : (
          <Section title="워치">
            <Rows
              items={[
                ["착용", <Watch key="w" m={m} since />],
                ["마지막 수신", m.lastRx],
              ]}
            />
          </Section>
        )}
      </div>
      {onOpenMap ? (
        <footer className="flex px-5 py-4">
          <button type="button" onClick={onOpenMap} className={`${SAVE} ml-auto`}>
            지도에서 보기
          </button>
        </footer>
      ) : null}
    </SidePage>
  );
}

/** 월~금 다섯 칸, 오는 날만 진하게 */
function Days({ days }: { days: string[] }) {
  return (
    <span className="flex items-center gap-1" aria-label={daysText(days)}>
      {WEEK.map((d) => (
        <span key={d} aria-hidden className={`grid size-7 place-items-center rounded-mark text-[13px] font-semibold ${days.includes(d) ? "bg-plate text-on-plate" : "bg-sunken text-ink-3"}`}>
          {d}
        </span>
      ))}
    </span>
  );
}

/** 이용 종료한 분 (structure.md 11-2). 센터장에게만 「다시 이용」 */
function EndedPage({ m, onClose, onBack }: { m: Ended; onClose: () => void; onBack: () => void }) {
  return (
    <SidePage title={m.name} sub={`이용 종료 · 위치를 보지 않아요`} onClose={onClose} top="top-0">
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-4">
        <Section title="이용 종료">
          <Rows
            items={[
              ["이용 종료일", m.endedOn],
              ["사유", m.reason],
              ["메모", m.memo ?? <span className="text-ink-3">없음</span>],
              ["처리한 사람", m.by],
            ]}
          />
        </Section>
        <Section title="이용하시던 동안">
          <Rows
            items={[
              ["마지막 담당자", m.manager],
              ["장기요양등급", m.grade],
              ["서비스", m.service],
              ["이용 요일", daysText(m.days)],
              ["가족 대표", `${m.family.name}(${m.family.relation}) · ${m.family.phone}`],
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

const LABEL = "w-24 shrink-0 pt-2.5 text-[14px] font-semibold text-ink-2";

/** 센터 정보 넣기 (structure.md 11절 어르신 정보 창). 이름 · 나이는 위듀에서 오므로 제목에만. 송영은 노선 관리에서 */
function CenterInfoPage({ p, onClose, onSave }: { p: Pending; onClose: () => void; onSave: (m: Member) => void }) {
  const [grade, setGrade] = useState<Grade | null>(null);
  const [service, setService] = useState<Member["service"]>("주간보호");
  const [days, setDays] = useState<string[]>([...WEEK]);
  const [manager, setManager] = useState(MANAGERS[0]);
  const [address, setAddress] = useState(p.address);
  const [fam, setFam] = useState(p.family);
  const bad = !grade ? "장기요양등급을 골라 주세요" : !days.length ? "이용 요일을 하나 이상 골라 주세요" : !address.trim() ? "집 주소를 넣어 주세요" : !fam.name.trim() || !fam.phone.trim() ? "가족 대표 이름 · 휴대폰을 넣어 주세요" : null;
  const radios = <T extends string>(label: string, list: readonly T[], on: (v: T) => boolean, pick: (v: T) => void) => (
    <div role="radiogroup" aria-label={label} className="flex items-start gap-2">
      <span className={LABEL}>{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {list.map((v) => (
          <button key={v} type="button" role="radio" aria-checked={on(v)} onClick={() => pick(v)} className={RADIO(on(v))}>
            {v}
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <SidePage title="센터 정보 넣기" sub={`${p.name} · ${p.age}세`} onClose={onClose} top="top-0">
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
        {radios("장기요양등급", GRADES, (v) => grade === v, setGrade)}
        {radios("서비스", ["주간보호", "주·야간보호"] as const, (v) => service === v, setService)}
        <div role="group" aria-label="이용 요일" className="flex items-start gap-2">
          <span className={LABEL}>이용 요일</span>
          <div className="flex gap-1.5">
            {WEEK.map((d) => (
              <button key={d} type="button" aria-pressed={days.includes(d)} onClick={() => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])} className={`${RADIO(days.includes(d))} w-10 px-0`}>
                {d}
              </button>
            ))}
          </div>
        </div>
        {radios("담당자", MANAGERS, (v) => manager === v, setManager)}
        <label className="flex items-center gap-2">
          <span className={`${LABEL} pt-0`}>집 주소</span>
          <input value={address} onChange={(e) => setAddress(e.target.value)} className={`${FIELD} min-w-0 flex-1`} />
        </label>
        <label className="flex items-center gap-2">
          <span className={`${LABEL} pt-0`}>가족 대표</span>
          <input value={fam.name} onChange={(e) => setFam({ ...fam, name: e.target.value })} aria-label="가족 대표 이름" className={`${FIELD} w-28`} />
          <input value={fam.phone} onChange={(e) => setFam({ ...fam, phone: e.target.value })} aria-label="가족 대표 휴대폰" inputMode="tel" className={`${FIELD} min-w-0 flex-1`} />
        </label>
      </div>
      <footer className="flex px-5 py-4">
        <button
          type="button"
          disabled={!!bad}
          onClick={() => onSave({ id: p.id, name: p.name, age: p.age, grade: grade!, service, days, manager, tags: [], family: fam, address: address.trim(), lastRx: "—", isNew: true, from: "내일부터" })}
          className={`${SAVE} ml-auto`}
        >
          {bad ?? "저장하고 출결에 넣기"}
        </button>
      </footer>
    </SidePage>
  );
}
