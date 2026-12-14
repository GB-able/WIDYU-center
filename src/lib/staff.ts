// 직원 계정 (structure.md 12-1, 15절). 모두 [가짜].
import type { Person } from "@/lib/elders";

export type Staff = { id: string; name: string; role: "센터장" | "담당자"; phone: string; email: string; active: boolean };
export const seedStaff = (): Staff[] => [
  { id: "s1", name: "이서윤", role: "센터장", phone: "010-0000-1001", email: "seoyun@example.com", active: true },
  { id: "s2", name: "박지훈", role: "담당자", phone: "010-0000-1002", email: "jihoon@example.com", active: true },
  { id: "s3", name: "최유나", role: "담당자", phone: "010-0000-1003", email: "yuna@example.com", active: true },
  { id: "s4", name: "한도현", role: "담당자", phone: "010-0000-1004", email: "dohyun@example.com", active: true },
];

/** live 로그인 계정 → 직원. 지금은 더미 명단에서 이메일로 찾고, 없으면 Supabase 사용자 정보(user_metadata의 name · role)로.
 *  ponytail: 직원 계정 테이블이 생기면 거기서 읽는다. */
export const staffOf = (u: { id: string; email?: string; user_metadata?: { name?: string; role?: string; phone?: string } }): Staff => {
  const email = u.email ?? "";
  const meta = u.user_metadata ?? {};
  return (
    seedStaff().find((s) => s.email.toLowerCase() === email.toLowerCase()) ?? {
      id: u.id,
      name: meta.name ?? email.split("@")[0],
      role: meta.role === "담당자" ? "담당자" : "센터장",
      phone: meta.phone ?? "",
      email,
      active: true,
    }
  );
};

/** 담당자는 맡은 어르신만 본다(기능정의서 2-3): 거를 담당자 이름. 센터장은 전체(undefined) */
export const scopeOf = (s: Staff) => (s.role === "담당자" ? s.name : undefined);

/** 담당자가 맡은 어르신 수 (이용 중만). 출처는 어르신 명단(App의 people) 하나 */
export const eldersOf = (people: Person[], name: string) => people.filter((p) => p.state === "이용 중" && p.manager === name).length;

/** 담당자 초대 (structure.md 2-4). 코드 · 받는 분 · 기한. 모두 [가짜] */
export type Invite = { code: string; name: string; phone: string; until: string; state: "기다리는 중" | "사용함" | "만료" | "취소" };
export const seedInvites = (): Invite[] => [
  { code: "HSM-7Q2K", name: "윤하늘", phone: "010-0000-1005", until: "2026-11-25", state: "기다리는 중" },
  { code: "HSM-3B8D", name: "서민재", phone: "010-0000-1006", until: "2026-11-12", state: "만료" },
];
/** 초대 코드가 쓸 수 없으면 그 이유 (기능정의서 4-7) */
export const inviteProblem = (inv: Invite | undefined) =>
  !inv ? "없는 초대 코드예요" : inv.state === "사용함" ? "이미 가입한 초대 코드예요" : inv.state === "취소" ? "취소된 초대예요" : inv.state === "만료" ? "기한이 지난 초대예요" : null;
/** 초대 확인 화면에서만 가린다(8절 3): 「윤○늘」 · 「010-****-1005」 */
export const maskName = (n: string) => n[0] + "○" + n.slice(2);
export const maskPhone = (p: string) => p.replace(/^(\d{3})-\d{4}-/, "$1-****-");
