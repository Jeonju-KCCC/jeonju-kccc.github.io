# 전주CCC 홈페이지 설계서 — 소식·나눔 게시판

Nov 27, 2026 · @Boaz

## 개요

소식과 나눔 게시판 모두 로그인 없이 누구나 볼 수 있다. 나사렛은 이름이나 연락처 없이 닉네임으로 글을 보내고, 관리자가 확인한 글만 게시판에 공개된다. 로그인은 관리자만 한다. 코드는 후임자가 찾기 쉽도록 MVC 구조로 나눈다.

| 항목 | 내용 |
| --- | --- |
| 목적 | 나사렛들에게 캠퍼스·지구 사역 소식을 전하고, 기도제목과 안부를 나누는 공간 제공 |
| 사용자 | 방문자(나사렛 포함, 로그인 없음), 관리자(간사 2명 이상, 이메일 로그인 + 2단계 인증) |
| 소식 | 캠퍼스 소식, 지구 소식. 사진 위주, 관리자만 작성. 공개하되 화면마다 외부 공유 자제 안내 |
| 나눔 게시판 | 기도제목, 안부. 누구나 닉네임으로 작성, 관리자 승인 후 공개 |
| 개인정보 | 회원가입 없음. 글과 함께 닉네임과 짧은 소개(예: 전북대 98)만 저장 |
| 비용 | 무료 플랜 범위 안에서 운영 (도메인을 사면 연 1\~2만 원) |

설계 원칙은 다섯 가지다.

1. 개인정보는 받지 않는다. 회원가입이 없고, 글에는 닉네임과 짧은 소개만 남는다.
2. 접근 제어는 화면이 아니라 데이터베이스에서 한다. 방문자는 정해진 창구(글 접수 함수)로만 글을 보낼 수 있다.
3. 모든 글은 관리자가 확인한 뒤 공개한다.
4. 모든 계정은 단체 명의로 만들고 관리자를 2명 이상 둔다. 퇴사해도 끊기지 않는다.
5. 코드는 MVC 구조로 나눠, 코딩을 모르는 후임자도 소식을 올리고 고칠 곳을 찾을 수 있게 한다.

## 전체 구조

홈페이지 파일은 GitHub Pages에, 데이터·사진·관리자 로그인·글 접수 함수는 Supabase에, 사람 확인은 Cloudflare Turnstile에 맡긴다. 직접 관리하는 서버는 없다.

&#91;embedded content: 전체 구조 · 4개 무료 서비스\]

휴대폰은 GitHub Pages에서 화면을 받고, 공개된 소식과 승인된 글은 Supabase에서 바로 읽는다. 글쓰기만 글 접수 함수(Edge Function)를 거친다. 이 함수가 사람 확인과 횟수 제한을 통과한 글만 승인 대기로 저장한다.

| 구분 | 선택 | 이유 |
| --- | --- | --- |
| 화면 | HTML, CSS, 순수 JavaScript | 빌드 도구가 없어 후임자가 고치기 쉬움 |
| 호스팅 | GitHub Pages | 무료, 저장소에 올리면 바로 반영 |
| 데이터·사진·관리자 로그인 | Supabase 무료 플랜 | 서버 없이 DB·로그인·저장소를 한 번에 제공, RLS 지원 |
| 글 접수 | Supabase Edge Function | 서버 없이 쓰는 작은 백엔드 함수. 비밀 열쇠를 브라우저에 두지 않음 |
| 사람 확인 | Cloudflare Turnstile | 무료. 대부분 자동 통과, 자동 글쓰기(봇) 차단 |

## 화면 구성

화면은 6개이고, 관리자 화면만 로그인이 필요하다. 소식도 관리자 화면에서 휴대폰으로 사진을 올리는 방식이라, 후임자가 코드를 건드리지 않고 소식을 올릴 수 있다.

