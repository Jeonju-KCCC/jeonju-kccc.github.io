// Supabase 연결을 딱 하나만 만들어 모든 Model이 함께 쓴다.
// supabase-js 라이브러리는 각 HTML의 <script>(버전 고정 + integrity)로 먼저 불러와 window.supabase 에 있다.

import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config.js';

// 실수로 비밀 열쇠(service_role, sb_secret_)를 넣었는지 검사한다.
function isSecretKey(key) {
  if (key.startsWith('sb_secret_')) return true;
  const parts = key.split('.');
  if (parts.length !== 3) return false;
  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload.role === 'service_role';
  } catch {
    return false;
  }
}

function createSupabaseClient() {
  if (!SUPABASE_URL.startsWith('https://') || !SUPABASE_ANON_KEY) return null;

  if (isSecretKey(SUPABASE_ANON_KEY)) {
    console.error('js/config.js 에 비밀 열쇠가 들어 있습니다. 공개 열쇠(publishable/anon)로 바꾸고, Supabase에서 비밀 열쇠를 새로 발급하세요.');
    return null;
  }

  if (!window.supabase?.createClient) {
    console.error('supabase-js 라이브러리를 불러오지 못했습니다.');
    return null;
  }

  return window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

export const supabase = createSupabaseClient();
export const isConfigured = supabase !== null;
