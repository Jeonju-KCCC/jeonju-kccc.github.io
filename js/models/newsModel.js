// [Model · 창고] 소식 데이터를 Supabase에서 가져온다. 화면은 그리지 않는다.

import { supabase } from '../lib/supabase.js?v=202612151210';

const PHOTO_BUCKET = 'news-photos';
const COLUMNS = 'id, category, title, body, photos, video_url, event_date, created_at';

function client() {
  if (!supabase) throw new Error('NOT_CONFIGURED');
  return supabase;
}

// photos 칸의 경로(예: 2026-11/retreat-1.jpg)를 누구나 볼 수 있는 사진 주소로 바꾼다.
function withPhotoUrls(item) {
  const storage = client().storage.from(PHOTO_BUCKET);
  return {
    ...item,
    photoUrls: (item.photos ?? []).map((path) => storage.getPublicUrl(path).data.publicUrl),
  };
}

// 공개된 소식 목록 (최신순). category: 'campus' | 'letter' … | 없으면 전체
// excludeCategory: 이 종류는 빼고 가져온다 (예: 홈의 일반 소식에서 편지 빼기)
export async function listNews({ category, excludeCategory, limit = 30 } = {}) {
  let query = client()
    .from('news')
    .select(COLUMNS)
    .eq('published', true) // 관리자로 로그인해 있어도 공개 화면에는 공개된 소식만
    .order('event_date', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(limit);

  if (category) query = query.eq('category', category);
  if (excludeCategory) query = query.neq('category', excludeCategory);

  const { data, error } = await query;
  if (error) throw error;
  return data.map(withPhotoUrls);
}

// 공개된 소식 1건 (공유받은 링크로 바로 열 때 사용). 없으면 null
export async function getNews(id) {
  const { data, error } = await client()
    .from('news')
    .select(COLUMNS)
    .eq('published', true)
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return data ? withPhotoUrls(data) : null;
}
