// live 지도: 어르신 명단(Supabase) + 위듀 지금 상태 → 지도 화면의 Elder. 확인할 일(item)은 다음 단계.
import type { Center } from "@/lib/center";
import type { Elder } from "@/lib/dummy";
import type { LL, Person } from "@/lib/elders";
import type { LiveStatus } from "@/lib/widyu";

/** 이보다 오래된 위치는 「마지막 위치」로 (위듀는 위치를 15분까지만 저장한다, 3-1) */
const STALE_SEC = 15 * 60;
/** 집 핀에서 이만큼 안이면 「집」 */
const HOME_M = 100;

const meters = (a: LL, b: LL) => {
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
    live: { centerName },
  };
}
