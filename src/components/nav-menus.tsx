"use client";

import { useEffect, useState } from "react";
import { HeartPulse } from "lucide-react";
import { SidePage } from "@/components/item-history";
import { Foot, LABEL } from "@/components/manage/parts";
import { PhoneRow, badPassword } from "@/components/login/parts";
import { FIELD } from "@/components/ui";
import type { Staff } from "@/lib/staff";

/** 메뉴 옆에 뜨는 작은 창. 버튼 자리를 받아 오른쪽에 놓고, 바깥을 누르면 닫힌다 */
export function Popover({ at, label, onClose, children }: { at: DOMRect; label: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} aria-hidden />
      <section
        aria-label={label}
        style={{ left: at.right + 12, bottom: Math.max(16, innerHeight - at.bottom) }}
        className="fixed z-50 w-[300px] rounded-panel bg-surface p-2 shadow-float transition-opacity duration-150 starting:opacity-0"
      >
        {children}
      </section>
    </>
  );
}

export const ROW = "flex h-10 w-full items-center gap-2 rounded-control px-3 text-left text-[14px] text-ink-2 transition-colors hover:bg-sunken hover:text-ink";

export type Alert = { id: string; name: string; say: string; since: string };

/** 알림 메뉴 (structure.md 3절): 브라우저 알림 켜기/끄기 · 알림 예시 보기 · 확인 필요 최근 3건 */
export function NotifyMenu({ at, alerts, push, onPush, onExample, onPick, onClose }: {
  at: DOMRect;
  alerts: Alert[];
  push: boolean;
  onPush: (on: boolean) => void;
  onExample: () => void;
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <Popover at={at} label="알림" onClose={onClose}>
      <label className={`${ROW} cursor-pointer`}>
        <span className="flex-1">브라우저 알림</span>
        {/* ponytail: 실제 브라우저 권한은 요청하지 않는다(8절 37). 켜고 끄기만 */}
        <input type="checkbox" role="switch" checked={push} onChange={(e) => onPush(e.target.checked)} className="size-4 accent-ink" />
        <span className="w-8 text-right text-[13px] text-ink-3">{push ? "켜짐" : "꺼짐"}</span>
      </label>
      <button type="button" onClick={() => (onExample(), onClose())} className={ROW}>
        알림 예시 보기
      </button>
      <p className="mt-2 px-3 pt-2 pb-1 text-[12px] font-semibold text-ink-3 border-t border-line">확인 필요</p>
      {alerts.length ? (
        alerts.slice(0, 3).map((a) => (
          <button key={a.id} type="button" onClick={() => (onPick(a.id), onClose())} className={`${ROW} h-auto py-2`}>
            <HeartPulse size={16} className="shrink-0 text-caution" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-ink">{a.name}</span>
              <span className="block truncate text-[13px] text-ink-3">{a.say}</span>
            </span>
            <span className="text-[13px] text-ink-3 tabular-nums">{a.since}</span>
          </button>
        ))
      ) : (
        <p className="px-3 py-2 text-[14px] text-ink-3">지금은 없어요</p>
      )}
    </Popover>
  );
}

/** 휴대폰 푸시 예시. 7초 동안 오른쪽 위에 떠 있고(시간은 여는 쪽이 잰다), 누르면 지도에서 그분 */
export function PushExample({ name, say, onPick, onEnd }: { name: string; say: string; onPick: () => void; onEnd: () => void }) {
  return (
    <button
      type="button"
      onClick={() => (onPick(), onEnd())}
      aria-label={`알림 예시: ${name} · ${say} · 주의. 누르면 지도에서 이분을 골라요`}
      className="fixed top-4 right-4 z-50 flex w-[340px] items-start gap-3 rounded-panel bg-surface p-3.5 text-left shadow-float transition-[opacity,transform] duration-300 starting:-translate-y-2 starting:opacity-0"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.svg" alt="" className="mt-0.5 size-8 shrink-0 rounded-control" />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2 text-[12px] text-ink-3">
          위듀 센터 <span>지금</span>
        </span>
        <span className="mt-0.5 block text-[15px] font-semibold">
          {name} · <span className="text-caution">주의</span>
        </span>
        <span className="block text-[14px] text-ink-2">{say}</span>
      </span>
    </button>
  );
}

