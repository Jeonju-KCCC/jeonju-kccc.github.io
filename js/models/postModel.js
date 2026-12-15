// [Model · 창고] 나눔 게시판 글을 Supabase에서 가져오고, 새 글을 글 접수 함수로 보낸다. 화면은 그리지 않는다.
//
// ⚠️ 브라우저는 posts 표에 직접 쓰지 못한다(RLS). 새 글은 반드시 글 접수 함수(submit-post)를 거쳐
//    '승인 대기'로 저장되고, 관리자가 승인한 글만 목록에 나온다.

import { supabase } from '../lib/supabase.js?v=202612151210';

const COLUMNS = 'id, nickname, intro, kind, body, prayer_count, approved_at, created_at';

function client() {
  if (!supabase) throw new Error('NOT_CONFIGURED');
  return supabase;
}

// 승인된 글 목록 (최신 승인순). kind: 'prayer' | 'greeting'
export async function listPosts({ kind, limit = 50 } = {}) {
  let query = client()
    .from('posts')
    .select(COLUMNS)
    .eq('status', 'approved')
    .order('approved_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(limit);
  if (kind) query = query.eq('kind', kind);

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

// '기도할게요' — 승인된 글의 숫자만 1 올린다 (데이터베이스 함수 pray)
export async function pray(postId) {
  const { error } = await client().rpc('pray', { target: postId });
  if (error) throw error;
}

// 새 글 보내기 → 결과 코드('PENDING' 이면 성공). 실패하면 code 가 담긴 오류를 던진다.
export async function submitPost({ nickname, intro, kind, body, token }) {
  const { data, error } = await client().functions.invoke('submit-post', {
    body: { nickname, intro, kind, body, token },
  });
  if (error) {
    let code = 'NETWORK';
    try {
      code = (await error.context.json()).code ?? code;
    } catch {
      // 응답을 읽지 못하면 연결 문제로 본다
    }
    const failure = new Error(code);
    failure.code = code;
    throw failure;
  }
  return data.code;
}
