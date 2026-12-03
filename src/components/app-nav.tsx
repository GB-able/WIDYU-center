import { Bus, ClipboardCheck, ListChecks, Map, NotebookPen, Phone, Settings, Users } from "lucide-react";

const items = [
  { label: "지도", icon: Map, href: "#map" },
  { label: "출결", icon: ClipboardCheck, href: "#attendance" },
  { label: "송영", icon: Bus, href: "#transport" },
  { label: "센터 기록", icon: NotebookPen, href: "#records", count: 2 },
  { label: "확인할 일", icon: ListChecks, href: "#todo", count: 3, attention: true },
  { label: "어르신", icon: Users, href: "#elders" },
  { label: "관리", icon: Settings, href: "#admin" },
];

export function AppNav({ current }: { current: string }) {
  return (
    <nav className="mr-4 flex w-[208px] shrink-0 flex-col border-r border-ink/10 px-3 pt-5 pb-4">
      <div className="flex items-center gap-2 px-3 pb-7">
        <span className="size-2.5 rounded-full bg-brand" aria-hidden />
        <span className="text-[17px] font-bold tracking-[-0.02em]">위듀 센터</span>
      </div>

      <ul className="flex flex-col gap-0.5">
        {items.map(({ label, icon: Icon, href, count, attention }) => {
          const on = label === current;
          return (
            <li key={label}>
              <a
                href={href}
                aria-current={on ? "page" : undefined}
                className={`flex h-10 items-center gap-3 rounded-control px-3 text-[15px] transition-colors ${
                  on ? "bg-surface font-semibold text-ink" : "text-ink-2 hover:bg-surface/50 hover:text-ink"
                }`}
              >
                <Icon size={18} strokeWidth={on ? 2.2 : 1.8} className={on ? "text-brand" : "text-ink-3"} />
                <span className="flex-1">{label}</span>
                {count ? (
                  <span
                    className={`min-w-6 rounded-full px-1.5 text-center text-[13px] font-semibold leading-6 ${
                      attention ? "bg-caution-tint text-caution" : "text-ink-3"
                    }`}
                  >
                    {count}
                  </span>
                ) : null}
              </a>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto flex items-center gap-2 px-3 pb-4 text-[14px] text-ink-2">
        <span className="grid size-7 place-items-center rounded-full bg-surface text-[12px] font-semibold">서윤</span>
        이서윤 센터장
      </div>
      <div className="flex gap-2 rounded-control px-3 text-[13px] leading-[1.5] text-ink-3">
        <Phone size={15} className="mt-0.5 shrink-0" />
        <p>아프시거나 넘어지셨다면 기관 비상 절차와 119가 먼저예요.</p>
      </div>
    </nav>
  );
}
