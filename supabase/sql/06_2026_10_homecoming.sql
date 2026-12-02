-- 2026 홈커밍데이 회관 소식 1건을 사진 8장과 함께 넣는다.
-- 먼저 Storage → news-photos 안에 2026-10 폴더를 만들고 homecoming-1~8.jpg 를 올린 뒤 실행한다.
-- 사진은 휴대폰용으로 줄이고 위치정보를 지웠으며, 읽히는 이름표와 화면 속 이름은 흐리게 했다.
-- 재정·인원 숫자·담당자 이름은 넣지 않았다.
-- 같은 제목이 이미 있으면 넣지 않으므로, 실수로 두 번 실행해도 한 건만 남는다.

insert into public.news (category, title, body, photos, video_url, event_date, published, created_at)
select 'center', '기억하라, 그리고 건너가라 · 2026 홈커밍데이',
'10월 24일 토요일 오후, 전주CCC 복음센터에서 2026 홈커밍데이를 열었습니다. 올해 주제는 “기억하라, 그리고 건너가라”(여호수아 4:24, 1:9)였습니다.

나사렛 순장님들은 하나님께서 지나온 길에서 하신 일을 ‘기념의 돌’에 적었습니다. 다과를 나누며 오랜만에 안부를 물었고, 함께 예배드리며 말씀을 들었습니다. 열매 축복식에서는 선배들이 지금 캠퍼스를 섬기는 후배 순장들을 축복했습니다. 이어서 전주CCC의 비전을 나누고, 캠퍼스별로 모여 교제했습니다.

60학번부터 22학번까지 여러 세대가 한자리에 모였습니다. 졸업한 지 얼마 안 된 나사렛 순장님들도 많이 함께해 주셨습니다. 와 주신 모든 분께 감사드립니다.

내년에도 10월 마지막 주 토요일에 다시 만나기를 기대합니다.',
array['2026-10/homecoming-1.jpg','2026-10/homecoming-2.jpg','2026-10/homecoming-3.jpg','2026-10/homecoming-4.jpg',
      '2026-10/homecoming-5.jpg','2026-10/homecoming-6.jpg','2026-10/homecoming-7.jpg','2026-10/homecoming-8.jpg'],
null, '2026-10-24', true, '2026-10-25 12:00+09'
where not exists (select 1 from public.news where title = '기억하라, 그리고 건너가라 · 2026 홈커밍데이');

-- 확인: 회관 소식
select id, event_date, title, cardinality(photos) as 사진수 from public.news
where category = 'center' order by event_date desc;