/** 계정 메뉴: 내 이름 · role · 이메일, 내 정보 · 비밀번호, 다른 계정으로 보기(시연), 로그아웃 */
export function AccountMenu({ at, me, others, centerName, managed, onInfo, onSwitch, onLogout, onClose }: {
  at: DOMRect;
  me: Staff;
  others: Staff[];
  centerName: string;
  /** 담당자가 맡은 어르신 수 */
  managed: number;
  onInfo: () => void;
  onSwitch: (s: Staff) => void;
  onLogout: () => void;
  onClose: () => void;
}) {
  return (
    <Popover at={at} label="계정" onClose={onClose}>
      <div className="px-3 pt-2 pb-3">
        <p className="text-[15px] font-semibold">
          {me.name} <span className="text-[13px] font-normal text-ink-3">{me.role}</span>
        </p>
        <p className="truncate text-[13px] text-ink-3">{me.email}</p>
        <p className="mt-1 text-[13px] text-ink-2">{me.role === "센터장" ? centerName : `보는 범위: 맡은 어르신 ${managed}명`}</p>
      </div>
      <button type="button" onClick={() => (onInfo(), onClose())} className={ROW}>
        내 정보 · 비밀번호
      </button>
      {others.length ? (
        <p className="mt-2 flex items-center gap-1.5 border-t border-line px-3 pt-3 pb-1 text-[12px] font-semibold text-ink-3">
          다른 계정으로 보기 <span className="rounded-full bg-sunken px-1.5 leading-4 font-semibold">시연용</span>
        </p>
      ) : null}
      {others.map((s) => (
        <button key={s.id} type="button" onClick={() => (onSwitch(s), onClose())} className={ROW}>
          {s.name} <span className="text-[13px] text-ink-3">{s.role}</span>
        </button>
      ))}
      <div className="mt-2 border-t border-line pt-1">
        <button type="button" onClick={onLogout} className={ROW}>
          로그아웃
        </button>
      </div>
    </Popover>
  );
}

function Line({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-10 items-center gap-2 text-[15px] tabular-nums">
      <span className={LABEL}>{k}</span>
      {children}
    </div>
  );
}

/** 내 정보 창 (structure.md 3절): 이름 · 휴대폰(번호 바꾸기 → 인증) · 비밀번호 바꾸기 */
export function MyInfoPage({ me, centerName, onClose, onSave, onToast }: { me: Staff; centerName: string; onClose: () => void; onSave: (s: Staff, pw?: { now: string; next: string }) => void | Promise<void>; onToast: (m: string) => void }) {
  const [name, setName] = useState(me.name);
  const [phone, setPhone] = useState<{ v: string; verified: boolean } | null>(null);
  const [pw, setPw] = useState({ now: "", next: "", again: "" });
  const setP = (p: Partial<typeof pw>) => setPw({ ...pw, ...p });
  const changingPw = !!(pw.now || pw.next || pw.again);
  // live 비밀번호 바꾸기는 1~2초 걸린다: 그동안 다시 누르지 못하게 (두 번 눌러 옛 비밀번호로 다시 확인하던 문제)
  const [busy, setBusy] = useState(false);
  const n = name.trim();
  const bad = !n
    ? "이름을 넣어 주세요"
    : phone && !phone.verified
      ? "새 번호를 인증해 주세요"
      : changingPw
        ? !pw.now
          ? "지금 비밀번호를 넣어 주세요"
          : (badPassword(pw.next) ?? (pw.next !== pw.again ? "새 비밀번호가 서로 달라요" : null))
        : n === me.name && !phone
          ? "바꾼 것이 없어요"
          : null;
  return (
    <SidePage title="내 정보" sub={`${me.role} · ${centerName}`} onClose={onClose} top="top-0">
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
        <div>
          <Line k="아이디">{me.email}</Line>
          <Line k="역할">{me.role}</Line>
          <Line k="센터">{centerName}</Line>
        </div>
        <label className="flex items-center gap-2 border-t border-line/70 pt-4">
          <span className={LABEL}>이름</span>
          <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} className={`${FIELD} min-w-0 flex-1`} />
        </label>
        {phone ? (
          <PhoneRow value={phone.v} verified={phone.verified} onChange={(v) => setPhone({ v, verified: false })} onVerify={() => (setPhone({ ...phone, verified: true }), onToast("시연용: 인증번호 123456으로 인증됐어요"))} />
        ) : (
          <Line k="휴대폰">
            <span className="flex-1">{me.phone}</span>
            <button type="button" onClick={() => setPhone({ v: "", verified: false })} className="h-9 rounded-control bg-surface px-3 text-[14px] font-semibold text-ink-2 transition-colors hover:bg-line hover:text-ink">
              번호 바꾸기
            </button>
          </Line>
        )}
        <div className="flex flex-col gap-3 border-t border-line/70 pt-4">
          <p className="text-[14px] font-semibold text-ink-2">비밀번호 바꾸기</p>
          {(
            [
              ["지금 비밀번호", "now", "current-password"],
              ["새 비밀번호", "next", "new-password"],
              ["새 비밀번호 확인", "again", "new-password"],
            ] as const
          ).map(([k, key, ac]) => (
            <label key={key} className="flex items-center gap-2">
              <span className={`${LABEL} w-32`}>{k}</span>
              <input type="password" value={pw[key]} autoComplete={ac} placeholder={key === "next" ? "8자 이상, 영문 + 숫자" : undefined} onChange={(e) => setP({ [key]: e.target.value })} className={`${FIELD} min-w-0 flex-1`} />
            </label>
          ))}
        </div>
      </div>
      <Foot
        bad={busy ? "저장하는 중" : bad}
        onSave={async () => {
          setBusy(true);
          await onSave({ ...me, name: n, phone: phone?.v ?? me.phone }, changingPw ? pw : undefined);
          setBusy(false);
        }}
      />
    </SidePage>
  );
}
