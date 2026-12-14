import type { NextRequest } from "next/server";
import { staffUser, widyu, type LiveStatus } from "@/lib/widyu";

/** 어르신 지금 상태(위치 · 심박 · 워치) 여러 분을 한 번에: ?ids=1,2,3. 로그인한 센터 직원만 */
export async function GET(req: NextRequest) {
  if (!(await staffUser(req))) return Response.json({ message: "로그인이 필요해요" }, { status: 401 });
  const ids = (req.nextUrl.searchParams.get("ids") ?? "").split(",").filter((x) => /^\d+$/.test(x));
  if (!ids.length || ids.length > 100) return Response.json({ message: "ids는 1~100개" }, { status: 400 });
  // 한 분이 실패해도 나머지는 보여 준다 (그분은 null → 화면에서 「위치 수신 지연」 등으로)
  const list = await Promise.all(ids.map((id) => widyu<LiveStatus>(`/api/v1/admin/seniors/${id}/live-status`).catch(() => null)));
  return Response.json(Object.fromEntries(ids.map((id, i) => [id, list[i]])));
}
