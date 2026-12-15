-- 책임간사 편지(2026-12)의 '예수님 생일 카페' 부분에 후원 계좌를 넣는다.
-- "예생카 재정 후원 계좌는 전주CCC로 문의해 주세요." 줄을 계좌 안내로 바꾼다.
--
-- 실행: Supabase 대시보드 → SQL Editor → New query → 전체 붙여 넣기 → Run
-- 두 번 실행해도 결과는 같다. 결과 표의 has_account 가 true 이면 성공.

update public.news
set body = replace(
  body,
  '예생카 재정 후원 계좌는 전주CCC로 문의해 주세요.',
  '예생카 재정 후원 계좌: 우리은행 26712008818602 (예금주: 전주선교)'
)
where category = 'letter'
  and body like '%예생카 재정 후원 계좌는 전주CCC로 문의해 주세요.%';

select id, title, body like '%26712008818602%' as has_account
from public.news
where category = 'letter';
