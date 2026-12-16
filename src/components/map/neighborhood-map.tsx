"use client";

import { useState } from "react";
import { Building2, Bus, ChevronDown, HeartPulse, House, MapPin, Maximize2, Minus, Plus, ShieldCheck } from "lucide-react";
import { CENTER, PLACE, van, type Elder } from "@/lib/dummy";
import { KAKAO_KEY, KakaoMap, type Pin } from "@/components/map/kakao-map";

// 카카오 지도 키(NEXT_PUBLIC_KAKAO_MAP_KEY)가 없거나 불러오지 못하면 쓰는 정적 동네 그림.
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

type Props = {
  elders: Elder[];
  radius: number;
  /** live: 실제 센터 자리 · 이름. 있으면 송영 차량 · 경로는 그리지 않는다(송영은 아직 더미) */
  live?: { name: string; at: { lat: number; lng: number } };
  selectedId: string | null;
  onSelect: (id: string) => void;
  onZone: () => void;
};

/** 동네 지도: 센터 묶음 · 센터와 차량 밖에 계신 분 · 송영 차량. 센터 안에 계신 분은 따로 그리지 않는다. */
export function NeighborhoodMap({ elders, radius, live, selectedId, onSelect, onZone }: Props) {
  const outside = elders.filter((x) => x.pos ?? x.ll);
  const inCenter = elders.filter((x) => x.place === "center");
  const inVan = elders.filter((x) => x.place === "van");
  // 한 번에 한 표시만 열린다. null이면 고른 어르신을 따라간다(센터·차량 안의 분이면 그 표시가 열림).
  const [place, setPlace] = useState<"center" | "van" | "none" | null>(null);
  const [prevSel, setPrevSel] = useState(selectedId);
  if (prevSel !== selectedId) {
    setPrevSel(selectedId);
    setPlace(null);
  }
  const sel = elders.find((x) => x.id === selectedId);
  const active = place ?? (sel?.place === "center" ? "center" : sel?.place === "van" ? "van" : (sel?.pos ?? sel?.ll) ? sel.id : "none");
  const toggle = (k: "center" | "van") => setPlace(active === k ? "none" : k);
  const [kakao, setKakao] = useState(!!KAKAO_KEY);

  const pins = [
    {
      key: "center",
      p: CENTER,
      z: active === "center" ? 20 : 5,
      node: (
        <PlaceMarker
          kind="center"
          title={live?.name ?? CENTER.name}
          sub={`${inCenter.length}명`}
          count={inCenter.length}
          members={inCenter}
          selectedId={selectedId}
          onSelect={onSelect}
          open={active === "center"}
          onToggle={() => toggle("center")}
        />
      ),
    },
    {
      key: "van",
      p: van,
      z: active === "van" ? 20 : 5,
      node: (
        <PlaceMarker
          kind="van"
          title={van.name}
          sub={`${inVan.length}/${van.seats}명 · ${van.eta}`}
          count={inVan.length}
          members={inVan}
          selectedId={selectedId}
          onSelect={onSelect}
          open={active === "van"}
          onToggle={() => toggle("van")}
          align="end"
        />
      ),
    },
    ...outside.map((x) => ({
      key: x.id,
      p: x.ll ?? x.pos!,
      z: active === x.id ? 10 : 1,
      node: <PersonMarker elder={x} selected={active === x.id} onSelect={(id) => (onSelect(id), setPlace(null))} />,
    })),
  ].filter((x) => !live || x.key !== "van") satisfies Pin[];

  const tools = (act?: { zoomIn: () => void; zoomOut: () => void; fit: () => void }) => (
    <div className="absolute right-4 bottom-4 z-10 flex items-center gap-2">
      <div className="flex overflow-hidden rounded-control bg-surface shadow-float">
        <ToolButton label="확대" onClick={act?.zoomIn}><Plus size={18} /></ToolButton>
        <ToolButton label="축소" onClick={act?.zoomOut}><Minus size={18} /></ToolButton>
        <ToolButton label="전체 보기" onClick={act?.fit}><Maximize2 size={16} /></ToolButton>
      </div>
      <button type="button" onClick={onZone} className="flex h-10 items-center gap-1.5 rounded-control bg-surface px-3 text-[14px] font-medium text-ink-2 shadow-float hover:text-ink">
        <ShieldCheck size={16} />
        안심구역
      </button>
    </div>
  );

  if (kakao)
    return (
      <div className="relative min-w-0 flex-1 overflow-hidden bg-[#F5F5F3]">
        <KakaoMap
          center={live?.at ?? CENTER}
          radius={radius}
          routes={live ? { travelled: [], ahead: [] } : van.road}
          pins={pins.map((x) => (x.key === "center" && live ? { ...x, p: live.at } : x.key === "van" ? { ...x, p: van.ll } : x))}
          onFail={() => setKakao(false)}
          tools={tools}
        />
      </div>
    );

  return (
    <div className="relative min-w-0 flex-1 overflow-hidden bg-[#F5F5F3]">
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
          {/* 센터 안심구역: 그림 지도는 250m = 112 */}
          <circle cx={CENTER.x} cy={CENTER.y} r={(112 * radius) / 250} fill="rgb(30 30 29 / 0.035)" stroke="#8F8F8B" strokeWidth={1.5} strokeDasharray="5 5" />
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
            <text x={CENTER.x - 175} y={CENTER.y + 8 + (112 * radius) / 250} fill="#6B6B68">센터 안심구역 {radius}m</text>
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
        {/* 그림 지도는 가짜 좌표만 놓는다(live 위경도 표시는 카카오 지도에서만) */}
        {pins.flatMap((x) => ("x" in x.p ? [{ ...x, p: x.p }] : [])).map((x) => (
          <div key={x.key} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ ...at(x.p), zIndex: x.z }}>
            {x.node}
          </div>
        ))}
      </div>
      <p className="absolute right-5 bottom-[68px] text-[12px] text-ink-3">지도 자리 표시 · 실제 지도 연결 전</p>
      {tools()}
    </div>

  );
}

