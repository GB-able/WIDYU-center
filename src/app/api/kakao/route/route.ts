import { staffClient } from "@/lib/widyu";

type LL = { lat: number; lng: number };
type Road = { vertexes: number[] };
type Res = { routes?: { result_code: number; sections?: { roads: Road[] }[] }[] };

/**
 * 노선 실제 이동 경로 (카카오모빌리티 다중 경유지 길찾기). REST 키는 서버에만. 센터 직원만.
 * 받는 것: 지나는 순서대로 점들(처음 = 출발, 끝 = 도착, 사이 = 경유지 30곳까지). 주는 것: 이웃한 두 점 사이마다 도로를 따라가는 점들(구간 수 = 점 수 - 1).
 */
export async function POST(req: Request) {
  if (!(await staffClient(req))) return Response.json({ message: "로그인이 필요해요" }, { status: 401 });
  const key = process.env.KAKAO_REST_KEY;
  const pts = ((await req.json().catch(() => null)) as { points?: LL[] } | null)?.points;
  if (!key) return Response.json({ message: "길찾기 키가 없어요" }, { status: 503 });
  if (!Array.isArray(pts) || pts.length < 2 || pts.length > 32 || !pts.every((p) => Number.isFinite(p?.lat) && Number.isFinite(p?.lng)))
    return Response.json({ message: "점이 올바르지 않아요" }, { status: 400 });
  const xy = (p: LL) => ({ x: p.lng, y: p.lat });
  const res = await fetch("https://apis-navi.kakaomobility.com/v1/waypoints/directions", {
    method: "POST",
    headers: { Authorization: `KakaoAK ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ origin: xy(pts[0]), destination: xy(pts[pts.length - 1]), waypoints: pts.slice(1, -1).map(xy), priority: "RECOMMEND" }),
  });
  const r = ((await res.json().catch(() => ({}))) as Res).routes?.[0];
  if (!res.ok || r?.result_code !== 0) return Response.json({ message: "길찾기 실패" }, { status: 502 });
  // vertexes = [x1, y1, x2, y2, ...]
  const sections = r.sections!.map((s) => s.roads.flatMap((rd) => rd.vertexes.flatMap((v, i, a) => (i % 2 ? [] : [{ lat: a[i + 1], lng: v }]))));
  return Response.json(sections);
}
