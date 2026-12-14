"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { FIELD } from "@/components/ui";
import { phoneFmt } from "@/components/transport/drivers";

export const LABEL = "flex h-10 w-24 shrink-0 items-center text-[14px] font-semibold text-ink-2";
export const BTN = "h-12 rounded-control bg-brand-strong px-8 text-[15px] font-bold text-white transition-colors hover:bg-brand-strong-hover disabled:bg-line disabled:font-medium disabled:text-ink-3";
export const QUIET = "h-10 rounded-control bg-sunken px-3.5 text-[14px] font-semibold text-ink-2 transition-colors hover:bg-line hover:text-ink";
export const LINK = "text-[14px] text-ink-2 underline-offset-4 hover:text-ink hover:underline";
/** 흰 판 위의 입력 칸: 움푹한 회색(흰 칸은 흰 판에서 안 보인다) */
export const BOX = FIELD.replace("bg-surface", "bg-sunken");
/** 흰 판 위의 고르기 칸 */
export const PICK = (on: boolean) => `h-10 rounded-control px-3.5 text-[14px] transition-colors ${on ? "bg-plate font-semibold text-on-plate" : "bg-sunken text-ink-2 hover:text-ink"}`;

/** 로그인 전 흰 판 하나. 그림자 없이 바탕 위에 놓인다 */
export function Panel({ title, sub, width = "w-[420px]", children }: { title: string; sub?: string; width?: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className={`${width} rounded-panel bg-surface px-8 pt-7 pb-8`}>
      <h1 className="text-[20px] font-bold tracking-[-0.02em]">{title}</h1>
      {sub ? <p className="mt-1 text-[14px] text-ink-3">{sub}</p> : null}
      {children}
    </section>
  );
}

/** 「1 내 정보 · 2 센터 정보 …」 단계 줄. 지난 단계는 체크 */
export function Steps({ names, at }: { names: readonly string[]; at: number }) {
  return (
    <ol className="mt-4 flex gap-4 text-[13px] text-ink-3" aria-label="단계">
      {names.map((n, i) => (
        <li key={n} aria-current={i === at ? "step" : undefined} className={`flex items-center gap-1.5 ${i === at ? "font-semibold text-ink" : ""}`}>
          <span className={`grid size-5 place-items-center rounded-full text-[11px] font-semibold tabular-nums ${i < at ? "bg-plate text-on-plate" : i === at ? "bg-brand-tint text-brand-ink" : "bg-sunken"}`}>
            {i < at ? <Check size={12} strokeWidth={3} /> : i + 1}
          </span>
          {n}
        </li>
      ))}
    </ol>
  );
}

/** 이름표 + 칸 한 줄. 안에 버튼이 올 수 있어 label이 아니다(Input이 label) */
export function Row({ k, as: As = "div", children }: { k: string; as?: "div" | "label"; children: React.ReactNode }) {
  return (
    <As className="flex items-center gap-2">
      <span className={LABEL}>{k}</span>
      {children}
    </As>
  );
}

export function Input({ k, type = "text", value, onChange, placeholder, autoComplete }: { k: string; type?: string; value: string; onChange: (v: string) => void; placeholder?: string; autoComplete?: string }) {
  return (
    <Row k={k} as="label">
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete={autoComplete} className={`${BOX} min-w-0 flex-1`} />
    </Row>
  );
}

/** 휴대폰 + 「인증하기」. 시연용이라 누르면 바로 인증된다(인증번호 123456) */
export function PhoneRow({ value, verified, onChange, onVerify }: { value: string; verified: boolean; onChange: (v: string) => void; onVerify: () => void }) {
  const full = value.replace(/\D/g, "").length === 11;
  return (
    <Row k="휴대폰">
      <input type="tel" inputMode="numeric" value={value} onChange={(e) => onChange(phoneFmt(e.target.value))} placeholder="010-0000-0000" autoComplete="tel" aria-label="휴대폰" className={`${BOX} min-w-0 flex-1`} />
      {verified ? (
        <span className="flex h-10 items-center gap-1 px-2 text-[14px] font-semibold text-ink-2">
          <Check size={15} strokeWidth={2.5} /> 인증됨
        </span>
      ) : (
        <button type="button" disabled={!full} onClick={onVerify} className={`${QUIET} whitespace-nowrap disabled:cursor-not-allowed disabled:text-ink-3/60 disabled:hover:bg-sunken`}>
          인증하기
        </button>
      )}
    </Row>
  );
}

export const TERMS = ["서비스 이용약관", "개인정보 수집 · 이용", "위치정보 이용약관"] as const;
const CHECK = "size-4 shrink-0 accent-ink";

/** 필수 약관 3개 + 전체 동의 */
export function Terms({ agreed, onChange }: { agreed: boolean[]; onChange: (v: boolean[]) => void }) {
  const all = agreed.every(Boolean);
  return (
    <fieldset className="rounded-box bg-sunken px-4 py-3">
      <legend className="sr-only">약관 동의</legend>
      <label className="flex h-9 items-center gap-2.5 text-[15px] font-semibold">
        <input type="checkbox" checked={all} onChange={() => onChange(TERMS.map(() => !all))} className={CHECK} />
        모두 동의
      </label>
      <div className="mt-1 flex flex-col border-t border-line pt-1">
        {TERMS.map((t, i) => (
          <label key={t} className="flex h-9 items-center gap-2.5 text-[14px] text-ink-2">
            <input type="checkbox" checked={agreed[i]} onChange={(e) => onChange(agreed.map((a, j) => (j === i ? e.target.checked : a)))} className={CHECK} />
            {t} <span className="text-[12px] text-ink-3">(필수)</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** 단계 맨 아래: 왼쪽 「이전」 · 오른쪽 다음(막혔으면 회색 + 이유) */
export function StepFoot({ bad, next = "다음", onBack, onNext }: { bad: string | null; next?: string; onBack?: () => void; onNext: () => void }) {
  return (
    <footer className="mt-6 flex items-center gap-2">
      {onBack ? (
        <button type="button" onClick={onBack} className="h-12 rounded-control px-4 text-[15px] font-semibold text-ink-2 transition-colors hover:bg-sunken">
          이전
        </button>
      ) : null}
      <button type="button" disabled={!!bad} onClick={onNext} className={`${BTN} ml-auto whitespace-nowrap`}>
        {bad ?? next}
      </button>
    </footer>
  );
}

/** 비밀번호 규칙: 8자 이상, 영문 + 숫자 (structure.md 3절 내 정보 창) */
export const badPassword = (p: string) => (p.length < 8 || !/[a-zA-Z]/.test(p) || !/\d/.test(p) ? "비밀번호는 8자 이상, 영문과 숫자를 섞어 주세요" : null);
export const badEmail = (e: string) => (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? "아이디(이메일)를 끝까지 넣어 주세요" : null);

/** 토스트 상태. 2.5초 뒤 사라진다 */
export function useToast() {
  const [toast, setToast] = useState<string | null>(null);
  const show = (m: string) => {
    setToast(m);
    setTimeout(() => setToast((cur) => (cur === m ? null : cur)), 2500);
  };
  return [toast, show] as const;
}
