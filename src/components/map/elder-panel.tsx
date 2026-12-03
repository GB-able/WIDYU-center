"use client";

import { ChevronRight, MapPin, Phone, WatchIcon, X } from "lucide-react";
import { useState } from "react";
import { CENTER, STATUSES, STATUS_MEANS, type Elder, type Status } from "@/lib/dummy";

/** 받침 있으면 「으로」, 없거나 ㄹ이면 「로」 */
const ro = (w: string) => {
  const c = w.charCodeAt(w.length - 1) - 0xac00;
  return c < 0 || c > 11171 || c % 28 === 0 || c % 28 === 8 ? "로" : "으로";
};

type Props = { elder: Elder; onClose: () => void; onStatus: (id: string, status: Status) => void };

/** 고른 어르신: 심박 요약 + 위치·워치·연락처 + 확인할 일 지금 상황 */
export function ElderPanel({ elder: x, onClose, onStatus }: Props) {
  const it = x.item;
  return (
    <aside className="absolute top-3 left-3 z-20 max-h-[calc(100%-24px)] w-[344px] overflow-y-auto rounded-[18px] bg-surface shadow-float" aria-label={`${x.name} 어르신 정보`}>
      <header className="flex items-start justify-between px-5 pt-4 pb-3">
        <div>
          <h2 className="flex items-baseline gap-1.5 text-[20px] font-bold tracking-[-0.02em]">
            {x.name}
            <span className="text-[14px] font-normal text-ink-3">{x.age}세</span>
          </h2>
          <p className="mt-1 flex gap-1.5">
            <span className="rounded-full bg-sunken px-2 py-0.5 text-[12px] text-ink-2">담당 {x.manager}</span>
            <span className="rounded-full bg-sunken px-2 py-0.5 text-[12px] text-ink-2">{x.service}</span>
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="닫기" className="-mr-2 grid size-9 place-items-center rounded-control text-ink-3 hover:bg-sunken hover:text-ink">
          <X size={18} />
        </button>
      </header>

      <HeartSummary elder={x} />

      {it ? <StatusBox elder={x} onStatus={onStatus} /> : null}

      <dl className="flex flex-col gap-3 px-5 py-4 text-[14px]">
        <Row icon={<MapPin size={16} />} term="현위치">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-ink">{placeName(x)}</span>
            <Tag>{PLACE_TAG[x.place]}</Tag>
          </span>
          {stayNote(x) ? <span className="block text-ink-2">{stayNote(x)}</span> : null}
          {x.address && x.place !== "home" ? <span className="block text-[13px] text-ink-3">{x.address}</span> : null}
          <span className="block text-[13px] text-ink-3">{x.locRx}에 받음</span>
        </Row>
        <Row icon={<WatchIcon size={16} />} term="워치">
          <span className="flex items-center gap-1.5">
            {x.heart === "off" ? <Tag tone="off">미착용</Tag> : x.heart === "lost" ? <Tag tone="lost">연결 끊김</Tag> : <Tag>착용</Tag>}
            {x.heart === "off" ? <span className="text-[13px] text-ink-3">{x.heartSince}부터</span> : null}
          </span>
        </Row>
        <Row icon={<Phone size={16} />} term="연락처">
          <span className="block text-[13px] text-ink-3">본인</span>
          <span className="block text-ink">{x.phone}</span>
          <span className="mt-2 block text-[13px] text-ink-3">
            가족 대표 · {x.family.name} ({x.family.relation})
          </span>
          <span className="block text-ink">{x.family.phone}</span>
        </Row>
      </dl>

      <footer className="bg-sunken/60 px-3 py-3">
        <button type="button" className="flex h-10 w-full items-center justify-center gap-1 rounded-control bg-surface text-[14px] font-semibold text-ink-2 hover:text-ink">
          상세 보기
          <ChevronRight size={16} />
        </button>
      </footer>
    </aside>
  );
}

