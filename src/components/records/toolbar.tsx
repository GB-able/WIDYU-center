import { ChevronDown, Search } from "lucide-react";
import { elders } from "@/lib/dummy";

const MANAGERS = [...new Set(elders.map((x) => x.manager))];

/** 도구 줄 이름 검색 (상태변화기록 · 월별 기록지) */
export function NameSearch({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex h-10 w-[200px] items-center gap-2 rounded-control bg-surface px-3 -outline-offset-2 focus-within:outline-2 focus-within:outline-ink">
      <Search size={16} className="shrink-0 text-ink-3" />
      <span className="sr-only">어르신 이름 검색</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="어르신 이름"
        className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-ink-3"
      />
    </label>
  );
}

/* ponytail: 담당자 고르기는 센터장 화면에만. 역할 바꾸기가 생기면 담당자에게는 숨긴다(담당자는 맡은 분만 본다). */
export function ManagerSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="relative flex h-10 items-center rounded-control bg-surface text-[14px] text-ink-2 -outline-offset-2 focus-within:outline-2 focus-within:outline-ink">
      <span className="sr-only">담당자</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-full appearance-none bg-transparent pr-8 pl-3 outline-none">
        <option value="">담당자 전체</option>
        {MANAGERS.map((m) => (
          <option key={m}>{m}</option>
        ))}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-3 text-ink-3" />
    </label>
  );
}
