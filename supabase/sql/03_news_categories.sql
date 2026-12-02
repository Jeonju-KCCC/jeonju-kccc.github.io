-- 소식 종류를 2가지(캠퍼스·지구)에서 5가지로 늘린다.
--   campus   = 캠퍼스
--   center   = 회관
--   nazareth = 나사렛
--   prayer   = 기도
--   event    = 행사
-- 기존 '지구(district)' 소식은 '행사(event)'로 옮긴다.
--
-- 실행: Supabase 대시보드 → SQL Editor → New query → 전체 붙여 넣기 → Run
-- 여러 번 실행해도 결과는 같다.

begin;

-- 1. 예전 종류 검사 규칙을 찾아서 지운다 (이름이 달라도 찾아낸다)
do $$
declare
  rule_name text;
begin
  for rule_name in
    select conname from pg_constraint
    where conrelid = 'public.news'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%category%'
  loop
    execute format('alter table public.news drop constraint %I', rule_name);
  end loop;
end $$;

-- 2. 지구 소식을 행사로 옮긴다
update public.news set category = 'event' where category = 'district';

-- 3. 새 종류 5가지만 받도록 규칙을 다시 건다
alter table public.news
  add constraint news_category_check
  check (category in ('campus', 'center', 'nazareth', 'prayer', 'event'));

commit;

-- 확인: 종류별 소식 수
select category, count(*) from public.news group by category order by category;
