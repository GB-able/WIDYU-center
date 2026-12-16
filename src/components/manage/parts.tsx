import { SAVE } from "@/components/ui";

/** 흰 판 하나: 제목 + 오른쪽 「수정」(또는 고칠 수 없는 까닭) */
export function Section({ title, action = "수정", note, onEdit, children }: { title: string; action?: string; note?: string; onEdit?: () => void; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="rounded-box bg-surface px-5.5 pt-4 pb-5">
      <header className="flex min-h-9 items-center justify-between gap-3">
        <h2 className="text-[16px] font-bold tracking-[-0.02em]">{title}</h2>
        {onEdit ? (
          <button type="button" onClick={onEdit} className="h-9 rounded-control bg-sunken px-3.5 text-[14px] font-semibold text-ink-2 transition-colors hover:bg-line hover:text-ink">
            {action}
          </button>
        ) : (
          <span className="text-[13px] text-ink-3">{note}</span>
        )}
      </header>
      {children}
    </section>
  );
}

export function KV({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="mt-3 grid grid-cols-[136px_1fr] gap-y-3 text-[15px] tabular-nums">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="pt-px text-[14px] text-ink-3">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export const LABEL = "flex h-10 w-24 shrink-0 items-center text-[14px] font-semibold text-ink-2";

/** hideSave: 왼쪽 버튼이 「한 번 더」를 묻는 동안 저장을 숨긴다(두 줄로 접히지 않게) */
export function Foot({ bad, onSave, hideSave, children }: { bad: string | null; onSave: () => void; hideSave?: boolean; children?: React.ReactNode }) {
  return (
    <footer className="flex items-center gap-2 px-5 py-4">
      {children}
      {hideSave ? null : (
        <button type="button" disabled={!!bad} onClick={onSave} className={`${SAVE} ml-auto whitespace-nowrap`}>
          {bad ?? "저장"}
        </button>
      )}
    </footer>
  );
}

