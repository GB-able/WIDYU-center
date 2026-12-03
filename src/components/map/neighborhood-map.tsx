import { Building2, Bus, House, Maximize2, MapPin, Minus, Plus, RefreshCw, ShieldCheck } from "lucide-react";
import { CENTER, NOW, van, type Elder } from "@/lib/dummy";

// ponytail: 실제 지도(카카오/네이버)와 API 키가 정해지기 전까지 쓰는 정적 동네 그림. 정해지면 이 SVG만 지도 SDK로 바꾼다.
// 좌표계는 0~840이고, 넓은 화면에서도 비지 않도록 왼쪽(-340)까지 더 그린다.
const OX = -340;
const W = 840;
const H = 860;
const XS = [OX, -190, 0, 150, 300, 470, 640, 760, W];
// 패널 가운데에 올 지점과 축소 비율: 센터·외출하신 분·차량이 한 화면에 들어오게
const FOCUS = { x: 430, y: 450 };
const ZOOM = 0.72;
const at = (p: { x: number; y: number }) => ({
  left: `calc(50% + ${(p.x - FOCUS.x) * ZOOM}px)`,
  top: `calc(50% + ${(p.y - FOCUS.y) * ZOOM}px)`,
});
const YS = [0, 330, 470, 620, 740, H];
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

const PARK = new Set(["2-1", "3-1"]);
const SCHOOL = new Set(["6-2"]);

const places = [
  { name: "가람중앙병원", x: 662, y: 398 },
  { name: "새봄경로당", x: 640, y: 292 },
  { name: "가람시장", x: 226, y: 548 },
  { name: "햇살도서관", x: 548, y: 682 },
];

type Props = { outside: Elder[]; inVan: Elder[] };

