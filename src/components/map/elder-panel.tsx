"use client";

import { ChevronRight, HeartPulse, MapPin, Phone, WatchIcon, X } from "lucide-react";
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
    <aside className="absolute top-4 left-4 z-20 max-h-[calc(100%-32px)] w-[344px] overflow-y-auto rounded-[18px] bg-surface shadow-float" aria-label={`${x.name} 어르신 정보`}>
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
          <span className="block text-[13px] text-ink-3">{x.locRx}</span>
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
    <section className="mx-3 mt-2 rounded-xl bg-sunken px-4 py-3" aria-label="확인할 일">
      {/* 심박 · 미착용 · 연결 끊김은 위 심박 칸이 이미 말하고 있으니 안심구역 일만 문장으로 */}
      {it.kind === "zone" ? (
        <div className="pb-2.5">
          <p className="text-[14px] font-semibold">{it.say}</p>
          <p className="text-[13px] text-ink-3">{it.sub}</p>
        </div>
      ) : null}

      {!picking ? (
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-ink-3">지금 상황</p>
            <p className={`text-[15px] font-bold ${plate ? "text-caution" : "text-ink"}`}>{it.status}</p>
            <p className="truncate text-[12px] text-ink-3">{it.changed ? `${it.changed.at} · ${it.changed.by} 바꿈` : "아직 바꾼 사람 없음"}</p>
          </div>
          <button type="button" onClick={() => setPicking(true)} className="h-9 shrink-0 rounded-control bg-ink px-3 text-[13px] font-semibold text-on-plate hover:bg-plate-2">
            상황 바꾸기
          </button>
        </div>
      ) : (
        <div className="-mx-2 rounded-control bg-surface p-2">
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

/**
 * 심박 요약. 심박 아이콘으로 「심박 칸」임을 알리고, 제목은 상태 하나(주의 · 정상 · 미착용 · 연결 끊김).
 * 더 볼 것(심박 기록)은 주의일 때만 있어, 그때만 칸 아래에 「심박 기록 보기」 버튼이 붙는다.
 */
const HEART_LOOK = {
  caution: { title: "주의", box: "bg-caution-tint", tone: "text-caution", num: "text-caution" },
  normal: { title: "정상", box: "bg-sunken", tone: "text-ink-2", num: "text-ink" },
  off: { title: "미착용", box: "bg-off-tint", tone: "text-off", num: "text-ink-3" },
  lost: { title: "연결 끊김", box: "hatch-lost bg-sunken", tone: "text-ink-2", num: "text-ink-3" },
} as const;

function HeartSummary({ elder: x }: { elder: Elder }) {
  const look = HEART_LOOK[x.heart];
  const when = x.heart === "off" ? `${x.heartSince}부터` : x.heart === "lost" ? `마지막 ${x.lastRx}` : x.lastRx;
  return (
    <div className={`mx-3 rounded-xl px-4 py-3 ${look.box}`}>
      <div className="flex items-center gap-3">
        <HeartPulse size={20} strokeWidth={2.2} className={`shrink-0 ${look.tone}`} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className={`block text-[15px] font-bold ${look.tone}`}>{look.title}</span>
          <span className="block text-[13px] text-ink-3">{when}</span>
        </span>
        <span className="flex shrink-0 items-baseline gap-1">
          <span className={`text-[32px] leading-none font-bold tracking-[-0.03em] tabular-nums ${look.num}`}>{x.bpm ?? "—"}</span>
          <span className="text-[13px] text-ink-3">BPM</span>
        </span>
      </div>
      {/* 더 볼 것(심박 기록)은 주의일 때만 */}
      {x.heart === "caution" ? (
        <button
          type="button"
          className="mt-2.5 flex h-9 w-full items-center justify-center gap-0.5 rounded-control bg-surface/80 text-[13px] font-semibold text-caution transition-colors hover:bg-surface"
        >
          심박 기록 보기
          <ChevronRight size={15} />
        </button>
      ) : null}
    </div>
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