| 화면 | 주소 | 누가 보나 | 주요 기능 |
| --- | --- | --- | --- |
| 홈 | / | 누구나 | 대표 소식 1, 최신 소식 4, 이야기 카드 3, 말씀 띠, 나사렛 소통창구 (디자인: mockup/home.html) |
| 캠퍼스 소식 | /campus.html | 누구나 | 사진 카드 목록, 상세 보기(사진 넘기기, 유튜브 영상) |
| 회관 소식 | /center.html | 누구나 | 캠퍼스 소식과 같은 구조 (2026-12 지구 소식 화면을 대신함) |
| 소식 모아보기 | /news.html | 누구나 | 캠퍼스·회관·나사렛·기도·행사 소식 전체 |
| 나눔 게시판 | /board.html | 누구나 | 기도제목·안부 탭, 승인된 글 목록, '기도할게요' 버튼, 글쓰기(닉네임·소개·내용 + 사람 확인) |
| 관리자 | /admin.html | 관리자(로그인) | 글 승인·삭제, 소식 작성(사진 업로드), 승인 대기 글 수 표시 |
| 개인정보 처리방침 | /privacy.html | 누구나 | 저장하는 항목(닉네임·소개·글), 목적, 보관 기간, 삭제 요청 방법 |

글쓰기 화면에는 다음 안내를 고정으로 둔다. "글은 관리자가 확인한 뒤 올라가며, 누구나 볼 수 있습니다. 전화번호, 주소, 다른 사람의 실명이나 건강 정보는 쓰지 말아 주세요. 선교 관련 기도제목은 지역과 이름을 빼고 적어 주세요. 올린 글을 고치거나 지우고 싶으면 관리자에게 말씀해 주세요."

소식과 게시판은 나사렛들이 링크만 눌러 바로 볼 수 있게 로그인 없이 공개한다. 대신 모든 화면 아래와 카톡으로 링크를 보낼 때 다음 안내를 함께 둔다. "이 홈페이지는 전주CCC 나사렛 순장님들을 위한 공간입니다. 사진과 글을 다른 곳에 옮기거나 공유하지 말아 주세요." 검색엔진에는 노출되지 않게 설정한다(보안 설계 참고).

화면은 휴대폰 기준으로 먼저 만든다. 나사렛 대부분이 카톡 링크를 눌러 휴대폰으로 들어오기 때문이다. 글자는 기본 17px 이상, 버튼은 손가락으로 누르기 쉬운 크기로 한다.

## 글 게시 흐름

누구나 글을 보낼 수 있지만 바로 공개되지는 않는다. 글 접수 함수가 사람 확인과 횟수 제한을 검사한 뒤 승인 대기로 저장하고, 관리자가 승인한 글만 게시판에 나타난다.

&#91;embedded content: 글 게시 흐름 · 승인 후 공개\]

관리자는 이상한 글이나 개인정보가 담긴 글을 승인하지 않고 삭제한다. 이미 공개된 글도 요청이 오면 관리자 화면에서 바로 내리거나 지운다.

구현 메모:

- 글쓰기는 글 접수 함수(submit-post)를 부른다. 브라우저는 posts 테이블에 직접 쓰지 못한다.
- submit-post 순서: ① Turnstile 확인 결과를 Cloudflare에 검증 ② 같은 곳(IP를 해시로 바꿔 비교)에서 10분에 3건이 넘으면 거절 ③ 글자 수·종류 검사 ④ posts에 승인 대기(pending)로 저장 ⑤ 하루 지난 횟수 기록 삭제
- 함수는 우리 홈페이지 주소에서 온 요청만 받는다(CORS 제한).
- 관리자 화면 상단에 승인 대기 글 수를 표시한다. 새 글 알림(메일·카톡)은 2차에 검토한다.
- '기도할게요'는 로그인이 없으므로 숫자만 올라가는 버튼으로 하고, 같은 브라우저에서는 한 글에 한 번만 누를 수 있게 한다(완벽한 차단은 아님).

## 데이터베이스 설계

테이블은 4개이고, 모든 테이블에 RLS(행 단위 보안)를 켠다. 회원 테이블은 없다. 관리자 명단만 admins에 두고, 글쓴이는 글에 남긴 닉네임과 소개로만 구분한다.

| 테이블 | 용도 | 주요 컬럼 |
| --- | --- | --- |
| admins | 관리자 명단 | user\_id(관리자 로그인 계정), created\_at |
| news | 캠퍼스·회관·나사렛·기도·행사 소식 | id, category(campus·center·nazareth·prayer·event), title, body, photos(사진 경로 배열), video\_url(유튜브 주소), event\_date, published, created\_by, created\_at |
| posts | 나눔 글 | id, nickname(20자), intro(40자, 예: 전북대 98), kind(prayer·greeting), body(2,000자), status(pending·approved·rejected), prayer\_count, created\_at, approved\_at |
| rate\_limits | 반복 글쓰기 제한 기록 | ip\_hash(원래 IP가 아닌 해시), created\_at. 하루 지나면 삭제 |

