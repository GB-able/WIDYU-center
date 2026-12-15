// 센터 안심구역 자동 입실 · 퇴실 (기능정의서 4-4, 12/7). 중계 서버가 위치를 읽을 때 쓴다.

export const AUTO_IN = "센터 안심구역에 들어오셔서 자동 입실했어요";
export const AUTO_OUT = "센터 안심구역을 벗어나셔서 자동 퇴실했어요";

/** 오늘 출결 줄에서 판단에 필요한 칸 (없으면 오늘 기록 없음) */
export type AttRow = { in_at: string | null; out_at: string | null; absent: string | null; no_auto_out: boolean };

/**
 * inside: 15분 안에 잰 위치가 센터 안심구역 안인지 (위치가 없거나 오래됐으면 null → 아무것도 안 함).
 * visit: 오늘이 이용 요일이고 이용 중인지. 결석이면 들어오셔도 입실로 잡지 않는다.
 */
export function autoAtt(row: AttRow | undefined, inside: boolean | null, visit: boolean): "in" | "out" | null {
  if (inside === null) return null;
  if (inside) return visit && !row?.in_at && !row?.absent ? "in" : null;
  return row?.in_at && !row.out_at && !row.no_auto_out ? "out" : null;
}

/** 서울 날짜 · 시각 · 요일 (서버는 UTC로 돈다). 「2026-12-15」 · 「09:30」 · 「화」 */
export function seoul(ms: number) {
  const s = new Date(ms).toLocaleString("sv-SE", { timeZone: "Asia/Seoul" }); // 2026-12-15 09:30:12
  return { day: s.slice(0, 10), hm: s.slice(11, 16), dow: "일월화수목금토"[new Date(`${s.slice(0, 10)}T00:00:00Z`).getUTCDay()] };
}
