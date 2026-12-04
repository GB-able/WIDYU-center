"use client";

import { ChevronRight, HeartPulse, MapPin, Phone, WatchIcon, X } from "lucide-react";
import { useState } from "react";
import { HeartSheet, LogSheet } from "@/components/item-history";
import { StatusBox } from "@/components/status-box";
import { Tag } from "@/components/ui";
import { CENTER, type Elder, type Status } from "@/lib/dummy";

type Props = { elder: Elder; onClose: () => void; onStatus: (id: string, status: Status) => void; onLog: (id: string, text: string) => void };

/** 고른 어르신: 심박 요약 + 확인할 일 지금 상황 + 위치·워치·연락처. 심박 기록 · 처리 기록은 오른쪽 페이지로 */
export function ElderPanel({ elder: x, onClose, onStatus, onLog }: Props) {
  const it = x.item;
  // 오른쪽 페이지는 한 번에 하나. 같은 버튼을 다시 누르면 닫힌다.
  const [side, setSide] = useState<"heart" | "log" | null>(null);
  const toggle = (v: "heart" | "log") => setSide((s) => (s === v ? null : v));
  const logOpen = side === "log";
  return (
    <>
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

      <HeartSummary elder={x} open={side === "heart"} onOpen={() => toggle("heart")} />

      {it ? (
        <StatusBox
          elder={x}
          onStatus={onStatus}
          className="mx-3 mt-2"
          footer={
            // 심박 기록 보기와 같은 꼴. 누르면 처리 기록 창
            <button
              type="button"
              onClick={() => toggle("log")}
              aria-expanded={logOpen}
              className={`mt-2.5 flex h-9 w-full items-center justify-center gap-0.5 rounded-control text-[13px] font-semibold transition-colors ${
                logOpen ? "bg-ink text-on-plate hover:bg-plate-2" : "bg-surface/80 text-ink-2 hover:bg-surface hover:text-ink"
              }`}
            >
              처리 기록 보기
              {it.log.length && !logOpen ? <span className="ml-1 font-normal text-ink-3 tabular-nums">{it.log.length}</span> : null}
              <ChevronRight size={15} />
            </button>
          }
        >
          {/* 심박 · 미착용 · 연결 끊김은 위 심박 칸이 이미 말하고 있으니 나머지 일만 문장으로 */}
          {it.kind !== "heart" && it.kind !== "off" && it.kind !== "lost" ? (
            <div className="pb-2.5">
              <p className="text-[14px] font-semibold">{it.say}</p>
              <p className="text-[13px] text-ink-3">{it.sub}</p>
            </div>
          ) : null}
        </StatusBox>
      ) : null}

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
            {x.heart === "off" ? <Tag tone="off">미착용</Tag> : x.heart === "lost" ? <Tag>연결 끊김</Tag> : <Tag>착용</Tag>}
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
    {/* 심박 기록 · 처리 기록은 지도 오른쪽 끝에서 페이지처럼 나온다 */}
    {it && side === "log" ? <LogSheet elder={x} onLog={onLog} onClose={() => setSide(null)} /> : null}
    {side === "heart" && x.heart === "caution" ? <HeartSheet elder={x} onClose={() => setSide(null)} /> : null}
    </>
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
  lost: { title: "연결 끊김", box: "bg-sunken", tone: "text-ink-2", num: "text-ink-3" },
} as const;

function HeartSummary({ elder: x, open, onOpen }: { elder: Elder; open: boolean; onOpen: () => void }) {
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
          onClick={onOpen}
          aria-expanded={open}
          className={`mt-2.5 flex h-9 w-full items-center justify-center gap-0.5 rounded-control text-[13px] font-semibold transition-colors ${
            open ? "bg-ink text-on-plate hover:bg-plate-2" : "bg-surface/80 text-caution hover:bg-surface"
          }`}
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

function Row({ icon, term, children }: { icon: React.ReactNode; term: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[20px_64px_1fr] items-start gap-2">
      <span className="mt-0.5 text-ink-3">{icon}</span>
      <dt className="text-ink-3">{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}
