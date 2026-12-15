// [Model · 창고] 관리자용 소식 쓰기·고치기·지우기와 사진 올리기. 화면은 그리지 않는다.
//
// 이 함수들은 관리자로 로그인(2단계 인증까지)했을 때만 성공한다.
// 막는 쪽은 데이터베이스 RLS 이고, 이 파일은 요청만 보낸다.

import { supabase } from '../lib/supabase.js?v=202612151210';

const PHOTO_BUCKET = 'news-photos';
const COLUMNS = 'id, category, title, body, photos, video_url, event_date, published, created_at';

function client() {
  if (!supabase) throw new Error('NOT_CONFIGURED');
  return supabase;
}

function check({ data, error }) {
  if (error) throw error;
  return data;
}

export function photoUrl(path) {
  return client().storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
}

// 모든 소식 (비공개 포함, 최신순)
export async function listAllNews() {
  return check(
    await client()
      .from('news')
      .select(COLUMNS)
      .order('event_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .limit(300),
  );
}

// fields: { category, title, body, event_date, video_url, photos, published }
export async function createNews(fields, userId) {
  return check(
    await client()
      .from('news')
      .insert({ ...fields, created_by: userId })
      .select(COLUMNS)
      .single(),
  );
}

export async function updateNews(id, fields) {
  return check(await client().from('news').update(fields).eq('id', id).select(COLUMNS).single());
}

export async function setPublished(id, published) {
  return updateNews(id, { published });
}

export async function deleteNews(id) {
  check(await client().from('news').delete().eq('id', id));
}

// 줄인 사진 1장을 올리고 저장 경로(예: 2026-12/6f1c…jpg)를 돌려준다.
// 파일 이름은 무작위로 정한다. (원래 파일 이름에 사람 이름이 들어 있을 수 있어서)
export async function uploadPhoto(blob) {
  const month = new Date().toISOString().slice(0, 7);
  const path = `${month}/${crypto.randomUUID()}.jpg`;
  check(
    await client().storage.from(PHOTO_BUCKET).upload(path, blob, {
      contentType: 'image/jpeg',
      cacheControl: '31536000',
      upsert: false,
    }),
  );
  return path;
}

// 사진 지우기. 실패해도 소식 저장에는 영향이 없으므로 오류를 밖으로 던지지 않는다.
export async function removePhotos(paths) {
  if (!paths.length) return;
  const { error } = await client().storage.from(PHOTO_BUCKET).remove(paths);
  if (error) console.error('사진을 지우지 못했습니다.', error);
}
