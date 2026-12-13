-- 보안 점검용 (읽기만 한다. 아무것도 바꾸지 않으므로 여러 번 실행해도 안전하다)
-- 실행: SQL Editor → + → 붙여 넣기 → Run. 결과 표의 '판정' 칸이 모두 '통과'면 된다.

with t(tbl) as (values ('news'), ('posts'), ('admins'), ('rate_limits'))
select '1. RLS 켜짐: ' || tbl as 항목,
       case when c.relrowsecurity then '통과' else '확인 필요' end as 판정
from t join pg_class c on c.relname = t.tbl
join pg_namespace n on n.oid = c.relnamespace and n.nspname = 'public'

union all
-- 방문자(anon)가 표에 직접 쓰기·고치기·지우기를 할 수 없어야 한다
select '2. 방문자 ' || p.priv || ' 불가: ' || t.tbl,
       case when has_table_privilege('anon', 'public.' || t.tbl, p.priv) then '확인 필요' else '통과' end
from (values ('news'), ('posts'), ('admins'), ('rate_limits')) t(tbl)
cross join (values ('INSERT'), ('UPDATE'), ('DELETE')) p(priv)

union all
-- 방문자는 관리자 명단과 횟수 기록을 읽을 수 없어야 한다
select '3. 방문자 읽기 불가: ' || tbl,
       case when has_table_privilege('anon', 'public.' || tbl, 'SELECT') then '확인 필요' else '통과' end
from (values ('admins'), ('rate_limits')) t(tbl)

union all
-- 사진 창고: 방문자는 올리기·지우기 규칙이 없어야 한다
select '4. 사진 창고 방문자 쓰기 규칙 없음',
       case when exists (
         select 1 from pg_policies
         where schemaname = 'storage' and tablename = 'objects'
           and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
           and ('anon' = any(roles) or 'public' = any(roles))
       ) then '확인 필요' else '통과' end

union all
select '5. 비공개 소식 수(참고)', (select count(*) from public.news where not published)::text;