/*
 * 표시는 모두 꼬리 없는 캡슐 하나. 평소엔 작고 조용하게, 정보는 고르면 위에 열린다.
 * 1. 어르신: 있는 곳 아이콘(집 · 안심구역 · 외출) + 이름.
 * 2·3. 센터·송영 차량: 아이콘 + 인원 숫자 (아이콘만 다르다).
 * 고른(열린) 표시는 검은 면. 심박 주의는 빨간 점(어르신) · 빨간 「♥N」(센터·차량).
 */
/** 지금 눈에 띄어야 하는 분: 무사하심이 아닌 심박 주의 */
const caution = (x: Elder) => x.item?.kind === "heart" && x.item.status !== "무사하심";

/** 있는 곳 아이콘: 집 · 안심구역(센터) · 외출 */
const PLACE_ICON = { home: House, center: ShieldCheck, out: MapPin, last: MapPin, van: Bus } as const;

function PersonMarker({ elder: x, selected, onSelect }: { elder: Elder; selected: boolean; onSelect: (id: string) => void }) {
  const wait = x.item?.status === "확인 필요";
  const Icon = PLACE_ICON[x.place];
  return (
    <button
      type="button"
      onClick={() => onSelect(x.id)}
      aria-pressed={selected}
      aria-label={`${x.name} 어르신 · ${PLACE[x.place]}`}
      className="group block"
    >
      <span
        className={`relative flex h-9 items-center gap-1.5 rounded-full py-1 pr-3.5 pl-1 text-[15px] font-bold whitespace-nowrap shadow-float transition-transform group-hover:-translate-y-0.5 ${
          selected ? "bg-plate text-on-plate" : "bg-surface text-ink"
        }`}
      >
        <span className={"grid size-7 place-items-center rounded-full bg-brand text-white"}>
          <Icon size={15} />
        </span>
        {x.name}
        {wait ? <span className="absolute top-0 right-0 size-2.5 rounded-full bg-caution ring-2 ring-surface" /> : null}
      </span>
    </button>
  );
}

/**
 * 센터·송영 차량: 아이콘 + 인원. 안에 심박 주의인 분이 있으면 빨간 「♥N」.
 * 누르거나, 목록에서 그 안의 분을 고르면 위에 정보가 열린다(주의인 분 · 고른 분 · 「어르신 보기」).
 */
