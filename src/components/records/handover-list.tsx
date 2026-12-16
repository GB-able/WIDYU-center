"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Tag } from "@/components/ui";
import type { RecElder } from "@/lib/records";
import { isUnread, type Handover } from "@/lib/handover";
import { scopeOf, type Staff } from "@/lib/staff";

export type HandoverActions = {
  onAdd: (text: string, elderId?: string) => void;
  onCheck: (id: string) => void;
  onEdit: (id: string, text: string) => void;
  onDelete: (id: string) => void;
  onOpenElder: (elderId: string) => void;
};

/**
 * 인수인계 (structure.md 7-2, 12/7 시안 H1): 위에 쓰기, 아래 글(최신이 먼저, 오늘 · 어제로 묶음).
 * 안 읽은 글은 주황 점 「안 읽음」(안내 색. 주의가 아니라 빨강을 쓰지 않는다) + 주황 「확인」. 읽은 글은 「확인함」. 바탕은 모두 흰색(12/7: 주황 바탕이면 주황 어르신 태그가 묻힌다).
 */
export function HandoverList({
  me,
  elders,
  list,
  ...act
}: { me: Staff; elders: RecElder[]; list: Handover[] } & HandoverActions) {
  // 담당자는 맡은 어르신만 태그할 수 있다
  const only = scopeOf(me);
  const taggable = only ? elders.filter((x) => x.manager === only) : elders;
  const days = (["오늘", "어제"] as const)
    .map((d) => ({ d, items: list.filter((h) => h.day === d) }))
    .filter((g) => g.items.length);
  return (
    <div className="min-h-0 flex-1 overflow-y-auto pr-4 pb-6 [scrollbar-gutter:stable]">
      <div className="mx-auto w-full max-w-[860px]">
        <Compose onAdd={act.onAdd} elders={taggable} />
        {days.length ? (
          days.map(({ d, items }) => (
            <section key={d} aria-label={d}>
              <h2 className="mt-4 mb-2 text-[13px] font-semibold text-ink-3">
                {d}
              </h2>
              <ul className="flex flex-col gap-2">
                {items.map((h) => (
                  <Post key={h.id} h={h} me={me} elders={elders} {...act} />
                ))}
              </ul>
            </section>
          ))
        ) : (
          <p className="grid h-40 place-items-center text-[15px] text-ink-3">
            아직 남긴 인수인계가 없어요
          </p>
        )}
      </div>
    </div>
  );
}

const field =
  "rounded-control bg-sunken px-3 text-[14px] placeholder:text-ink-3 focus:bg-surface focus:outline-2 focus:outline-ink";
const primary =
  "h-9 rounded-control bg-brand-strong px-3.5 text-[13px] font-bold text-white transition-colors hover:bg-brand-strong-hover disabled:bg-sunken disabled:font-medium disabled:text-ink-3";

function Compose({ onAdd, elders }: { onAdd: HandoverActions["onAdd"]; elders: RecElder[] }) {
  const [text, setText] = useState("");
  const [elderId, setElderId] = useState("");
  const send = () => {
    if (!text.trim()) return;
    onAdd(text.trim(), elderId || undefined);
    setText("");
    setElderId("");
  };
  return (
    <form
      className="rounded-box bg-surface p-3"
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <label htmlFor="handover-text" className="sr-only">
        인수인계 내용
      </label>
      <textarea
        id="handover-text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={2}
        placeholder="다음 근무자에게 전할 내용을 적어 주세요"
        className={`block min-h-16 w-full resize-none py-2.5 leading-5 field-sizing-content ${field}`}
      />
      <div className="mt-2.5 flex items-center gap-2.5">
        <label className="relative flex items-center">
          <span className="sr-only">어르신 태그</span>
          <select
            value={elderId}
            onChange={(e) => setElderId(e.target.value)}
            className={`h-9 appearance-none pr-8 ${field} ${elderId ? "text-ink" : "text-ink-2"}`}
          >
            <option value="">어르신 태그 없음</option>
            {elders.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name} {x.age}세
              </option>
            ))}
          </select>
          <ChevronDown
            size={14}
            className="pointer-events-none absolute right-3 text-ink-3"
          />
        </label>
        <button
          type="submit"
          disabled={!text.trim()}
          className={`ml-auto ${primary}`}
        >
          남기기
        </button>
      </div>
    </form>
  );
}