사진은 Supabase Storage의 news-photos 버킷에 저장한다. 업로드 전에 브라우저에서 긴 변 1,600px, 약 300KB로 줄이고 다시 저장한다. 이 과정에서 사진 속 촬영 위치(GPS) 정보도 함께 지워진다. 무료 저장 용량 1GB 기준으로 사진 약 3,000장을 올릴 수 있다.

테이블 생성 SQL (Supabase SQL Editor에 붙여 넣어 실행):

```sql
create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.news (
  id bigint generated always as identity primary key,
  category text not null check (category in ('campus','center','nazareth','prayer','event')),
  -- 2026-12: 처음에는 ('campus','district') 였고, supabase/sql/03_news_categories.sql 로 5가지로 늘렸다.
  title text not null check (char_length(title) <= 100),
  body text check (char_length(body) <= 5000),
  photos text[] not null default '{}',
  video_url text check (video_url ~ '^https://(www\.)?(youtube\.com|youtu\.be)/'),
  event_date date,
  published boolean not null default false,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table public.posts (
  id bigint generated always as identity primary key,
  nickname text not null check (char_length(nickname) between 1 and 20),
  intro text check (char_length(intro) <= 40),
  kind text not null check (kind in ('prayer','greeting')),
  body text not null check (char_length(body) between 1 and 2000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  prayer_count integer not null default 0,
  created_at timestamptz not null default now(),
  approved_at timestamptz
);

-- 반복 글쓰기 제한용 (글 접수 함수만 사용)
create table public.rate_limits (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index on public.rate_limits (ip_hash, created_at);
```

## 사진·영상 관리

홈페이지에는 보여주기용 사진만 두고, 원본 사진은 구글 드라이브에, 영상은 유튜브에 둔다. 홈페이지는 사진을 직접 저장하고, 영상은 유튜브 주소만 저장한다.

| 구분 | 저장 위치 | 방식 | 관리 |
| --- | --- | --- | --- |
| 홈페이지 사진 | Supabase Storage (news-photos) | 관리자 화면에서 올리면 약 300KB로 자동 축소, 위치 정보 제거 | 무료 1GB 기준 약 3,000장 |
| 원본 사진 | 전주CCC 단체 구글 드라이브 | 행사별 폴더(예: 2026-11 지구 수련회)에 원본 보관 | 비공개 폴더, 관리자만 편집 |
| 영상 | 전주CCC 단체 유튜브 채널 | 유튜브에 올린 뒤 주소를 소식의 video\_url 칸에 붙여 넣으면 소식 카드 안에서 바로 재생 | 학생 얼굴이 많거나 선교 관련 영상은 '일부 공개' |

운영 원칙:

- 영상 파일은 Supabase에 올리지 않는다. 용량이 커서 무료 저장 공간이 금방 찬다.
- 소식 1건에는 유튜브 영상 1개를 붙인다. video\_url 칸은 youtube.com, youtu.be 주소만 받는다.
- 유튜브 채널은 단체 Gmail로 만들고 관리자를 2명 이상 둔다.
- 사진 저장 공간이 80%를 넘으면 오래된 소식 사진을 정리하거나 유료 플랜(월 25달러 정도) 또는 다른 저장소(Cloudflare R2 등)로 옮길지 정한다. 가격과 무료 범위는 그때 다시 확인한다.
- 사진·영상 모두 학생 얼굴이 크게 나오면 동의를 받고, 선교 관련 내용은 지역과 이름이 드러나지 않게 한다.

소식 카드에서는 유튜브 주소를 영상 ID만 뽑아 youtube-nocookie.com 주소로 붙인다. 방문자가 재생하기 전까지 유튜브 쿠키가 저장되지 않는다.

## 보안 설계

보안의 중심은 데이터베이스 규칙(RLS)이다. 홈페이지 코드에 들어가는 Supabase 공개 열쇠는 누구나 볼 수 있으므로, "이 열쇠로 무엇을 할 수 있는가"를 데이터베이스가 직접 막아야 한다.

