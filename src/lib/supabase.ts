import { createClient } from "@supabase/supabase-js";

/** 배포 구분: demo는 시연용(가짜 로그인 + 더미), live는 Supabase Auth로 진짜 로그인. 값이 없으면 demo */
export const LIVE = process.env.NEXT_PUBLIC_MODE === "live";

// ponytail: 브라우저 클라이언트 하나. 서버에서 세션을 읽을 일(중계 서버 API)이 생기면 Authorization 헤더 토큰으로 확인한다.
export const supabase = LIVE ? createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!) : null;
