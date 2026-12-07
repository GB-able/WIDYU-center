"use client";

import { useEffect, useState } from "react";
import { Pencil, X } from "lucide-react";
import { SidePage } from "@/components/item-history";
import { ManagerSelect, NameSearch } from "@/components/records/toolbar";
import { TabButton, Tag } from "@/components/ui";
import { NOW, TODAY, elders, type Elder } from "@/lib/dummy";
import { ABSENT_WHY, NOW_MIN, ORDER, band, dur, edgeHint, hm, toMin, usedMin, type Att } from "@/lib/attendance";

type Props = { att: Record<string, Att>; onChange: (id: string, a: Att) => void };
type View = "all" | "in" | "van" | "absent" | "out";
const VIEWS: { v: View; label: string; has: (a: Att) => boolean }[] = [
  { v: "all", label: "전체", has: () => true },
  { v: "in", label: "출석", has: (a) => a.st === "입실" || a.st === "퇴실" },
  { v: "van", label: "송영 중", has: (a) => a.st === "송영 중" },
  { v: "absent", label: "결석", has: (a) => a.st === "결석" },
  { v: "out", label: "퇴실", has: (a) => a.st === "퇴실" },
];
const EMPTY: Record<View, string> = { all: "오늘 오실 분이 없어요", in: "아직 출석하신 분이 없어요", van: "송영 중인 분이 없어요", absent: "오늘 결석한 분이 없어요", out: "아직 퇴실하신 분이 없어요" };

/**
 * 출결 (structure.md 5절). 탭: 오늘 출결 · 프로그램 · 월간 출결.
 * 오늘 출결 (12/7 시안 「하루 시간 막대」): 줄마다 입실 → 지금(진한 막대) → 예정 퇴실(옅은 막대)을 08~21시 위에 그린다.
 * 손이 필요한 줄(송영 중 · 예정)이 맨 위. 센터 안심구역에 들어오시면 저절로 입실(12/7), 센터에 계신 분은 흐리게.
 */
export function AttendanceScreen(props: Props) {
  const [tab, setTab] = useState<"today" | "program" | "month">("today");
  return (
    <main className="relative -ml-4 flex min-w-0 flex-1 flex-col overflow-hidden pl-4">
      <div role="tablist" aria-label="출결" className="mt-3 mr-4 mb-4 flex shrink-0 gap-7 border-b border-line-strong">
        <TabButton on={tab === "today"} onClick={() => setTab("today")} label="오늘 출결" />
        <TabButton on={tab === "program"} onClick={() => setTab("program")} label="프로그램" />
        <TabButton on={tab === "month"} onClick={() => setTab("month")} label="월간 출결" />
      </div>
      {tab === "today" ? <Today {...props} /> : <p className="grid flex-1 place-items-center text-[15px] text-ink-3">이 탭은 오늘 출결이 정해진 뒤에 만들어요</p>}
    </main>
  );
}

