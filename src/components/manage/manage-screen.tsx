"use client";

import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { SidePage } from "@/components/item-history";
import { AddressPicker } from "@/components/elders/address-picker";
import { KAKAO_KEY, loadSdk } from "@/components/map/kakao-map";
import { RemoveButton } from "@/components/transport/routes-board";
import { phoneFmt } from "@/components/transport/drivers";
import { FIELD, RADIO, SAVE, TabButton, Tabs, Toast } from "@/components/ui";
import { seedPeople, TODAY_ISO, type LL } from "@/lib/elders";
import {
  DAYS,
  HEAD,
  ORG,
  RADII,
  SERVICE_SETS,
  offLabel,
  seedCenter,
  seedHours,
  seedOffs,
  type Center,
  type Hours,
  type Off,
  type Radius,
} from "@/lib/center";

const TABS = ["센터 정보", "직원"] as const;
type Open = "center" | "zone" | "hours" | { off: string | "add" } | null;
const using = seedPeople().filter((p) => p.state === "이용 중").length;

/**
 * 관리 (structure.md 12절, 센터장만). 12/14: 담당 배정 탭은 없앰(담당자는 어르신 명단에서 바꿈).
 * 센터 정보는 위 → 아래로 한 줄, 판마다 「수정」 → 오른쪽 페이지.
 */
