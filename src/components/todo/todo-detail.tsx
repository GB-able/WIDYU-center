"use client";

import { useState } from "react";
import { Clock, DoorOpen, X, HeartPulse, Map as MapIcon, MapPin, MapPinOff, Phone, WatchIcon, WifiOff, Users } from "lucide-react";
import { StatusBox } from "@/components/status-box";
import { KIND_LABEL, PLACE, lasting, type Elder, type Kind, type Note, type Status } from "@/lib/dummy";

const KIND_ICON: Record<Exclude<Kind, "eval">, typeof HeartPulse> = {
  heart: HeartPulse,
  zone: MapPinOff,
  left: DoorOpen,
  lost: WifiOff,
  off: WatchIcon,
  late: Clock,
};

type Props = {
  elder: Elder;
  onStatus: (id: string, status: Status) => void;
  onLog: (id: string, text: string) => void;
  onMap: (id: string) => void;
  onClose: () => void;
};

/** 고른 일의 처리 정보. 제목은 일, 그 아래 어르신. 무슨 일 · 지금 상황 · 위치·가족 / 알림이 간 순서 · 처리 기록 */
export function TodoDetail({ elder: x, onStatus, onLog, onMap, onClose }: Props) {
  const it = x.item!;
  return (
    <div className="flex-1 overflow-y-auto">
      <header className="sticky top-0 z-[1] border-b border-line bg-surface px-5 pt-4 pb-3.5">
        <div className="flex items-center gap-1.5">
          <h2 className="mr-auto text-[18px] font-bold tracking-[-0.02em]">{KIND_LABEL[it.kind]}</h2>
          <button
            type="button"
            onClick={() => onMap(x.id)}
            className="flex h-8 shrink-0 items-center gap-1.5 rounded-control px-2.5 text-[13px] font-medium text-ink-2 ring-1 ring-line transition-colors hover:bg-sunken hover:text-ink"
          >
            <MapIcon size={15} className="text-ink-3" />
            지도에서 보기
          </button>
          <button type="button" onClick={onClose} aria-label="처리 정보 닫기" title="닫기 (Esc)" className="-mr-1.5 grid size-8 shrink-0 place-items-center rounded-control text-ink-3 transition-colors hover:bg-sunken hover:text-ink">
            <X size={18} />
          </button>
        </div>
        <p className="mt-1 text-[14px] whitespace-nowrap text-ink-2">
          <span className="font-semibold text-ink">{x.name}</span> {x.age}세 · {x.service} · 담당 {x.manager}
        </p>
      </header>

      <section className="flex flex-col gap-2 px-4 pt-4 pb-2" aria-label="무슨 일">
        <WhatBox elder={x} />
        <StatusBox elder={x} onStatus={onStatus} />
      </section>
      <dl className="flex flex-col gap-3 px-5 pt-2 pb-5 text-[14px]">
        <Row icon={<MapPin size={16} />} term="지금 위치">
          {x.heart === "lost" ? (
            <>
              <span className="block text-ink">위치 없음</span>
              <span className="block text-[13px] text-ink-3">
                마지막 {x.locRx} · {x.placeNote}
              </span>
            </>
          ) : (
            <>
              <span className="block text-ink">
                {PLACE[x.place]} · {x.placeNote}
              </span>
              <span className="block text-[13px] text-ink-3">{x.locRx}</span>
            </>
          )}
        </Row>
        <Row icon={<Users size={16} />} term="가족 확인">
          <span className="text-ink">{it.family === "—" ? "가족에게 가는 알림이 없는 일" : it.family}</span>
        </Row>
        <Row icon={<Phone size={16} />} term="연락처">
          <Contact who="가족 대표" name={`${x.family.name} (${x.family.relation})`} phone={x.family.phone} onCall={() => onLog(x.id, `가족 대표 ${x.family.name}님께 전화를 걸었어요`)} />
          <Contact who="본인" phone={x.phone} onCall={() => onLog(x.id, "어르신께 전화를 걸었어요")} />
        </Row>
      </dl>

      <section className="border-t border-line px-5 py-4" aria-labelledby="alerts-h">
        <h3 id="alerts-h" className="text-[13px] font-semibold text-ink-3">
          알림이 간 순서
        </h3>
        <p className="mt-0.5 mb-3 text-[13px] text-ink-3">
          {it.kind === "heart"
            ? "가족 대표와 담당자가 같은 때에 받고, 3분 동안 둘 다 확인하지 않으면 가족 모두와 센터가 받아요."
            : "센터에는 알림 없이 확인할 일에만 올라와요."}
        </p>
        <Timeline notes={it.alerts} live={it.status === "확인 필요"} />
      </section>

      <Log elder={x} onLog={onLog} />
    </div>
  );
}

