// live 지도: 어르신 명단(Supabase) + 위듀 지금 상태 → 지도 화면의 Elder, 확인할 일(Supabase items) 붙이기.
import type { Center } from "@/lib/center";
import { DONE_STAYS_MS, STATUSES, span, statusLabel, type Elder, type Past, type Status } from "@/lib/dummy";
import type { LL, Person } from "@/lib/elders";
import type { LiveStatus } from "@/lib/widyu";

/** 이보다 오래된 위치는 「마지막 위치」로 (위듀는 위치를 15분까지만 저장한다, 3-1) */
export const STALE_SEC = 15 * 60;
/** 집 핀에서 이만큼 안이면 「집」 */
const HOME_M = 100;

export const meters = (a: LL, b: LL) => {
  const r = Math.PI / 180;
  const x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r);
  const y = (b.lat - a.lat) * r;
  return Math.hypot(x, y) * 6_371_000;
};

const pad = (n: number) => String(n).padStart(2, "0");
/** 「14:11:05」, 오늘이 아니면 「2026-12-13 14:11:05」 (지도 화면 표기와 같게, 12/7) */
export const clock = (iso: string, sec = true, now = new Date()) => {
  const d = new Date(iso);
  const t = `${pad(d.getHours())}:${pad(d.getMinutes())}${sec ? `:${pad(d.getSeconds())}` : ""}`;
  return d.toDateString() === now.toDateString() ? t : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${t}`;
};

export function toMapElder(p: Person, s: LiveStatus | null | undefined, center: Center, centerName: string): Elder {
  const h = s?.heartRate;
  const loc = s?.location;
  const at = loc ? { lat: loc.latitude, lng: loc.longitude } : null;
  const place: Elder["place"] =
    !at || loc!.ageSeconds > STALE_SEC ? "last" : meters(at, center.at) <= center.radius ? "center" : p.homeAt && meters(at, p.homeAt) <= HOME_M ? "home" : "out";
  return {
    id: p.id,
    name: p.name,
    age: p.age,
    manager: p.manager ?? "",
    service: p.service ?? "주간보호",
    place,
    // 「외출」 · 「마지막 위치」는 「곳 이름 · 덧말」 꼴(elder-panel placeName). 곳 이름은 위듀가 아는 장소 이름, 없으면 주소 대신 「모르는 곳」
    placeNote: place === "out" || place === "last" ? (loc?.locationName ?? "모르는 곳") : "",
    address: p.address,
    bpm: s?.isWearing ? (h?.heartRate ?? null) : null,
    lastRx: h?.measuredAt ? clock(h.measuredAt) : "",
    locRx: loc ? clock(new Date(loc.measuredAtMs).toISOString(), false) : "",
    heart: !s?.isWearing ? "off" : h && ["CAUTION", "EMERGENCY", "ANOMALY"].includes(h.heartRateStatus) ? "caution" : "normal",
    heartSince: !s?.isWearing && h?.measuredAt ? clock(h.measuredAt, false) : undefined,
    phone: "",
    family: p.family,
    ll: place === "center" ? undefined : (at ?? undefined),
    live: { centerName, centerAddr: center.addr },
  };
}

// ── 확인할 일 (Supabase items → 화면 item) ──
export type ItemRow = {
  id: string;
  elder_id: string;
  kind: "heart" | "off" | "lost";
  status: Status;
  since: string;
  changed_at: string | null;
  changed_by: string | null;
  item_logs: { at: string; by: string | null; text: string }[];
};
type Item = NonNullable<Elder["item"]>;

const SAY: Record<ItemRow["kind"], string> = { heart: "심박이 평소와 달라요", off: "워치를 하루 넘게 벗어 두셨어요", lost: "하루 넘게 위치를 확인하지 못했어요" };
const DOW = "일월화수목금토";
const mins = (from: string, to: number) => Math.max(0, Math.floor((to - Date.parse(from)) / 60_000));
const notes = (r: ItemRow) => [...r.item_logs].sort((a, b) => a.at.localeCompare(b.at)).map((l) => ({ at: clock(l.at, false), by: l.by ?? undefined, text: l.text }));

/**
 * 어르신에게 확인할 일을 붙인다. 열린 일 + 끝난 지 90초 안 된 일은 item(급한 것 먼저) · more, 나머지 끝난 일은 지난 처리 기록(past).
 * now: 화면 시계(ms). 이어진 시간 · 90초를 이걸로 잰다.
 */
export function withItems(x: Elder, rows: ItemRow[], now: number): Elder {
  const mine = rows.filter((r) => r.elder_id === x.id);
  if (!mine.length) return x;
  const shown = mine
    .filter((r) => r.status !== "무사하심" || (r.changed_at && now - Date.parse(r.changed_at) <= DONE_STAYS_MS))
    .sort((a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status));
  const where = x.place === "center" ? "센터 안" : x.place === "home" ? "댁" : x.placeNote;
  const [item, ...more] = shown.map(
    (r): Item => ({
      id: r.id,
      kind: r.kind,
      status: r.status,
      since: clock(r.since, false),
      ago: span(mins(r.since, now)),
      say: SAY[r.kind],
      sub: r.kind === "lost" ? `마지막 위치 ${x.placeNote || "모르는 곳"}` : where,
      family: "—", // 가족 앱 확인 여부는 아직 알 길이 없다 (8절 22)
      alerts: [],
      changed: r.changed_at ? { at: clock(r.changed_at, false), by: r.changed_by ?? "자동", ms: Date.parse(r.changed_at) } : undefined,
      log: notes(r),
    }),
  );
  const past = mine
    .filter((r) => !shown.includes(r))
    .sort((a, b) => b.since.localeCompare(a.since))
    .map((r): Past => {
      const d = new Date(r.since);
      return {
        day: `${d.getMonth() + 1}월 ${d.getDate()}일 (${DOW[d.getDay()]})`,
        at: clock(r.since, false).slice(-5),
        kind: r.kind,
        note: span(mins(r.since, Date.parse(r.changed_at ?? r.since))),
        end: statusLabel(r.status, r.kind),
        log: notes(r),
      };
    });
  return { ...x, item, more, past };
}
