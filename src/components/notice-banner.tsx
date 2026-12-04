"use client";

import { useEffect, useState } from "react";
import { Info } from "lucide-react";

// ponytail: 문구는 고정. 관리에서 센터 공지를 쓰게 되면 그 데이터로 바꾼다.
const NOTICES = [
  "연락이 필요한 어르신이 생기면 기관 비상 절차에 따라 대처해 주세요.",
  "심박 주의는 진단이 아니에요. 평소와 다른 흐름을 알려 드려요.",
];

/** 본 화면 위 한 줄 안내. 몇 초마다 다음 문구로 넘어간다. */
export function NoticeBanner() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % NOTICES.length), 6000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="relative h-10 shrink-0 overflow-hidden bg-brand-tint text-[13px] font-medium text-brand-ink" role="status" aria-live="polite">
      {/* 아이콘과 글이 한 줄로 같이 넘어간다 */}
      {NOTICES.map((text, n) => (
        <p
          key={text}
          className="absolute inset-0 flex items-center gap-2 px-4 transition-[transform,opacity] duration-500 ease-out motion-reduce:transition-none"
          style={{ transform: `translateY(${(n - i) * 100}%)`, opacity: n === i ? 1 : 0 }}
          aria-hidden={n !== i}
        >
          <Info size={15} className="shrink-0 text-brand" />
          <span className="truncate">{text}</span>
        </p>
      ))}
    </div>
  );
}
