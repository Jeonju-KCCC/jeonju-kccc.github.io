// [View · 홀] 모든 화면에 공통으로 들어가는 공지 띠, 머리말(메뉴), 푸터.
// 공지·메뉴·푸터 글을 바꾸고 싶으면 아래 설정(NOTICE, MENU, FOOTER)만 고치면 된다.

import { brandMarkIcon } from './art.js?v=202612151214';

// ① 상단 공지 띠 — link 가 null 이면 링크를 보여 주지 않는다.
const NOTICE = {
  title: '2026 겨울 금식수련회',
  when: '· 12월 28일(월)~30일(수)',
  link: null, // 예) { label: '등록·문의 바로가기', href: 'https://…' }
};

// 공지 띠 오른쪽 작은 링크 (컴퓨터 화면에서만 보인다)
const MICRO_LINKS = [
  { label: '나사렛 게시판', href: 'board.html' },
  { label: '기도 요청', href: 'board.html#write-prayer' },
  { label: '소식 모아보기', href: 'news.html' },
];

// ② 머리말 메뉴 — page 는 각 HTML의 <body data-page="…"> 값
const MENU = [
  { page: 'campus', label: '캠퍼스 소식', href: 'campus.html' },
  { page: 'center', label: '회관 소식', href: 'center.html' },
  { page: 'board', label: '나사렛 게시판', href: 'board.html' },
  { page: 'pray', label: '기도·후원', href: 'index.html#support' },
];

const HEADER_CTA = { label: '소식 받는 방법', href: 'index.html#connect' };

// ⑦ 푸터
// 회관(전주CCC 복음센터) 위치를 카카오맵에서 연다
const CENTER_MAP = 'https://map.kakao.com/link/search/%EC%A0%84%EC%A3%BC%EC%8B%9C%20%EB%8D%95%EC%A7%84%EA%B5%AC%20%EB%8D%95%EC%A7%84%EC%97%B0%EB%AA%BB1%EA%B8%B8%209-5';

const FOOTER = {
  about: [
    '한국대학생선교회 전주지구 · 전주CCC복음센터',
    '전주시 덕진구 덕진연못1길 9-5 전주CCC 복음센터',
  ],
  columns: [
    {
      title: '소식',
      links: [
        { label: '캠퍼스 소식', href: 'campus.html' },
        { label: '회관 소식', href: 'center.html' },
        { label: '지난 소식', href: 'news.html' },
      ],
    },
    {
      title: '나사렛',
      links: [
        { label: '자유게시판', href: 'board.html' },
        { label: '순장 모임', href: 'news.html' },
        { label: '소식 받는 방법', href: 'index.html#connect' },
      ],
    },
    {
      title: '함께하기',
      links: [
        { label: '기도 요청', href: 'board.html#write-prayer' },
        { label: '후원 안내', href: 'index.html#support' },
        { label: '오시는 길', href: CENTER_MAP, external: true },
        { label: '회관 주소', address: '전주시 덕진구 덕진연못1길 9-5 전주CCC 복음센터', href: CENTER_MAP, external: true },
      ],
    },
  ],
  shareNotice:
    '이 홈페이지는 전주CCC 나사렛 순장님들을 위한 공간입니다. 사진과 글을 다른 곳에 옮기거나 공유하지 말아 주세요.',
  copyright: `© ${new Date().getFullYear()} 전주CCC. All rights reserved.`,
  legal: [
    { label: '개인정보처리방침', href: 'privacy.html' },
    { label: '이용 안내', href: 'index.html#connect' },
  ],
};

// ───────── 도우미 ─────────

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function link(label, href, className) {
  const a = el('a', className, label);
  a.href = href;
  return a;
}

// 바깥 사이트(지도 등)는 새 창으로, 원래 페이지에 손대지 못하게 연다
function newTab(a) {
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
}

function brand() {
  const a = el('a', 'brand');
  a.href = 'index.html';
  a.setAttribute('aria-label', '전주CCC 홈');
  const mark = el('span', 'brand-mark');
  mark.setAttribute('aria-hidden', 'true');
  mark.append(brandMarkIcon());
  const text = el('span', 'brand-text');
  text.append(el('strong', null, '전주CCC'), el('span', null, 'JEONJU CAMPUS CRUSADE FOR CHRIST'));
  a.append(mark, text);
  return a;
}