/** 무슨 일인지. 정보 창 심박 칸과 같은 틀(아이콘 · 제목 / 시각 … 숫자). 심박 주의만 빨강, 미착용은 파랑. */
function WhatBox({ elder: x }: { elder: Elder }) {
  const it = x.item!;
  const done = it.status === "무사하심";
  const caution = it.kind === "heart" && !done;
  const Icon = KIND_ICON[it.kind];
  const look = caution ? "bg-caution-tint" : it.kind === "off" && !done ? "bg-off-tint" : "bg-sunken";
  const tone = caution ? "text-caution" : it.kind === "off" && !done ? "text-off" : "text-ink-2";
  const when = done ? `${it.day ? `${it.day} ` : ""}${it.since}부터` : `${it.since}부터 ${lasting(it.since)}`;
  return (
    <div className={`rounded-xl px-4 py-3 ${look}`}>
      <div className="flex items-center gap-3">
        <Icon size={20} strokeWidth={2.2} className={`shrink-0 ${tone}`} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className={`block text-[15px] font-bold ${tone}`}>{it.kind === "heart" ? (caution ? "주의" : "심박") : it.say}</span>
          <span className="block text-[13px] text-ink-3">
            {when}
            {it.kind === "heart" ? "" : ` · ${it.sub}`}
          </span>
        </span>
        {it.kind === "heart" ? (
          <span className="flex shrink-0 items-baseline gap-1">
            <span className={`text-[32px] leading-none font-bold tracking-[-0.03em] tabular-nums ${caution ? "text-caution" : "text-ink"}`}>{x.bpm ?? "—"}</span>
            <span className="text-[13px] text-ink-3">BPM</span>
          </span>
        ) : null}
      </div>
    </div>
  );
}

function Contact({ who, name, phone, onCall }: { who: string; name?: string; phone: string; onCall: () => void }) {
  const [called, setCalled] = useState(false);
  return (
    <span className="mb-2 flex items-center justify-between gap-3 last:mb-0">
      <span>
        <span className="block text-[13px] text-ink-3">
          {who}
          {name ? ` · ${name}` : ""}
        </span>
        <span className="block text-ink tabular-nums">{phone}</span>
      </span>
      {/* ponytail: 실제로 걸지 않고 처리 기록에만 남긴다 (기능정의서 8절 37) */}
      <button
        type="button"
        onClick={() => {
          onCall();
          setCalled(true);
        }}
        className="flex h-8 shrink-0 items-center gap-1 rounded-control bg-sunken px-2.5 text-[13px] font-medium text-ink-2 transition-colors hover:bg-line hover:text-ink"
      >
        <Phone size={14} />
        {called ? "다시 걸기" : "전화 걸기"}
      </button>
    </span>
  );
}

/** 처리 기록: 메모 쓰기 + 기록(최근 것이 위). 빈 메모는 남기지 않는다. */
function Log({ elder: x, onLog }: { elder: Elder; onLog: Props["onLog"] }) {
  const [text, setText] = useState("");
  const memo = text.trim();
  const log = [...x.item!.log].reverse();
  return (
    <section className="border-t border-line px-5 pt-4 pb-6" aria-labelledby="log-h">
      <h3 id="log-h" className="text-[13px] font-semibold text-ink-3">
        처리 기록
      </h3>
      <form
        className="mt-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!memo) return;
          onLog(x.id, memo);
          setText("");
        }}
      >
        <label htmlFor="memo" className="sr-only">
          메모
        </label>
        <textarea
          id="memo"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={2}
          placeholder="통화 내용이나 한 일을 적어 주세요"
          className="block w-full resize-none rounded-control bg-sunken px-3 py-2 text-[14px] placeholder:text-ink-3 focus:bg-surface focus:outline-2 focus:outline-ink"
        />
        <div className="mt-1.5 flex justify-end">
          <button type="submit" disabled={!memo} className="h-9 rounded-control bg-ink px-3 text-[13px] font-semibold text-on-plate transition-colors hover:bg-plate-2 disabled:bg-sunken disabled:text-ink-3">
            메모 남기기
          </button>
        </div>
      </form>
      {log.length ? <div className="mt-4"><Timeline notes={log} /></div> : <p className="mt-3 text-[14px] text-ink-3">아직 처리 기록이 없어요</p>}
    </section>
  );
}

/** 점과 선으로 이은 기록. live면 마지막 점이 아직 진행 중(빨강) */
function Timeline({ notes, live = false }: { notes: Note[]; live?: boolean }) {
  return (
    <ol className="text-[14px]">
      {notes.map((n, i) => {
        const last = i === notes.length - 1;
        const now = live && last;
        return (
          <li key={i} className="relative grid grid-cols-[16px_1fr] gap-x-3 pb-3.5 last:pb-0">
            {!last ? <span className="absolute top-[18px] bottom-0 left-[7px] w-px bg-line" aria-hidden /> : null}
            <span className={`mt-[5px] size-[15px] rounded-full border-2 ${now ? "border-caution bg-caution-tint" : "border-ink-3 bg-surface"}`} aria-hidden>
              {now ? <span className="m-auto mt-[3px] block size-[5px] rounded-full bg-caution" /> : null}
            </span>
            <span>
              <span className="text-[12.5px] text-ink-3 tabular-nums">
                {n.at}
                {n.by ? ` · ${n.by}` : ""}
              </span>
              <span className={`block ${n.by && !n.text.startsWith("상황을") ? "mt-1 rounded-control bg-sunken px-3 py-2 text-ink" : "text-ink-2"}`}>{n.text}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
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
