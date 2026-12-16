import { ChevronDown, Search } from "lucide-react";

/** 도구 줄 이름 검색 (상태변화기록 · 월별 기록지) */
export function NameSearch({ value, onChange, placeholder = "어르신 이름", label = "어르신 이름 검색" }: { value: string; onChange: (v: string) => void; placeholder?: string; label?: string }) {
  return (
    <label className="flex h-10 w-[200px] items-center gap-2 rounded-control bg-surface px-3 -outline-offset-2 focus-within:outline-2 focus-within:outline-ink">
      <Search size={16} className="shrink-0 text-ink-3" />
      <span className="sr-only">{label}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-ink-3"
      />
    </label>
  );
}

/* ponytail: 담당자 고르기는 센터장 화면에만. 역할 바꾸기가 생기면 담당자에게는 숨긴다(담당자는 맡은 분만 본다). */
/** managers: 화면에 나오는 분들의 담당자 (겹쳐도 된다) */
export function ManagerSelect({ managers: all, value, onChange }: { managers: string[]; value: string; onChange: (v: string) => void }) {
  const managers = [...new Set(all.filter(Boolean))];
  return (
    <label className="relative flex h-10 items-center rounded-control bg-surface text-[14px] text-ink-2 -outline-offset-2 focus-within:outline-2 focus-within:outline-ink">
      <span className="sr-only">담당자</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-full appearance-none bg-transparent pr-8 pl-3 outline-none">
        <option value="">담당자 전체</option>
        {managers.map((m) => (
          <option key={m}>{m}</option>
        ))}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-3 text-ink-3" />
    </label>
  );
}

/** 도구 줄 고르기 상자 (정렬 · 어르신 명단 거르기). label은 화면 읽기용 이름 */
export function SortSelect<K extends string>({ value, onChange, options, label = "정렬" }: { value: K; onChange: (v: K) => void; options: Record<K, string>; label?: string }) {
  return (
    <label className="relative flex h-10 shrink-0 items-center rounded-control bg-surface text-[14px] font-normal text-ink-2 -outline-offset-2 transition-colors hover:bg-sunken focus-within:outline-2 focus-within:outline-ink active:bg-line">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as K)} className="h-full cursor-pointer appearance-none rounded-control bg-transparent pr-8 pl-3 outline-none">
        {(Object.entries(options) as [K, string][]).map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-3 text-ink-3" />
    </label>
  );
}