### 권한 표

| 데이터 | 방문자 | 관리자 |
| --- | --- | --- |
| 공개된 소식 읽기 | 가능 | 가능 |
| 소식 쓰기·수정·삭제 | 불가 | 가능 |
| 승인된 글 읽기 | 가능 | 가능 |
| 승인 대기 글 읽기 | 불가 | 가능 |
| 글 보내기 | 글 접수 함수로만 (사람 확인 + 횟수 제한) | 가능 |
| 글 승인·삭제 | 불가 | 가능 |
| '기도할게요' 누르기 | 함수로만, 승인된 글에만 | 가능 |
| 관리자 명단·횟수 기록 | 불가 | 관리자 명단은 본인 행만 |

### RLS 규칙 SQL

테이블 생성 SQL 다음에 실행한다. 방문자에게는 읽기와 '기도할게요' 함수만 열고, 글 저장은 글 접수 함수만 할 수 있게 했다. 관리자 권한은 2단계 인증을 마친 로그인에만 주어지도록 데이터베이스에서 확인한다.

```sql
-- 1. 모든 테이블 RLS 켜기
alter table public.admins      enable row level security;
alter table public.news        enable row level security;
alter table public.posts       enable row level security;
alter table public.rate_limits enable row level security;

-- 2. 관리자 확인 함수: 관리자 명단에 있고 2단계 인증(aal2)을 마친 로그인만
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
     and coalesce(auth.jwt()->>'aal', '') = 'aal2';
$$;

-- 3. admins: 본인 행만 보기 (추가·삭제는 SQL Editor에서만)
create policy "admins_select_self" on public.admins for select to authenticated
  using (user_id = auth.uid());

-- 4. news
create policy "news_select" on public.news for select to anon, authenticated
  using (published or public.is_admin());
create policy "news_admin_insert" on public.news for insert to authenticated
  with check (public.is_admin());
create policy "news_admin_update" on public.news for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "news_admin_delete" on public.news for delete to authenticated
  using (public.is_admin());

-- 5. posts: 승인된 글은 누구나 읽기, 나머지는 관리자만
create policy "posts_select" on public.posts for select to anon, authenticated
  using (status = 'approved' or public.is_admin());
create policy "posts_admin_update" on public.posts for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "posts_admin_delete" on public.posts for delete to authenticated
  using (public.is_admin());
-- insert 규칙은 일부러 만들지 않는다: 글 저장은 글 접수 함수(service_role)만 한다
revoke insert, update, delete on public.posts from anon;

-- 6. admins, rate_limits: 방문자는 전혀 접근 불가
revoke all on public.admins, public.rate_limits from anon;

-- 7. '기도할게요': 승인된 글의 숫자만 1 올림
create function public.pray(target bigint) returns void
language sql security definer set search_path = '' as $$
  update public.posts set prayer_count = prayer_count + 1
   where id = target and status = 'approved';
$$;
revoke execute on function public.pray(bigint) from public;
grant execute on function public.pray(bigint) to anon, authenticated;

-- 8. 승인 시각 자동 기록
create function public.stamp_approved() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'approved' and old.status <> 'approved' then
    new.approved_at = now();
  end if;
  return new;
end; $$;
create trigger posts_stamp before update on public.posts
  for each row execute function public.stamp_approved();

-- 9. 사진 저장소: 누구나 보기, 관리자만 올리기·지우기
insert into storage.buckets (id, name, public) values ('news-photos', 'news-photos', true);
create policy "news_photos_admin_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'news-photos' and public.is_admin());
create policy "news_photos_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'news-photos' and public.is_admin());
```

프로젝트를 만들 때 '새 표 자동 공개(Grant API access to new tables automatically)'를 꺼 두었으므로, 누가 어떤 표를 쓸 수 있는지 권한을 직접 연다. RLS 규칙 SQL 다음에 실행한다. 실제 실행본은 표 만들기·RLS·권한·사진 저장소를 합친 01\_database\_setup.sql 하나다.

```sql
grant usage on schema public to anon, authenticated, service_role;
grant select on public.news, public.posts to anon, authenticated;
grant insert, update, delete on public.news to authenticated;
grant update, delete on public.posts to authenticated;
grant select on public.admins to authenticated;
revoke all on public.admins, public.rate_limits from anon;
revoke insert, update, delete on public.posts from anon;
grant all on public.admins, public.news, public.posts, public.rate_limits to service_role;
grant execute on function public.is_admin() to anon, authenticated;
```

