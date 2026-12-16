"use client";

import { Bell, Bus, ClipboardCheck, LogOut, Map, NotebookPen, PanelLeftClose, PanelLeftOpen, Settings, Users } from "lucide-react";
import { useState } from "react";
import { useFold } from "@/components/ui";
import { AccountMenu, NotifyMenu, type Alert } from "@/components/nav-menus";
import type { Staff } from "@/lib/staff";
import { LIVE, LIVE_HIDDEN } from "@/lib/supabase";

const items = [
  { label: "지도", icon: Map, href: "#map" },
  { label: "출결", icon: ClipboardCheck, href: "#attendance" },
  { label: "송영", icon: Bus, href: "#transport" },
  { label: "센터 기록", icon: NotebookPen, href: "#records" },
  { label: "어르신", icon: Users, href: "#elders" },
  { label: "관리", icon: Settings, href: "#manage" },
];

/**
 * 메뉴. 접으면 아이콘만 남는다.
 * 메뉴 점은 한 가지 뜻: 그 화면에 내가 처리할 일이 있다(예: 센터 기록 = 미작성 · 안 읽음). 주황 점 하나로만 보인다(빨강은 주의 상태에만).
 * 내역은 마우스를 올리면 「센터 기록 · 미작성 3 · 안 읽음 2」.
 */
export function AppNav({ current, todo, me, others, centerName, managed, alerts, push, onPush, onExample, onPick, onInfo, onSwitch, onLogout }: {
  current: string;
  todo: Partial<Record<string, [string, number][]>>;
  me: Staff;
  /** 다른 계정으로 보기(시연용)에 보이는 활성 계정 */
  others: Staff[];
  centerName: string;
  managed: number;
  alerts: Alert[];
  push: boolean;
  onPush: (on: boolean) => void;
  onExample: () => void;
  onPick: (id: string) => void;
  onInfo: () => void;
  onSwitch: (s: Staff) => void;
  onLogout: () => void;
}) {
  // 열린 작은 창(알림 · 계정)과 그 버튼 자리
  const [menu, setMenu] = useState<{ kind: "bell" | "me"; at: DOMRect } | null>(null);
  const openMenu = (kind: "bell" | "me") => (e: React.MouseEvent<HTMLButtonElement>) => setMenu(menu?.kind === kind ? null : { kind, at: e.currentTarget.getBoundingClientRect() });
  const closeMenu = () => setMenu(null);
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
        {items.filter((it) => (it.label !== "관리" || me.role === "센터장") && !(LIVE && LIVE_HIDDEN.has(it.label))).map(({ label, icon: Icon, href }) => {
          const parts = (todo[label] ?? []).filter(([, n]) => n);
          const count = parts.reduce((sum, [, n]) => sum + n, 0);
          const what = parts.map(([k, n]) => `${k} ${n}`).join(" · ");
          const on = label === current;
          return (
            <li key={label}>
              <a
                href={href}
                aria-current={on ? "page" : undefined}
                aria-label={count ? `${label}, ${what}` : folded ? label : undefined}
                title={count ? `${label} · ${what}` : folded ? label : undefined}
                className={`relative flex h-10 items-center gap-3 rounded-control px-3 text-[15px] transition-colors ${
                  on ? "bg-surface font-semibold text-ink" : "text-ink-2 hover:bg-surface/50 hover:text-ink"
                }`}
              >
                <Icon size={18} strokeWidth={on ? 2.2 : 1.8} className={`shrink-0 ${on ? "text-brand" : "text-ink-3"}`} />
                <span className={`flex-1 ${fade}`}>{label}</span>
                {/* 처리할 일이 있으면 아이콘 위 주황 점. 펼쳐도 접어도 같은 자리 */}
                {count ? (
                  <span className={`absolute top-[9px] left-[27px] size-2 rounded-full bg-brand ring-2 ${on ? "ring-surface" : "ring-canvas"}`} aria-hidden />
                ) : null}
              </a>
            </li>
          );
        })}
      </ul>

      <button type="button" onClick={openMenu("bell")} aria-expanded={menu?.kind === "bell"} aria-label="알림" title={folded ? "알림" : undefined} className={`mt-auto ${row}`}>
        <Bell size={18} className="shrink-0" />
        <span className={fade}>알림</span>
      </button>
      <button
        type="button"
        onClick={openMenu("me")}
        aria-expanded={menu?.kind === "me"}
        aria-label={`계정: ${me.name} ${me.role}`}
        title={folded ? `${me.name} ${me.role}` : undefined}
        className="mt-2 flex h-11 items-center gap-2 rounded-control px-2 text-left text-[14px] text-ink-2 transition-colors hover:bg-surface/50 hover:text-ink"
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface text-[12px] font-semibold">{me.name.slice(1)}</span>
        <span className={fade}>
          {me.name} {me.role}
        </span>
      </button>
      <button type="button" onClick={onLogout} aria-label="로그아웃" title={folded ? "로그아웃" : undefined} className={row}>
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

      {menu?.kind === "bell" ? (
        <NotifyMenu at={menu.at} alerts={alerts} push={push} onPush={onPush} onExample={onExample} onPick={onPick} onClose={closeMenu} />
      ) : menu?.kind === "me" ? (
        <AccountMenu at={menu.at} me={me} others={others} centerName={centerName} managed={managed} onInfo={onInfo} onSwitch={onSwitch} onLogout={onLogout} onClose={closeMenu} />
      ) : null}
    </nav>
  );
}
