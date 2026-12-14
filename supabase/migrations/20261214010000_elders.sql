-- 어르신 센터 정보 (기능정의서 3-2 「어르신 센터 정보」). 위듀 어르신과는 widyu_id로만 잇는다(3-2).
-- 이 센터 어르신 = widyu_id를 이어 둔 분 (8절 34, 12/14).

create table public.elders (
  id uuid primary key default gen_random_uuid(),
  center_id uuid not null default public.my_center() references public.centers on delete cascade,
  widyu_id bigint not null,
  manager_id uuid references public.staff on delete set null,
  state text not null default '시작 전' check (state in ('이용 중', '시작 전', '이용 종료')),
  -- 이름 · 성별 · 생년월일 · 등급 · 서비스 · 요일 · 주소 · 가족 대표 · 건강 등 화면의 나머지 칸 (src/lib/live.ts PersonInfo)
  info jsonb not null,
  created_at timestamptz not null default now(),
  unique (center_id, widyu_id)
);
create index on public.elders (center_id);

alter table public.elders enable row level security;

-- 센터 단위 (12/14 결정): 담당자의 맡은 분 거르기는 화면에서. 지우기는 없다(이용 종료로 남긴다)
create policy "어르신 보기" on public.elders for select to authenticated using (center_id = public.my_center());
create policy "어르신 등록" on public.elders for insert to authenticated with check (center_id = public.my_center());
create policy "어르신 고치기" on public.elders for update to authenticated
  using (center_id = public.my_center())
  with check (center_id = public.my_center());
revoke delete on public.elders from authenticated;