실행 후 Security Advisor 경고를 정리하기 위해 아래를 추가로 실행했다(02 security fix). is\_admin은 외부에서 부를 수 없는 private 칸으로 옮겼고, 기존 규칙은 그대로 작동한다. 이후 문서의 public.is\_admin은 private.is\_admin으로 읽는다. 남은 경고 2개(pray)는 로그인 없는 방문자가 '기도할게요'를 누르기 위해 의도한 것이다.

```sql
create schema if not exists private;
grant usage on schema private to anon, authenticated;
alter function public.is_admin() set schema private;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
```

관리자 계정은 Supabase 대시보드의 Authentication에서 이메일로 초대해 만들고, 첫 로그인 때 2단계 인증(휴대폰 인증 앱)을 등록한다. 그다음 SQL Editor에서 `insert into public.admins (user_id) values ('<관리자 계정 id>');`를 실행한다. 일반 회원가입은 Auth 설정에서 꺼 둔다.

### 그 밖의 보안 장치

| 항목 | 할 일 |
| --- | --- |
| 회원가입 차단 | Supabase Auth에서 새 가입(Allow new users to sign up)을 끈다. 관리자는 초대로만 만든다 |
| 관리자 로그인 | 이메일 + 비밀번호 + 2단계 인증(인증 앱 코드). 2단계 인증을 마치지 않으면 관리 권한이 없다 |
| 열쇠 관리 | 코드에는 공개 열쇠(anon/publishable key)와 Turnstile 사이트 키만 쓴다. service\_role 열쇠와 Turnstile 비밀 열쇠는 Supabase 함수의 Secrets에만 둔다 |
| 사람 확인 | 글쓰기에 Cloudflare Turnstile을 붙이고, 검증은 글 접수 함수가 한다 |
| 반복 제한 | 같은 곳에서 10분에 3건까지. IP는 해시로만 비교하고 하루 뒤 지운다 |
| 게시글 표시 | 사용자 글은 textContent로만 화면에 넣는다. innerHTML 금지 |
| 검색 차단 | 모든 페이지에 noindex 메타 태그를 넣고 robots.txt로 검색엔진 수집을 거부한다 |
| 외부 코드 제한 | 모든 페이지에 CSP 메타 태그를 넣어 우리 주소, Supabase, Cloudflare, 유튜브 외의 스크립트와 연결을 막는다 |
| 관리 계정 | GitHub, Supabase, Cloudflare 계정 모두 2단계 인증을 켠다 |
| GitHub 설정 | Secret scanning과 Push protection을 켜고 기본 브랜치를 보호한다 |
| 외부 스크립트 | supabase-js 등은 정확한 버전으로 고정하고 integrity 속성을 붙인다 |

### OWASP Top 10 대응

OWASP Top 10은 웹사이트가 가장 자주 털리는 10가지 원인을 정리한 국제 기준이다. 2021년판 기준으로 이 설계의 대응은 다음과 같다. 개발할 때 Claude Code에 최신판 기준으로 한 번 더 점검을 요청한다.

| 위험 | 쉬운 설명 | 이 설계의 대응 |
| --- | --- | --- |
| A01 접근 통제 실패 | 권한 없는 사람이 남의 글을 보거나 고침 | RLS 규칙, 글 저장은 글 접수 함수만, 승인 대기 글은 관리자만 |
| A02 암호화 실패 | 정보가 암호화 없이 오감 | GitHub Pages HTTPS 강제, 비밀번호·연락처를 아예 보관하지 않음 |
| A03 인젝션 | 글이나 주소에 넣은 코드가 실행됨 | 매개변수 조회, textContent만 사용, 함수와 DB에서 길이·형식 재검사 |
| A04 안전하지 않은 설계 | 처음부터 구멍이 있는 구조 | 승인 후 게시, 회원가입 없음, 최소 저장 |
| A05 보안 설정 오류 | 설정을 잘못 열어 둠 | Security Advisor 점검, 회원가입 차단, 버킷 권한, CORS 제한 |
| A06 취약한 부품 | 오래된 라이브러리의 구멍 | 버전 고정, 분기마다 업데이트 확인 |
| A07 인증 실패 | 관리자 로그인이 허술 | 관리자만 로그인, 초대제, 2단계 인증 필수 |
| A08 무결성 실패 | 외부 코드가 몰래 바뀜 | CDN 버전 고정과 integrity 속성, 기본 브랜치 보호 |
| A09 기록·감시 부족 | 사고가 나도 모름 | Supabase 로그 확인, 관리자 화면에 최근 접수·승인·삭제 기록 표시 |
| A10 서버 측 요청 위조 | 서버가 엉뚱한 곳에 요청 | 글 접수 함수는 Cloudflare 확인 주소로만 요청 |

