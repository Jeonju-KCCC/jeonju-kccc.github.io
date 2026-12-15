// [Controller · 주방] 어느 화면인지 확인하고, Model에 소식을 요청해 View에 넘긴다.
// 화면 요소를 직접 만들지 않는다.
//
// 각 HTML의 <body data-page="…"> 값으로 화면을 구분한다.
//   home   : 대표 소식 1 + 최신 소식 4 + 이야기 카드 3 (편지를 뺀 최신 8개) + 책임간사 편지 1
//   campus : 캠퍼스 소식 전체
//   center : 회관 소식 전체
//   news   : 모든 소식

import { isConfigured } from '../lib/supabase.js?v=202612151210';
import { listNews, getNews } from '../models/newsModel.js?v=202612151210';
import { renderTopbar, renderHeader, renderFooter } from '../views/common.js?v=202612151210';
import * as newsView from '../views/newsView.js?v=202612151210';

const page = document.body.dataset.page;
const HASH_PREFIX = '#news-';
const HOME_SLOTS = ['featured', 'latest-list', 'story-cards'];
const LIST_SLOTS = ['news-list'];
const LIST_CATEGORY = { campus: 'campus', center: 'center', news: undefined };

const itemsById = new Map(); // 이미 불러온 소식 (상세를 열 때 다시 묻지 않으려고)

// ───────── 상세 보기와 주소(#news-번호) 연결 ─────────
// 소식을 누르면 주소 끝에 #news-12 가 붙는다.
// 휴대폰 '뒤로 가기'로 닫을 수 있고, 주소를 그대로 보내면 그 소식이 바로 열린다.

function newsIdFromHash() {
  if (!location.hash.startsWith(HASH_PREFIX)) return null;
  const id = Number(location.hash.slice(HASH_PREFIX.length));
  return Number.isInteger(id) && id > 0 ? id : null;
}

// 닫기 버튼·바깥 누르기·Esc 로 닫았을 때 주소의 #news-번호 를 지운다.
function handleDetailClosed() {
  if (!newsIdFromHash()) return;
  if (history.state?.newsId) {
    history.back(); // 이 화면에서 연 소식이면 한 칸 뒤로
  } else {
    history.replaceState(null, '', location.pathname + location.search);
  }
}

async function openById(id) {
  try {
    const item = itemsById.get(id) ?? (await getNews(id));
    if (!item) return;
    itemsById.set(id, item);
    newsView.openDetail(item, { onClose: handleDetailClosed });
  } catch (error) {
    console.error(error);
  }
}

// #news-번호 링크를 누르면 주소를 바꾸고 상세를 연다.
document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest(`a[href^="${HASH_PREFIX}"]`);
  if (!link) return;

  const id = Number(link.getAttribute('href').slice(HASH_PREFIX.length));
  if (!Number.isInteger(id) || id <= 0) return;

  event.preventDefault();
  if (newsIdFromHash() === id) return;
  history.pushState({ newsId: id }, '', `${HASH_PREFIX}${id}`);
  openById(id);
});

// '뒤로 가기'·'앞으로 가기'
window.addEventListener('popstate', () => {
  const id = newsIdFromHash();
  if (id) openById(id);
  else newsView.closeDetail();
});

// ───────── 목록 불러오기 ─────────

function remember(items) {
  for (const item of items) itemsById.set(item.id, item);
}

async function loadHome() {
  newsView.showStatus(HOME_SLOTS, 'loading');
  try {
    const [items, letters] = await Promise.all([
      listNews({ excludeCategory: 'letter', limit: 8 }),
      listNews({ category: 'letter', limit: 1 }),
    ]);
    remember(items);
    remember(letters);
    newsView.renderLetter(letters[0] ?? null);
    if (items.length === 0) {
      newsView.showStatus(HOME_SLOTS, 'empty');
      return;
    }
    // 사진이 있는 가장 최근 소식을 대표로 (없으면 그냥 가장 최근 소식)
    const featured = items.find((item) => item.photoUrls.length > 0) ?? items[0];
    const rest = items.filter((item) => item !== featured);
    newsView.renderFeatured(featured);
    newsView.renderLatest(rest.slice(0, 4));
    newsView.renderStories(rest.slice(4, 7));
  } catch (error) {
    console.error(error);
    newsView.showStatus(HOME_SLOTS, 'error');
  }
}

async function loadList() {
  newsView.showStatus(LIST_SLOTS, 'loading');
  try {
    const items = await listNews({ category: LIST_CATEGORY[page], limit: 60 });
    remember(items);
    newsView.renderList(items);
  } catch (error) {
    console.error(error);
    newsView.showStatus(LIST_SLOTS, 'error');
  }
}

// ───────── 시작 ─────────

renderTopbar();
renderHeader(page);
renderFooter();

if (!isConfigured) {
  newsView.showStatus(page === 'home' ? HOME_SLOTS : LIST_SLOTS, 'setup');
} else {
  if (page === 'home') loadHome();
  else loadList();

  const id = newsIdFromHash();
  if (id) openById(id);
}
