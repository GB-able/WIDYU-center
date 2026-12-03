"use client";

import { useState } from "react";
import { Building2, Bus, ChevronDown, HeartPulse, House, Maximize2, MapPin, Minus, Plus, RefreshCw, ShieldCheck } from "lucide-react";
import { CENTER, NOW, PLACE, needsContact, van, type Elder } from "@/lib/dummy";

// ponytail: 실제 지도(카카오/네이버)와 API 키가 정해지기 전까지 쓰는 정적 동네 그림. 정해지면 이 SVG만 지도 SDK로 바꾼다.
// 좌표계 0~840이 동네 중심이고, 어떤 화면 크기에서도 비지 않도록 사방으로 더 그린다.
const OX = -720;
const OY = -300;
const W = 1140;
const H = 1180;
const XS = [OX, -520, -340, -190, 0, 150, 300, 470, 640, 760, 920, W];
const YS = [OY, -130, 0, 330, 470, 620, 740, 860, 1010, H];
// 정보 패널(왼쪽 344px)을 뺀 나머지 면의 가운데에 센터가 오게 한다
const SHIFT = 180;
const FOCUS = { x: 430, y: 440 };
const ZOOM = 0.72;
const at = (p: { x: number; y: number }) => ({
  left: `calc(50% + ${SHIFT + (p.x - FOCUS.x) * ZOOM}px)`,
  top: `calc(50% + ${(p.y - FOCUS.y) * ZOOM}px)`,
});
const MAJOR_X = new Set([470]);
const MAJOR_Y = new Set([470]);

function blocks() {
  const out: { x: number; y: number; w: number; h: number; key: string }[] = [];
  for (let i = 0; i < XS.length - 1; i++)
    for (let j = 0; j < YS.length - 1; j++) {
      const gl = i === 0 ? 0 : MAJOR_X.has(XS[i]) ? 14 : 7;
      const gr = i === XS.length - 2 ? 0 : MAJOR_X.has(XS[i + 1]) ? 14 : 7;
      const gt = j === 0 ? 0 : MAJOR_Y.has(YS[j]) ? 14 : 7;
      const gb = j === YS.length - 2 ? 0 : MAJOR_Y.has(YS[j + 1]) ? 14 : 7;
      out.push({ x: XS[i] + gl, y: YS[j] + gt, w: XS[i + 1] - XS[i] - gl - gr, h: YS[j + 1] - YS[j] - gt - gb, key: `${i}-${j}` });
    }
  return out;
}

const PARK = new Set(["4-3", "5-3"]);
const SCHOOL = new Set(["8-4"]);

const places = [
  { name: "가람중앙병원", x: 662, y: 398 },
  { name: "새봄경로당", x: 640, y: 292 },
  { name: "가람시장", x: 226, y: 548 },
  { name: "햇살도서관", x: 548, y: 682 },
];

type Props = { elders: Elder[]; selectedId: string | null; onSelect: (id: string) => void };

