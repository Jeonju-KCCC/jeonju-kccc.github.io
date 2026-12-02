// [View · 홀] 받은 소식 데이터로 화면을 그린다. Supabase를 직접 부르지 않는다.
// 보안: 소식의 글자는 모두 textContent 로만 넣는다. innerHTML 금지.
//
// 소식을 누르면 주소가 #news-번호 로 바뀌고, 컨트롤러가 상세 화면을 연다.

import { formatDot, formatShort, toIsoDate, seasonLabel } from '../utils/date.js';
import { getYoutubeId, getEmbedUrl } from '../utils/youtube.js';
import { featuredArt, cardArt, arrowIcon } from './art.js';

export const CATEGORY = {
  campus: { label: '캠퍼스', english: 'Campus' },
  center: { label: '회관', english: 'Center' },
  nazareth: { label: '나사렛', english: 'Nazareth' },
  prayer: { label: '기도', english: 'Prayer' },
  event: { label: '행사', english: 'Event' },
};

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

// ───────── 홈: 대표 소식 ─────────

export function renderFeatured(item) {
  const box = container('featured');
  if (!item) {
    showStatus(['featured'], 'empty');
    return;
  }

  const article = el('article', 'featured');

  const media = newsLink(item, 'featured-media');
  media.setAttribute('aria-hidden', 'true');
  media.tabIndex = -1;
  const chip = el('span', 'featured-chip');
  chip.append(el('span', 'dot'), '이달의 소식');
  media.append(chip);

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

  const foot = el('span', 'media-foot');
  foot.append(el('span', 'media-label', `${seasonLabel(itemDate(item))} · ${CATEGORY[item.category]?.english ?? ''}`));
  const dotsCount = Math.min(item.photoUrls.length, 3);
  if (dotsCount > 1) {
    const dots = el('span', 'media-dots');
    for (let i = 0; i < dotsCount; i += 1) dots.append(el('i', i === 0 ? 'on' : null));
    foot.append(dots);
  }
  media.append(foot);

  const body = el('div', 'featured-body');
  const meta = el('div', 'featured-meta');
  meta.append(tag(item.category), time(itemDate(item), formatDot));
  const heading = el('h2');
  heading.id = 'featured-title';
  heading.append(newsLink(item, null, item.title));
  body.append(meta, heading);
  if (item.body) body.append(el('p', 'deck clamp-3', item.body));

  const row = el('div', 'footer-row');
  const read = newsLink(item, 'link-arrow', '소식 읽기');
  read.append(arrowIcon());
  row.append(read, el('span', 'reading-time', readingTime(item.body)));
  body.append(row);

  article.append(media, body);
  box.replaceChildren(article);
}

// ───────── 홈: 최신 소식 목록 ─────────

export function renderLatest(items) {
  const box = container('latest-list');
  if (items.length === 0) {
    showStatus(['latest-list'], 'empty');
    return;
  }

  const list = el('ul', 'latest-list');
  for (const item of items) {
    const li = el('li');
    const a = newsLink(item);
    const row = el('div', 'row');
    row.append(tag(item.category), time(itemDate(item), formatShort));
    a.append(row, el('h3', null, item.title));
    if (item.body) a.append(el('p', 'clamp-2', item.body));
    li.append(a);
    list.append(li);
  }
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
  if (item.body) article.append(el('p', 'clamp-3', item.body));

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

export function openDetail(item, { onClose } = {}) {
  const box = ensureDialog();

  const bar = el('div', 'detail-bar');
  const closeButton = el('button', 'detail-close', '닫기');
  closeButton.type = 'button';
  closeButton.addEventListener('click', () => box.close());
  bar.append(closeButton);

  const content = el('article');
  if (item.photoUrls.length > 0) content.append(buildSlider(item.photoUrls, item.title));

  const text = el('div', 'detail-text');
  const meta = el('div', 'detail-meta');
  meta.append(tag(item.category), time(itemDate(item), formatDot));
  const heading = el('h2', 'detail-title', item.title);
  heading.id = 'detail-title';
  text.append(meta, heading);
  if (item.body) text.append(el('p', 'detail-body', item.body));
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