function PlaceMarker({
  kind,
  title,
  sub,
  count,
  members,
  selectedId,
  onSelect,
  open: show,
  onToggle,
  align = "center",
}: {
  kind: "center" | "van";
  title: string;
  sub: string;
  count: number;
  members: Elder[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  open: boolean;
  onToggle: () => void;
  align?: "center" | "end";
}) {
  const [all, setAll] = useState(false);
  const Icon = kind === "center" ? Building2 : Bus;
  const alerts = members.filter(caution).length;
  const pinned = members.filter((x) => caution(x) || x.id === selectedId);
  const rows = all ? [...pinned, ...members.filter((x) => !pinned.includes(x))] : pinned;
  return (
    <div className="relative">
      {show ? (
        <div
          className={`absolute bottom-[calc(100%+10px)] w-[212px] overflow-hidden rounded-box bg-surface shadow-float ${
            align === "end" ? "right-0" : "left-1/2 -translate-x-1/2"
          }`}
        >
          <p className="px-3 pt-2 pb-1.5 text-[13px]">
            <span className="font-bold">{title}</span> <span className="text-ink-3">{sub}</span>
          </p>
          {rows.length ? (
            <ul className={`flex flex-col gap-1 px-1.5 ${all ? "max-h-[220px] overflow-y-auto" : ""}`}>
              {rows.map((x) => (
                <li key={x.id}>
                  <MemberRow elder={x} selected={x.id === selectedId} onSelect={onSelect} />
                </li>
              ))}
            </ul>
          ) : null}
          <button
            type="button"
            onClick={() => setAll((v) => !v)}
            aria-expanded={all}
            className="mt-1 flex w-full items-center justify-center gap-1 bg-sunken/60 py-1.5 text-[13px] font-medium text-ink-2 hover:bg-sunken hover:text-ink"
          >
            {all ? "접기" : `어르신 보기 ${members.length}명`}
            <ChevronDown size={14} className={`transition-transform ${all ? "rotate-180" : ""}`} />
          </button>
        </div>
      ) : null}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={show}
        aria-label={`${title} ${count}명${alerts ? ` · 심박 주의 ${alerts}명` : ""}`}
        className={`flex h-9 items-center gap-1.5 rounded-full py-1 pr-3.5 pl-1 text-[15px] font-bold tabular-nums shadow-float transition-transform hover:-translate-y-0.5 ${
          show ? "bg-plate text-on-plate" : "bg-surface text-ink"
        }`}
      >
        <span className={"grid size-7 place-items-center rounded-full bg-brand text-white"}>
          <Icon size={15} />
        </span>
        {count}
        {alerts ? (
          <span className="flex items-center gap-0.5 rounded-full bg-caution px-1.5 text-[12px] text-white">
            <HeartPulse size={11} strokeWidth={2.4} />
            {alerts}
          </span>
        ) : null}
      </button>
    </div>
  );
}

/** 카드 안 한 줄. 목록과 같은 기준: 고른 줄은 검은 면, 확인 필요는 옅은 빨강 면. */
function MemberRow({ elder: x, selected, onSelect }: { elder: Elder; selected: boolean; onSelect: (id: string) => void }) {
  const c = caution(x);
  const wait = c && x.item?.status === "확인 필요";
  return (
    <button
      type="button"
      onClick={() => onSelect(x.id)}
      aria-pressed={selected}
      className={`flex w-full items-center gap-1.5 rounded-control px-2 py-1 text-left text-[13px] whitespace-nowrap ${
        selected ? "bg-plate text-on-plate" : wait ? "bg-caution-tint text-ink" : c ? "bg-sunken text-ink-2" : "text-ink-2 hover:bg-sunken"
      }`}
    >
      {c ? <HeartPulse size={13} className={selected ? "text-caution-on-dark" : "text-caution"} /> : null}
      <span className="font-semibold">{x.name}</span>
      {wait ? <span className={`font-semibold tabular-nums ${selected ? "text-caution-on-dark" : "text-caution"}`}>{x.bpm}</span> : null}
      <span className={`ml-auto pl-3 ${selected ? "text-on-plate-2" : "text-ink-3"}`}>{c ? x.item?.status : `${x.bpm ?? "—"} BPM`}</span>
    </button>
  );
}

function ToolButton({ label, onClick, children }: { label: string; onClick?: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid size-10 place-items-center text-ink-2 transition-colors hover:bg-sunken hover:text-ink"
    >
      {children}
    </button>
  );
}
