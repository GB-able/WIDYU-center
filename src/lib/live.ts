// live 데이터 (Supabase). 화면 타입 ↔ 테이블 줄을 여기서만 바꾼다. demo는 이 파일을 쓰지 않는다.
import { supabase } from "@/lib/supabase";
import type { Center, Hours, Off, Radius } from "@/lib/center";
import type { Staff } from "@/lib/staff";
import { TODAY_ISO, type LL, type Person } from "@/lib/elders";
import type { LiveStatus } from "@/lib/widyu";
import type { ItemRow } from "@/lib/live-map";
import type { Status } from "@/lib/dummy";
import type { AttDbRow } from "@/lib/attendance";
import type { Driver, RouteRow, Vehicle } from "@/lib/transport";
import type { RecRow } from "@/lib/records";
import type { HandoverRow } from "@/lib/handover";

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

// ── 어르신 (elders) ──
/** info jsonb에 두는 칸: 화면 Person에서 따로 열이 있는 것 · 계산하는 나이를 뺀 나머지 */
type PersonInfo = Omit<Person, "id" | "widyuId" | "state" | "manager" | "age">;
type ElderRow = { id: string; widyu_id: number | null; manager_id: string | null; state: Person["state"]; info: PersonInfo };

/** 오늘 기준 만 나이 */
export const ageOf = (birth: string, today = new Date()) => {
  const [y, m, d] = birth.split("-").map(Number);
  return today.getFullYear() - y - (today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d) ? 1 : 0);
};

const toPerson = (r: ElderRow, staff: Staff[]): Person => ({
  ...r.info,
  id: r.id,
  widyuId: r.widyu_id ?? undefined,
  // 시작 전 = 이용 시작일이 내일 이후 (기능정의서 5절). 날짜가 지나면 저절로 이용 중
  state: r.state === "이용 종료" ? r.state : (r.info.startedOn ?? "") > TODAY_ISO ? "시작 전" : "이용 중",
  manager: staff.find((s) => s.id === r.manager_id)?.name,
  age: ageOf(r.info.birth),
});
const toRow = (p: Person, staff: Staff[]) => {
  const { id: _id, widyuId, state, manager, age: _age, ...info } = p; // eslint-disable-line @typescript-eslint/no-unused-vars
  return { widyu_id: widyuId ?? null, state, manager_id: staff.find((s) => s.name === manager)?.id ?? null, info };
};

export async function loadPeople(staff: Staff[]) {
  const { data, error } = await db().from("elders").select().order("created_at").returns<ElderRow[]>();
  if (error) throw error;
  return data.map((r) => toPerson(r, staff));
}

/** 명단을 통째로 받아 달라진 분만 저장. 새로 등록한 분은 DB id로 바꾼 명단을 돌려준다 */
export async function savePeople(prev: Person[], next: Person[], staff: Staff[]) {
  return Promise.all(
    next.map(async (p) => {
      const old = prev.find((x) => x.id === p.id);
      if (old && JSON.stringify(old) === JSON.stringify(p)) return p;
      const q = old ? db().from("elders").update(toRow(p, staff)).eq("id", p.id) : db().from("elders").insert(toRow(p, staff));
      const { data, error } = await q.select().single<ElderRow>();
      if (error) throw error;
      return toPerson(data, staff);
    }),
  );
}

// ── 중계 서버 (/api/widyu) ──
async function relay<T>(path: string): Promise<T> {
  const { data } = await db().auth.getSession();
  const res = await fetch(path, { headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` } });
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  return res.json();
}
/** 노선 실제 이동 경로: 지나는 순서대로 점들 → 이웃한 두 점 사이마다 도로를 따라가는 점들 (카카오 길찾기) */
export async function fetchRoad(points: LL[]): Promise<LL[][]> {
  const { data } = await db().auth.getSession();
  const res = await fetch("/api/kakao/route", {
    method: "POST",
    headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}`, "Content-Type": "application/json" },
    body: JSON.stringify({ points }),
  });
  if (!res.ok) throw new Error(`길찾기 ${res.status}`);
  return res.json();
}
/** 이어 둔 어르신들의 지금 상태. 키는 위듀 id(문자열) */
export const fetchLive = (ids: number[]) => relay<Record<string, LiveStatus | null>>(`/api/widyu/live?ids=${ids.join(",")}`);

