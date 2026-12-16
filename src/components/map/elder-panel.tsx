"use client";

import { ChevronRight, MapPin, Phone, WatchIcon, X } from "lucide-react";
import { useState } from "react";
import { seedCenter } from "@/lib/center";
import { HeartBadge } from "@/components/heart-badge";
import { HeartSheet, LogSheet } from "@/components/item-history";
import { StatusBox } from "@/components/status-box";
import { REASON, Tag, useSeconds } from "@/components/ui";
import { CENTER, EVERY, NOW, clockAt, isHit, heartAt, lastingOf, withDate, liveBpm, minutesBetween, sinceText, type Elder, type Status } from "@/lib/dummy";

/** itemId: live에서 어느 확인할 일인지(Supabase items id). demo는 어르신마다 하나라 없다 */
type Props = { elder: Elder; onClose: () => void; onStatus: (id: string, status: Status, itemId?: string) => void; onLog: (id: string, text: string, itemId?: string) => void; onDetail: (id: string) => void };

/** 고른 어르신: 확인할 일(이유 + 지금 상황) + 심박 요약 + 위치·워치·연락처. 심박 기록 · 처리 기록은 오른쪽 페이지로 */
export function ElderPanel({ elder: x, onClose, onStatus, onLog, onDetail }: Props) {
  const it = x.item;
  // 확인할 일이 둘이면(미착용 + 위치 확인 안 됨) 일마다 상자를 쌓는다 (structure.md 4절)
  const items = it ? [it, ...(x.more ?? [])] : [];
  // 오른쪽 페이지는 한 번에 하나(숫자 = 그 확인할 일의 처리 기록). 같은 버튼을 다시 누르면 닫힌다.
  const [side, setSide] = useState<"heart" | number | null>(null);
  const toggle = (v: "heart" | number) => setSide((s) => (s === v ? null : v));
  const logOf = typeof side === "number" ? items[side] : undefined;
  return (
    <>
    <aside className="absolute top-4 left-4 z-20 max-h-[calc(100%-32px)] group-data-[folded]/map:max-h-[calc(100%-88px)] w-[344px] overflow-y-auto rounded-panel bg-surface shadow-float" aria-label={`${x.name} 어르신 정보`}>
      <header className="flex items-start justify-between px-5 pt-4 pb-3">
        <div>
          <h2 className="flex items-baseline gap-1.5 text-[20px] font-bold tracking-[-0.02em]">
            {x.name}
            <span className="text-[14px] font-normal text-ink-3">{x.age}세</span>
          </h2>
          <p className="mt-1 flex gap-1.5">
            {x.manager ? <span className="rounded-full bg-sunken px-2 py-0.5 text-[12px] text-ink-2">담당 {x.manager}</span> : null}
            <span className="rounded-full bg-sunken px-2 py-0.5 text-[12px] text-ink-2">{x.service}</span>
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="닫기" className="-mr-2 grid size-9 place-items-center rounded-control text-ink-3 hover:bg-sunken hover:text-ink">
          <X size={18} />
        </button>
      </header>

      {items.map((it, i) => (
        <StatusBox
          key={it.id ?? i}
          elder={{ ...x, item: it }}
          onStatus={(id, s) => onStatus(id, s, it.id)}
          className={i ? "mx-3 mt-2" : "mx-3"}
          footer={
            // 심박 기록 보기와 같은 꼴. 누르면 처리 기록 창
            <button
              type="button"
              onClick={() => toggle(i)}
              aria-expanded={side === i}
              className="mt-2.5 flex h-9 w-full items-center justify-center gap-0.5 rounded-control bg-surface/80 text-[13px] font-semibold text-ink-2 transition-colors hover:bg-surface hover:text-ink"
            >
              처리 기록 보기
              {it.log.length ? <span className="ml-1 font-normal text-ink-3 tabular-nums">{it.log.length}</span> : null}
              <ChevronRight size={15} />
            </button>
          }
        >
          <Why item={it} />
        </StatusBox>
      ))}

      <HeartSummary elder={x} open={side === "heart"} onOpen={() => toggle("heart")} className={it ? "mt-2" : ""} />

      <dl className="flex flex-col gap-3 px-5 py-4 text-[14px]">
        <Row icon={<MapPin size={16} />} term="현위치">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-ink">{placeName(x)}</span>
            <Tag>{PLACE_TAG[x.place]}</Tag>
          </span>
          {stayNote(x) ? <span className="block text-ink-2">{stayNote(x)}</span> : null}
          {/* 받은 시각은 위치를 모를 때만(목록과 같은 말). 평소엔 늘 방금이라 뺀다(12/7) */}
          {x.place === "last" ? <span className="block text-ink-2 tabular-nums">마지막 {x.locRx}</span> : null}
          {/* 센터에 계시면 센터 주소, 집이면 뺀다(위 이름이 집), 그 밖엔 집 주소 */}
          {x.place === "center" ? <span className="block text-[13px] text-ink-3">{x.live?.centerAddr ?? seedCenter().addr}</span> : x.address && x.place !== "home" ? <span className="block text-[13px] text-ink-3">{x.address}</span> : null}
        </Row>
        <Row icon={<WatchIcon size={16} />} term="워치">
          <span className="flex items-center gap-1.5">
            {x.heart === "off" ? <Tag tone="off">미착용</Tag> : <Tag>착용</Tag>}
            {x.heart === "off" && (!x.live || x.heartSince) ? <span className="text-[13px] text-ink-3">{x.live ? x.heartSince : withDate(x.heartSince ?? "")}부터</span> : null}
          </span>
        </Row>
        <Row icon={<Phone size={16} />} term="연락처">
          {/* live는 본인 번호가 명단에 없다 */}
          {x.phone ? (
            <>
              <span className="block text-[13px] text-ink-3">본인</span>
              <span className="mb-2 block text-ink">{x.phone}</span>
            </>
          ) : null}
          <span className="block text-[13px] text-ink-3">
            가족 대표 · {x.family.name} ({x.family.relation})
          </span>
          <span className="block text-ink">{x.family.phone}</span>
        </Row>
      </dl>

      <footer className="bg-sunken/60 px-3 py-3">
        <button type="button" onClick={() => onDetail(x.id)} className="flex h-10 w-full items-center justify-center gap-1 rounded-control bg-surface text-[14px] font-semibold text-ink-2 hover:text-ink">
          상세 보기
          <ChevronRight size={16} />
        </button>
      </footer>
    </aside>
    {/* 심박 기록 · 처리 기록은 지도 오른쪽 끝에서 페이지처럼 나온다 */}
    {logOf ? <LogSheet key={logOf.id} elder={{ ...x, item: logOf }} onLog={(id, text) => onLog(id, text, logOf.id)} onClose={() => setSide(null)} /> : null}
    {side === "heart" && x.heart === "caution" ? <HeartSheet elder={x} onClose={() => setSide(null)} /> : null}
    </>
  );
}

