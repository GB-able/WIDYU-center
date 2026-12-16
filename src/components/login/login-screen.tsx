"use client";

import { useEffect, useState } from "react";
import { Toast } from "@/components/ui";
import { BOX, BTN, Input, LINK, Panel, QUIET, StepFoot, badEmail, useToast } from "@/components/login/parts";
import { HeadSignup, StaffSignup } from "@/components/login/signup";
import { inviteProblem, type Invite, type Staff } from "@/lib/staff";
import { loadMe } from "@/lib/live";
import { LIVE, supabase } from "@/lib/supabase";

type View = "login" | "reset" | "choose" | "head" | "staff" | { link: string };

/**
 * 로그인 전 (structure.md 2절). 메뉴 없이 바탕 가운데 흰 판 하나.
 * 로그인 · 비밀번호 찾기 · 가입 종류 고르기 · 센터장 가입 · 담당자 가입이 모두 이 안의 단계다.
 */
export function LoginScreen({ staff, invites, centerName, inviteCode, onLogin, onSignup }: {
  staff: Staff[];
  invites: Invite[];
  centerName: string;
  /** #invite-<코드>로 들어온 코드 */
  inviteCode?: string;
  onLogin: (s: Staff) => void;
  onSignup: (s: Omit<Staff, "id" | "active">, code: string) => void;
}) {
  const [toast, show] = useToast();
  // 링크로 들어왔는데 코드에 문제가 있으면 로그인 화면 + 이유 (2-4)
  const linkProblem = inviteCode ? inviteProblem(invites.find((i) => i.code === inviteCode)) : null;
  const [view, setView] = useState<View>(inviteCode && !linkProblem ? { link: inviteCode } : "login");
  useEffect(() => {
    if (linkProblem) show(linkProblem);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 처음 열릴 때 한 번
  }, []);

  const taken = staff.map((s) => s.email.toLowerCase());
  const toLogin = () => (setView("login"), (location.hash = "#login"));
  const byName = (name: string) => onLogin(staff.find((s) => s.name === name)!);

  return (
    <main className="relative grid h-full min-h-[720px] min-w-[1280px] place-items-center bg-canvas py-10">
      <div className="flex flex-col items-center gap-5">
        <div className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" className="size-9 rounded-control" />
          <span className="text-[20px] font-bold tracking-[-0.02em]">위듀 센터</span>
        </div>

        {view === "login" ? (
          <LoginForm staff={staff} onLogin={onLogin} onMissing={show} onReset={() => setView("reset")} onSignup={() => setView("choose")} />
        ) : view === "reset" ? (
          <ResetForm onSent={() => (show("재설정 링크를 보냈어요"), setView("login"))} onBack={() => setView("login")} />
        ) : view === "choose" ? (
          <Panel title="회원가입" sub="어떤 분이세요?">
            <div className="mt-5 flex flex-col gap-2">
              <ChoiceButton title="센터장" sub="새 센터 등록 · 장기요양기관 지정서가 필요해요" onClick={() => setView("head")} />
              <ChoiceButton title="담당자" sub="센터장이 보낸 초대 코드가 필요해요" onClick={() => setView("staff")} />
            </div>
            <button type="button" onClick={() => setView("login")} className={`${LINK} mt-5`}>
              로그인으로 돌아가기
            </button>
          </Panel>
        ) : view === "head" ? (
          <HeadSignup taken={taken} onToast={show} onBack={() => setView("choose")} onDone={toLogin} />
        ) : (
          <StaffSignup
            key={typeof view === "object" ? view.link : "staff"}
            invites={invites}
            taken={taken}
            fromLink={typeof view === "object" ? view.link : undefined}
            centerName={centerName}
            onToast={show}
            onBack={() => setView("choose")}
            onDone={onSignup}
          />
        )}

        {view === "login" && !LIVE ? (
          <div className="flex items-center gap-1 text-[13px] text-ink-3">
            <span className="mr-2 rounded-full bg-sunken px-2 leading-5 font-semibold">시연용</span>
            <button type="button" onClick={() => byName("이서윤")} className={LINK}>
              센터장으로 바로 들어가기
            </button>
            <span>·</span>
            <button type="button" onClick={() => byName("박지훈")} className={LINK}>
              담당자로 바로 들어가기
            </button>
            <span>·</span>
            <button type="button" onClick={() => (location.hash = "#invite-HSM-7Q2K")} className={LINK}>
              문자 속 초대 링크 열어 보기
            </button>
          </div>
        ) : null}
      </div>
      <Toast msg={toast} fixed />
    </main>
  );
}

