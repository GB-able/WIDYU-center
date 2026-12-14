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

/**
 * 센터의 활성 직원이면 그 사람 권한(RLS)으로 읽는 Supabase 클라이언트, 아니면 null.
 * 로그인만 한 사람(직원 줄 없음 · 비활성)은 위듀 데이터를 못 본다.
 */
export async function staffClient(req: Request) {
  const jwt = req.headers.get("authorization")?.replace(/^Bearer /, "");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !jwt) return null;
  const sb = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
    auth: { persistSession: false },
  });
  const { data } = await sb.rpc("my_center");
  return data ? sb : null;
}

export type Senior = { memberId: number; name: string; profileImage: string | null };
export type LiveStatus = {
  memberId: number;
  /** updatedAt은 응답 만든 시각이라 쓰지 않는다. 잰 시각은 measuredAtMs, ageSeconds는 그로부터 지난 초 */
  location: { latitude: number; longitude: number; measuredAtMs: number; ageSeconds: number; locationName: string | null } | null;
  heartRate: { heartRateStatus: "NORMAL" | "CAUTION" | "EMERGENCY" | "ANOMALY" | "UNKNOWN"; heartRate: number | null; measuredAt: string | null } | null;
  isWearing: boolean;
};
