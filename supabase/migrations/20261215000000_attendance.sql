-- 출결 (기능정의서 3-2 「출결」, 4-4). 어르신 하루에 한 줄. 줄이 없으면 그날 기록 없음(이용 요일이면 오늘은 「예정」).
-- 입실 · 퇴실 = in_at · out_at, 결석 = absent(사유). 앞날 결석 예정은 planned_by(넣은 사람)가 있다.
-- 센터 안심구역 자동 입실 · 퇴실은 중계 서버(/api/widyu/live)가 위치를 읽을 때 적는다(auto_in · auto_out).

create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  center_id uuid not null default public.my_center() references public.centers on delete cascade,
  elder_id uuid not null references public.elders on delete cascade,
  day date not null,
  in_at time,
  out_at time check (out_at is null or (in_at is not null and out_at > in_at)),
  auto_in boolean not null default false,
  auto_out boolean not null default false,
  -- 직원이 「퇴실 취소」를 했으면 그날은 자동 퇴실을 다시 하지 않는다(낮 외출)
  no_auto_out boolean not null default false,
  absent text check (absent is null or in_at is null),
  memo text,
  planned_by text,
  unique (elder_id, day)
);
create index on public.attendance (center_id, day);

create table public.attendance_logs (
  id uuid primary key default gen_random_uuid(),
  attendance_id uuid not null references public.attendance on delete cascade,
  at timestamptz not null default now(),
  by text, -- 비면 자동 입실 · 퇴실
  text text not null
);
create index on public.attendance_logs (attendance_id);

alter table public.attendance enable row level security;
alter table public.attendance_logs enable row level security;

-- 센터 단위. 지우기는 없다(「기록 없음」은 칸을 비운 줄로 남긴다)
create policy "출결 보기" on public.attendance for select to authenticated using (center_id = public.my_center());
create policy "출결 넣기" on public.attendance for insert to authenticated with check (center_id = public.my_center());
create policy "출결 고치기" on public.attendance for update to authenticated
  using (center_id = public.my_center())
  with check (center_id = public.my_center());
revoke delete on public.attendance from authenticated;

create policy "출결 기록 보기" on public.attendance_logs for select to authenticated using (attendance_id in (select id from public.attendance));
create policy "출결 기록 남기기" on public.attendance_logs for insert to authenticated with check (attendance_id in (select id from public.attendance));
revoke update, delete on public.attendance_logs from authenticated;
