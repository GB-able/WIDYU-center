// live 확인할 일이 생기고 끝나는 규칙 (기능정의서 4-6, 12/14). 서버(중계) · 확인 스크립트가 같이 쓴다.
import type { LiveStatus } from "./widyu";

export const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * 위듀 지금 상태 → 종류별로 「일이 시작된 때」(24시간이 넘었으면, ISO) 와 「끝낼 때인지」.
 * - off: 미착용을 처음 본 때(offSince)부터 24시간. 다시 차시면 끝.
 * - lost: 마지막 위치 시각부터 24시간. 그 뒤 위치가 오면 끝. 위치를 한 번도 못 받은 분은 잴 수 없어 만들지 않는다.
 * 심박 주의는 live에서 만들지 않는다(12/14 사용자 결정).
 */
export function judge(s: LiveStatus, offSince: string | null, now: number) {
  const locMs = typeof s.location?.measuredAtMs === "number" ? s.location.measuredAtMs : null;
  return {
    off: { since: !s.isWearing && offSince && now - Date.parse(offSince) >= DAY_MS ? offSince : null, over: s.isWearing },
    lost: { since: locMs !== null && now - locMs >= DAY_MS ? new Date(locMs).toISOString() : null, over: locMs !== null && now - locMs < DAY_MS },
  };
}
