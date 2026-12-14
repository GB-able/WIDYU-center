-- live 시작용: 센터 하나를 만들고 테스트 계정을 그 센터장으로 잇는다.
-- Supabase SQL Editor에서 migrations 다음에 한 번 실행. 이메일은 Authentication > Users에 만든 계정으로 바꾼다.
with c as (
  insert into public.centers (name, service, cap, addr, lat, lng, phone, radius, hours)
  values (
    '햇살마루 주·야간보호센터', '주간보호 · 주·야간보호', 30, '가람시 햇살구 햇살로 112',
    37.6543, 127.0565, '02-000-1234', 250,
    '{"월":{"from":"08:00","to":"21:00"},"화":{"from":"08:00","to":"21:00"},"수":{"from":"08:00","to":"21:00"},"목":{"from":"08:00","to":"21:00"},"금":{"from":"08:00","to":"21:00"},"토":{"from":"08:00","to":"17:00"},"일":null}'
  )
  returning id
)
insert into public.staff (id, center_id, name, role, phone, email)
select u.id, c.id, '이서윤', '센터장', '010-0000-1001', u.email
from auth.users u, c
where u.email = 'seoyun@example.com';
