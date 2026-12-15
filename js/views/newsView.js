// [View · 홀] 받은 소식 데이터로 화면을 그린다. Supabase를 직접 부르지 않는다.
// 보안: 소식의 글자는 모두 textContent 로만 넣는다. innerHTML 금지.
//
// 소식을 누르면 주소가 #news-번호 로 바뀌고, 컨트롤러가 상세 화면을 연다.

import { formatDot, formatShort, toIsoDate } from '../utils/date.js?v=202612151214';
import { getYoutubeId, getEmbedUrl } from '../utils/youtube.js?v=202612151214';
import { featuredArt, cardArt, arrowIcon } from './art.js?v=202612151214';

export const CATEGORY = {
  campus: { label: '캠퍼스', english: 'Campus' },
  center: { label: '회관', english: 'Center' },
  nazareth: { label: '나사렛', english: 'Nazareth' },
  prayer: { label: '기도', english: 'Prayer' },
  event: { label: '행사', english: 'Event' },
  letter: { label: '편지', english: 'Letter' },
};

// 편지 본문에서 쓰는 표시
//   ## 소제목      → 소제목
//   [사진2]        → 그 자리에 2번째 사진
const PHOTO_MARK = /^\[사진(\d{1,2})\]$/;
const HEADING_MARK = '## ';
const PROFILE_IMAGE = 'images/director.jpg';

// ───────── 작은 도우미 ─────────

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function newsHref(item) {
  return `#news-${item.id}`;
}

function newsLink(item, className, text) {
  const a = el('a', className, text);
  a.href = newsHref(item);
  return a;
}

function tag(category) {
  return el('span', `tag t-${category}`, CATEGORY[category]?.label ?? '소식');
}

function time(value, format) {
  const t = el('time', null, format(value));
  t.dateTime = toIsoDate(value);
  return t;
}

function itemDate(item) {
  return item.event_date || item.created_at;
}

// 한국어 기준 1분에 약 500자를 읽는다고 보고 계산
function readingTime(body) {
  const minutes = Math.max(1, Math.round((body?.length ?? 0) / 500));
  return `읽는 데 ${minutes}분`;
}

