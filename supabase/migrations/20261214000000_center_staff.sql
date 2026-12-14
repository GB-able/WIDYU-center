-- 센터 · 쉬는 날 · 직원 계정 (기능정의서 3-2 「센터·계정」). RLS는 센터 단위(12/14 결정).

create table public.centers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  service text not null default '주간보호' check (service in ('주간보호', '주간보호 · 주·야간보호')),
  cap int not null default 0 check (cap >= 0),
  addr text not null default '',
  lat double precision not null,
  lng double precision not null,
  phone text not null default '',
  radius int not null default 250 check (radius in (150, 250, 350)),
  -- 요일별 운영 시간 {"월": {"from": "08:00", "to": "21:00"}, "일": null, ...}
  hours jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table public.center_offs (
  id uuid primary key default gen_random_uuid(),
  center_id uuid not null references public.centers on delete cascade,
  from_day date not null,
  to_day date check (to_day >= from_day),
  name text not null
);
create index on public.center_offs (center_id);

-- 직원 계정 = Supabase Auth 사용자 하나
create table public.staff (
  id uuid primary key references auth.users on delete cascade,
  center_id uuid not null references public.centers on delete cascade,
  name text not null,
  role text not null check (role in ('센터장', '담당자')),
  phone text not null default '',
  email text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index on public.staff (center_id);
-- 센터장은 센터마다 한 명 (8절 12)
create unique index staff_one_head on public.staff (center_id) where role = '센터장';

-- 지금 로그인한 활성 직원의 센터 / 센터장인지. RLS 안에서 staff를 다시 읽어도 재귀가 없도록 security definer
create function public.my_center() returns uuid
language sql stable security definer set search_path = '' as $$
  select center_id from public.staff where id = auth.uid() and active
$$;
create function public.is_head() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where id = auth.uid() and active and role = '센터장')
$$;

alter table public.centers enable row level security;
alter table public.center_offs enable row level security;
alter table public.staff enable row level security;

-- 센터: 같은 센터 직원은 보기, 센터장만 고치기
create policy "센터 보기" on public.centers for select to authenticated using (id = public.my_center());
create policy "센터 고치기" on public.centers for update to authenticated using (id = public.my_center() and public.is_head());

-- 쉬는 날: 보기는 같은 센터, 넣기 · 고치기 · 지우기는 센터장
create policy "쉬는 날 보기" on public.center_offs for select to authenticated using (center_id = public.my_center());
create policy "쉬는 날 관리" on public.center_offs for all to authenticated
  using (center_id = public.my_center() and public.is_head())
  with check (center_id = public.my_center() and public.is_head());

-- 직원: 같은 센터는 보기. 이름 · 휴대폰은 본인이나 센터장, 활성 여부는 센터장만(센터장 자신은 못 바꿈)
create policy "직원 보기" on public.staff for select to authenticated using (center_id = public.my_center());
create policy "직원 고치기" on public.staff for update to authenticated
  using (center_id = public.my_center() and (id = auth.uid() or public.is_head()))
  with check (center_id = public.my_center());
-- 역할 · 센터 · 이메일은 화면에서 못 바꾼다(8절 12: 센터장 넘기기는 위듀 문의)
revoke update on public.staff from authenticated;
grant update (name, phone, active) on public.staff to authenticated;

create function public.staff_active_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.active is distinct from old.active and (not public.is_head() or old.role = '센터장') then
    raise exception '활성 여부는 센터장이 담당자에게만 바꿀 수 있어요';
  end if;
  return new;
end $$;
create trigger staff_active_guard before update on public.staff for each row execute function public.staff_active_guard();

-- 넣기 · 지우기는 화면에서 하지 않는다(가입 흐름 · 위듀 문의). 정책이 없으니 RLS가 막는다.