/** 「14:11」 「어제 11:58」 → 시:분:초 */
const hms = (v: string) => v.replace(/(\d\d:\d\d)$/, "$1:00");

/**
 * 심박 칸 (12/6 확정 시안 S2). 모든 상태가 같은 틀: 상태 아이콘 · 큰 숫자 · 오른쪽 시:분:초.
 * 심박 주의 사건 중일 때만 느낌표 둘레 물결, 아래 「심박 기록 보기」 버튼이 붙는다. 「심박 주의」라는 이유는 위 Why 칸이 말한다(12/7).
 * 숫자 색은 지금 심박을 따른다(높으면 빨강, 아니면 검정). 아이콘은 HeartBadge 규칙(12/7 시안 X2).
 * 벗어 두심은 숫자 자리에 「—」, 오른쪽에 벗은 날짜(2026-11-18, 작고 옅게)와 시각을 두 줄로(오늘이면 시각만, 12/7). 위치를 몰라도(휴대폰 꺼짐) 심박은 평소처럼 보인다.
 */
function HeartSummary({ elder: x, open, onOpen, className }: { elder: Elder; open: boolean; onOpen: () => void; className: string }) {
  const caution = x.heart === "caution";
  // 심박은 5초마다 새로 온다(심박 기록 페이지와 같은 시계 · 같은 값)
  const s = useSeconds();
  const t = s - (s % EVERY);
  const t0 = caution && x.heartSince ? minutesBetween(x.heartSince, NOW) * 60 : 0;
  // live는 위듀가 준 값 그대로(30초마다 새로 옴). 가짜 흔들림 · 가짜 시계는 demo만
  const bpm = x.bpm === null || x.live ? x.bpm : caution && x.heartSince ? heartAt(x.bpm, x.heartSince, t0 + t) : liveBpm(x.bpm, t);
  // 지금 심박을 잰 시각: 주의 중은 심박 기록 페이지와 같은 시각, 정상은 마지막 수신부터 흐른다
  const at = x.live ? x.lastRx || "—" : x.heart === "off" ? hms(withDate(x.heartSince ?? x.lastRx)) : caution && x.heartSince ? clockAt(x.heartSince, t0 + t) : clockAt(x.lastRx, t);
  return (
    <div className={`mx-3 rounded-box bg-sunken px-4 py-3.5 ${className}`}>
      <div className="flex items-center gap-4">
        <HeartBadge state={x.heart} bpm={bpm} />
        <span className="flex items-baseline gap-1">
          <span className={`text-[32px] leading-none font-bold tracking-[-0.03em] tabular-nums ${bpm === null ? "text-ink-3" : isHit(bpm) ? "text-caution" : "text-ink"}`}>{bpm ?? "—"}</span>
          <span className="text-[13px] text-ink-3">BPM</span>
        </span>
        <span className="ml-auto text-right tabular-nums">
          {/* 벗어 두심이 오늘이 아니면 위에 날짜(2026-11-18, 작고 옅게), 아래 시각 (12/7) */}
          {at.includes(" ") ? <span className="block text-[12px] text-ink-3">{at.slice(0, at.lastIndexOf(" "))}</span> : null}
          <span className="block text-[13px] text-ink-2">{at.slice(at.lastIndexOf(" ") + 1)}</span>
        </span>
      </div>
      {/* ponytail: live는 심박 기록(사건 그래프)이 아직 가짜라 버튼을 뺀다. 위듀 심박 그래프 API를 이을 때 다시 */}
      {caution && !x.live ? (
        <button
          type="button"
          onClick={onOpen}
          aria-expanded={open}
          className="mt-3 flex h-9 w-full items-center justify-center gap-0.5 rounded-control bg-surface text-[13px] font-semibold text-ink transition-colors hover:bg-surface/70"
        >
          심박 기록 보기
          <ChevronRight size={15} />
        </button>
      ) : null}
    </div>
  );
}