### 보안 점검 방법

배포 전에 반드시 아래 세 가지를 직접 확인한다.

1. 개발자 도구 콘솔에서 공개 열쇠로 posts에 직접 글을 넣어 보고 거절되는지 본다.
2. 승인 대기 글이 공개 게시판과 콘솔 조회에 보이지 않는지 본다.
3. 사람 확인 없이 글 접수 함수를 부르거나 10분에 4건 이상 보내 거절되는지 본다.

Supabase 대시보드의 Security Advisor에서 경고가 0개인지도 확인한다.

## 계정·인수인계

모든 서비스는 전주CCC 단체 이메일 하나로 가입하고, 각 서비스에 관리자를 2명 이상 둔다. 간사님 개인 계정과 개인 카드는 어디에도 연결하지 않는다.

| 서비스 | 용도 | 가입 계정 | 관리자 |
| --- | --- | --- | --- |
| Gmail | 모든 서비스의 기준 계정 | 전주CCC 단체 Gmail (새로 만듦) | 비밀번호는 회관 공용 금고나 비밀번호 관리 앱에 보관 |
| GitHub | 코드 저장, 홈페이지 배포(GitHub Pages) | Organization (예: jeonjuccc) | Owner 2명 이상 |
| Supabase | 데이터베이스, 관리자 로그인, 사진 저장, 글 접수 함수 | 단체 Gmail로 Organization 생성 | Owner 2명 이상 |
| Cloudflare | 사람 확인(Turnstile) | 단체 Gmail | 관리자 2명 이상 |
| 유튜브 | 소식 영상 | 단체 Gmail로 만든 채널 | 관리자 2명 이상 |
| 도메인 (선택) | 기억하기 쉬운 주소 | 단체 명의, 자동 갱신 | 결제 수단을 단체 카드로 |

저장소 안에 인수인계 문서 세 개를 둔다.

1. README.md: 홈페이지가 무엇이고 어떤 서비스로 이루어졌는지 한 페이지 요약
2. 운영매뉴얼.md: 소식 올리는 법, 회원 승인하는 법, 게시글 숨기는 법 (화면 캡처 포함, 코딩 지식 불필요)
3. 인수인계 점검표.md: 관리자 추가·삭제 순서, 비밀 열쇠 교체 방법, 매월 백업 방법

퇴사 전에는 후임자를 모든 서비스에 관리자로 추가하고, 후임자가 직접 소식 1건 올리기와 글 1건 승인하기를 해 본 뒤 간사님 계정을 관리자에서 뺀다. 이때 Supabase의 service\_role 열쇠도 새로 바꾼다.

무료 Supabase 프로젝트는 일주일 넘게 아무도 쓰지 않으면 일시 정지될 수 있다. GitHub Actions로 며칠에 한 번 공개 소식을 조회하는 자동 작업을 걸어 두어 멈추지 않게 한다. 정지 기준은 바뀔 수 있으니 시작할 때 Supabase 요금제 안내에서 다시 확인한다.

무료 플랜은 자동 시점 복구가 없으므로, 관리자가 매월 1회 posts·profiles·news를 CSV로 내려받아 단체 구글 드라이브의 비공개 폴더에 보관한다.

## 코드 구조 (MVC)

코드는 데이터 담당(Model), 화면 담당(View), 연결 담당(Controller) 세 칸으로 나눈다. 식당으로 치면 창고, 홀, 주방이다. "사진 보여주는 모양을 고치고 싶다"면 views만, "게시글 저장 방식을 바꾸고 싶다"면 models만 열면 된다.

