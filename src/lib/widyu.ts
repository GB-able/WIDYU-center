import "server-only";
import { createClient } from "@supabase/supabase-js";

// 중계 서버 (기능정의서 3-1). 위듀 관리자 계정 하나로 위듀 개발 서버를 읽는다. 계정 · 토큰은 서버에만.
const BASE = process.env.WIDYU_API_URL ?? "https://dev.widyu.store";

// ponytail: 토큰은 서버 메모리에만. 서버리스 인스턴스마다 한 번씩 로그인한다. 로그인이 잦아 문제 되면 refresh 쿠키로.
let token: string | null = null;
let pending: Promise<void> | null = null; // 여러 요청이 한꺼번에 와도 로그인은 한 번

async function login() {
  const res = await fetch(`${BASE}/api/v1/auth/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: process.env.WIDYU_ADMIN_EMAIL, password: process.env.WIDYU_ADMIN_PASSWORD }),
  });
  const j = await res.json().catch(() => ({}));
  const t = j.data?.accessToken ?? j.accessToken;
  if (!res.ok || !t) throw new Error(`위듀 관리자 로그인 실패 (${res.status} ${j.code ?? ""})`);
  token = t as string;
}

/** 위듀 API GET. 토큰이 없거나 만료되면 한 번 다시 로그인한다. 응답의 data를 돌려준다 */
export async function widyu<T>(path: string): Promise<T> {
  for (let tries = 0; tries < 2; tries++) {
    if (!token) await (pending ??= login().finally(() => (pending = null)));
    const res = await fetch(`${BASE}${path}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (res.status === 401 || res.status === 403) {
      token = null;
      continue;
    }
    const j = await res.json();
    if (!res.ok) throw new Error(`위듀 ${path} ${res.status} ${j.code ?? ""}`);
    return j.data as T;
  }
  throw new Error(`위듀 ${path} 권한 없음`);
}

/** 로그인한 센터 직원(Supabase 토큰)인지. 아니면 null */
const sb = process.env.NEXT_PUBLIC_SUPABASE_URL ? createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!) : null;
export async function staffUser(req: Request) {
  const jwt = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!sb || !jwt) return null;
  const { data } = await sb.auth.getUser(jwt);
  return data.user;
}

export type Senior = { memberId: number; name: string; profileImage: string | null };
export type LiveStatus = {
  memberId: number;
  location: { latitude: number; longitude: number; updatedAt: string; ageSeconds: number; locationName: string | null } | null;
  heartRate: { heartRateStatus: "NORMAL" | "CAUTION" | "EMERGENCY" | "ANOMALY" | "UNKNOWN"; heartRate: number | null; measuredAt: string | null } | null;
  isWearing: boolean;
};
