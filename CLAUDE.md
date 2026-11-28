# 전주CCC 홈페이지

- 설계서: docs/DESIGN.md 를 항상 먼저 읽고 따른다.
- 기술: HTML, CSS, 순수 JavaScript. 빌드 도구 없음. GitHub Pages 배포.
- supabase-js 는 CDN에서 정확한 버전으로 고정해 불러온다.
- 사용자가 쓴 글은 textContent 로만 화면에 넣는다. innerHTML 금지.
- 코드에는 Supabase 공개 열쇠(anon/publishable)만 쓴다. service_role 열쇠는 절대 쓰지 않는다.
- 권한 검사는 화면이 아니라 RLS 에 맡긴다. 화면 숨김은 편의용일 뿐이다.
- 휴대폰 화면을 먼저 만든다. 기본 글자 17px 이상.
- 코드는 MVC로 나눈다. Supabase 호출은 js/models 에서만, 화면 그리기는 js/views 에서만, 둘의 연결은 js/controllers 에서만 한다.
- OWASP Top 10 을 기준으로 보안을 점검하고, 새 기능마다 어떤 항목에 해당하는지 짧게 알려 준다.
- 사용자는 코딩 초보다. 한 번에 한 단계씩, 무엇을 왜 하는지 쉬운 말로 설명하고 확인을 받은 뒤 진행한다.
- 작업 설명과 커밋 메시지는 한국어로 쓴다.
