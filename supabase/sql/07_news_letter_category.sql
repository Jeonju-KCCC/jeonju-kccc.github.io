-- 소식 종류에 '편지(letter)'를 더한다. 책임간사가 보내는 편지를 올리는 칸이다.
--   campus · center · nazareth · prayer · event + letter
--
-- 실행: Supabase 대시보드 → SQL Editor → New query → 전체 붙여 넣기 → Run
-- 여러 번 실행해도 결과는 같다. 권한(RLS)은 바꾸지 않는다.

begin;

-- 1. 지금 종류 검사 규칙을 찾아서 지운다 (이름이 달라도 찾아낸다)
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

-- 2. 종류 6가지만 받도록 규칙을 다시 건다
alter table public.news
  add constraint news_category_check
  check (category in ('campus', 'center', 'nazareth', 'prayer', 'event', 'letter'));

commit;

-- 확인: 아래 결과에 'letter' 가 들어 있으면 성공
select pg_get_constraintdef(oid) as rule
from pg_constraint
where conrelid = 'public.news'::regclass and conname = 'news_category_check';