function Post({
  h,
  me,
  elders,
  onCheck,
  onEdit,
  onDelete,
  onOpenElder,
}: { h: Handover; me: Staff; elders: RecElder[] } & Omit<HandoverActions, "onAdd">) {
  const [mode, setMode] = useState<"view" | "edit" | "delete">("view");
  const [draft, setDraft] = useState(h.text);
  const unread = isUnread(h, me.name);
  const mine = h.by === me.name;
  const elder = h.elderId ? elders.find((x) => x.id === h.elderId) : undefined;
  const okNames = h.okBy.join(", ");
  return (
    <li
      className={`flex gap-3 rounded-row px-4 py-3.5 transition-colors ${"bg-surface"}`}
    >
      <span
        className="grid size-7 shrink-0 place-items-center rounded-full bg-sunken text-[11px] font-semibold text-ink-2"
        aria-hidden
      >
        {h.by.slice(1)}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex min-h-7 items-center gap-2">
          <b className="text-[15px] font-semibold">{h.by}</b>
          <span className="text-[13px] text-ink-3 tabular-nums">
            {h.day} {h.at}
            {h.editedAt ? ` (${h.editedAt} 수정)` : ""}
          </span>
          {elder ? (
            <button
              type="button"
              onClick={() => onOpenElder(elder.id)}
              title="지도에서 보기"
              className="rounded-full transition-opacity hover:opacity-70"
            >
              <Tag tone="brand">{elder.name}</Tag>
            </button>
          ) : null}
          {unread ? (
            <span className="ml-auto flex items-center gap-1.5 text-[12px] font-bold text-brand-ink">
              <span className="size-[7px] rounded-full bg-brand" aria-hidden />
              안 읽음
            </span>
          ) : null}
        </div>

        {mode === "edit" ? (
          <form
            className="mt-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim()) return;
              onEdit(h.id, draft.trim());
              setMode("view");
            }}
          >
            <label htmlFor={`edit-${h.id}`} className="sr-only">
              고칠 내용
            </label>
            <textarea
              id={`edit-${h.id}`}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={2}
              autoFocus
              className={`block w-full resize-none py-2.5 leading-5 field-sizing-content ${field}`}
            />
            <div className="mt-2 flex items-center justify-end gap-1.5">
              <span className="mr-auto text-[13px] text-ink-3">
                고치면 다른 분들께 다시 「안 읽음」이 돼요
              </span>
              <button
                type="button"
                onClick={() => (setDraft(h.text), setMode("view"))}
                className="h-9 rounded-control px-3 text-[13px] font-medium text-ink-2 hover:bg-sunken"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={!draft.trim()}
                className={primary}
              >
                저장
              </button>
            </div>
          </form>
        ) : (
          <p className="mt-1 text-[15px] leading-relaxed whitespace-pre-line">
            {h.text}
          </p>
        )}

        {mode !== "edit" ? (
          <div className="mt-2 flex min-h-8 items-center gap-2">
            <span
              className="text-[13px] text-ink-3 tabular-nums"
              title={okNames ? `확인: ${okNames}` : undefined}
            >
              확인 {h.okBy.length}명
              {okNames ? <span className="sr-only"> ({okNames})</span> : null}
            </span>
            <span className="ml-auto flex items-center gap-1">
              {mode === "delete" ? (
                <>
                  <span className="mr-1 text-[13px] text-ink-2">
                    이 글을 삭제할까요?
                  </span>
                  <button
                    type="button"
                    onClick={() => setMode("view")}
                    className="h-8 rounded-control px-2.5 text-[13px] font-medium text-ink-2 hover:bg-sunken"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(h.id)}
                    className="h-8 rounded-control bg-plate px-3 text-[13px] font-semibold text-on-plate hover:bg-plate-2"
                  >
                    삭제
                  </button>
                </>
              ) : mine ? (
                <>
                  <button
                    type="button"
                    onClick={() => setMode("edit")}
                    className="h-8 rounded-control bg-line px-3 text-[13px] font-medium text-ink hover:bg-line-strong"
                  >
                    수정
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("delete")}
                    className="h-8 rounded-control bg-line px-3 text-[13px] font-medium text-ink hover:bg-line-strong"
                  >
                    삭제
                  </button>
                </>
              ) : unread ? (
                <button
                  type="button"
                  onClick={() => onCheck(h.id)}
                  className="h-8 rounded-control bg-brand-strong px-3 text-[13px] font-bold text-white transition-colors hover:bg-brand-strong-hover"
                >
                  확인
                </button>
              ) : (
                <span className="text-[13px] text-ink-3">확인함</span>
              )}
            </span>
          </div>
        ) : null}
      </div>
    </li>
  );
}
