import type { NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { judge } from "@/lib/item-rules";
import { AUTO_IN, AUTO_OUT, autoAtt, seoul, type AttRow } from "@/lib/att-rules";
import { STALE_SEC, meters } from "@/lib/live-map";
import { staffClient, widyu, type LiveStatus } from "@/lib/widyu";

type Row = { id: string; widyu_id: number; off_since: string | null; state: string; info: { days?: string[]; startedOn?: string } };
const OVER = { off: "워치를 다시 차셔서 끝났어요", lost: "위치를 다시 받아서 끝났어요" } as const;

/**
 * 확인할 일 만들기 · 저절로 끝내기 (기능정의서 4-6, 12/14). 직원 권한(RLS)으로 쓴다.
 * ponytail: 화면이 읽을 때만 돈다(아무도 안 켜 두면 그동안은 안 생김). 늘 재려면 1분마다 도는 cron으로.
 */
async function syncItems(sb: SupabaseClient, rows: Row[], list: (LiveStatus | null)[]) {
  const now = Date.now();
  const { data: open, error } = await sb.from("items").select("id, elder_id, kind").neq("status", "무사하심").in("elder_id", rows.map((r) => r.id));
  if (error) throw error;
  for (const [i, r] of rows.entries()) {
    const s = list[i];
    if (!s) continue; // 못 읽은 분은 그대로 둔다
    // 미착용을 처음 본 때를 적고, 다시 차시면 비운다 (위듀는 벗은 시각을 주지 않는다, 8절 20)
    let offSince = r.off_since;
    if (!s.isWearing && !offSince) {
      offSince = new Date(now).toISOString();
      await sb.from("elders").update({ off_since: offSince }).eq("id", r.id).is("off_since", null);
    } else if (s.isWearing && offSince) {
      offSince = null;
      await sb.from("elders").update({ off_since: null }).eq("id", r.id);
    }
    const j = judge(s, offSince, now);
    for (const kind of ["off", "lost"] as const) {
      const cur = open.find((o) => o.elder_id === r.id && o.kind === kind);
      if (cur && j[kind].over) {
        // 여럿이 같이 읽어도 기록은 한 번: 실제로 바뀐 줄이 있을 때만 남긴다
        const { data } = await sb.from("items").update({ status: "무사하심", changed_at: new Date(now).toISOString(), changed_by: "자동" }).eq("id", cur.id).neq("status", "무사하심").select("id");
        if (data?.length) await sb.from("item_logs").insert({ item_id: cur.id, text: OVER[kind] });
      } else if (!cur && j[kind].since) {
        await sb.from("items").upsert({ elder_id: r.id, kind, since: j[kind].since }, { onConflict: "elder_id,kind,since", ignoreDuplicates: true });
      }
    }
  }
}

/**
 * 센터 안심구역 자동 입실 · 퇴실 (기능정의서 4-4, 12/7). 15분 안에 잰 위치로만, 시각은 위치를 잰 시각.
 * 여럿이 같이 읽어도 한 번만: 비어 있는 칸만 채우고, 실제로 바뀐 줄이 있을 때만 기록을 남긴다.
 * ponytail: 확인할 일처럼 화면이 읽을 때만 돈다. 아무도 안 켜 두면 늦게 잡힌다(입실은 위치를 잰 시각으로 남아 괜찮고, 퇴실은 늦게).
 */
async function syncAttendance(sb: SupabaseClient, rows: Row[], list: (LiveStatus | null)[]) {
  const today = seoul(Date.now());
  const [{ data: c, error: ce }, { data: att, error: ae }] = await Promise.all([
    sb.from("centers").select("lat, lng, radius").single<{ lat: number; lng: number; radius: number }>(),
    sb.from("attendance").select("id, elder_id, in_at, out_at, absent, no_auto_out").eq("day", today.day).in("elder_id", rows.map((r) => r.id)),
  ]);
  if (ce ?? ae) throw ce ?? ae;
  for (const [i, r] of rows.entries()) {
    const loc = list[i]?.location;
    const fresh = loc && loc.ageSeconds <= STALE_SEC && seoul(loc.measuredAtMs).day === today.day;
    const inside = fresh ? meters({ lat: loc.latitude, lng: loc.longitude }, { lat: c.lat, lng: c.lng }) <= c.radius : null;
    const visit = r.state !== "이용 종료" && (r.info.startedOn ?? "") <= today.day && !!r.info.days?.includes(today.dow);
    const row = att!.find((a) => a.elder_id === r.id) as (AttRow & { id: string }) | undefined;
    const act = autoAtt(row, inside, visit);
    if (!act) continue;
    const at = seoul(loc!.measuredAtMs).hm;
    let id: string | undefined;
    if (act === "in" && !row) {
      const { data } = await sb.from("attendance").upsert({ elder_id: r.id, day: today.day, in_at: at, auto_in: true }, { onConflict: "elder_id,day", ignoreDuplicates: true }).select("id");
      id = data?.[0]?.id;
    } else {
      // 입실과 같은 분이면 퇴실이 DB check(out_at > in_at)에 걸려 다음 읽기로 넘어간다
      const q = act === "in" ? sb.from("attendance").update({ in_at: at, auto_in: true }).is("in_at", null).is("absent", null) : sb.from("attendance").update({ out_at: at, auto_out: true }).is("out_at", null).eq("no_auto_out", false);
      const { data } = await q.eq("id", row!.id).select("id");
      id = data?.[0]?.id;
    }
    if (id) await sb.from("attendance_logs").insert({ attendance_id: id, text: act === "in" ? AUTO_IN : AUTO_OUT });
  }
}

/** 어르신 지금 상태(위치 · 심박 · 워치) 여러 분을 한 번에: ?ids=1,2,3. 센터 직원이 자기 센터에 이어 둔 분만 */
export async function GET(req: NextRequest) {
  const sb = await staffClient(req);
  if (!sb) return Response.json({ message: "로그인이 필요해요" }, { status: 401 });
  const asked = (req.nextUrl.searchParams.get("ids") ?? "").split(",").filter((x) => /^\d+$/.test(x));
  if (!asked.length || asked.length > 100) return Response.json({ message: "ids는 1~100개" }, { status: 400 });
  // 다른 센터 어르신이나 이어 두지 않은 분은 빼고 조회한다 (RLS가 내 센터 줄만 준다)
  // ponytail: select("*")는 off_since 열이 아직 없는 DB(migration 전)에서도 지도가 뜨게 하려고
  const { data: mine } = await sb.from("elders").select("*").in("widyu_id", asked).returns<Row[]>();
  const ids = asked.filter((id) => mine?.some((r) => String(r.widyu_id) === id));
  // 한 분이 실패해도 나머지는 보여 준다 (그분은 null → 화면에서 「위치 수신 지연」 등으로)
  const list = await Promise.all(ids.map((id) => widyu<LiveStatus>(`/api/v1/admin/seniors/${id}/live-status`).catch(() => null)));
  // 확인할 일은 읽는 김에 맞춘다. 실패해도(테이블 없음 등) 지금 상태는 돌려준다
  const rows = ids.map((id) => mine!.find((r) => String(r.widyu_id) === id)!);
  await Promise.all([
    syncItems(sb, rows, list).catch((e) => console.error("확인할 일 맞추기 실패", e)),
    syncAttendance(sb, rows, list).catch((e) => console.error("자동 입실 · 퇴실 실패", e)),
  ]);
  return Response.json(Object.fromEntries(ids.map((id, i) => [id, list[i]])));
}
