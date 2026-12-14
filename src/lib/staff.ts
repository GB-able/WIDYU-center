// 직원 계정 (structure.md 12-1, 15절). 모두 [가짜].
import { seedPeople } from "@/lib/elders";

export type Staff = { id: string; name: string; role: "센터장" | "담당자"; phone: string; email: string; active: boolean };
export const seedStaff = (): Staff[] => [
  { id: "s1", name: "이서윤", role: "센터장", phone: "010-0000-1001", email: "seoyun@example.com", active: true },
  { id: "s2", name: "박지훈", role: "담당자", phone: "010-0000-1002", email: "jihoon@example.com", active: true },
  { id: "s3", name: "최유나", role: "담당자", phone: "010-0000-1003", email: "yuna@example.com", active: true },
  { id: "s4", name: "한도현", role: "담당자", phone: "010-0000-1004", email: "dohyun@example.com", active: true },
];

/** 담당자별 맡은 어르신 수 (이용 중만) */
export const eldersOf = (() => {
  const n: Record<string, number> = {};
  for (const p of seedPeople()) if (p.state === "이용 중" && p.manager) n[p.manager] = (n[p.manager] ?? 0) + 1;
  return (name: string) => n[name] ?? 0;
})();
