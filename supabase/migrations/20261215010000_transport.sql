-- 송영 (기능정의서 3-2 「송영」, 4-5). 차량 · 기사님은 센터 줄에(몇 대 · 몇 분뿐이고 센터장만 고친다),
-- 노선은 한 줄에 정류장 순서까지(stops), 승차 · 하차 체크는 그날 출결 줄에 붙인다(센터 하차 = 입실, 센터 승차 = 퇴실).

-- [{"car": 1, "plate": "12가 4471", "model": "스타리아", "seats": 13, "lift": false, "state": "운행 가능"}]
alter table public.centers add column vehicles jsonb not null default '[]';
-- [{"name": "김정호", "phone": "010-...", "license": "1종 대형", "state": "근무", "memo": ""}]
alter table public.centers add column drivers jsonb not null default '[]';

create table public.routes (
  id text primary key, -- 화면에서 만든 id
  center_id uuid not null default public.my_center() references public.centers on delete cascade,
  trip text not null check (trip in ('등원', '귀가')),
  car int not null,
  depart time not null,
  driver text not null, -- 기사님 이름 (centers.drivers)
  seats int not null check (seats > 0),
  -- 정류장 순서 = 배열 순서 [{"elder_id": "...", "place": "집 앞", "addr": "...", "plan": "08:15"}]
  stops jsonb not null default '[]',
  created_at timestamptz not null default now()
);
create index on public.routes (center_id);

alter table public.routes enable row level security;
create policy "노선 보기" on public.routes for select to authenticated using (center_id = public.my_center());
create policy "노선 관리" on public.routes for all to authenticated
  using (center_id = public.my_center() and public.is_head())
  with check (center_id = public.my_center() and public.is_head());

-- 승차 · 하차 체크: 등원 승차(van_up), 귀가 하차(van_down), 등원 정류장에서 안 타심(van_miss)
alter table public.attendance add column van_up time;
alter table public.attendance add column van_down time;
alter table public.attendance add column van_miss boolean not null default false;