function Today({ att, onChange }: Props) {
  const [view, setView] = useState<View>("all");
  const [query, setQuery] = useState("");
  const [manager, setManager] = useState("");
  const [absentFor, setAbsentFor] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const scope = elders.filter((x) => !manager || x.manager === manager).sort((a, b) => ORDER.indexOf(att[a.id].st) - ORDER.indexOf(att[b.id].st));
  const count = (v: View) => scope.filter((x) => VIEWS.find((f) => f.v === v)!.has(att[x.id])).length;
  const q = query.trim();
  const has = VIEWS.find((f) => f.v === view)!.has;
  const rows = scope.filter((x) => has(att[x.id]) && (!q || x.name.includes(q)));
  const notYet = scope.filter((x) => att[x.id].st === "예정").length;

  const act = (x: Elder, a: Att, msg: string) => (onChange(x.id, a), setToast(`${x.name} 님 ${msg}`));
  const absentElder = absentFor ? elders.find((x) => x.id === absentFor)! : null;

  return (
    <>
      {/* 도구 줄: 요약 숫자가 곧 거르기 (다시 누르면 전체) · 이름 · 담당자 … 기준 시각 */}
      <div className="flex shrink-0 items-center gap-2 pr-4 pb-3">
        <div role="radiogroup" aria-label="오늘 출결 거르기" className="flex gap-0.5 rounded-control bg-surface p-[3px]">
          {VIEWS.map(({ v, label }) => {
            const on = view === v;
            const n = count(v);
            return (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setView(on ? "all" : v)}
                className={`flex h-[34px] items-center gap-1.5 rounded-[6px] px-3 text-[14px] transition-colors ${on ? "bg-plate font-semibold text-on-plate" : "text-ink-2 hover:bg-sunken hover:text-ink"}`}
              >
                {label}
                <span className={`text-[13px] tabular-nums ${on ? "text-on-plate-2" : "text-ink-3"}`}>{v === "in" ? `${n}/${count("all")}` : n}</span>
              </button>
            );
          })}
        </div>
        <NameSearch value={query} onChange={setQuery} />
        <ManagerSelect value={manager} onChange={setManager} />
        <p className="ml-auto text-right text-[13px] text-ink-3 tabular-nums">
          {TODAY} {NOW} 기준{notYet ? <b className="ml-1.5 font-semibold text-ink-2">아직 안 오신 분 {notYet}명</b> : null}
          <br />
          이용 시간은 입실부터 퇴실까지 · 주야간보호 급여는 하루 이용 시간 구간으로 정해져요
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-4 pb-4 [scrollbar-gutter:stable]">
        <div className="overflow-hidden rounded-xl bg-surface">
          <table className="w-full table-fixed border-collapse text-[14px] tabular-nums">
            <thead className="sticky top-0 z-10 bg-surface">
              <tr className="text-left text-[13px] text-ink-3 [&>th]:h-10 [&>th]:border-b [&>th]:border-line [&>th]:px-3.5 [&>th]:font-medium [&>th]:whitespace-nowrap">
                <th className="w-[148px]">어르신</th>
                <th className="w-[150px]">상태</th>
                <th className="w-[84px]">송영</th>
                <th className="!pr-16 !pl-14">
                  <HourScale />
                </th>
                <th className="w-[150px]">이용 시간</th>
                <th className="w-[184px] !text-right">관리</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((x) => (
                <Row
                  key={x.id}
                  elder={x}
                  a={att[x.id]}
                  picked={absentFor === x.id}
                  act={(a, msg) => act(x, a, msg)}
                  onAbsent={() => setAbsentFor(x.id)}
                />
              ))}
            </tbody>
          </table>
          {rows.length ? null : <p className="grid h-40 place-items-center text-[15px] text-ink-3">{q ? `「${q}」 어르신을 찾지 못했어요` : EMPTY[view]}</p>}
        </div>
      </div>

      {absentElder ? (
        <AbsentPage
          key={absentElder.id}
          elder={absentElder}
          onClose={() => setAbsentFor(null)}
          onSave={(why, memo) => {
            act(absentElder, { ...att[absentElder.id], st: "결석", why, memo }, "오늘 결석으로 바꿨어요. 아침 · 저녁 송영 노선에서 뺐어요");
            setAbsentFor(null);
          }}
        />
      ) : null}

      <p role="status" className={`pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-plate px-4 py-2 text-[14px] text-on-plate transition-opacity duration-200 ${toast ? "opacity-100" : "opacity-0"}`}>
        {toast}
      </p>
    </>
  );
}

/* 하루 막대의 눈금: 08시 ~ 21시 */
const T0 = 8 * 60;
const T1 = 21 * 60;
const at = (m: number) => `${(Math.min(Math.max(m, T0), T1) - T0) / (T1 - T0) * 100}%`;
const HOURS = [10, 12, 14, 16, 18, 20];

function HourScale() {
  return (
    <div className="relative h-full" aria-label="08시부터 21시까지 하루">
      {HOURS.map((h) => (
        <span key={h} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: at(h * 60) }}>
          {h}시
        </span>
      ))}
    </div>
  );
}

/** 이용 시간 구간 경계 (입실부터 N시간) */
const EDGE_H = [3, 6, 8, 10, 13];

/**
 * 입실 → 지금(진한 막대) → 예정 퇴실(옅은 막대). 퇴실하면 입실~퇴실 한 막대. 주황 세로선이 지금.
 * 막대 양 끝에 시각, 막대 위에는 입실부터 3 · 6 · 8 · 10 · 13시간 지점을 흰 금으로 끊는다 (12/7 C안).
 */
