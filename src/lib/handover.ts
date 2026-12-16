// 인수인계 더미 (structure.md 7-2 · 15절: 6건, 나에게 안 읽음 2)
import { elders } from "@/lib/dummy";

export type Handover = {
  id: string;
  by: string;
  day: "오늘" | "어제";
  at: string; // 「14:05」
  elderId?: string; // 어르신 태그 (없으면 센터 전체 이야기)
  text: string;
  okBy: string[]; // 확인함을 누른 사람 (글쓴이 빼고)
  editedAt?: string; // 고친 시각. 고치면 확인한 사람이 비워져 다시 안 읽음이 된다
};

/** me = 로그인한 계정 이름. 내가 쓴 글과 확인한 글은 읽은 것 */
export const isUnread = (h: Handover, me: string) => h.by !== me && !h.okBy.includes(me);

const id = (name: string) => elders.find((x) => x.name === name)!.id;

export const seedHandovers: Handover[] = [
  { id: "h6", by: "박지훈", day: "오늘", at: "14:05", elderId: id("한말분"), text: "한말분 님 점심 뒤 어지럽다고 하셔서 30분 누워 계시게 했어요. 심박 주의 알림도 있었으니 귀가 전에 한 번 더 살펴 주세요.", okBy: ["최유나"] },
  { id: "h5", by: "한도현", day: "오늘", at: "13:30", elderId: id("권태수"), text: "권태수 님 워치를 댁에 두고 오셨어요. 따님께 내일 챙겨 달라고 부탁드렸어요.", okBy: [] },
  { id: "h4", by: "최유나", day: "오늘", at: "11:20", text: "오후 2시 노래 교실이 강사님 사정으로 3시로 미뤄졌어요. 송영 시간은 그대로예요.", okBy: ["이서윤", "박지훈", "한도현"] },
  { id: "h3", by: "이서윤", day: "오늘", at: "09:10", text: "다음 주 수요일 김장 나눔 행사 준비물 목록을 사무실 게시판에 붙여 두었어요.", okBy: ["박지훈", "최유나"] },
  { id: "h2", by: "박지훈", day: "어제", at: "17:40", elderId: id("조순자"), text: "조순자 님 틀니 세정제가 다 떨어졌어요. 가족 대표께 문자 드렸어요.", okBy: ["이서윤", "최유나", "한도현"] },
  { id: "h1", by: "한도현", day: "어제", at: "16:05", elderId: id("정막례"), text: "정막례 님 오전에 기운 없어 하셨어요. 내일 아침 송영 때 상태 여쭤봐 주세요.", okBy: ["이서윤", "박지훈", "최유나"], editedAt: "어제 16:20" },
];

/** live 테이블 줄 (handovers + handover_checks) */
export type HandoverRow = { id: string; by: string; at: string; elder_id: string | null; text: string; edited_at: string | null; handover_checks: { by: string }[] };
const hmOf = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
/** 오늘 · 어제 글만 (화면이 두 날로 묶는다). 최신이 먼저 */
export function handoversOf(rows: HandoverRow[], now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayOf = (d: Date) => (d.getTime() >= today ? "오늘" : d.getTime() >= today - 86_400_000 ? "어제" : null);
  return rows
    .map((r): Handover | null => {
      const at = new Date(r.at);
      const day = dayOf(at);
      if (!day) return null;
      const ed = r.edited_at ? new Date(r.edited_at) : null;
      return { id: r.id, by: r.by, day, at: hmOf(at), elderId: r.elder_id ?? undefined, text: r.text, okBy: r.handover_checks.map((c) => c.by), editedAt: ed ? `${dayOf(ed) ?? ""} ${hmOf(ed)}`.trim() : undefined };
    })
    .filter((h): h is Handover => !!h)
    .sort((a, b) => (a.day === b.day ? b.at.localeCompare(a.at) : a.day === "오늘" ? -1 : 1));
}