/** 동네 지도: 센터 묶음 · 센터와 차량 밖에 계신 분 · 송영 차량. 센터 안에 계신 분은 따로 그리지 않는다. */
export function NeighborhoodMap({ elders, selectedId, onSelect }: Props) {
  const outside = elders.filter((x) => x.pos);
  const inCenter = elders.filter((x) => x.place === "center");
  const inVan = elders.filter((x) => x.place === "van");
  return (
    <div className="relative min-w-0 flex-1 overflow-hidden rounded-[20px] bg-[#F5F5F3]">
      <div
        className="absolute"
        style={{
          width: W - OX,
          height: H - OY,
          left: `calc(50% + ${SHIFT + OX - FOCUS.x}px)`,
          top: `calc(50% + ${OY - FOCUS.y}px)`,
          transform: `scale(${ZOOM})`,
          transformOrigin: `${FOCUS.x - OX}px ${FOCUS.y - OY}px`,
        }}
      >
        <svg width={W - OX} height={H - OY} viewBox={`${OX} ${OY} ${W - OX} ${H - OY}`} aria-hidden>
          <rect x={OX} y={OY} width={W - OX} height={H - OY} fill="#FCFCFB" />
          {blocks().map((b) => (
            <rect
              key={b.key}
              x={b.x}
              y={b.y}
              width={b.w}
              height={b.h}
              rx={6}
              fill={PARK.has(b.key) ? "#DDEBE0" : SCHOOL.has(b.key) ? "#ECE8E0" : "#EBEBE8"}
            />
          ))}
          {/* 건물 윤곽: 블록 안쪽에 낮은 대비로 */}
          {blocks()
            .filter((b) => !PARK.has(b.key))
            .flatMap((b) =>
              Array.from({ length: Math.floor(b.w / 44) * Math.floor(b.h / 52) }, (_, k) => {
                const cols = Math.floor(b.w / 44);
                const cx = k % cols;
                const cy = Math.floor(k / cols);
                const s = (k * 7 + b.x) % 3;
                return (
                  <rect
                    key={`${b.key}-${k}`}
                    x={b.x + 8 + cx * 44}
                    y={b.y + 8 + cy * 52}
                    width={30 - s * 4}
                    height={36 - s * 5}
                    rx={2}
                    fill="#E2E2DE"
                  />
                );
              }),
            )}
          {/* 가람북로: 비스듬한 큰길 */}
          <path d="M-740 372 L1160 82" stroke="#FCFCFB" strokeWidth={22} />
          {/* 햇살천 */}
          <path d="M-740 800 C-520 760 -400 830 -200 820 C-60 760 -20 820 -20 820 C180 770 320 840 520 790 S760 740 860 770 S1060 790 1160 760 V860 C960 890 760 830 520 870 S120 850 -200 880 S-560 870 -740 880 Z" fill="#D6E3EA" />
          {/* 센터 안심구역 250m */}
          <circle cx={CENTER.x} cy={CENTER.y} r={112} fill="rgb(30 30 29 / 0.035)" stroke="#8F8F8B" strokeWidth={1.5} strokeDasharray="5 5" />
          {/* 2호차 운행 경로 */}
          <path d={van.travelled} fill="none" stroke="#B4B4B0" strokeWidth={3} strokeDasharray="1 7" strokeLinecap="round" />
          <path d={van.ahead} fill="none" stroke="#4B4B49" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />

          <g fontFamily="var(--font-pretendard)" fontSize={16} fill="#8F8F8B" fontWeight={500}>
            <text x={-150} y={460}>햇살로</text>
            <text x={478} y={86} transform="rotate(90 478 86)">가람대로</text>
            <text x={60} y={262} transform="rotate(-8.7 60 262)">가람북로</text>
            <text x={20} y={400} fill="#6E8257">가람근린공원</text>
            <text x={540} y={560} fill="#8A7C5E">햇살초등학교</text>
            <text x={640} y={812} fill="#5F8297">햇살천</text>
            <text x={CENTER.x - 175} y={CENTER.y + 120} fill="#6B6B68">센터 안심구역 250m</text>
          </g>
          {places.map((p) => (
            <g key={p.name}>
              <circle cx={p.x} cy={p.y} r={5} fill="#FCFCFB" stroke="#8F8F8B" strokeWidth={2} />
              <text x={p.x + 10} y={p.y + 5} fontSize={16} fill="#6B6B68" fontWeight={500} fontFamily="var(--font-pretendard)">
                {p.name}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* 표시는 축소하지 않는다: 좌표만 줄여서 놓는다 */}
      <div className="absolute inset-0">
        <PlaceCard
          kind="center"
          title={CENTER.name}
          sub={`${inCenter.length}명`}
          members={inCenter}
          selectedId={selectedId}
          onSelect={onSelect}
          style={{ ...at(CENTER), transform: "translate(-50%, -30px)" }}
        />
        <PlaceCard
          kind="van"
          title={van.name}
          sub={`${inVan.length}/${van.seats}명 · ${van.eta}`}
          members={inVan}
          selectedId={selectedId}
          onSelect={onSelect}
          style={{ ...at(van), transform: "translate(calc(-100% + 28px), -26px)" }}
        />
        {outside.map((x) => (
          <PersonMarker key={x.id} elder={x} selected={x.id === selectedId} onSelect={onSelect} />
        ))}
      </div>
      {/* 지도 도구 */}
      <p className="absolute right-4 bottom-16 text-[12px] text-ink-3">지도 자리 표시 · 실제 지도 연결 전</p>
      <div className="absolute right-3 bottom-3 flex items-center gap-2">
        <div className="flex overflow-hidden rounded-control bg-surface shadow-float">
          <ToolButton label="확대"><Plus size={18} /></ToolButton>
          <ToolButton label="축소"><Minus size={18} /></ToolButton>
          <ToolButton label="전체 보기"><Maximize2 size={16} /></ToolButton>
        </div>
        <button type="button" className="flex h-10 items-center gap-1.5 rounded-control bg-surface px-3 text-[14px] font-medium text-ink-2 shadow-float hover:text-ink">
          <ShieldCheck size={16} />
          안심구역
        </button>
      </div>

      <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-surface/95 px-3 py-1.5 text-[13px] text-ink-3 shadow-float">
        <RefreshCw size={13} />
        {NOW}
      </div>
    </div>

  );
}

/*
 * 표시는 세 가지로 나눈다. 모양만 보고도 무엇인지 알 수 있게.
 * 1. 어르신(개인): 이름표 + 아래 점. 점이 그 자리다. 이름표 안 동그라미에 있는 곳 아이콘.
 * 2·3. 센터·송영 차량: 같은 카드(PlaceCard). 아이콘 칸만 네모(센터)·동그라미(차량)로 다르다.
 * 검은 반전 면은 「확인 필요」에만 쓴다. 고른 표시는 진한 테두리 하나로 통일한다.
 */
const PICKED = "ring-2 ring-ink ring-offset-2 ring-offset-[#FCFCFB]";

function PersonMarker({ elder: x, selected, onSelect }: { elder: Elder; selected: boolean; onSelect: (id: string) => void }) {
  const wait = needsContact(x) && x.item?.status === "확인 필요";
  const Icon = x.place === "home" ? House : MapPin;
  return (
    <button
      type="button"
      onClick={() => onSelect(x.id)}
      aria-pressed={selected}
      aria-label={`${x.name} 어르신 · ${PLACE[x.place]}`}
      className={`group absolute flex -translate-x-1/2 -translate-y-full flex-col items-center ${selected ? "z-10" : ""}`}
      style={at(x.pos!)}
    >
      <span
        className={`flex items-center gap-1.5 rounded-full py-1 pr-2.5 pl-1 text-[13px] whitespace-nowrap shadow-float transition-transform group-hover:-translate-y-0.5 ${
          wait ? "bg-plate text-on-plate" : "bg-surface text-ink"
        } ${selected ? PICKED : ""}`}
      >
        <span className={`grid size-[22px] place-items-center rounded-full ${wait ? "bg-plate-2" : "bg-sunken"}`}>
          <Icon size={12} strokeWidth={2.2} className={wait ? "text-on-plate" : "text-ink-2"} />
        </span>
        <span className="font-semibold">{x.name}</span>
        <span className={wait ? "text-on-plate-2" : "text-ink-3"}>{PLACE[x.place]}</span>
      </span>
      {/* 이 자리 */}
      <span className={`mt-1 size-2.5 rounded-full border-2 border-surface ${wait ? "bg-plate" : "bg-ink-3"}`} />
    </button>
  );
}

/** 지금 눈에 띄어야 하는 분: 무사하심이 아닌 심박 주의 */
const caution = (x: Elder) => needsContact(x) && x.item?.status !== "무사하심";

/**
 * 센터·송영 차량 카드. 같은 모양이고 아이콘만 다르다.
 * 접힌 상태: 이름 + 인원, 심박 주의인 분, 목록에서 고른 분만 보인다.
 * 「어르신 보기」를 누르면 그 안에 계신 분 전체가 펼쳐진다.
 */
function PlaceCard({
  kind,
  title,
  sub,
  members,
  selectedId,
  onSelect,
  style,
}: {
  kind: "center" | "van";
  title: string;
  sub: string;
  members: Elder[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  style: React.CSSProperties;
}) {
  const [open, setOpen] = useState(false);
  const Icon = kind === "center" ? Building2 : Bus;
  const pinned = members.filter((x) => caution(x) || x.id === selectedId);
  const shown = open ? [...pinned, ...members.filter((x) => !pinned.includes(x))] : pinned;
  return (
    <div className="absolute z-[5] w-[212px] overflow-hidden rounded-[12px] bg-surface shadow-float" style={style}>
      <div className="flex items-center gap-2.5 py-1.5 pr-3 pl-1.5">
        <span className={`grid size-9 shrink-0 place-items-center ${kind === "center" ? "rounded-[9px]" : "rounded-full"} bg-sunken`}>
          <Icon size={18} className="text-ink-2" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[14px] leading-tight font-bold">{title}</span>
          <span className="block truncate text-[13px] leading-tight text-ink-3">{sub}</span>
        </span>
      </div>

      {shown.length ? (
        <ul className={`flex flex-col gap-1 px-1.5 ${open ? "max-h-[220px] overflow-y-auto" : ""}`}>
          {shown.map((x) => (
            <li key={x.id}>
              <MemberRow elder={x} selected={x.id === selectedId} onSelect={onSelect} />
            </li>
          ))}
        </ul>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="mt-1 flex w-full items-center justify-center gap-1 bg-sunken/60 py-1.5 text-[13px] font-medium text-ink-2 hover:bg-sunken hover:text-ink"
      >
        {open ? "접기" : `어르신 보기 ${members.length}명`}
        <ChevronDown size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
    </div>
  );
}

function MemberRow({ elder: x, selected, onSelect }: { elder: Elder; selected: boolean; onSelect: (id: string) => void }) {
  const c = caution(x);
  const wait = c && x.item?.status === "확인 필요";
  return (
    <button
      type="button"
      onClick={() => onSelect(x.id)}
      aria-pressed={selected}
      className={`flex w-full items-center gap-1.5 rounded-[8px] px-2 py-1 text-left text-[13px] whitespace-nowrap ${
        wait ? "bg-plate text-on-plate" : c ? "bg-sunken text-ink-2" : selected ? "bg-surface text-ink" : "text-ink-2 hover:bg-sunken"
      } ${selected ? (wait ? "ring-2 ring-on-plate ring-inset" : "ring-2 ring-ink ring-inset") : ""}`}
    >
      {c ? <HeartPulse size={13} className={wait ? "text-caution-on-dark" : "text-caution"} /> : null}
      <span className="font-semibold">{x.name}</span>
      {wait ? <span className="font-semibold text-caution-on-dark">{x.bpm}</span> : null}
      <span className={`ml-auto pl-3 ${wait ? "text-on-plate-2" : "text-ink-3"}`}>{c ? x.item?.status : `${x.bpm ?? "—"} BPM`}</span>
    </button>
  );
}

function ToolButton({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="grid size-10 place-items-center text-ink-2 transition-colors hover:bg-sunken hover:text-ink"
    >
      {children}
    </button>
  );
}
