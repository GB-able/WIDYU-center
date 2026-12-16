"use client";

import { useEffect, useState } from "react";
import { SidePage } from "@/components/item-history";
import { Foot, LABEL } from "@/components/manage/parts";
import { RemoveButton } from "@/components/transport/routes-board";
import { phoneFmt } from "@/components/transport/drivers";
import { FIELD, TABLE, TD, Toast } from "@/components/ui";
import { eldersOf, type Staff } from "@/lib/staff";
import type { Person } from "@/lib/elders";

type Open = { staff: string } | null;

/** 직원 (structure.md 12-1): 계정 표. 기사 · 차량 탭과 같은 표, 줄을 누르면 오른쪽 페이지 */
export function StaffTab({ staff, onChange, people }: { staff: Staff[]; onChange: (s: Staff[]) => void; people: Person[] }) {
  // ponytail: 담당자 초대는 12/14 일단 뺐다(문자 · 휴대폰 인증에 문자 업체가 필요). 초대 코드 자체는 로그인의 담당자 가입이 쓴다(src/lib/staff.ts seedInvites).
  // ponytail: 계정 명단은 App 상태(로그인 · 가입과 같이 씀). 비활성화하면 맡던 어르신을 미배정으로 돌리는 것은 Supabase 연결 때 같이 한다.
  const [open, setOpen] = useState<Open>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);
  const show = (o: Open) => (setToast(null), setOpen(o));
  const done = (msg: string) => (setToast(msg), setOpen(null));
  const putStaff = (s: Staff) => onChange(staff.map((x) => (x.id === s.id ? s : x)));

  const sel = open?.staff ?? null;
  const curStaff = staff.find((x) => x.id === sel);

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto pr-4 pb-6">
        <div className="mb-3 flex h-10 shrink-0 items-center gap-2">
          <p className="text-[14px] text-ink-2 tabular-nums">활성 {staff.filter((s) => s.active).length}명</p>
        </div>
        <div className="overflow-clip rounded-box bg-surface">
          <table className={TABLE}>
            <colgroup>
              <col className="w-[150px]" />
              <col className="w-[120px]" />
              <col className="w-[160px]" />
              <col className="w-[260px]" />
              <col />
            </colgroup>
            <thead className="text-left text-[13px] text-ink-3 [&_th]:h-10 [&_th]:border-b [&_th]:border-line [&_th]:px-3.5 [&_th]:font-medium">
              <tr>
                <th scope="col">이름</th>
                <th scope="col">맡은 어르신</th>
                <th scope="col">휴대폰</th>
                <th scope="col">아이디</th>
                <th scope="col">상태</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((s) => (
                <tr key={s.id} onClick={() => show({ staff: s.id })} className={`cursor-pointer transition-colors ${sel === s.id ? "bg-sunken" : "hover:bg-sunken/60"} ${s.active ? "" : "text-ink-3"}`}>
                  <td className={TD}>
                    <button type="button" onClick={() => show({ staff: s.id })} className="font-semibold outline-offset-4">
                      {s.name}
                    </button>
                    {s.role === "센터장" ? <span className="ml-1.5 text-[13px] text-ink-3">센터장</span> : null}
                  </td>
                  <td className={TD}>{s.role === "센터장" ? "전체" : s.active ? `${eldersOf(people, s.name)}명` : "–"}</td>
                  <td className={TD}>{s.phone}</td>
                  <td className={`${TD} truncate text-ink-2`}>{s.email}</td>
                  <td className={TD}>{s.active ? "활성" : "비활성"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>

      {curStaff ? (
        <StaffPage
          key={curStaff.id + curStaff.active}
          s={curStaff}
          people={people}
          onClose={() => setOpen(null)}
          onSave={(s) => (putStaff(s), done(`${s.name} 님 정보를 저장했어요`))}
          onActive={(active) => (putStaff({ ...curStaff, active }), done(active ? `${curStaff.name} 님을 다시 활성화했어요` : `${curStaff.name} 님을 비활성화했어요`))}
        />
      ) : null}

      <Toast msg={toast} fixed />
    </>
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

/** 계정 수정: 이름 · 휴대폰만. 역할 · 아이디는 바꿀 수 없다. 담당자만 비활성화 · 다시 활성화 */
function StaffPage({ s, people, onClose, onSave, onActive }: { s: Staff; people: Person[]; onClose: () => void; onSave: (s: Staff) => void; onActive: (on: boolean) => void }) {
  const [f, setF] = useState(s);
  const [asking, setAsking] = useState(false);
  const name = f.name.trim();
  const bad = !name ? "이름을 넣어 주세요" : f.phone.replace(/\D/g, "").length < 10 ? "휴대폰을 끝까지 넣어 주세요" : name === s.name && f.phone === s.phone ? "바꾼 것이 없어요" : null;
  return (
    <SidePage title={s.name} sub={s.active ? s.role : `${s.role} · 비활성`} onClose={onClose} top="top-0">
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
        <label className="flex items-center gap-2">
          <span className={LABEL}>이름</span>
          <input value={f.name} maxLength={20} onChange={(e) => setF({ ...f, name: e.target.value })} className={`${FIELD} min-w-0 flex-1`} />
        </label>
        <label className="flex items-center gap-2">
          <span className={LABEL}>휴대폰</span>
          <input type="tel" inputMode="numeric" value={f.phone} onChange={(e) => setF({ ...f, phone: phoneFmt(e.target.value) })} className={`${FIELD} min-w-0 flex-1`} />
        </label>
        <div className="border-t border-line/70 pt-2">
          <Line k="역할">{s.role}</Line>
          <Line k="아이디">{s.email}</Line>
          <Line k="맡은 어르신">{s.role === "센터장" ? "전체" : `${eldersOf(people, s.name)}명`}</Line>
        </div>
      </div>
      <Foot bad={bad} hideSave={asking} onSave={() => onSave({ ...f, name })}>
        {s.role === "센터장" ? null : s.active ? (
          <RemoveButton label="비활성화" ask="한 번 더 누르면 비활성화돼요" blocked={null} onBlocked={() => {}} onRemove={() => onActive(false)} onAsk={setAsking} />
        ) : (
          <button type="button" onClick={() => onActive(true)} className="h-12 rounded-control bg-surface px-4 text-[15px] font-semibold text-ink-2 transition-colors hover:bg-line hover:text-ink">
            다시 활성화
          </button>
        )}
      </Foot>
    </SidePage>
  );
}