export function ManageScreen() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("센터 정보");
  // ponytail: 화면 안에서만 바뀐다. Supabase 연결 때 센터 테이블에 저장하고 모든 센터 안심구역에 반영한다(12-3).
  const [center, setCenter] = useState(seedCenter);
  const [hours, setHours] = useState(seedHours);
  const [offs, setOffs] = useState(seedOffs);
  const [open, setOpen] = useState<Open>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);
  const show = (o: Open) => (setToast(null), setOpen(o));
  const done = (msg: string) => (setToast(msg), setOpen(null));

  const upcoming = offs.filter((o) => (o.to ?? o.from) >= TODAY_ISO).sort((a, b) => a.from.localeCompare(b.from));
  const offOpen = open && typeof open === "object" ? open.off : null;

  return (
    <main className="relative -ml-4 flex min-w-0 flex-1 flex-col overflow-hidden pl-4">
      <Tabs label="관리">
        {TABS.map((t) => (
          <TabButton key={t} on={tab === t} onClick={() => (setOpen(null), setTab(t))} label={t} />
        ))}
      </Tabs>

      {tab === "센터 정보" ? (
        <div className="min-h-0 flex-1 overflow-y-auto pr-4 pb-8">
          <div className="mx-auto flex w-full max-w-[760px] flex-col gap-3">
            <Section title="센터" onEdit={() => show("center")}>
              <KV
                rows={[
                  ["센터 이름", center.name],
                  ["제공 서비스", center.service],
                  [
                    "정원",
                    <>
                      {center.cap}명 <span className="text-[13px] text-ink-3">· 지금 {using}명 이용 중</span>
                    </>,
                  ],
                  ["주소", center.addr],
                  ["대표 전화", center.phone],
                  ["센터장", HEAD],
                ]}
              />
            </Section>

            <Section title="센터 안심구역" onEdit={() => show("zone")}>
              <p className="mt-0.5 mb-3.5 text-[14px] text-ink-3 tabular-nums">반경 {center.radius}m</p>
              <ZoneMap key={`${center.radius}-${center.at.lat}-${center.at.lng}`} at={center.at} radius={center.radius} className="h-[220px]" />
            </Section>

            <Section title="운영 시간" onEdit={() => show("hours")}>
              <ul className="mt-2.5 text-[15px] tabular-nums">
                {DAYS.map((d) => {
                  const h = hours[d];
                  return (
                    <li key={d} className="flex h-10 items-center gap-5 border-t border-line/70">
                      <span className="w-6 font-semibold">{d}</span>
                      {h ? `${h.from} – ${h.to}` : <span className="text-[14px] text-ink-3">쉼</span>}
                    </li>
                  );
                })}
              </ul>
            </Section>

            <Section title="쉬는 날" action="쉬는 날 추가" onEdit={() => show({ off: "add" })}>
              {upcoming.length ? (
                <ul className="mt-2.5 text-[15px] tabular-nums">
                  {upcoming.map((o) => (
                    <li key={o.id} className="border-t border-line/70">
                      <button
                        type="button"
                        onClick={() => show({ off: o.id })}
                        className={`-mx-2 flex h-10 w-[calc(100%+16px)] items-center gap-5 rounded-control px-2 text-left transition-colors ${offOpen === o.id ? "bg-sunken" : "hover:bg-sunken/60"}`}
                      >
                        <span className="w-60 shrink-0">{offLabel(o)}</span>
                        <span className="truncate text-[14px] text-ink-2">{o.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2.5 border-t border-line/70 pt-4 pb-1 text-[15px] text-ink-3">다가오는 쉬는 날이 없어요</p>
              )}
            </Section>

            <Section title="기관 정보" note="위듀에 문의해 바꿔요">
              <KV rows={ORG.map(([k, v]) => [k, v])} />
            </Section>
          </div>
        </div>
      ) : (
        <p className="grid flex-1 place-items-center text-[15px] text-ink-3">직원 탭은 다음에 만들어요</p>
      )}

      {open === "center" ? (
        <CenterPage
          c={center}
          onClose={() => setOpen(null)}
          onSave={(c) => {
            setCenter(c);
            done("센터 정보를 저장했어요");
          }}
        />
      ) : open === "zone" ? (
        <ZonePage
          c={center}
          onClose={() => setOpen(null)}
          onSave={(radius) => {
            setCenter({ ...center, radius });
            done(`센터 안심구역을 ${radius}m로 바꿨어요`);
          }}
        />
      ) : open === "hours" ? (
        <HoursPage
          h={hours}
          onClose={() => setOpen(null)}
          onSave={(h) => {
            setHours(h);
            done("운영 시간을 저장했어요");
          }}
        />
      ) : offOpen ? (
        <OffPage
          key={offOpen}
          o={offs.find((x) => x.id === offOpen)}
          onClose={() => setOpen(null)}
          onRemove={(o) => {
            setOffs(offs.filter((x) => x.id !== o.id));
            done(`「${o.name}」 쉬는 날을 삭제했어요`);
          }}
          onSave={(o) => {
            setOffs(offs.some((x) => x.id === o.id) ? offs.map((x) => (x.id === o.id ? o : x)) : [...offs, o]);
            done(offOpen === "add" ? `「${o.name}」 쉬는 날을 추가했어요` : `「${o.name}」 쉬는 날을 수정했어요`);
          }}
        />
      ) : null}

      <Toast msg={toast} fixed />
    </main>
  );
}

/** 흰 판 하나: 제목 + 오른쪽 「수정」(또는 고칠 수 없는 까닭) */
function Section({ title, action = "수정", note, onEdit, children }: { title: string; action?: string; note?: string; onEdit?: () => void; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="rounded-box bg-surface px-5.5 pt-4 pb-5">
      <header className="flex min-h-9 items-center justify-between gap-3">
        <h2 className="text-[16px] font-bold tracking-[-0.02em]">{title}</h2>
        {onEdit ? (
          <button type="button" onClick={onEdit} className="h-9 rounded-control bg-sunken px-3.5 text-[14px] font-semibold text-ink-2 transition-colors hover:bg-line hover:text-ink">
            {action}
          </button>
        ) : (
          <span className="text-[13px] text-ink-3">{note}</span>
        )}
      </header>
      {children}
    </section>
  );
}

function KV({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="mt-3 grid grid-cols-[136px_1fr] gap-y-3 text-[15px] tabular-nums">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="pt-px text-[14px] text-ink-3">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** 센터 자리와 안심구역 원. 보기만 하는 지도(끌기 · 확대 없음). 반경이 바뀌면 key로 다시 그린다 */
function ZoneMap({ at, radius, className }: { at: LL; radius: Radius; className: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [fail, setFail] = useState(!KAKAO_KEY);
  useEffect(() => {
    if (!KAKAO_KEY) return;
    let dead = false;
    loadSdk().then(
      () => {
        if (dead || !box.current) return;
        const k = window.kakao.maps;
        const c = new k.LatLng(at.lat, at.lng);
        const m = new k.Map(box.current, { center: c, level: 4, draggable: false, disableDoubleClickZoom: true, scrollwheel: false });
        // 지도 화면의 안심구역과 같은 모양(점선 회색)
        const ring = new k.Circle({ map: m, center: c, radius, strokeWeight: 1.5, strokeColor: "#6B6B68", strokeStyle: "dash", fillColor: "#1E1E1D", fillOpacity: 0.05 });
        new k.Circle({ map: m, center: c, radius: 6, strokeWeight: 2, strokeColor: "#FFFFFF", fillColor: "#1E1E1D", fillOpacity: 1 });
        m.setBounds(ring.getBounds(), 16, 16, 16, 16); // 원이 칸 안에 다 들어오게
      },
      () => !dead && setFail(true),
    );
    return () => {
      dead = true;
    };
    // 지도는 한 번만 만든다(바뀌면 key로 다시)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className={`relative overflow-hidden rounded-control bg-sunken ${className}`}>
      {fail ? <p className="grid h-full place-items-center text-[14px] text-ink-3">지도를 불러오지 못했어요</p> : <div ref={box} className="kakao-map absolute inset-0" />}
    </div>
  );
}

const LABEL = "flex h-10 w-24 shrink-0 items-center text-[14px] font-semibold text-ink-2";

function Foot({ bad, onSave, children }: { bad: string | null; onSave: () => void; children?: React.ReactNode }) {
  return (
    <footer className="flex items-center gap-2 px-5 py-4">
      {children}
      <button type="button" disabled={!!bad} onClick={onSave} className={`${SAVE} ml-auto`}>
        {bad ?? "저장"}
      </button>
    </footer>
  );
}

/** 센터 수정 (12-3): 이름이 없거나 정원이 숫자가 아니면 막는다 */
function CenterPage({ c, onClose, onSave }: { c: Center; onClose: () => void; onSave: (c: Center) => void }) {
  const [f, setF] = useState({ ...c, cap: String(c.cap) });
  const [picking, setPicking] = useState(false);
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p });
  const name = f.name.trim();
  const cap = Number(f.cap);
  const bad = !name
    ? "센터 이름을 넣어 주세요"
    : !/^\d+$/.test(f.cap) || cap < 1
      ? "정원을 숫자로 넣어 주세요"
      : f.phone.replace(/\D/g, "").length < 9
        ? "대표 전화를 끝까지 넣어 주세요"
        : null;
  return (
    <SidePage title="센터 수정" onClose={onClose} top="top-0">
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
        <label className="flex items-center gap-2">
          <span className={LABEL}>센터 이름</span>
          <input value={f.name} maxLength={30} onChange={(e) => set({ name: e.target.value })} className={`${FIELD} min-w-0 flex-1`} />
        </label>
        <div role="radiogroup" aria-label="제공 서비스" className="flex items-center gap-1.5">
          <span className={`${LABEL} mr-0.5`}>제공 서비스</span>
          {SERVICE_SETS.map((s) => (
            <button key={s} type="button" role="radio" aria-checked={f.service === s} onClick={() => set({ service: s })} className={RADIO(f.service === s)}>
              {s}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2">
          <span className={LABEL}>정원</span>
          <input inputMode="numeric" value={f.cap} onChange={(e) => set({ cap: e.target.value.replace(/\D/g, "").slice(0, 3) })} className={`${FIELD} w-24`} />
          <span className="text-[14px] text-ink-2">명</span>
        </label>
        <label className="flex items-center gap-2">
          <span className={LABEL}>대표 전화</span>
          <input type="tel" inputMode="numeric" value={f.phone} onChange={(e) => set({ phone: phoneFmt(e.target.value) })} className={`${FIELD} min-w-0 flex-1`} />
        </label>
        <div className="flex items-center gap-2">
          <span className={LABEL}>주소</span>
          <button type="button" onClick={() => setPicking(true)} className={`${FIELD} flex min-w-0 flex-1 items-center gap-2 text-left`}>
            <Search size={15} className="shrink-0 text-ink-3" />
            <span className="truncate">{f.addr}</span>
          </button>
        </div>
      </div>
      <Foot bad={bad} onSave={() => onSave({ ...f, name, cap })} />
      {picking ? (
        <AddressPicker
          title="센터 주소"
          zone={false}
          start={{ addr: f.addr, at: f.at }}
          onBack={() => setPicking(false)}
          onPick={(x) => {
            set(x);
            setPicking(false);
          }}
        />
      ) : null}
    </SidePage>
  );
}

/** 센터 안심구역 반경. 고르는 대로 지도 원이 바뀐다 */
function ZonePage({ c, onClose, onSave }: { c: Center; onClose: () => void; onSave: (r: Radius) => void }) {
  const [r, setR] = useState(c.radius);
  return (
    <SidePage title="센터 안심구역 수정" onClose={onClose} top="top-0">
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
        <div role="radiogroup" aria-label="반경" className="flex items-center gap-1.5">
          <span className={`${LABEL} mr-0.5`}>반경</span>
          {RADII.map((x) => (
            <button key={x} type="button" role="radio" aria-checked={r === x} onClick={() => setR(x)} className={`${RADIO(r === x)} tabular-nums`}>
              {x}m
            </button>
          ))}
        </div>
        <ZoneMap key={r} at={c.at} radius={r} className="h-80 shrink-0" />
        <p className="text-[14px] text-ink-3">{c.addr}</p>
      </div>
      <Foot bad={r === c.radius ? "바꾼 것이 없어요" : null} onSave={() => onSave(r)} />
    </SidePage>
  );
}

const HM = /^([01]\d|2[0-3]):[0-5]\d$/;
/** 숫자만 받아 「08:00」 꼴로 */
const hhmm = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
};

/** 운영 시간: 요일마다 쉼 또는 시작 – 끝 */
function HoursPage({ h, onClose, onSave }: { h: Hours; onClose: () => void; onSave: (h: Hours) => void }) {
  const [f, setF] = useState(h);
  const last = useRef(h); // 쉼을 풀면 앞 시각으로 돌아온다
  const typo = DAYS.find((d) => f[d] && !(HM.test(f[d]!.from) && HM.test(f[d]!.to)));
  const wrong = DAYS.find((d) => f[d] && !(f[d]!.from < f[d]!.to));
  return (
    <SidePage title="운영 시간 수정" onClose={onClose} top="top-0">
      <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-5 py-4">
        {DAYS.map((d) => {
          const v = f[d];
          return (
            <li key={d} className="flex items-center gap-2">
              <span className="w-8 text-[15px] font-semibold">{d}</span>
              <button
                type="button"
                aria-pressed={!v}
                onClick={() => setF({ ...f, [d]: v ? null : (last.current[d] ?? { from: "08:00", to: "18:00" }) })}
                className={RADIO(!v)}
              >
                쉼
              </button>
              {v ? (
                <>
                  <input inputMode="numeric" aria-label={`${d}요일 시작`} value={v.from} onChange={(e) => setF({ ...f, [d]: { ...v, from: hhmm(e.target.value) } })} placeholder="08:00" className={`${FIELD} ml-1 w-24 text-center`} />
                  <span className="text-ink-3">–</span>
                  <input inputMode="numeric" aria-label={`${d}요일 끝`} value={v.to} onChange={(e) => setF({ ...f, [d]: { ...v, to: hhmm(e.target.value) } })} placeholder="18:00" className={`${FIELD} w-24 text-center`} />
                </>
              ) : null}
            </li>
          );
        })}
      </ul>
      <Foot bad={typo ? `${typo}요일 시각을 「08:00」처럼 넣어 주세요` : wrong ? `${wrong}요일 끝을 시작보다 늦게 해 주세요` : null} onSave={() => onSave(f)} />
    </SidePage>
  );
}

/** 쉬는 날 추가 · 수정. 하루면 끝 날은 비워 둔다 */
function OffPage({ o, onClose, onSave, onRemove }: { o?: Off; onClose: () => void; onSave: (o: Off) => void; onRemove: (o: Off) => void }) {
  const [f, setF] = useState<Off>(() => o ?? { id: `o${Date.now()}`, from: "", name: "" });
  const name = f.name.trim();
  const bad = !name ? "이름을 넣어 주세요" : !f.from ? "날짜를 골라 주세요" : f.to && f.to < f.from ? "끝 날을 시작 날 뒤로 해 주세요" : null;
  return (
    <SidePage title={o ? o.name : "쉬는 날 추가"} onClose={onClose} top="top-0">
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
        <label className="flex items-center gap-2">
          <span className={LABEL}>이름</span>
          <input value={f.name} maxLength={20} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="예) 센터 김장 행사" className={`${FIELD} min-w-0 flex-1`} />
        </label>
        <label className="flex items-center gap-2">
          <span className={LABEL}>날짜</span>
          <input type="date" value={f.from} min={TODAY_ISO} onChange={(e) => setF({ ...f, from: e.target.value })} className={`${FIELD} w-44`} />
        </label>
        <label className="flex items-center gap-2">
          <span className={LABEL}>끝 날</span>
          <input type="date" value={f.to ?? ""} min={f.from || TODAY_ISO} onChange={(e) => setF({ ...f, to: e.target.value || undefined })} className={`${FIELD} w-44`} />
        </label>
      </div>
      <Foot bad={bad} onSave={() => onSave({ ...f, name })}>
        {o ? <RemoveButton label="삭제" blocked={null} onBlocked={() => {}} onRemove={() => onRemove(o)} /> : null}
      </Foot>
    </SidePage>
  );
}
