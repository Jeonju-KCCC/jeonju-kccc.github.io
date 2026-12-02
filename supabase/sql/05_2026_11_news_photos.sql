-- 2026년 11월 소식에 사진을 연결한다.
-- 먼저 Storage → news-photos 안에 2026-11 폴더를 만들고 사진 19장을 올린 뒤 실행한다.
-- 사진은 휴대폰용으로 줄이고 위치정보(EXIF)를 지운 것이다. 실명이 적힌 현수막 사진과 훈련생 간사 사진은 뺐다.
-- 여러 번 실행해도 같은 결과가 된다.

-- 0. 04 파일을 두 번 실행해서 생긴 중복 소식 지우기
--    제목이 같은 소식이 여럿이면 가장 먼저 들어간 것(id 가 가장 작은 것)만 남긴다.
delete from public.news a
using public.news b
where a.title = b.title and a.id > b.id;

update public.news set photos = array['2026-11/trip-1.jpg','2026-11/trip-2.jpg','2026-11/trip-3.jpg','2026-11/trip-4.jpg']
where title = '순여행으로 다음 순장을 세웁니다';

update public.news set photos = array['2026-11/jbnu-1.jpg','2026-11/jbnu-2.jpg','2026-11/jbnu-3.jpg']
where title = '전북대 성령폭발주간, 처음으로 붕어빵 전도에 나섭니다';

update public.news set photos = array['2026-11/woosuk-1.jpg']
where title = '우석대, 매주 수요일 아침 캠퍼스 전도';

update public.news set photos = array['2026-11/cupbap-1.jpg','2026-11/cupbap-2.jpg','2026-11/cupbap-3.jpg','2026-11/cupbap-4.jpg']
where title = '점심 한 끼로 여는 대화, 예수대 컵밥 사역';

update public.news set photos = array['2026-11/teachers-1.jpg','2026-11/teachers-2.jpg','2026-11/teachers-3.jpg','2026-11/teachers-4.jpg']
where title = '교사가 된 순장들, 후배들 앞에 서다';

update public.news set photos = array['2026-11/jju-1.jpg','2026-11/jju-2.jpg','2026-11/jju-3.jpg']
where title = '전주대 전도축제, 학생들이 만든 슬롯머신 전도';

-- 확인: 사진 수
select title, cardinality(photos) as 사진수 from public.news
where published order by event_date desc, created_at desc;