/** 확인할 일의 지금 상황. 바꾸기는 「상황 바꾸기」 → 고르기 → 「○○로 바꾸기」 두 번을 거친다. */
function StatusBox({ elder: x, onStatus }: { elder: Elder; onStatus: Props["onStatus"] }) {
  const it = x.item!;
  const [picking, setPicking] = useState(false);
  const [pick, setPick] = useState<Status | null>(null);
  const close = () => {
    setPicking(false);
    setPick(null);
  };
  const plate = it.status === "확인 필요";

  return (
    <section className="mx-3 mt-2 rounded-xl bg-sunken p-3" aria-label="확인할 일">
      <div className="px-1">
        <p className="text-[14px] font-semibold">{it.say}</p>
        <p className="text-[13px] text-ink-3">{it.sub}</p>
      </div>

      {!picking ? (
        <div className="mt-2.5 flex items-center gap-3 rounded-control bg-surface py-2 pr-2 pl-3">
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-ink-3">지금 상황</p>
            <p className="flex items-center gap-1.5">
              <span className={`rounded-full px-2 py-0.5 text-[13px] font-semibold ${plate ? "bg-plate text-on-plate" : "bg-sunken text-ink"}`}>{it.status}</span>
            </p>
            <p className="mt-1 truncate text-[12px] text-ink-3">{it.changed ? `${it.changed.at} · ${it.changed.by} 바꿈` : "아직 바꾼 사람 없음"}</p>
          </div>
          <button type="button" onClick={() => setPicking(true)} className="h-9 shrink-0 rounded-control bg-ink px-3 text-[13px] font-semibold text-on-plate hover:bg-plate-2">
            상황 바꾸기
          </button>
        </div>
      ) : (
        <div className="mt-2.5 rounded-control bg-surface p-2">
          <p className="px-1 pb-1.5 text-[13px] text-ink-2">
            지금 상황은 <span className="font-semibold text-ink">{it.status}</span>. 어떤 상황으로 바꿀까요?
          </p>
          <div role="radiogroup" aria-label="바꿀 상황" className="flex flex-col gap-1">
            {STATUSES.filter((s) => s !== it.status).map((s) => {
              const on = pick === s;
              return (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setPick(s)}
                  className={`flex items-center gap-2.5 rounded-control px-2.5 py-2 text-left transition-colors ${on ? "bg-brand-tint" : "hover:bg-sunken"}`}
                >
                  <span className={`grid size-4 shrink-0 place-items-center rounded-full border-2 ${on ? "border-brand" : "border-line-strong"}`}>
                    {on ? <span className="size-2 rounded-full bg-brand" /> : null}
                  </span>
                  <span>
                    <span className="block text-[14px] font-semibold">{s}</span>
                    <span className="block text-[12px] text-ink-3">
                      {STATUS_MEANS[s]}
                      {s === "무사하심" && it.kind === "heart" ? " · 주의가 풀려요" : ""}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex gap-1.5">
            <button type="button" onClick={close} className="h-9 rounded-control px-3 text-[13px] font-medium text-ink-2 hover:bg-sunken">
              취소
            </button>
            <button
              type="button"
              disabled={!pick}
              onClick={() => {
                onStatus(x.id, pick!);
                close();
              }}
              className="h-9 flex-1 rounded-control bg-brand text-[13px] font-semibold text-ink transition-colors hover:bg-[#F26A0E] disabled:bg-sunken disabled:text-ink-3"
            >
              {pick ? `「${pick}」${ro(pick)} 바꾸기` : "바꿀 상황을 골라 주세요"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function HeartSummary({ elder: x }: { elder: Elder }) {
  if (x.heart === "caution")
    return (
      <button type="button" className="mx-3 flex w-[calc(100%-24px)] items-end justify-between rounded-xl bg-plate px-4 py-3.5 text-left text-on-plate hover:bg-plate-2">
        <span>
          <span className="block text-[14px] font-semibold text-caution-on-dark">주의 · 평소와 다른 심박</span>
          <span className="mt-0.5 block text-[13px] text-on-plate-2">{x.lastRx}에 받음</span>
        </span>
        <span className="flex items-baseline gap-1">
          <span className="text-[40px] leading-none font-bold tracking-[-0.03em]">{x.bpm}</span>
          <span className="text-[13px] text-on-plate-2">BPM</span>
          <ChevronRight size={16} className="ml-1 self-center text-on-plate-2" />
        </span>
      </button>
    );
  if (x.heart === "off" || x.heart === "lost")
    return (
      <div className={`mx-3 rounded-xl px-4 py-3.5 ${x.heart === "off" ? "bg-off-tint" : "hatch-lost bg-sunken"}`}>
        <span className="flex items-center justify-between">
          <span>
            <span className={`block text-[14px] font-semibold ${x.heart === "off" ? "text-off" : "text-ink"}`}>{x.heart === "off" ? "미착용" : "연결 끊김"}</span>
            <span className="block text-[13px] text-ink-2">{x.heart === "off" ? `${x.heartSince}부터 심박을 받지 못해요` : `${x.lastRx}에 마지막으로 받음`}</span>
          </span>
          <span className="flex items-baseline gap-1">
            <span className="text-[28px] leading-none font-bold text-ink-3">—</span>
            <span className="text-[13px] text-ink-3">BPM</span>
          </span>
        </span>
      </div>
    );
  return (
    <button type="button" className="mx-3 flex w-[calc(100%-24px)] items-center justify-between rounded-xl bg-sunken px-4 py-3 text-left hover:bg-line/60">
      <span className="text-[13px] text-ink-3">심박 · {x.lastRx}에 받음</span>
      <span className="flex items-baseline gap-1">
        <span className="text-[28px] leading-none font-bold tracking-[-0.02em]">{x.bpm}</span>
        <span className="text-[13px] text-ink-3">BPM</span>
        <ChevronRight size={16} className="ml-1 self-center text-ink-3" />
      </span>
    </button>
  );
}

/** 현위치: 안심구역(또는 그 자리)의 이름 + 종류 태그 하나 (기능정의서 4-2) */
const PLACE_TAG: Record<Elder["place"], string> = { center: "안심구역", home: "집", out: "외출", van: "송영 중", last: "마지막 위치" };
const placeName = (x: Elder) =>
  x.place === "center" ? CENTER.name : x.place === "van" ? "2호차" : x.place === "home" ? x.address.split(" ").slice(-2).join(" ") : x.placeNote.split(" · ")[0];
const stayNote = (x: Elder) => (x.place === "out" || x.place === "last" ? x.placeNote.split(" · ").slice(1).join(" · ") : x.placeNote);

function Tag({ tone, children }: { tone?: "strong" | "off" | "lost"; children: React.ReactNode }) {
  const look =
    tone === "strong" ? "bg-ink text-on-plate" : tone === "off" ? "bg-off-tint text-off" : tone === "lost" ? "hatch-lost bg-sunken text-ink" : "bg-sunken text-ink-2";
  return <span className={`rounded-full px-2 py-0.5 text-[13px] font-semibold ${look}`}>{children}</span>;
}

function Row({ icon, term, children }: { icon: React.ReactNode; term: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[20px_64px_1fr] items-start gap-2">
      <span className="mt-0.5 text-ink-3">{icon}</span>
      <dt className="text-ink-3">{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}
