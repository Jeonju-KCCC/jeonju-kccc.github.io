// [Model · 창고] 관리자용 나눔 게시판 글 관리. 화면은 그리지 않는다.
// 승인 대기 글을 읽고, 승인·거절·삭제한다. 관리자(2단계 인증)가 아니면 데이터베이스 RLS 가 거절한다.

import { supabase } from '../lib/supabase.js?v=202612160837';

const COLUMNS = 'id, nickname, intro, kind, body, status, prayer_count, created_at, approved_at';

function client() {
  if (!supabase) throw new Error('NOT_CONFIGURED');
  return supabase;
}

// status: 'pending' | 'approved' | 'rejected'
export async function listByStatus(status, limit = 200) {
  const { data, error } = await client()
    .from('posts')
    .select(COLUMNS)
    .eq('status', status)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
}

export async function countPending() {
  const { count, error } = await client()
    .from('posts')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'pending');
  if (error) throw error;
  return count ?? 0;
}

export async function setStatus(id, status) {
  const { error } = await client().from('posts').update({ status }).eq('id', id);
  if (error) throw error;
}

export async function deletePost(id) {
  const { error } = await client().from('posts').delete().eq('id', id);
  if (error) throw error;
}