// 목록·미리보기에 쓸 글: 사진 표시는 빼고 소제목 표시(##)는 지운다
function plainText(body) {
  return (body ?? '')
    .split('\n')
    .filter((line) => !PHOTO_MARK.test(line.trim()))
    .map((line) => (line.startsWith(HEADING_MARK) ? line.slice(HEADING_MARK.length) : line))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function container(id) {
  return document.getElementById(id);
}

// ───────── 안내 문구 ─────────

const MESSAGES = {
  loading: ['', '소식을 불러오는 중입니다.'],
  empty: ['', '아직 올라온 소식이 없습니다.'],
  error: ['소식을 불러오지 못했습니다.', '잠시 후 다시 시도해 주세요.'],
  setup: ['아직 Supabase 연결 정보가 없습니다.', 'js/config.js 에 Project URL과 공개 열쇠를 넣어 주세요.'],
};

// ids: 안내를 넣을 칸의 id 목록, kind: loading | empty | error | setup
export function showStatus(ids, kind) {
  const [title, text] = MESSAGES[kind];
  for (const id of ids) {
    const box = container(id);
    if (!box) continue;
    const message = el('div', 'status-message');
    if (title) message.append(el('strong', null, title));
    message.append(text);
    box.replaceChildren(message);
  }
}

// ───────── 홈: 대표 소식 (화면 가득한 사진 위에 제목) ─────────

export function renderFeatured(item) {
  const box = container('featured');
  if (!item) {
    showStatus(['featured'], 'empty');
    return;
  }

  const article = el('article', 'featured');

  // 사진(또는 그림): 장식이므로 화면 읽기 프로그램에는 숨긴다
  const media = newsLink(item, 'featured-media');
  media.setAttribute('aria-hidden', 'true');
  media.tabIndex = -1;
  if (item.photoUrls.length > 0) {
    const img = el('img');
    img.src = item.photoUrls[0];
    img.alt = '';
    img.decoding = 'async';
    img.fetchPriority = 'high';
    media.append(img);
  } else {
    media.append(featuredArt());
  }

  // 사진 위에 올라가는 글
  const body = el('div', 'wrap featured-body');
  const chip = el('span', 'featured-chip');
  chip.append(el('span', 'dot'), '이달의 소식');

  const heading = el('h2');
  heading.id = 'featured-title';
  heading.append(newsLink(item, null, item.title));

  const meta = el('div', 'featured-meta');
  meta.append(
    tag(item.category),
    time(itemDate(item), formatDot),
    el('span', 'reading-time', readingTime(item.body)),
  );

  const read = newsLink(item, 'featured-read', '소식 읽기');
  read.append(arrowIcon());

  body.append(chip, heading, meta, read);
  article.append(media, body);
  box.replaceChildren(article);
}

// ───────── 홈: 최신 소식 번호 목록 ─────────

export function renderLatest(items) {
  const box = container('latest-list');
  if (items.length === 0) {
    showStatus(['latest-list'], 'empty');
    return;
  }

  const list = el('ol', 'latest-list');
  items.forEach((item, index) => {
    const li = el('li');
    const a = newsLink(item);
    const num = el('span', 'num', String(index + 1).padStart(2, '0'));
    num.setAttribute('aria-hidden', 'true');
    const text = el('span', 'text');
    text.append(el('h3', null, item.title), tag(item.category));
    a.append(num, text, time(itemDate(item), formatShort));
    li.append(a);
    list.append(li);
  });
  box.replaceChildren(list);
}

// ───────── 카드 (홈 이야기 카드, 목록 페이지) ─────────

function card(item, { withPhoto = false, accent = false } = {}) {
  const article = el('article', accent ? 'card is-accent' : 'card');

  const visual = el('div', 'card-visual');
  visual.setAttribute('aria-hidden', 'true');
  if (withPhoto && item.photoUrls.length > 0) {
    visual.classList.add('is-photo');
    const img = el('img');
    img.src = item.photoUrls[0];
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    visual.append(img);
    if (item.photoUrls.length > 1) visual.append(el('span', 'photo-count', `사진 ${item.photoUrls.length}`));
  } else {
    visual.append(cardArt(item.category));
  }

  const top = el('div', 'card-top');
  top.append(tag(item.category), time(itemDate(item), formatShort));

  const heading = el('h3');
  heading.append(newsLink(item, null, item.title));

  article.append(visual, top, heading);
  if (item.body) article.append(el('p', 'clamp-3', plainText(item.body)));

  const more = newsLink(item, 'card-foot', getYoutubeId(item.video_url) ? '영상과 함께 보기' : '더 읽기');
  more.append(arrowIcon(13));
  article.append(more);
  return article;
}

// 홈의 '캠퍼스 · 회관 이야기' 카드 3장. 행사 소식이 있으면 처음 하나만 골드로 강조한다.
export function renderStories(items) {
  const box = container('story-cards');
  if (items.length === 0) {
    showStatus(['story-cards'], 'empty');
    return;
  }
  const accentId = items.find((item) => item.category === 'event')?.id;
  const grid = el('div', 'cards');
  grid.append(...items.map((item) => card(item, { accent: item.id === accentId })));
  box.replaceChildren(grid);
}

// 캠퍼스·회관·전체 소식 페이지의 카드 목록 (사진이 있으면 사진을 보여 준다)
export function renderList(items) {
  const box = container('news-list');
  if (items.length === 0) {
    showStatus(['news-list'], 'empty');
    return;
  }
  const grid = el('div', 'cards');
  grid.append(...items.map((item) => card(item, { withPhoto: true })));
  box.replaceChildren(grid);
}

// ───────── 상세 보기 ─────────

let dialog = null;
let onCloseCallback = null;

function ensureDialog() {
  if (dialog) return dialog;
  dialog = el('dialog', 'news-detail');
  dialog.setAttribute('aria-labelledby', 'detail-title');
  dialog.addEventListener('close', () => {
    dialog.replaceChildren(); // 영상 재생도 함께 멈춘다
    document.body.classList.remove('dialog-open');
    const callback = onCloseCallback;
    onCloseCallback = null;
    callback?.();
  });
  // 바깥 어두운 부분을 누르면 닫기
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  document.body.append(dialog);
  return dialog;
}

function buildSlider(urls, title) {
  const wrap = el('div', 'slider');
  const track = el('div', 'slider-track');
  track.tabIndex = 0;
  track.setAttribute('aria-label', '사진 (좌우로 넘기기)');

  urls.forEach((url, index) => {
    const img = el('img');
    img.src = url;
    img.alt = `${title} 사진 ${index + 1}`;
    img.loading = index === 0 ? 'eager' : 'lazy';
    img.decoding = 'async';
    track.append(img);
  });
  wrap.append(track);

  if (urls.length > 1) {
    const counter = el('p', 'slider-counter', `1 / ${urls.length}`);
    counter.setAttribute('aria-live', 'polite');
    const prev = el('button', 'slider-button slider-prev', '‹');
    const next = el('button', 'slider-button slider-next', '›');
    prev.type = 'button';
    next.type = 'button';
    prev.setAttribute('aria-label', '이전 사진');
    next.setAttribute('aria-label', '다음 사진');

    const go = (step) => track.scrollBy({ left: step * track.clientWidth, behavior: 'smooth' });
    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    track.addEventListener('scroll', () => {
      const current = Math.round(track.scrollLeft / track.clientWidth) + 1;
      counter.textContent = `${Math.min(current, urls.length)} / ${urls.length}`;
    }, { passive: true });

    wrap.append(prev, next, counter);
  }
  return wrap;
}

function buildVideo(videoId, title) {
  const frame = el('div', 'video-frame');
  const iframe = el('iframe');
  iframe.src = getEmbedUrl(videoId);
  iframe.title = `${title} 영상`;
  iframe.loading = 'lazy';
  iframe.allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';
  iframe.allowFullscreen = true;
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.append(iframe);
  return frame;
}

// ───────── 편지: 글 사이에 사진 넣기 ─────────

function usesInlinePhotos(item) {
  return (item.body ?? '').split('\n').some((line) => PHOTO_MARK.test(line.trim()));
}

function letterByline() {
  const box = el('div', 'letter-byline');
  const img = el('img');
  img.src = PROFILE_IMAGE;
  img.alt = '';
  img.width = 56;
  img.height = 68;
  box.append(img, el('span', null, '전주CCC 책임간사'));
  return box;
}

function inlinePhoto(url, alt) {
  const figure = el('figure', 'detail-photo');
  const img = el('img');
  img.src = url;
  img.alt = alt;
  img.loading = 'lazy';
  img.decoding = 'async';
  figure.append(img);
  return figure;
}

// 본문을 줄 단위로 읽어 문단·소제목·사진으로 나눈다. 모든 글은 textContent 로만 넣는다.
function buildRichBody(item) {
  const box = el('div', 'detail-body rich-body');
  const used = new Set();
  let lines = [];

  const flush = () => {
    if (lines.length > 0) box.append(el('p', null, lines.join('\n')));
    lines = [];
  };

  for (const raw of (item.body ?? '').split('\n')) {
    const line = raw.trim();
    const photo = line.match(PHOTO_MARK);
    if (photo) {
      flush();
      const index = Number(photo[1]) - 1;
      const url = item.photoUrls[index];
      if (url && !used.has(index)) {
        used.add(index);
        box.append(inlinePhoto(url, `${item.title} 사진 ${index + 1}`));
      }
    } else if (raw.startsWith(HEADING_MARK)) {
      flush();
      box.append(el('h3', null, raw.slice(HEADING_MARK.length).trim()));
    } else if (line === '') {
      flush();
    } else {
      lines.push(line);
    }
  }
  flush();

  // 본문에 자리를 정하지 않은 사진은 맨 끝에 붙인다
  item.photoUrls.forEach((url, index) => {
    if (!used.has(index)) box.append(inlinePhoto(url, `${item.title} 사진 ${index + 1}`));
  });
  return box;
}

// ───────── 홈: 책임간사 편지 ─────────

export function renderLetter(item) {
  const section = container('letter');
  const box = container('letter-card');
  if (!section || !box) return;
  if (!item) {
    section.hidden = true;
    return;
  }

  const article = el('article', 'letter-card');
  const img = el('img', 'letter-photo');
  img.src = PROFILE_IMAGE;
  img.alt = '';
  img.width = 96;
  img.height = 117;
  img.loading = 'lazy';

  const text = el('div', 'letter-text');
  const top = el('div', 'card-top');
  top.append(tag(item.category), time(itemDate(item), formatDot));
  const heading = el('h3');
  heading.append(newsLink(item, null, item.title));
  const first = plainText(item.body).split('\n\n').slice(0, 2).join(' ').replace(/\n/g, ' ');
  const read = newsLink(item, 'letter-read', '편지 읽기');
  read.append(arrowIcon());
  text.append(top, heading, el('p', 'clamp-3', first), read);

  article.append(img, text);
  box.replaceChildren(article);
  section.hidden = false;
}

export function openDetail(item, { onClose } = {}) {
  const box = ensureDialog();

  const bar = el('div', 'detail-bar');
  const closeButton = el('button', 'detail-close', '닫기');
  closeButton.type = 'button';
  closeButton.addEventListener('click', () => box.close());
  bar.append(closeButton);

  const content = el('article');
  const inline = usesInlinePhotos(item);
  if (item.photoUrls.length > 0 && !inline) content.append(buildSlider(item.photoUrls, item.title));

  const text = el('div', 'detail-text');
  const meta = el('div', 'detail-meta');
  meta.append(tag(item.category), time(itemDate(item), formatDot));
  const heading = el('h2', 'detail-title', item.title);
  heading.id = 'detail-title';
  text.append(meta, heading);
  if (item.category === 'letter') text.append(letterByline());
  if (inline) text.append(buildRichBody(item));
  else if (item.body) text.append(el('p', 'detail-body', item.body));
  content.append(text);

  const videoId = getYoutubeId(item.video_url);
  if (videoId) content.append(buildVideo(videoId, item.title));

  // 이미 열려 있으면 닫지 않고 내용만 바꾼다
  box.replaceChildren(bar, content);
  onCloseCallback = onClose ?? null;
  document.body.classList.add('dialog-open');
  if (!box.open) box.showModal();
  box.scrollTop = 0;
  closeButton.focus();
}

// 뒤로 가기 등으로 닫을 때: 컨트롤러에 다시 알리지 않고 조용히 닫는다.
export function closeDetail() {
  if (!dialog?.open) return;
  onCloseCallback = null;
  dialog.close();
}

export function isDetailOpen() {
  return Boolean(dialog?.open);
}
