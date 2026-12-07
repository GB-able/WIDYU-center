"use client";

import { useId } from "react";
import { isHit, type Elder } from "@/lib/dummy";

const HEART = "M12 21.2c-.3 0-.6-.1-.8-.3l-7.3-7.1C2.6 12.5 2 11 2 9.3 2 6 4.6 3.5 7.6 3.5c1.8 0 3.3.8 4.4 2.1 1.1-1.3 2.6-2.1 4.4-2.1C19.4 3.5 22 6 22 9.3c0 1.7-.6 3.2-1.9 4.5l-7.3 7.1c-.2.2-.5.3-.8.3Z";
const RED = ["#f09a8c", "#c8301b"];
const PURPLE = ["#c9b0ff", "#6a1fd6"];

/**
 * 심박 아이콘 동그라미(기존 앱 아이콘 세트, 12/7 시안 X2). 정보 창 심박 칸 · 심박 기록 맨 위가 같이 쓴다.
 * - 심박 주의 사건 중: 늘 빨간 동그라미. 지금 심박이 평소 범위를 넘으면 느낌표 + 물결, 아니면 빨간 하트가 박자대로 두근거린다.
 *   (사건이 끝나지 않았는데 보라로 돌아가면 버그처럼 보여서 빨강을 유지한다.)
 * - 정상: 보라 하트가 두근거린다. 보라는 정상 어르신에게만 쓴다.
 * - 워치 벗어 두심(심박이 안 옴): 회색 동그라미에 워치(빗금).
 */
/** still: 물결 · 두근거림 없이(이력 타일처럼 쌓이는 곳). dark: 검은 판(고른 타일) 위. */
export function HeartBadge({ state, bpm, size = 46, still = false, dark = false }: { state: Elder["heart"]; bpm: number | null; size?: number; still?: boolean; dark?: boolean }) {
  const id = useId();
  const icon = Math.round(size * 0.46);
  const look = state === "off" ? "off" : state === "caution" ? (bpm !== null && isHit(bpm) ? "warn" : "red") : "purple";
  const halo = dark ? "halo-dark" : look === "purple" ? "halo-normal" : look === "warn" ? `halo-caution ${still ? "" : "wave-caution"}` : look === "red" ? "halo-caution" : "halo-off";
  const grad = (c: string[]) => (
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={c[0]} />
        <stop offset="1" stopColor={c[1]} />
      </linearGradient>
    </defs>
  );
  return (
    <span className={`grid shrink-0 place-items-center rounded-full ${halo}`} style={{ width: size, height: size }} aria-hidden>
      {look === "purple" || look === "red" ? (
        <svg width={icon} height={icon} viewBox="0 0 24 24" className={still ? "" : "animate-beat"} style={{ "--beat": `${60 / (bpm ?? 60)}s` } as React.CSSProperties}>
          {grad(look === "red" ? RED : PURPLE)}
          <path fill={`url(#${id})`} d={HEART} />
        </svg>
      ) : look === "warn" ? (
        <svg width={icon} height={icon} viewBox="0 0 24 24">
          {grad(RED)}
          <circle cx="12" cy="12" r="11" fill={`url(#${id})`} />
          <rect x="10.8" y="5.6" width="2.4" height="8" rx="1.2" fill="#fff" />
          <circle cx="12" cy="17.4" r="1.4" fill="#fff" />
        </svg>
      ) : (
        <svg width={icon} height={icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="text-ink">
          <circle cx="12" cy="12" r="6" />
          <path d="M16.1 7.7l-.8-4a2 2 0 0 0-2-1.7h-2.6a2 2 0 0 0-2 1.6l-.8 4.1M7.9 16.4l.8 4a2 2 0 0 0 2 1.6h2.7a2 2 0 0 0 2-1.6l.8-4" />
          <path d="M3 3l18 18" stroke="#e2e2e0" strokeWidth="5" />
          <path d="M3 3l18 18" />
        </svg>
      )}
    </span>
  );
}