function DayBar({ a, tone, dark }: { a: Att; tone: string; dark: boolean }) {
  const start = a.inn ?? NOW_MIN;
  const now = a.out ?? NOW_MIN;
  const end = a.out ?? a.plan;
  const rest = dark ? "bg-on-plate-2/40" : "bg-line";
  const cut = dark ? "bg-plate" : "bg-surface";
  const sub = dark ? "text-on-plate-2" : "text-ink-3";
  const span = (from: number, to: number) => ({ left: at(from), right: `calc(100% - ${at(to)})` });
  return (
    <div className="relative h-full">
      {dark ? null : HOURS.map((h) => <i key={h} className="absolute inset-y-0 w-px bg-line/70" style={{ left: at(h * 60) }} />)}
      {/* 남은 시간 (송영 중이면 가는 막대) */}
      {a.out == null ? <i className={`absolute top-4 h-3 ${a.inn == null ? "rounded-full" : "rounded-r-full"} ${rest}`} style={span(a.inn == null ? NOW_MIN : now, end)} /> : null}
      {a.inn != null ? <i className={`absolute top-4 h-3 ${a.out == null ? "rounded-l-full" : "rounded-full"} ${tone}`} style={span(start, now)} /> : null}
      {a.inn != null
        ? EDGE_H.filter((h) => start + h * 60 < end).map((h) => (
            <span key={h} className="absolute top-3.5" style={{ left: at(start + h * 60) }}>
              <i className={`block h-4 w-0.5 -translate-x-1/2 ${cut}`} />
              <span className={`absolute top-[17px] -translate-x-1/2 text-[10px] leading-none ${sub}`}>{h}h</span>
            </span>
          ))
        : null}
      {a.inn != null ? (
        <span className={`absolute top-[13px] pr-1.5 text-[12px] ${dark ? "text-on-plate" : "text-ink-2"}`} style={{ right: `calc(100% - ${at(start)})` }}>
          {hm(start)}
        </span>
      ) : null}
      <span className={`absolute top-[13px] pl-1.5 text-[12px] ${sub}`} style={{ left: at(end) }}>
        {hm(end)}
      </span>
      <i aria-hidden className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-brand-strong" style={{ left: at(NOW_MIN) }} />
    </div>
  );
}

const BTN_MAIN = "h-8 rounded-control bg-brand-strong px-3 text-[13px] font-bold text-white transition-colors hover:bg-brand-strong-hover";
const BTN_SUB = "h-8 rounded-control bg-sunken px-3 text-[13px] font-medium text-ink-2 transition-colors hover:bg-line hover:text-ink";

/** 시각 고치기 칸: 직접 입실 · 퇴실 체크와 자동으로 된 시각 고치기가 같이 쓴다. 기본은 지금 시각 */
type Edit = { which: "in" | "out"; fix: boolean };

