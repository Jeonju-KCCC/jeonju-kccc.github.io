// 홈페이지 설정 — 이 파일 한 곳에만 주소와 열쇠를 넣는다.
//
// 넣는 방법
//   Supabase 대시보드 → 프로젝트 → Project Settings(톱니바퀴)
//   - SUPABASE_URL      : Data API(또는 위쪽 Connect 버튼)의 Project URL  예) https://abcdefgh.supabase.co
//   - SUPABASE_ANON_KEY : API Keys의 Publishable key(sb_publishable_…) 또는 Legacy 탭의 anon public 열쇠
//
// ⚠️ service_role 열쇠나 sb_secret_… 열쇠는 절대 넣지 않는다. (모든 보안 규칙을 무시하는 마스터키)
//    공개 열쇠는 원래 누구나 볼 수 있는 열쇠라 GitHub에 올려도 괜찮다. 실제 잠금은 데이터베이스 RLS가 한다.

export const SUPABASE_URL = 'https://trnhacyuxesihbeelfli.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_VBJCCiFPtnTrNOx26gCM7g_-efdpIff';

// Cloudflare Turnstile 사이트 키 — 5단계(나눔 게시판)에서 채운다.
export const TURNSTILE_SITE_KEY = '';