| 역할 | 폴더 | 하는 일 | 하지 않는 일 |
| --- | --- | --- | --- |
| Model (창고) | js/models/ | Supabase에서 데이터를 가져오고 저장. 글 접수 함수 호출도 여기서 | 화면을 그리지 않음 |
| View (홀) | js/views/ | 받은 데이터로 화면을 그림. 사용자 글은 textContent로만 표시 | Supabase를 직접 부르지 않음 |
| Controller (주방) | js/controllers/ | 버튼 누름 같은 동작을 받아 Model에 요청하고, 결과를 View에 넘김. 관리자 화면에서는 로그인 상태 확인 | 화면 요소를 직접 만들지 않음 |

폴더 구조:

```text
/
├─ index.html, campus.html, center.html, news.html   공개 소식 화면 (틀만)
├─ mockup/home.html                             디자인 시안 (배포 제외)
├─ board.html                                   나눔 게시판
├─ admin.html, privacy.html                     관리자·개인정보 처리방침
├─ robots.txt                                   검색엔진 수집 거부
├─ css/style.css
├─ js/
│  ├─ config.js                 Supabase 주소, 공개 열쇠, Turnstile 사이트 키
│  ├─ lib/supabase.js           Supabase 연결을 하나만 만듦
│  ├─ models/                   창고: newsModel, postModel, photoModel, adminModel
│  ├─ views/                    홀: newsView, boardView, adminView, common(공지 띠·머리말·푸터), art(그림)
│  ├─ controllers/              주방: newsController, boardController, adminController
│  └─ utils/                    사진 줄이기, 유튜브 주소 처리, 날짜 표시
├─ supabase/functions/submit-post/   글 접수 함수 (사람 확인·횟수 제한·저장)
├─ docs/DESIGN.md, 운영매뉴얼.md, 인수인계 점검표.md
├─ CLAUDE.md, README.md
└─ .github/workflows/keepalive.yml   Supabase 정지 방지 자동 작업
```

예를 들어 나사렛이 기도제목을 올리면 이렇게 흐른다.

1. boardView: '보내기' 버튼이 눌렸다고 boardController에 알린다.
2. boardController: 사람 확인을 마쳤는지 보고 postModel에 접수를 요청한다.
3. postModel: 글 접수 함수(submit-post)를 부른다. 함수가 사람 확인·횟수·글자 수를 검사하고 승인 대기로 저장한다.
4. boardController: 결과를 boardView에 넘긴다.
5. boardView: "관리자 확인 후 올라갑니다" 안내를 띄운다.

각 HTML 파일은 자기 controller 하나만 불러온다(`<script type="module" src="js/controllers/boardController.js">`). 빌드 도구 없이 브라우저 기본 기능(ES 모듈)만 쓰므로 GitHub에 올리면 바로 동작한다.

로그인이 필요한 화면은 admin.html 하나다. 열릴 때 adminController가 로그인과 2단계 인증 여부를 확인하고, 아니면 로그인 칸을 보여 준다. 이 확인은 편의 장치이고, 실제 잠금은 RLS가 한다.

## 개발 단계

6단계로 나누고, 각 단계의 완료 기준을 통과해야 다음 단계로 간다. 단계마다 Claude가 할 일을 하나씩 안내하고, 간사님이 화면에서 확인한 뒤 다음으로 넘어간다. 소식 페이지를 먼저 공개하고 게시판은 보안 점검을 마친 뒤 연다.

1. 계정 준비 (코딩 없음)
   - 단체 Gmail, GitHub Organization, Supabase 프로젝트, Cloudflare 계정 만들기
   - 완료 기준: 모든 서비스 관리자 2명, 2단계 인증 켜짐
2. 데이터베이스 세팅
   - 테이블 생성 SQL, RLS 규칙 SQL 순서로 실행, 회원가입 끄기
   - 완료 기준: Security Advisor 경고 0개, 모든 테이블 RLS 켜짐
3. 소식 페이지
   - 홈, 캠퍼스 소식, 지구 소식 화면. 처음에는 SQL로 샘플 소식 2건을 넣어 화면 확인
   - GitHub Pages로 배포
   - 완료 기준: 휴대폰에서 소식 카드, 사진, 유튜브 영상이 보임