function menuLinks(currentPage) {
  return MENU.map((item) => {
    const a = link(item.label, item.href);
    if (item.page === currentPage) a.setAttribute('aria-current', 'page');
    return a;
  });
}

// ───────── 그리기 ─────────

export function renderTopbar() {
  const bar = document.getElementById('site-topbar');
  if (!bar) return;

  const wrap = el('div', 'wrap');
  const notice = el('p', 'notice');
  const dot = el('span', 'dot');
  dot.setAttribute('aria-hidden', 'true');
  notice.append(dot, el('b', null, NOTICE.title), el('span', 'when', NOTICE.when));
  if (NOTICE.link) notice.append(link(NOTICE.link.label, NOTICE.link.href));

  const micro = el('div', 'micro');
  micro.append(...MICRO_LINKS.map((item) => link(item.label, item.href)));

  wrap.append(notice, micro);
  bar.replaceChildren(wrap);
}

export function renderHeader(currentPage) {
  const header = document.getElementById('site-header');
  if (!header) return;

  const inner = el('div', 'wrap header-inner');

  const nav = el('nav', 'nav-desktop');
  nav.setAttribute('aria-label', '주요 메뉴');
  nav.append(...menuLinks(currentPage));

  const cta = el('div', 'header-cta');
  cta.append(link(HEADER_CTA.label, HEADER_CTA.href, 'btn btn-gold btn-sm'));

  // 860px 이하에서는 햄버거 메뉴 (<details> 라 자바스크립트 없이도 열린다)
  const mobile = el('details', 'nav-mobile');
  const summary = el('summary');
  summary.setAttribute('aria-label', '메뉴 열기');
  const bars = el('span', 'bars');
  bars.setAttribute('aria-hidden', 'true');
  bars.append(el('span'));
  summary.append(bars);
  const mobileNav = el('nav');
  mobileNav.setAttribute('aria-label', '모바일 메뉴');
  const ctaLink = link('', HEADER_CTA.href);
  ctaLink.append(el('strong', null, HEADER_CTA.label));
  mobileNav.append(...menuLinks(currentPage), ctaLink);
  // 메뉴 안의 링크를 누르면 메뉴를 닫는다
  mobileNav.addEventListener('click', (event) => {
    if (event.target.closest('a')) mobile.open = false;
  });
  mobile.append(summary, mobileNav);

  inner.append(brand(), nav, cta, mobile);
  header.replaceChildren(inner);
}

export function renderFooter() {
  const footer = document.getElementById('site-footer');
  if (!footer) return;

  const wrap = el('div', 'wrap');
  const main = el('div', 'footer-main');

  const about = el('div', 'footer-brand');
  const aboutText = el('p');
  FOOTER.about.forEach((line, index) => {
    if (index > 0) aboutText.append(el('br'));
    aboutText.append(line);
  });
  about.append(brand(), aboutText);
  main.append(about);

  for (const column of FOOTER.columns) {
    const col = el('div', 'footer-col');
    col.append(el('h2', null, column.title));
    const list = el('ul');
    for (const item of column.links) {
      const li = el('li');
      if (item.address) {
        // 주소는 글자로 보여 주고, 누르면 지도가 열린다
        li.className = 'footer-address';
        const a = link(item.address, item.href);
        li.append(el('span', 'footer-address-label', item.label), a);
        if (item.external) newTab(a);
      } else {
        const a = link(item.label, item.href);
        if (item.external) newTab(a);
        li.append(a);
      }
      list.append(li);
    }
    col.append(list);
    main.append(col);
  }

  const bottom = el('div', 'footer-bottom');
  const legal = el('div', 'legal');
  legal.append(...FOOTER.legal.map((item) => link(item.label, item.href)));
  bottom.append(el('p', null, FOOTER.copyright), legal);

  wrap.append(main, el('p', 'share-notice', FOOTER.shareNotice), bottom);
  footer.replaceChildren(wrap);
}
