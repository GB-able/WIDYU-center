-- 확인할 일 · 처리 기록 (기능정의서 4-6, 8절 17 · 20 · 45). 12/14 결정:
-- 화면이 위듀 지금 상태를 읽을 때 중계 서버(/api/widyu/live)가 만든다. live는 24시간 이상 미착용(off) · 위치 확인 안 됨(lost)만.
-- 다시 차시거나 위치가 오면 저절로 종료(무사하심 = 화면 글 「종료」).

-- 위듀는 벗은 시각을 주지 않는다(8절 20). 미착용을 처음 본 때를 적어 두고 24시간을 잰다. 다시 차시면 비운다
alter table public.elders add column off_since timestamptz;

create table public.items (
  id uuid primary key default gen_random_uuid(),
  center_id uuid not null default public.my_center() references public.centers on delete cascade,
  elder_id uuid not null references public.elders on delete cascade,
  kind text not null check (kind in ('heart', 'off', 'lost')),
  status text not null default '확인 필요' check (status in ('확인 필요', '본인에게 연락 중', '가족에게 연락 중', '무사하심')),
  since timestamptz not null, -- 일이 시작된 때: 미착용을 처음 본 때 · 마지막 위치 시각
  changed_at timestamptz,
  changed_by text, -- 바꾼 사람 이름(그때 이름으로 남긴다). 저절로 끝나면 '자동'
  created_at timestamptz not null default now(),
  -- 같은 미착용 · 같은 마지막 위치로는 한 번만 생긴다(직원이 종료한 일이 다음 읽기에 되살아나지 않게)
  unique (elder_id, kind, since)
);
create index on public.items (center_id);

create table public.item_logs (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items on delete cascade,
  at timestamptz not null default now(),
  by text, -- 비면 저절로 남은 기록
  text text not null
);
create index on public.item_logs (item_id);

alter table public.items enable row level security;
alter table public.item_logs enable row level security;

-- 센터 단위. 지우기는 없다(기록으로 남긴다)
create policy "확인할 일 보기" on public.items for select to authenticated using (center_id = public.my_center());
create policy "확인할 일 만들기" on public.items for insert to authenticated with check (center_id = public.my_center());
create policy "확인할 일 고치기" on public.items for update to authenticated
  using (center_id = public.my_center())
  with check (center_id = public.my_center());
revoke delete on public.items from authenticated;

-- 처리 기록은 내 센터 확인할 일에만 (items의 RLS가 안쪽 select에도 걸린다). 고치기 · 지우기 없음
create policy "처리 기록 보기" on public.item_logs for select to authenticated using (item_id in (select id from public.items));
create policy "처리 기록 남기기" on public.item_logs for insert to authenticated with check (item_id in (select id from public.items));
revoke update, delete on public.item_logs from authenticated;
