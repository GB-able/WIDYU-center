// live 데이터 (Supabase). 화면 타입 ↔ 테이블 줄을 여기서만 바꾼다. demo는 이 파일을 쓰지 않는다.
import { supabase } from "@/lib/supabase";
import type { Center, Hours, Off, Radius } from "@/lib/center";
import type { Staff } from "@/lib/staff";

const db = () => supabase!;

type StaffRow = { id: string; name: string; role: Staff["role"]; phone: string; email: string; active: boolean };
type CenterRow = { id: string; name: string; service: Center["service"]; cap: number; addr: string; lat: number; lng: number; phone: string; radius: number; hours: Hours };
type OffRow = { id: string; from_day: string; to_day: string | null; name: string };

const toStaff = (r: StaffRow): Staff => ({ id: r.id, name: r.name, role: r.role, phone: r.phone, email: r.email, active: r.active });
const toOff = (r: OffRow): Off => ({ id: r.id, from: r.from_day, to: r.to_day ?? undefined, name: r.name });

/** 로그인한 사용자의 직원 줄. 센터에 이어지지 않았으면 null */
export async function loadMe(userId: string) {
  const { data } = await db().from("staff").select().eq("id", userId).maybeSingle<StaffRow>();
  return data ? toStaff(data) : null;
}

/** 내 센터의 센터 정보 · 운영 시간 · 쉬는 날 · 직원 */
export async function loadCenter() {
  const [c, offs, staff] = await Promise.all([
    db().from("centers").select().single<CenterRow>(),
    db().from("center_offs").select().order("from_day").returns<OffRow[]>(),
    db().from("staff").select().order("created_at").returns<StaffRow[]>(),
  ]);
  const err = c.error ?? offs.error ?? staff.error;
  if (err) throw err;
  const r = c.data!;
  return {
    centerId: r.id,
    center: { name: r.name, service: r.service, cap: r.cap, addr: r.addr, at: { lat: r.lat, lng: r.lng }, phone: r.phone, radius: r.radius as Radius } satisfies Center,
    hours: r.hours,
    offs: offs.data!.map(toOff),
    staff: staff.data!.map(toStaff),
  };
}

const ok = ({ error }: { error: unknown }) => {
  if (error) throw error;
};

export const saveCenter = async (id: string, c: Center) =>
  ok(await db().from("centers").update({ name: c.name, service: c.service, cap: c.cap, addr: c.addr, lat: c.at.lat, lng: c.at.lng, phone: c.phone, radius: c.radius }).eq("id", id));

export const saveHours = async (id: string, hours: Hours) => ok(await db().from("centers").update({ hours }).eq("id", id));

/** 쉬는 날 넣기 · 고치기. 새 줄(화면에서 만든 임시 id)이면 넣고 DB id를 돌려준다 */
export async function saveOff(centerId: string, o: Off, isNew: boolean) {
  const row = { center_id: centerId, from_day: o.from, to_day: o.to ?? null, name: o.name };
  const { data, error } = isNew ? await db().from("center_offs").insert(row).select().single<OffRow>() : await db().from("center_offs").update(row).eq("id", o.id).select().single<OffRow>();
  if (error) throw error;
  return toOff(data);
}
export const removeOff = async (id: string) => ok(await db().from("center_offs").delete().eq("id", id));

/** 쉬는 날 목록을 통째로 받아 달라진 것만 저장. 새로 넣은 줄은 DB id로 바꾼 목록을 돌려준다 */
export async function saveOffs(centerId: string, prev: Off[], next: Off[]) {
  for (const o of prev) if (!next.some((x) => x.id === o.id)) await removeOff(o.id);
  return Promise.all(
    next.map((o) => {
      const p = prev.find((x) => x.id === o.id);
      if (p && p.from === o.from && p.to === o.to && p.name === o.name) return o;
      return saveOff(centerId, o, !p);
    }),
  );
}

/** 바뀐 직원 줄만 저장 (이름 · 휴대폰 · 활성 여부) */
export async function saveStaff(prev: Staff[], next: Staff[]) {
  const changed = next.filter((s) => {
    const p = prev.find((x) => x.id === s.id);
    return p && (p.name !== s.name || p.phone !== s.phone || p.active !== s.active);
  });
  for (const s of changed) ok(await db().from("staff").update({ name: s.name, phone: s.phone, active: s.active }).eq("id", s.id));
}

/** 비밀번호 바꾸기: 지금 비밀번호를 먼저 확인한다 */
export async function changePassword(email: string, now: string, next: string) {
  const check = await db().auth.signInWithPassword({ email, password: now });
  if (check.error) return check.error.code === "invalid_credentials" ? "지금 비밀번호가 맞지 않아요" : "비밀번호를 확인하지 못했어요. 잠시 뒤 다시 해 주세요";
  if (now === next) return "지금 비밀번호와 다른 비밀번호로 바꿔 주세요";
  const { error } = await db().auth.updateUser({ password: next });
  return error ? (error.code === "weak_password" ? "더 어려운 비밀번호로 바꿔 주세요" : "비밀번호를 바꾸지 못했어요. 잠시 뒤 다시 해 주세요") : null;
}
