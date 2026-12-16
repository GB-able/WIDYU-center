import { staffClient, widyu, type Senior } from "@/lib/widyu";

/** 위듀 어르신 목록 전체 (기능정의서 3-1). 어르신 등록에서 고를 때 쓴다. 센터 직원만 */
export async function GET(req: Request) {
  if (!(await staffClient(req))) return Response.json({ message: "로그인이 필요해요" }, { status: 401 });
  try {
    const all: Senior[] = [];
    for (let page = 0; ; page++) {
      const d = await widyu<{ content: Senior[]; hasNext: boolean }>(`/api/v1/admin/seniors?page=${page}&size=100`);
      all.push(...d.content);
      if (!d.hasNext) break;
    }
    return Response.json(all);
  } catch (e) {
    return Response.json({ message: (e as Error).message }, { status: 502 });
  }
}
