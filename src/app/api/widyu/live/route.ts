import type { NextRequest } from "next/server";
import { staffClient, widyu, type LiveStatus } from "@/lib/widyu";

/** 어르신 지금 상태(위치 · 심박 · 워치) 여러 분을 한 번에: ?ids=1,2,3. 센터 직원이 자기 센터에 이어 둔 분만 */
export async function GET(req: NextRequest) {
  const sb = await staffClient(req);
  if (!sb) return Response.json({ message: "로그인이 필요해요" }, { status: 401 });
  const asked = (req.nextUrl.searchParams.get("ids") ?? "").split(",").filter((x) => /^\d+$/.test(x));
  if (!asked.length || asked.length > 100) return Response.json({ message: "ids는 1~100개" }, { status: 400 });
  // 다른 센터 어르신이나 이어 두지 않은 분은 빼고 조회한다 (RLS가 내 센터 줄만 준다)
  const { data: mine } = await sb.from("elders").select("widyu_id").in("widyu_id", asked);
  const ids = asked.filter((id) => mine?.some((r) => String(r.widyu_id) === id));
  // 한 분이 실패해도 나머지는 보여 준다 (그분은 null → 화면에서 「위치 수신 지연」 등으로)
  const list = await Promise.all(ids.map((id) => widyu<LiveStatus>(`/api/v1/admin/seniors/${id}/live-status`).catch(() => null)));
  return Response.json(Object.fromEntries(ids.map((id, i) => [id, list[i]])));
}
