-- 전주교대 11월 소식을 '나사렛 순장 소식'에서 '캠퍼스 소식'으로 옮긴다.
-- (04 파일에서 강사가 나사렛 순장님들이라 nazareth 로 넣었는데, 실제로는 전주교대 캠퍼스 모임 소식이다)
-- 제목 앞에 '전주교대'를 붙여 다른 캠퍼스 소식과 맞춘다.
--
-- 실행: Supabase 대시보드 → SQL Editor → New query → 전체 붙여 넣기 → Run
-- 두 번 실행해도 결과는 같다.

update public.news
set category = 'campus',
    title = '전주교대, 교사가 된 선배 순장들이 후배들 앞에 서다'
where title in ('교사가 된 순장들, 후배들 앞에 서다', '전주교대, 교사가 된 선배 순장들이 후배들 앞에 서다');

select id, category, title from public.news where title like '%교사가 된%';