function Row({ elder: x, a, picked, act, onAbsent }: { elder: Elder; a: Att; picked: boolean; act: (a: Att, msg: string) => void; onAbsent: () => void }) {
  const [edit, setEdit] = useState<Edit | null>(null);
  const quiet = a.st === "입실" || a.st === "퇴실" || a.st === "결석";
  const tone = picked ? "bg-plate text-on-plate" : "";
  const dim = picked ? "text-on-plate-2" : "text-ink-3";
  const cell = `h-12 px-3.5 whitespace-nowrap border-b border-line/70 ${tone}`;
  const used = usedMin(a);
  const expect = a.inn != null ? (a.out ?? a.plan) - a.inn : 0;
  const hint = a.st === "입실" ? edgeHint(expect) : null;
  const auto = a.st === "입실" ? a.autoIn : a.st === "퇴실" ? a.autoOut : false;
  const fixable = a.st === "입실" || a.st === "퇴실";
  return (
    <tr className={`[&:last-child>td]:border-b-0 ${quiet && !picked ? "text-ink-2" : ""}`}>
      <td className={cell}>
        <span className={`text-[15px] font-semibold ${quiet && !picked ? "text-ink-2" : ""}`}>{x.name}</span> <span className={`text-[13px] ${dim}`}>{x.age}세</span>
      </td>
      <td className={cell}>
        {fixable ? (
          <button
            type="button"
            onClick={() => setEdit({ which: a.st === "퇴실" ? "out" : "in", fix: true })}
            title={`${a.st} 시각 고치기`}
            className="group -mx-1 flex items-center rounded-control px-1 py-1"
          >
            <Tag tone={picked ? "picked" : "plain"}>{a.st}</Tag>
            {auto ? (
              <span className={`ml-1 text-[12px] ${dim}`} title={a.st === "입실" ? "센터 안심구역에 들어오셔서 저절로 입실했어요" : "센터 안심구역을 벗어나셔서 저절로 퇴실했어요"}>
                · 자동
              </span>
            ) : null}
            <Pencil size={12} className={`ml-1.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 ${dim}`} />
          </button>
        ) : (
          <>
            <Tag tone={picked ? "picked" : "plain"}>{a.st}</Tag>
            {a.st === "결석" ? <span className={`ml-1.5 text-[13px] ${dim}`}>{a.why}</span> : null}
          </>
        )}
      </td>
      <td className={cell}>
        {a.van && a.st === "결석" ? (
          <span className={dim} title="오늘 송영 노선에서 빠졌어요">{a.van}</span>
        ) : a.van ? (
          <a href="#transport" className={`rounded-control text-[14px] hover:underline ${a.st === "송영 중" ? "font-semibold" : ""}`} title="오늘 송영에서 이 노선 보기">
            {a.van} ›
          </a>
        ) : (
          <span className={dim}>직접</span>
        )}
      </td>
      <td className={`${cell} relative py-0 pr-16 pl-14`}>
        {a.st === "결석" ? <span className={`text-[13px] ${dim}`}>{a.memo}</span> : <DayBar a={a} dark={picked} tone={picked ? "bg-on-plate" : a.st === "퇴실" ? "bg-ink-3" : quiet ? "bg-ink-2" : "bg-ink"} />}
      </td>
      {/* 이용 시간 + 급여 구간 (12/7 「구간」 칸을 합침) */}
      <td className={cell}>
        {a.inn != null ? (
          <>
            {dur(used)}
            {hint ? (
              <span className={`block text-[12px] font-semibold ${picked ? "text-[#ffa45c]" : "text-brand-ink"}`}>{hint}</span>
            ) : (
              <span className={`block text-[12px] ${dim}`}>
                {band(expect)} {a.st === "퇴실" ? "확정" : "예상"}
              </span>
            )}
          </>
        ) : (
          <span className={dim}>—</span>
        )}
      </td>
      <td className={`${cell} relative text-right`}>
        {edit ? (
          <TimeEdit key={`${edit.which}${edit.fix}`} a={a} edit={edit} dark={picked} onClose={() => setEdit(null)} onSave={(next, msg) => (act(next, msg), setEdit(null))} />
        ) : null}
        <span className="inline-flex gap-1.5">
          {a.st === "송영 중" ? (
            <button type="button" onClick={() => setEdit({ which: "in", fix: false })} className={BTN_MAIN}>
              입실 체크
            </button>
          ) : a.st === "예정" ? (
            <>
              <button type="button" onClick={onAbsent} className={BTN_SUB}>
                결석 처리
              </button>
              <button type="button" onClick={() => setEdit({ which: "in", fix: false })} className={BTN_MAIN}>
                입실 체크
              </button>
            </>
          ) : a.st === "입실" ? (
            <button type="button" onClick={() => setEdit({ which: "out", fix: false })} className={BTN_SUB}>
              퇴실 체크
            </button>
          ) : a.st === "결석" ? (
            <button type="button" onClick={() => act({ ...a, st: "예정", why: undefined, memo: undefined }, "결석을 취소했어요. 송영 노선에 다시 넣었어요")} className={BTN_SUB}>
              결석 취소
            </button>
          ) : (
            <span className={`text-[13px] ${dim}`}>귀가 {hm(a.out!)}</span>
          )}
        </span>
      </td>
    </tr>
  );
}

