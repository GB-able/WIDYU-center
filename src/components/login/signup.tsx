"use client";

import { useState } from "react";
import { Paperclip } from "lucide-react";
import { BOX, Input, PICK, Panel, PhoneRow, QUIET, Row, StepFoot, Steps, Terms, badEmail, badPassword } from "@/components/login/parts";
import { dayLabel } from "@/lib/center";
import { inviteProblem, maskName, maskPhone, type Invite, type Staff } from "@/lib/staff";

const HEAD_STEPS = ["내 정보", "센터 정보", "서류 · 약관", "신청 완료"] as const;
const SERVICES = ["주간보호", "주·야간보호"] as const;
const W = "w-[560px]";
const FORM = "mt-5 flex flex-col gap-3";

type Me = { name: string; phone: string; verified: boolean; email: string; password: string };
const emptyMe = (): Me => ({ name: "", phone: "", verified: false, email: "", password: "" });

/** 내 정보 단계의 막힌 이유. 센터장 · 담당자 가입이 같이 쓴다 */
const badMe = (m: Me, taken: string[]) =>
  !m.name.trim() ? "이름을 넣어 주세요" : !m.verified ? "휴대폰을 인증해 주세요" : badEmail(m.email) ?? (taken.includes(m.email.trim().toLowerCase()) ? "이미 가입한 아이디예요" : badPassword(m.password));

function MeFields({ m, set, onVerify }: { m: Me; set: (p: Partial<Me>) => void; onVerify: () => void }) {
  return (
    <>
      <Input k="이름" value={m.name} onChange={(name) => set({ name })} placeholder="홍길동" autoComplete="name" />
      <PhoneRow value={m.phone} verified={m.verified} onChange={(phone) => set({ phone, verified: false })} onVerify={onVerify} />
      <Input k="아이디" type="email" value={m.email} onChange={(email) => set({ email })} placeholder="이메일" autoComplete="username" />
      <Input k="비밀번호" type="password" value={m.password} onChange={(password) => set({ password })} placeholder="8자 이상, 영문 + 숫자" autoComplete="new-password" />
    </>
  );
}

