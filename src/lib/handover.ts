// 인수인계 더미 (structure.md 7-2 · 15절: 6건, 나에게 안 읽음 2)
import { ME, elders } from "@/lib/dummy";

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

/** 나 (계정 메뉴의 이름). 「이서윤 센터장」 → 「이서윤」 */
export const MY_NAME = ME.split(" ")[0];
export const isUnread = (h: Handover) => h.by !== MY_NAME && !h.okBy.includes(MY_NAME);

const id = (name: string) => elders.find((x) => x.name === name)!.id;

export const seedHandovers: Handover[] = [
  { id: "h6", by: "박지훈", day: "오늘", at: "14:05", elderId: id("한말분"), text: "한말분 님 점심 뒤 어지럽다고 하셔서 30분 누워 계시게 했어요. 심박 주의 알림도 있었으니 귀가 전에 한 번 더 살펴 주세요.", okBy: ["최유나"] },
  { id: "h5", by: "한도현", day: "오늘", at: "13:30", elderId: id("권태수"), text: "권태수 님 워치를 댁에 두고 오셨어요. 따님께 내일 챙겨 달라고 부탁드렸어요.", okBy: [] },
  { id: "h4", by: "최유나", day: "오늘", at: "11:20", text: "오후 2시 노래 교실이 강사님 사정으로 3시로 미뤄졌어요. 송영 시간은 그대로예요.", okBy: ["이서윤", "박지훈", "한도현"] },
  { id: "h3", by: "이서윤", day: "오늘", at: "09:10", text: "다음 주 수요일 김장 나눔 행사 준비물 목록을 사무실 게시판에 붙여 두었어요.", okBy: ["박지훈", "최유나"] },
  { id: "h2", by: "박지훈", day: "어제", at: "17:40", elderId: id("조순자"), text: "조순자 님 틀니 세정제가 다 떨어졌어요. 가족 대표께 문자 드렸어요.", okBy: ["이서윤", "최유나", "한도현"] },
  { id: "h1", by: "한도현", day: "어제", at: "16:05", elderId: id("정막례"), text: "정막례 님 오전에 기운 없어 하셨어요. 내일 아침 송영 때 상태 여쭤봐 주세요.", okBy: ["이서윤", "박지훈", "최유나"], editedAt: "어제 16:20" },
];
