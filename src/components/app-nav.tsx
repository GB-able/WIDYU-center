"use client";

import { Bell, Bus, ClipboardCheck, LogOut, Map, NotebookPen, PanelLeftClose, PanelLeftOpen, Settings, Users } from "lucide-react";
import { useFold } from "@/components/ui";

const items = [
  { label: "지도", icon: Map, href: "#map", attention: true },
  { label: "출결", icon: ClipboardCheck, href: "#attendance" },
  { label: "송영", icon: Bus, href: "#transport" },
  { label: "센터 기록", icon: NotebookPen, href: "#records", unreadCount: true },
  { label: "어르신", icon: Users, href: "#elders" },
  { label: "관리", icon: Settings, href: "#admin" },
];

/** 메뉴. 접으면 아이콘만 남는다(개수는 아이콘 위 작은 숫자로). */
export function AppNav({ current, todo, unread }: { current: string; todo: number; unread: number }) {
  // 좁은 화면에서는 접힌 채로 시작. ponytail: 손으로 바꾼 접힘은 화면 안에서만. 새로 고침해도 남기려면 localStorage에 둔다.
  const [folded, setFolded] = useFold();
  const Toggle = folded ? PanelLeftOpen : PanelLeftClose;
  // 접어도 펼쳐도 배치는 그대로 두고 너비만 바뀐다. 넘치는 글은 잘려 보이지 않는다(줄바꿈·자리 바뀜 없음).
  const fade = `transition-opacity duration-200 ${folded ? "opacity-0" : ""}`;
  const row = "flex h-10 items-center gap-3 rounded-control px-3 text-[14px] text-ink-3 transition-colors hover:bg-surface/50 hover:text-ink";
  return (
    <nav className={`mr-4 flex shrink-0 flex-col overflow-hidden border-r border-ink/10 px-3 pt-5 pb-4 whitespace-nowrap transition-[width] duration-200 ${folded ? "w-[68px]" : "w-[208px]"}`}>
      <div className="mb-7 flex h-10 items-center gap-2.5 px-[6px]" title="위듀 센터">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.svg" alt="" className="size-8 min-w-8 max-w-none shrink-0 rounded-control" />
        <span className={`text-[16px] font-bold tracking-[-0.02em] ${fade}`}>위듀 센터</span>
      </div>

      <ul className="flex flex-col gap-0.5">
        {items.map(({ label, icon: Icon, href, unreadCount, attention }) => {
          const count = attention ? todo : unreadCount ? unread : 0;
          const on = label === current;
          return (
            <li key={label}>
              <a
                href={href}
                aria-current={on ? "page" : undefined}
                aria-label={folded ? (count ? `${label} ${count}` : label) : undefined}
                title={folded ? label : undefined}
                className={`relative flex h-10 items-center gap-3 rounded-control px-3 text-[15px] transition-colors ${
                  on ? "bg-surface font-semibold text-ink" : "text-ink-2 hover:bg-surface/50 hover:text-ink"
                }`}
              >
                <Icon size={18} strokeWidth={on ? 2.2 : 1.8} className={`shrink-0 ${on ? "text-brand" : "text-ink-3"}`} />
                <span className={`flex-1 ${fade}`}>{label}</span>
                {count ? (
                  <span
                    className={`min-w-6 rounded-full px-1.5 text-center text-[13px] leading-6 font-semibold ${fade} ${
                      attention ? "bg-caution-tint text-caution" : "text-ink-3"
                    }`}
                  >
                    {count}
                  </span>
                ) : null}
                {/* 접혔을 때만 아이콘 위 작은 개수 */}
                {count ? (
                  <span
                    className={`absolute top-1 left-[26px] min-w-4 rounded-full px-1 text-center text-[11px] leading-4 font-semibold transition-opacity duration-200 ${
                      folded ? "opacity-100" : "opacity-0"
                    } ${attention ? "bg-caution text-white" : "bg-line-strong text-ink-2"}`}
                    aria-hidden
                  >
                    {count}
                  </span>
                ) : null}
              </a>
            </li>
          );
        })}
      </ul>

      {/* ponytail: 알림 메뉴(브라우저 알림 켜기·예시·최근 3건)는 아직 안 열린다. 공통 틀 만들 때 붙인다. */}
      <button type="button" aria-label="알림" title={folded ? "알림" : undefined} className={`mt-auto ${row}`}>
        <Bell size={18} className="shrink-0" />
        <span className={fade}>알림</span>
      </button>
      <div className="mt-2 flex items-center gap-2 px-2 pb-2 text-[14px] text-ink-2" title={folded ? "이서윤 센터장" : undefined}>
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface text-[12px] font-semibold">서윤</span>
        <span className={fade}>이서윤 센터장</span>
      </div>
      {/* ponytail: 로그인 화면이 아직 없어 누르면 아무 일도 없다. */}
      <button type="button" aria-label="로그아웃" title={folded ? "로그아웃" : undefined} className={row}>
        <LogOut size={18} className="shrink-0" />
        <span className={fade}>로그아웃</span>
      </button>
      <button
        type="button"
        onClick={() => setFolded(!folded)}
        aria-label={folded ? "메뉴 펼치기" : "메뉴 접기"}
        title={folded ? "메뉴 펼치기" : undefined}
        className={row}
      >
        <Toggle size={18} className="shrink-0" />
        <span className={fade}>메뉴 접기</span>
      </button>
    </nav>
  );
}