/** 센터장 가입 4단계 (structure.md 2-3). 신청은 [가짜]로 저장하고 로그인으로 돌아간다 */
export function HeadSignup({ taken, onToast, onBack, onDone }: { taken: string[]; onToast: (m: string) => void; onBack: () => void; onDone: () => void }) {
  const [step, setStep] = useState(0);
  const [me, setMe] = useState(emptyMe);
  const setM = (p: Partial<Me>) => setMe({ ...me, ...p });
  const [c, setC] = useState({ name: "", code: "", addr: "", service: "" as "" | (typeof SERVICES)[number], cap: "", phone: "" });
  const setCc = (p: Partial<typeof c>) => setC({ ...c, ...p });
  const [file, setFile] = useState<string | null>(null);
  const [agreed, setAgreed] = useState([false, false, false]);
  const verify = () => (setM({ verified: true }), onToast("시연용: 인증번호 123456으로 인증됐어요"));

  const badC = !c.name.trim() ? "센터 이름을 넣어 주세요" : !c.code.trim() ? "장기요양기관 기호를 넣어 주세요" : !c.addr.trim() ? "센터 주소를 넣어 주세요" : !c.service ? "제공 서비스를 골라 주세요" : null;
  const badDoc = !file ? "지정서를 첨부해 주세요" : !agreed.every(Boolean) ? "약관에 모두 동의해 주세요" : null;

  return (
    <Panel title="센터장 가입" sub="장기요양기관 지정서가 필요해요" width={W}>
      <Steps names={HEAD_STEPS} at={step} />
      {step === 0 ? (
        <>
          <div className={FORM}>
            <MeFields m={me} set={setM} onVerify={verify} />
          </div>
          <StepFoot bad={badMe(me, taken)} onBack={onBack} onNext={() => setStep(1)} />
        </>
      ) : step === 1 ? (
        <>
          <div className={FORM}>
            <Input k="센터 이름" value={c.name} onChange={(name) => setCc({ name })} placeholder="OO 주·야간보호센터" autoComplete="organization" />
            <Input k="기관 기호" value={c.code} onChange={(code) => setCc({ code: code.replace(/\D/g, "").slice(0, 11) })} placeholder="장기요양기관 기호 11자리" />
            <Input k="센터 주소" value={c.addr} onChange={(addr) => setCc({ addr })} placeholder="도로명 주소" autoComplete="street-address" />
            <Row k="제공 서비스">
              <div role="radiogroup" aria-label="제공 서비스" className="flex gap-1">
                {SERVICES.map((s) => (
                  <button key={s} type="button" role="radio" aria-checked={c.service === s} onClick={() => setCc({ service: s })} className={PICK(c.service === s)}>
                    {s}
                  </button>
                ))}
              </div>
            </Row>
            <Row k="정원">
              <input inputMode="numeric" value={c.cap} onChange={(e) => setCc({ cap: e.target.value.replace(/\D/g, "").slice(0, 3) })} placeholder="30" aria-label="정원" className={`${BOX} w-24`} />
              <span className="text-[14px] text-ink-3">명</span>
            </Row>
            <Input k="대표 전화" type="tel" value={c.phone} onChange={(phone) => setCc({ phone })} placeholder="02-000-0000" autoComplete="tel" />
          </div>
          <StepFoot bad={badC} onBack={() => setStep(0)} onNext={() => setStep(2)} />
        </>
      ) : step === 2 ? (
        <>
          <div className={FORM}>
            <Row k="지정서">
              {file ? (
                <span className="flex h-10 min-w-0 flex-1 items-center gap-1.5 text-[14px]">
                  <Paperclip size={15} className="shrink-0 text-ink-3" />
                  <span className="truncate">{file}</span>
                  <button type="button" onClick={() => setFile(null)} className="ml-1 text-[13px] text-ink-3 hover:text-ink">
                    빼기
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setFile("장기요양기관_지정서.pdf")} className={QUIET}>
                  파일 첨부
                </button>
              )}
            </Row>
            <Terms agreed={agreed} onChange={setAgreed} />
          </div>
          <StepFoot bad={badDoc} next="가입 신청" onBack={() => setStep(1)} onNext={() => (setStep(3), onToast("가입을 신청했어요"))} />
        </>
      ) : (
        <>
          <div className="mt-5 rounded-box bg-sunken px-4 py-3 text-[15px]">
            <p className="font-semibold">{c.name}</p>
            <p className="mt-0.5 text-[14px] text-ink-2">결과는 {me.email}로 알려 드려요</p>
          </div>
          <p className="mt-4 text-[15px] leading-relaxed text-ink-2">위듀가 센터를 확인한 뒤 영업일 1일 안에 이메일로 결과를 알려 드려요.</p>
          <ol className="mt-3 flex flex-col gap-1 text-[14px] text-ink-2">
            <li className="text-[13px] text-ink-3">확인이 끝나면 이 순서로 시작해 주세요</li>
            {["어르신 등록", "담당자 초대", "송영 차량 등록"].map((s, i) => (
              <li key={s} className="flex items-center gap-2">
                <span className="grid size-5 place-items-center rounded-full bg-surface text-[11px] font-semibold tabular-nums">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
          <StepFoot bad={null} next="로그인 화면으로" onNext={onDone} />
        </>
      )}
    </Panel>
  );
}

const STAFF_STEPS = ["초대 코드", "담당자 정보", "가입 완료"] as const;

/** 담당자 가입 3단계 (structure.md 2-4). 초대 링크(#invite-코드)로 오면 2단계부터 */
export function StaffSignup({ invites, taken, fromLink, centerName, onToast, onBack, onDone }: {
  invites: Invite[];
  taken: string[];
  /** 링크로 들어온 코드(2단계부터) */
  fromLink?: string;
  centerName: string;
  onToast: (m: string) => void;
  onBack: () => void;
  onDone: (s: Omit<Staff, "id" | "active">, code: string) => void;
}) {
  const [code, setCode] = useState(fromLink ?? "");
  const [step, setStep] = useState(fromLink ? 1 : 0);
  const [me, setMe] = useState(emptyMe);
  const setM = (p: Partial<Me>) => setMe({ ...me, ...p });
  const [agreed, setAgreed] = useState([false, false, false]);
  const inv = invites.find((i) => i.code === code.trim().toUpperCase());
  const problem = inviteProblem(inv);
  const badCode = !code.trim() ? "초대 코드를 넣어 주세요" : problem;
  const verify = () => (setM({ verified: true }), onToast("시연용: 인증번호 123456으로 인증됐어요"));
  const badInfo = badMe(me, taken) ?? (me.phone !== inv?.phone ? "초대받은 번호와 인증한 번호가 달라요" : !agreed.every(Boolean) ? "약관에 모두 동의해 주세요" : null);

  return (
    <Panel title="담당자 가입" sub={step === 0 ? "센터장이 보낸 초대 코드가 필요해요" : fromLink && step === 1 ? "문자 속 초대 링크로 들어오셨어요" : undefined} width={W}>
      <Steps names={STAFF_STEPS} at={step} />
      {step === 0 ? (
        <>
          <div className={FORM}>
            <Row k="초대 코드">
              <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="HSM-0000" autoCapitalize="characters" aria-label="초대 코드" className={`${BOX} w-48 font-semibold uppercase`} />
            </Row>
          </div>
          <StepFoot bad={badCode} onBack={onBack} onNext={() => setStep(1)} />
        </>
      ) : step === 1 && inv ? (
        <>
          <div className="mt-5 rounded-box bg-sunken px-4 py-3 text-[14px]">
            <p>
              <span className="text-ink-3">초대한 센터</span> <span className="ml-2 font-semibold">{centerName}</span>
            </p>
            <p className="mt-1">
              <span className="text-ink-3">초대받은 분</span>{" "}
              <span className="ml-2 font-semibold">
                {maskName(inv.name)} · {maskPhone(inv.phone)}
              </span>{" "}
              <span className="text-ink-3">· {dayLabel(inv.until)}까지</span>
            </p>
          </div>
          <div className={FORM}>
            <MeFields m={me} set={setM} onVerify={verify} />
            <Terms agreed={agreed} onChange={setAgreed} />
          </div>
          <StepFoot
            bad={badInfo}
            next="가입하기"
            onBack={fromLink ? undefined : () => setStep(0)}
            onNext={() => {
              setStep(2);
              onToast("가입했어요");
            }}
          />
        </>
      ) : (
        <>
          <div className="mt-5 rounded-box bg-sunken px-4 py-3 text-[15px]">
            <p className="font-semibold">{me.name.trim()} 담당자</p>
            <p className="mt-0.5 text-[14px] text-ink-2">{centerName}</p>
          </div>
          <StepFoot bad={null} next="지도로 가기" onNext={() => onDone({ name: me.name.trim(), role: "담당자", phone: me.phone, email: me.email.trim().toLowerCase() }, inv!.code)} />
        </>
      )}
    </Panel>
  );
}