// ── 확인할 일 (items · item_logs) ──
// ponytail: 센터의 확인할 일을 끝난 것까지 통째로 읽는다. 쌓여서 느려지면 열린 일 + 최근 N일만.
export async function loadItems() {
  const { data, error } = await db().from("items").select("id, elder_id, kind, status, since, changed_at, changed_by, item_logs(at, by, text)").returns<ItemRow[]>();
  if (error) throw error;
  return data;
}
export const addItemLog = async (itemId: string, at: string, by: string, text: string) => ok(await db().from("item_logs").insert({ item_id: itemId, at, by, text }));
/** 상황 바꾸기: 바꾼 시각 · 사람과 처리 기록 한 줄 */
export async function saveItemStatus(itemId: string, status: Status, at: string, by: string, text: string) {
  ok(await db().from("items").update({ status, changed_at: at, changed_by: by }).eq("id", itemId));
  await addItemLog(itemId, at, by, text);
}

// ── 출결 (attendance · attendance_logs) ──
// ponytail: 센터 출결을 처음부터 통째로 읽는다(월간 출결이 앞 달로 넘어가니). 쌓여서 느려지면 보는 달만.
export async function loadAttendance() {
  const { data, error } = await db().from("attendance").select("*, attendance_logs(at, by, text)").returns<AttDbRow[]>();
  if (error) throw error;
  return data;
}
/** 그날 줄이 없으면 만들고 칸을 고친 뒤 출결 히스토리 한 줄 */
export async function saveAtt(elderId: string, day: string, fields: Partial<AttDbRow>, at: string, by: string, text: string) {
  const { data, error } = await db().from("attendance").upsert({ elder_id: elderId, day, ...fields }, { onConflict: "elder_id,day" }).select("id").single<{ id: string }>();
  if (error) throw error;
  ok(await db().from("attendance_logs").insert({ attendance_id: data.id, at, by, text }));
}

// ── 송영 (centers.vehicles · drivers, routes, 체크는 attendance.van_*) ──
export async function loadTransport() {
  const [c, r] = await Promise.all([
    db().from("centers").select("id, vehicles, drivers").single<{ id: string; vehicles: Vehicle[]; drivers: Driver[] }>(),
    db().from("routes").select("id, trip, car, depart, driver, seats, stops").order("created_at").returns<RouteRow[]>(),
  ]);
  const err = c.error ?? r.error;
  if (err) throw err;
  return { centerId: c.data!.id, vehicles: c.data!.vehicles, drivers: c.data!.drivers, rows: r.data! };
}
export const saveFleet = async (centerId: string, vehicles: Vehicle[], drivers: Driver[]) => ok(await db().from("centers").update({ vehicles, drivers }).eq("id", centerId));
/** 노선 줄을 통째로 받아 바뀐 줄만 넣기 · 고치기, 없어진 줄은 지운다 */
export async function saveRoutes(prev: RouteRow[], next: RouteRow[]) {
  const gone = prev.filter((p) => !next.some((n) => n.id === p.id)).map((p) => p.id);
  const changed = next.filter((n) => JSON.stringify(prev.find((p) => p.id === n.id)) !== JSON.stringify(n));
  if (gone.length) ok(await db().from("routes").delete().in("id", gone));
  if (changed.length) ok(await db().from("routes").upsert(changed));
}

// ── 센터 기록 (records, handovers · handover_checks) ──
// ponytail: 상태변화기록을 통째로 읽는다(지난 1년을 넘겨 본다). 쌓여서 느려지면 최근 52주만.
export async function loadRecords() {
  const { data, error } = await db().from("records").select("elder_id, week_of, written_on, by, cond, meal, pain, sleep, note, edited").returns<RecRow[]>();
  if (error) throw error;
  return data;
}
export const saveRecordRow = async (row: RecRow) => ok(await db().from("records").upsert(row, { onConflict: "elder_id,week_of" }));

/** 어제 0시부터 쓴 인수인계 */
export async function loadHandovers() {
  const d = new Date();
  const since = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1).toISOString();
  const { data, error } = await db().from("handovers").select("id, by, at, elder_id, text, edited_at, handover_checks(by)").gte("at", since).returns<HandoverRow[]>();
  if (error) throw error;
  return data;
}
export const addHandover = async (by: string, text: string, elderId?: string) => ok(await db().from("handovers").insert({ by, text, elder_id: elderId ?? null }));
export const checkHandover = async (id: string, by: string) => ok(await db().from("handover_checks").upsert({ handover_id: id, by }));
/** 고치면 확인한 사람을 비운다 (다시 안 읽음) */
export async function editHandover(id: string, text: string) {
  ok(await db().from("handovers").update({ text, edited_at: new Date().toISOString() }).eq("id", id));
  ok(await db().from("handover_checks").delete().eq("handover_id", id));
}
export const removeHandover = async (id: string) => ok(await db().from("handovers").delete().eq("id", id));
