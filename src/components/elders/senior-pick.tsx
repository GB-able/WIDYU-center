"use client";

import { useEffect, useState } from "react";
import { ChevronRight, Search } from "lucide-react";
import { FIELD } from "@/components/ui";
import { fetchSeniors } from "@/lib/live";
import type { Senior } from "@/lib/widyu";

/**
 * live 어르신 등록 첫 단계: 위듀 어르신 목록에서 한 분을 고른다(12/14 결정, 8절 34).
 * 이미 이 센터에 이어 둔 분은 흐리게 두고 고를 수 없다.
 */
export function SeniorPick({ taken, onPick }: { taken: Set<number>; onPick: (s: Senior) => void }) {
  const [list, setList] = useState<Senior[] | "loading" | "fail">("loading");
  const [q, setQ] = useState("");
  useEffect(() => {
    fetchSeniors().then(setList, () => setList("fail"));
  }, []);
  const shown = typeof list === "string" ? [] : list.filter((s) => s.name.includes(q.trim())).sort((a, b) => Number(taken.has(a.memberId)) - Number(taken.has(b.memberId)) || a.name.localeCompare(b.name, "ko"));
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 px-5 py-4">
      <p className="text-[14px] text-ink-2">위듀 앱을 쓰시는 어르신 중에서 골라 주세요. 위치 · 심박은 고른 분의 위듀 계정에서 와요.</p>
      <label className="relative">
        <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="이름으로 찾기" aria-label="이름으로 찾기" className={`${FIELD} w-full pl-9`} />
      </label>
      {list === "loading" ? (
        <p className="py-10 text-center text-[15px] text-ink-3">위듀 어르신 목록을 불러오는 중이에요</p>
      ) : list === "fail" ? (
        <p className="py-10 text-center text-[15px] text-ink-3">위듀 어르신 목록을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요</p>
      ) : !shown.length ? (
        <p className="py-10 text-center text-[15px] text-ink-3">{q ? `「${q.trim()}」 어르신을 찾지 못했어요` : "위듀에 어르신이 없어요"}</p>
      ) : (
        <ul className="-mx-2 min-h-0 flex-1 overflow-y-auto">
          {shown.map((s) => {
            const done = taken.has(s.memberId);
            return (
              <li key={s.memberId}>
                <button
                  type="button"
                  disabled={done}
                  onClick={() => onPick(s)}
                  className="flex h-12 w-full items-center gap-3 rounded-control px-2 text-left transition-colors hover:bg-sunken disabled:opacity-45 disabled:hover:bg-transparent"
                >
                  <span className="text-[15px] font-semibold">{s.name}</span>
                  <span className="text-[13px] text-ink-3 tabular-nums">위듀 {s.memberId}</span>
                  <span className="ml-auto text-[13px] text-ink-3">{done ? "이미 등록했어요" : <ChevronRight size={16} />}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