/**
 * 연락이 필요한 이유 (12/7: 자리는 시안 R1, 꼴은 R3 — 「지금 상황」과 같은 작은 제목 + 굵은 이름). 목록 맨 윗줄과 같은 이름 · 같은 이어진 시간.
 * 이유가 둘이면(드묾) 확인할 일마다 이 상자를 하나씩 쌓고 심박 주의를 위에 둔다.
 */
function Why({ item: it }: { item: NonNullable<Elder["item"]> }) {
  const { icon: Icon, label } = REASON[it.kind];
  const tone = it.kind === "heart" ? "text-caution" : it.kind === "off" ? "text-off" : "text-ink";
  return (
    <div className="mb-3">
      <p className="text-[12px] text-ink-3">연락이 필요한 이유</p>
      <p className={`flex items-center gap-1.5 text-[15px] font-bold ${tone}`}>
        <Icon size={16} strokeWidth={2.2} className={it.kind === "lost" ? "text-ink-3" : ""} />
        {label}
      </p>
      <p className="text-[12px] text-ink-3 tabular-nums">
        {sinceText(it)}부터 {lastingOf(it)}
      </p>
    </div>
  );
}

/** 현위치: 안심구역(또는 그 자리)의 이름 + 종류 태그 하나 (기능정의서 4-2) */
const PLACE_TAG: Record<Elder["place"], string> = { center: "안심구역", home: "집", out: "외출", van: "송영 중", last: "마지막 위치" };
const placeName = (x: Elder) =>
  x.place === "center" ? (x.live?.centerName ?? CENTER.name) : x.place === "van" ? "2호차" : x.place === "home" ? x.address.split(" ").slice(-2).join(" ") : x.placeNote.split(" · ")[0];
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
