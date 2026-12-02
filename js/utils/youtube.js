// 유튜브 주소에서 영상 ID(11자리)만 뽑아 쿠키 없는 재생 주소를 만든다.

const ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com'];

// 받는 주소 예:
//   https://www.youtube.com/watch?v=ID
//   https://youtu.be/ID
//   https://www.youtube.com/shorts/ID, /embed/ID, /live/ID
export function getYoutubeId(url) {
  if (!url) return null;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;

  let id = null;
  if (parsed.hostname === 'youtu.be') {
    id = parsed.pathname.split('/')[1];
  } else if (YOUTUBE_HOSTS.includes(parsed.hostname)) {
    if (parsed.pathname === '/watch') {
      id = parsed.searchParams.get('v');
    } else {
      const [, kind, value] = parsed.pathname.split('/');
      if (['shorts', 'embed', 'live'].includes(kind)) id = value;
    }
  }
  return id && ID_PATTERN.test(id) ? id : null;
}

// 방문자가 재생하기 전에는 유튜브 쿠키가 저장되지 않는 주소
export function getEmbedUrl(id) {
  return `https://www.youtube-nocookie.com/embed/${id}`;
}
