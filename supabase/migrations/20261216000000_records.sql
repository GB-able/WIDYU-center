-- 센터 기록 (structure.md 7절). 상태변화기록: 어르신 한 주에 한 줄(주 = 그 주 월요일).
-- 인수인계: 글 한 줄 + 확인한 사람 줄. 고치면 확인한 사람 줄을 지워 다시 안 읽음이 된다.

create table public.records (
  id uuid primary key default gen_random_uuid(),
  center_id uuid not null default public.my_center() references public.centers on delete cascade,
  elder_id uuid not null references public.elders on delete cascade,
  week_of date not null check (extract(isodow from week_of) = 1),
  written_on date not null,
  by text not null,
  cond text not null,
  meal text not null,
  pain text not null,
  sleep text not null,
  note text not null,
  edited text, -- 「이서윤 · 12/16(수) 14:12」
  unique (elder_id, week_of)
);
create index on public.records (center_id, week_of);

alter table public.records enable row level security;
create policy "상태변화기록 보기" on public.records for select to authenticated using (center_id = public.my_center());
create policy "상태변화기록 쓰기" on public.records for insert to authenticated with check (center_id = public.my_center());
create policy "상태변화기록 고치기" on public.records for update to authenticated
  using (center_id = public.my_center())
  with check (center_id = public.my_center());
revoke delete on public.records from authenticated;

create table public.handovers (
  id uuid primary key default gen_random_uuid(),
  center_id uuid not null default public.my_center() references public.centers on delete cascade,
  by text not null,
  at timestamptz not null default now(),
  elder_id uuid references public.elders on delete set null,
  text text not null,
  edited_at timestamptz
);
create index on public.handovers (center_id, at);

create table public.handover_checks (
  handover_id uuid not null references public.handovers on delete cascade,
  by text not null,
  primary key (handover_id, by)
);

alter table public.handovers enable row level security;
alter table public.handover_checks enable row level security;
create policy "인수인계 보기" on public.handovers for select to authenticated using (center_id = public.my_center());
create policy "인수인계 쓰기" on public.handovers for insert to authenticated with check (center_id = public.my_center());
-- ponytail: 고치기 · 지우기는 화면에서 글쓴이에게만 보인다. 이름으로 쓰니 DB에서는 센터 단위까지만 막는다.
create policy "인수인계 고치기" on public.handovers for update to authenticated
  using (center_id = public.my_center())
  with check (center_id = public.my_center());
create policy "인수인계 지우기" on public.handovers for delete to authenticated using (center_id = public.my_center());

create policy "확인 보기" on public.handover_checks for select to authenticated using (handover_id in (select id from public.handovers));
create policy "확인하기" on public.handover_checks for insert to authenticated with check (handover_id in (select id from public.handovers));
create policy "확인 비우기" on public.handover_checks for delete to authenticated using (handover_id in (select id from public.handovers));