/** 아이디 · 비밀번호. demo는 활성 계정의 이메일만 본다(비밀번호는 확인하지 않음), live는 Supabase Auth */
function LoginForm({ staff, onLogin, onMissing, onReset, onSignup }: { staff: Staff[]; onLogin: (s: Staff) => void; onMissing: (m: string) => void; onReset: () => void; onSignup: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (supabase) {
      setBusy(true);
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        setBusy(false);
        return onMissing(error.code === "invalid_credentials" ? "아이디 또는 비밀번호가 맞지 않아요" : "로그인하지 못했어요. 잠시 뒤 다시 해 주세요");
      }
      const s = await loadMe(data.user.id);
      setBusy(false);
      // 센터에 이어지지 않았거나 비활성이면 Auth 로그인도 되돌린다
      if (!s || !s.active) {
        await supabase.auth.signOut();
        return onMissing(s ? "비활성화된 계정이에요" : "센터에 이어진 계정이 아니에요. 센터장에게 문의해 주세요");
      }
      return onLogin(s);
    }
    const s = staff.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!s) return onMissing("아이디를 찾을 수 없어요");
    if (!s.active) return onMissing("비활성화된 계정이에요");
    onLogin(s);
  };
  return (
    <Panel title="로그인">
      <form onSubmit={submit} className="mt-5 flex flex-col gap-3">
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="아이디 (이메일)" autoComplete="username" aria-label="아이디" className={`${BOX} h-12`} />
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="비밀번호" autoComplete="current-password" aria-label="비밀번호" className={`${BOX} h-12`} />
        <button type="submit" disabled={!email || !password || busy} className={`${BTN} mt-2 w-full`}>
          로그인
        </button>
      </form>
      {/* ponytail: live는 비밀번호 찾기(재설정 페이지) · 회원가입(직원 테이블)이 아직 없어 숨긴다 */}
      <div className={`mt-5 flex justify-center gap-3 text-[14px] ${LIVE ? "hidden" : ""}`}>
        <button type="button" onClick={onReset} className={LINK}>
          비밀번호 찾기
        </button>
        <span className="text-ink-3">·</span>
        <button type="button" onClick={onSignup} className={LINK}>
          회원가입
        </button>
      </div>
    </Panel>
  );
}

/** 비밀번호 찾기: 실제로 보내지 않는다 */
function ResetForm({ onSent, onBack }: { onSent: () => void; onBack: () => void }) {
  const [email, setEmail] = useState("");
  return (
    <Panel title="비밀번호 찾기" sub="아이디(이메일)로 재설정 링크를 보내 드려요">
      <div className="mt-5">
        <Input k="아이디" type="email" value={email} onChange={setEmail} placeholder="이메일" autoComplete="username" />
      </div>
      <StepFoot bad={badEmail(email)} next="링크 보내기" onBack={onBack} onNext={onSent} />
    </Panel>
  );
}

function ChoiceButton({ title, sub, onClick }: { title: string; sub: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`${QUIET} flex h-auto flex-col items-start gap-0.5 px-4 py-3 text-left`}>
      <span className="text-[15px] font-bold text-ink">{title}</span>
      <span className="text-[13px] font-normal text-ink-3">{sub}</span>
    </button>
  );
}