/** 동작 칸 위에 겹쳐 뜨는 시각 입력. 지금보다 늦거나, 퇴실이 입실보다 이르면 막는다. 퇴실 고치기에는 「퇴실 취소」(외출을 퇴실로 잘못 잡았을 때) */
function TimeEdit({ a, edit, dark, onClose, onSave }: { a: Att; edit: Edit; dark: boolean; onClose: () => void; onSave: (a: Att, msg: string) => void }) {
  const isIn = edit.which === "in";
  const word = isIn ? "입실" : "퇴실";
  const [t, setT] = useState(hm((isIn ? a.inn : a.out) ?? NOW_MIN));
  const m = toMin(t);
  const err = !/^\d\d:\d\d$/.test(t) ? "시각을 넣어 주세요" : m > NOW_MIN ? "지금보다 늦을 수 없어요" : isIn ? (a.out != null && m >= a.out ? "퇴실보다 일러야 해요" : null) : m <= a.inn! ? "입실보다 늦어야 해요" : null;
  const save = () => {
    if (err) return;
    const msg = edit.fix ? `${word} 시각을 ${t}로 고쳤어요` : `${t} ${word}로 기록했어요`;
    onSave(isIn ? { ...a, st: a.st === "퇴실" ? "퇴실" : "입실", inn: m, autoIn: false } : { ...a, st: "퇴실", out: m, autoOut: false }, isIn ? msg : `${msg}. 이용 시간 ${dur(m - a.inn!)}`);
  };
  return (
    <div
      role="group"
      aria-label={`${word} 시각`}
      onKeyDown={(e) => (e.key === "Escape" ? (e.stopPropagation(), onClose()) : e.key === "Enter" ? save() : null)}
      className={`absolute inset-y-0 right-0 z-10 flex items-center gap-1.5 pr-3.5 pl-3 ${dark ? "bg-plate" : "bg-surface"}`}
    >
      <label className="flex items-center gap-1.5 text-[13px] font-semibold">
        {word}
        <input
          type="time"
          value={t}
          autoFocus
          onChange={(e) => setT(e.target.value)}
          aria-invalid={!!err}
          className={`h-8 rounded-control px-2 text-[14px] tabular-nums outline-none focus:outline-2 ${dark ? "bg-plate-2 text-on-plate focus:outline-on-plate" : "bg-sunken focus:outline-ink"} ${err ? "outline-2 outline-caution" : ""}`}
        />
      </label>
      {err ? <span className="text-[12px] text-caution">{err}</span> : null}
      {edit.fix && !isIn ? (
        <button type="button" onClick={() => onSave({ ...a, st: "입실", out: undefined, autoOut: undefined }, "퇴실을 취소했어요. 다시 입실 중이에요")} className={BTN_SUB}>
          퇴실 취소
        </button>
      ) : null}
      <button type="button" disabled={!!err} onClick={save} className={`${BTN_MAIN} disabled:bg-line disabled:text-ink-3`}>
        저장
      </button>
      <button type="button" onClick={onClose} aria-label="닫기" className={`grid size-8 place-items-center rounded-control ${dark ? "text-on-plate-2 hover:text-on-plate" : "text-ink-3 hover:bg-sunken hover:text-ink"}`}>
        <X size={16} />
      </button>
    </div>
  );
}

/** 결석 처리 (structure.md 5-1): 사유 고르기 + 메모. 저장하면 오늘 아침 · 저녁 송영 노선에서 빠진다. */
function AbsentPage({ elder: x, onClose, onSave }: { elder: Elder; onClose: () => void; onSave: (why: string, memo?: string) => void }) {
  const [why, setWhy] = useState("");
  const [memo, setMemo] = useState("");
  return (
    <SidePage title={x.name} sub={`${x.age}세 · 담당 ${x.manager} · ${x.service}`} onClose={onClose} top="top-0">
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <p className="text-[15px] font-semibold">오늘 결석 처리 · {TODAY}</p>
        <p className="text-[13px] text-ink-3">저장하면 오늘 아침 · 저녁 송영 노선에서 빠져요</p>
        <div role="radiogroup" aria-label="결석 사유" className="mt-4 flex flex-wrap gap-1.5">
          {ABSENT_WHY.map((o) => {
            const on = why === o;
            return (
              <button
                key={o}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setWhy(o)}
                className={`h-10 rounded-control px-3.5 text-[14px] transition-colors ${on ? "bg-plate font-semibold text-on-plate" : "bg-surface text-ink-2 hover:text-ink"}`}
              >
                {o}
              </button>
            );
          })}
        </div>
        <label className="mt-4 block">
          <span className="text-[14px] font-semibold text-ink-2">메모</span>
          <textarea
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            rows={4}
            placeholder="예) 따님이 아침에 전화 주심. 내일은 오신다고 함"
            className="mt-1.5 block w-full resize-none rounded-xl bg-surface px-3 py-2.5 text-[14px] outline-none placeholder:text-ink-3 focus:outline-2 focus:outline-ink"
          />
        </label>
      </div>
      <footer className="flex justify-end gap-2 border-t border-line px-5 py-3">
        <button type="button" onClick={onClose} className="h-10 rounded-control bg-surface px-4 text-[14px] font-medium text-ink-2 hover:text-ink">
          닫기
        </button>
        <button
          type="button"
          disabled={!why}
          onClick={() => onSave(why, memo.trim() || undefined)}
          className="h-10 rounded-control bg-brand-strong px-4 text-[14px] font-bold text-white transition-colors hover:bg-brand-strong-hover disabled:bg-line disabled:font-medium disabled:text-ink-3"
        >
          {why ? "결석으로 저장" : "사유를 골라 주세요"}
        </button>
      </footer>
    </SidePage>
  );
}