/** 밖에 계신 분: 센터·차량 밖에 계신 분과 송영 차량. 센터 안에 계신 분은 따로 그리지 않는다. */
export function NeighborhoodMap({ outside, inVan }: Props) {
  return (
    <section aria-labelledby="out-h" className="flex min-h-0 flex-col rounded-[20px] bg-surface p-5">
      <header className="flex items-baseline gap-3 pb-3">
        <h2 id="out-h" className="text-[22px] font-bold tracking-[-0.02em]">
          밖에 계신 분 {outside.length + inVan.length}
        </h2>
        <p className="text-[14px] text-ink-3">외출 1 · 결석 2 · 송영 중 {inVan.length}</p>
      </header>
    <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl bg-[#F7F6F2]">
      <div
        className="absolute"
        style={{
          width: W - OX,
          height: H,
          left: `calc(50% + ${OX - FOCUS.x}px)`,
          top: `calc(50% - ${FOCUS.y}px)`,
          transform: `scale(${ZOOM})`,
          transformOrigin: `${FOCUS.x - OX}px ${FOCUS.y}px`,
        }}
      >
        <div className="absolute inset-y-0" style={{ left: -OX, width: W }}>
        <svg width={W - OX} height={H} viewBox={`${OX} 0 ${W - OX} ${H}`} aria-hidden className="absolute inset-y-0" style={{ left: OX }}>
          <rect x={OX} width={W - OX} height={H} fill="#FBFAF7" />
          {blocks().map((b) => (
            <rect
              key={b.key}
              x={b.x}
              y={b.y}
              width={b.w}
              height={b.h}
              rx={6}
              fill={PARK.has(b.key) ? "#E1E8D6" : SCHOOL.has(b.key) ? "#EDE6D6" : "#EEEBE4"}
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
                    fill="#E5E1D9"
                  />
                );
              }),
            )}
          {/* 가람북로: 비스듬한 큰길 */}
          <path d="M-360 314 L860 128" stroke="#FBFAF7" strokeWidth={22} />
          {/* 햇살천 */}
          <path d="M-360 790 C-200 830 -60 760 -20 820 C180 770 320 840 520 790 S760 740 860 770 V880 H-360 Z" fill="#D6E3EA" />
          {/* 센터 안심구역 250m */}
          <circle cx={CENTER.x} cy={CENTER.y} r={112} fill="rgb(28 27 25 / 0.035)" stroke="#8C887F" strokeWidth={1.5} strokeDasharray="5 5" />
          {/* 2호차 운행 경로 */}
          <path d={van.travelled} fill="none" stroke="#9B978E" strokeWidth={3} strokeDasharray="1 7" strokeLinecap="round" />
          <path d={van.ahead} fill="none" stroke="#4C4A45" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />

          <g fontFamily="var(--font-pretendard)" fontSize={12} fill="#8C887F" fontWeight={500}>
            <text x={-150} y={460}>햇살로</text>
            <text x={478} y={86} transform="rotate(90 478 86)">가람대로</text>
            <text x={60} y={262} transform="rotate(-8.7 60 262)">가람북로</text>
            <text x={20} y={400} fill="#6E8257">가람근린공원</text>
            <text x={540} y={560} fill="#8A7C5E">햇살초등학교</text>
            <text x={640} y={812} fill="#5F8297">햇살천</text>
            <text x={CENTER.x - 52} y={CENTER.y + 132} fill="#6B6861">센터 안심구역 250m</text>
          </g>
          {places.map((p) => (
            <g key={p.name}>
              <circle cx={p.x} cy={p.y} r={4} fill="#FBFAF7" stroke="#8C887F" strokeWidth={1.5} />
              <text x={p.x + 9} y={p.y + 4} fontSize={12} fill="#6B6861" fontWeight={500} fontFamily="var(--font-pretendard)">
                {p.name}
              </text>
            </g>
          ))}
        </svg>
        </div>
      </div>

      {/* 표시는 축소하지 않는다: 좌표만 줄여서 놓는다 */}
      <div className="absolute inset-0">
        {/* 센터 묶음 표시 */}
        <button
          type="button"
          className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full bg-surface py-1.5 pr-1.5 pl-3 text-[14px] font-semibold shadow-float transition-transform hover:scale-[1.03]"
          style={at(CENTER)}
        >
          <Building2 size={16} className="text-ink-2" />
          {CENTER.name}
          <span className="rounded-full bg-ink px-2.5 py-0.5 text-[13px] text-on-plate">계신 분 {CENTER.present}</span>
        </button>

        {/* 송영 차량 */}
        <button
          type="button"
          className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-[13px] whitespace-nowrap shadow-float"
          style={at(van)}
        >
          <Bus size={15} className="text-ink-2" />
          <span className="font-semibold">{van.name}</span>
          <span className="text-ink-3">{van.line}</span>
        </button>

        {/* 센터·차량 밖에 계신 분 */}
        {outside.map((x) => {
          const alert = x.item?.stage === "처리 전";
          return (
            <button
              key={x.id}
              type="button"
              className="absolute flex -translate-x-1/2 -translate-y-full flex-col items-center"
              style={at(x.pos!)}
            >
              <span
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold whitespace-nowrap shadow-float ${
                  alert ? "bg-plate text-on-plate" : "bg-surface text-ink-2"
                }`}
              >
                {alert ? <MapPin size={14} /> : <House size={14} className="text-ink-3" />}
                {x.name}
                <span className={alert ? "font-medium text-on-plate-2" : "font-normal text-ink-3"}>
                  {alert ? "안심구역 밖 24분째" : "집 · 결석"}
                </span>
              </span>
              <span className={`mt-1 size-2.5 rounded-full border-2 border-surface ${alert ? "bg-plate" : "bg-ink-3"}`} />
            </button>
          );
        })}
      </div>

      {/* 지도 도구 */}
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
        {NOW} 위치 받음 · 지도 자리 표시
      </div>
    </div>

      <div className="mt-3 flex items-center gap-3 rounded-2xl bg-sunken px-4 py-3 text-[14px]">
        <Bus size={16} className="shrink-0 text-ink-2" />
        <span className="font-semibold">{van.name}</span>
        <span className="text-ink-3">4분 뒤 센터 도착 · 탑승 5/8</span>
        <span className="ml-auto truncate text-ink-2">{inVan.map((x) => x.name).join(" · ")}</span>
      </div>
    </section>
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