4. 관리자 화면
   - 관리자 로그인(2단계 인증), 소식 작성·사진 업로드, 글 승인·삭제
   - 완료 기준: 관리자가 휴대폰으로 소식 1건을 올림
5. 나눔 게시판과 글 접수 함수
   - 게시판 화면, Turnstile, submit-post 함수, '기도할게요'
   - 완료 기준: 보안 점검 3가지 모두 통과
6. 시범 운영과 공개
   - 나사렛 순장님 5명 정도와 2주 시범 운영 후 전체 공개
   - 개인정보 처리방침, 운영매뉴얼, 인수인계 점검표 작성
   - 완료 기준: 후임 후보가 매뉴얼만 보고 소식 1건 올리기 성공

기술 선택은 후임자가 고치기 쉬운 쪽으로 정한다. 빌드 도구 없이 HTML, CSS, 순수 자바스크립트로 만들고, supabase-js는 CDN에서 버전을 고정해 불러온다. 파일을 고치고 GitHub에 올리면 바로 반영되는 구조다. 파일 배치는 '코드 구조 (MVC)'를 따른다.

## Claude Code에 넘길 첫 프롬프트

이 설계서를 Markdown으로 내려받아 저장소의 docs/DESIGN.md에 넣은 뒤, Claude Code에 아래 프롬프트를 단계별로 넣는다. 한 번에 다 만들게 하지 말고 단계마다 확인하고 넘어간다.

저장소 루트에 둘 CLAUDE.md:

```markdown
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
```

3단계(소식 페이지) 시작 프롬프트:

```text
docs/DESIGN.md 의 '화면 구성'과 '개발 단계 3'을 읽고 소식 페이지를 만들어 줘.
- '코드 구조 (MVC)'의 폴더 구조를 따라 index.html, campus.html, district.html, css/style.css, js/config.js, js/lib/supabase.js, js/models/newsModel.js, js/views/newsView.js, js/controllers/newsController.js 를 만들어 줘.
- Supabase 주소와 공개 열쇠는 js/config.js 한 곳에만 두고, 내가 직접 채울 수 있게 빈칸으로 남겨 줘.
- news 테이블에서 published 된 소식만 최신순으로 불러와 사진 카드로 보여 줘.
- 사진은 news-photos 버킷의 공개 주소로 표시하고, 상세 화면에서 좌우로 넘길 수 있게 해 줘.
- 만들기 전에 파일 구조와 계획을 먼저 보여 주고, 내가 확인하면 진행해 줘.
```

4·5단계도 같은 방식으로 "docs/DESIGN.md 의 개발 단계 4를 읽고…"로 시작하고, 끝에 "보안 점검 방법 3가지를 내가 직접 해 볼 수 있게 절차를 알려 줘"를 붙인다.

## 정해야 할 것과 배포 전 점검표

### 정해야 할 것

- [ ] 홈페이지 주소: 무료 주소(jeonjuccc.github.io)로 시작할지, 도메인을 살지
- [ ] 두 번째 관리자를 누구로 할지
- [ ] 글쓴이 소개란(캠퍼스·학번)을 필수로 할지 선택으로 할지
- [ ] 공개된 기도제목을 얼마 동안 둘지 (예: 6개월 뒤 자동으로 내림)
- [ ] 담당 순장님께 바뀐 설계(나사렛 로그인 없음, 승인 후 게시) 검토 받기

### 배포 전 점검표

- [ ] 모든 테이블 RLS 켜짐, Security Advisor 경고 0개
- [ ] 공개 열쇠로 posts에 직접 쓰면 거절됨
- [ ] 승인 대기 글이 공개 화면과 콘솔 조회에 안 보임
- [ ] 사람 확인 없이, 또는 10분에 4건 이상 보내면 거절됨
- [ ] 회원가입 꺼짐, 관리자 2단계 인증 켜짐
- [ ] 코드와 GitHub 기록 어디에도 service\_role·Turnstile 비밀 열쇠 없음
- [ ] 검색엔진 차단(noindex, robots.txt) 적용
- [ ] 업로드한 사진에서 위치 정보가 지워졌는지 1장 확인
- [ ] 개인정보 처리방침 공개, 모든 화면에 외부 공유 자제 안내 표시
- [ ] 학생 얼굴이 크게 나온 사진은 동의 확인, 선교 관련 사진은 지역·이름 비노출
