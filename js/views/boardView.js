// [View · 홀] 나눔 게시판 화면을 그린다. Supabase를 직접 부르지 않는다.
// 보안: 방문자가 쓴 글은 모두 textContent 로만 넣는다. innerHTML 금지.

import { formatDot, toIsoDate } from '../utils/date.js?v=202612160837';

export const KIND = {
  greeting: { label: '안부', write: '안부 남기기', empty: '아직 올라온 안부가 없습니다. 첫 안부를 남겨 주세요.' },
  prayer: { label: '기도제목', write: '기도제목 나누기', empty: '아직 올라온 기도제목이 없습니다.' },
};

export const LIMITS = { nickname: 20, intro: 40, body: 2000 };

const NOTICE =
  '글은 관리자가 확인한 뒤 올라가며, 누구나 볼 수 있습니다. 전화번호, 주소, 다른 사람의 실명이나 건강 정보는 쓰지 말아 주세요. ' +
  '선교 관련 기도제목은 지역과 이름을 빼고 적어 주세요. 올린 글을 고치거나 지우고 싶으면 관리자에게 말씀해 주세요.';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function $(id) {
  return document.getElementById(id);
}

// ───────── 탭 ─────────

export function bindTabs(onSelect) {
  for (const tab of document.querySelectorAll('.board-tabs [role="tab"]')) {
    tab.addEventListener('click', () => onSelect(tab.dataset.kind));
  }
}

export function setActiveTab(kind) {
  for (const tab of document.querySelectorAll('.board-tabs [role="tab"]')) {
    const active = tab.dataset.kind === kind;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    if (active) $('board-list').setAttribute('aria-labelledby', tab.id);
  }
}

// ───────── 글 목록 ─────────

export function showListStatus(kind, state) {
  const text = {
    loading: '글을 불러오는 중입니다.',
    error: '글을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.',
    setup: '아직 Supabase 연결 정보가 없습니다.',
    empty: KIND[kind]?.empty ?? '',
  }[state];
  const message = el('div', 'status-message');
  message.append(text);
  $('board-list').replaceChildren(message);
}

// prayed: 이 브라우저에서 이미 '기도할게요'를 누른 글 번호 모음
export function renderPosts(kind, posts, { prayed, onPray }) {
  if (posts.length === 0) {
    showListStatus(kind, 'empty');
    return;
  }
  const list = el('ul', 'post-list');
  for (const post of posts) {
    const li = el('li', 'post');

    const head = el('div', 'post-head');
    head.append(el('strong', 'post-name', post.nickname));
    if (post.intro) head.append(el('span', 'post-intro', post.intro));
    const date = post.approved_at || post.created_at;
    const time = el('time', 'post-date', formatDot(date));
    time.dateTime = toIsoDate(date);
    head.append(time);

    li.append(head, el('p', 'post-body', post.body));

    if (post.kind === 'prayer') {
      const done = prayed.has(post.id);
      const prayButton = el('button', done ? 'pray-button is-done' : 'pray-button');
      prayButton.type = 'button';
      prayButton.setAttribute('aria-pressed', String(done));
      prayButton.append(el('span', null, done ? '함께 기도합니다' : '기도할게요'), el('span', 'pray-count', String(post.prayer_count)));
      prayButton.disabled = done;
      prayButton.addEventListener('click', () => onPray(post, prayButton));
      li.append(prayButton);
    }
    list.append(li);
  }
  $('board-list').replaceChildren(list);
}

export function markPrayed(prayButton, count) {
  prayButton.classList.add('is-done');
  prayButton.disabled = true;
  prayButton.setAttribute('aria-pressed', 'true');
  prayButton.replaceChildren(el('span', null, '함께 기도합니다'), el('span', 'pray-count', String(count)));
}

// ───────── 글쓰기 ─────────

let form = null;

function field(labelText, control, hint) {
  const wrap = el('div', 'board-field');
  const label = el('label', null, labelText);
  label.htmlFor = control.id;
  wrap.append(label, control);
  if (hint) {
    const help = el('p', 'board-hint', hint);
    help.id = `${control.id}-hint`;
    control.setAttribute('aria-describedby', help.id);
    wrap.append(help);
  }
  return wrap;
}

function textInput(id, name, maxLength, required, placeholder) {
  const input = el('input');
  input.type = 'text';
  input.id = id;
  input.name = name;
  input.maxLength = maxLength;
  input.required = required;
  input.placeholder = placeholder;
  input.autocomplete = 'off';
  return input;
}

// 글쓰기 칸을 연다. 사람 확인 상자를 붙일 칸(element)을 돌려준다.
export function openWriteForm({ kind, ready, onSubmit, onClose }) {
  const box = $('board-write');
  form = el('form', 'board-form');
  form.noValidate = true;

  const title = el('h2', null, '글 보내기');

  const kindGroup = el('fieldset', 'board-kinds');
  kindGroup.append(el('legend', null, '글 종류'));
  for (const [value, info] of Object.entries(KIND)) {
    const label = el('label', 'board-kind');
    const radio = el('input');
    radio.type = 'radio';
    radio.name = 'kind';
    radio.value = value;
    radio.checked = value === kind;
    label.append(radio, el('span', null, info.label));
    kindGroup.append(label);
  }

  const nickname = textInput('post-nickname', 'nickname', LIMITS.nickname, true, '예) 은혜');
  const intro = textInput('post-intro', 'intro', LIMITS.intro, false, '예) 전북대 98');
  const body = el('textarea');
  body.id = 'post-body';
  body.name = 'body';
  body.maxLength = LIMITS.body;
  body.required = true;
  body.rows = 7;

  const notice = el('p', 'board-notice', NOTICE + ' ');
  const policy = el('a', null, '개인정보 처리방침 보기');
  policy.href = 'privacy.html';
  policy.target = '_blank';
  policy.rel = 'noopener';
  notice.append(policy);
  const human = el('div', 'board-human');
  const status = el('p', 'board-status');
  status.id = 'board-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  const actions = el('div', 'board-actions');
  const send = el('button', 'btn btn-dark', '보내기');
  send.type = 'submit';
  send.disabled = !ready;
  const cancel = el('button', 'btn btn-ghost', '닫기');
  cancel.type = 'button';
  cancel.addEventListener('click', onClose);
  actions.append(send, cancel);

  form.append(
    title,
    kindGroup,
    field('닉네임 (필수)', nickname, `${LIMITS.nickname}자까지. 실명 대신 닉네임을 써 주세요.`),
    field('소개 (선택)', intro, '캠퍼스·학번 등. 비워 두어도 됩니다.'),
    field('내용', body, `${LIMITS.body}자까지.`),
    notice,
    human,
    status,
    actions,
  );

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    onSubmit({
      kind: String(data.get('kind') ?? ''),
      nickname: String(data.get('nickname') ?? '').trim(),
      intro: String(data.get('intro') ?? '').trim(),
      body: String(data.get('body') ?? '').trim(),
    });
  });

  box.replaceChildren(form);
  box.hidden = false;
  $('board-write-open').hidden = true;
  nickname.focus();
  if (!ready) setFormStatus('글쓰기를 준비하고 있습니다. 조금만 기다려 주세요.', 'info');
  return human;
}

export function closeWriteForm() {
  const box = $('board-write');
  box.hidden = true;
  box.replaceChildren();
  form = null;
  const open = $('board-write-open');
  open.hidden = false;
  open.focus();
}

export function bindWriteOpen(onOpen) {
  $('board-write-open').addEventListener('click', onOpen);
}

export function setSendEnabled(enabled) {
  const send = form?.querySelector('button[type="submit"]');
  if (send) send.disabled = !enabled;
}

export function setFormStatus(text, tone = 'info') {
  const status = $('board-status');
  if (!status) return;
  status.textContent = text;
  status.dataset.tone = tone;
}

// 보내기 성공: 글쓰기 칸을 감사 안내로 바꾼다
export function showSent(onAgain) {
  const box = $('board-write');
  const done = el('div', 'board-sent');
  done.setAttribute('role', 'status');
  done.append(
    el('h2', null, '보내 주셔서 감사합니다'),
    el('p', null, '관리자가 확인한 뒤 게시판에 올라갑니다. 하루 이틀 걸릴 수 있습니다.'),
  );
  const again = el('button', 'btn btn-ghost', '닫기');
  again.type = 'button';
  again.addEventListener('click', onAgain);
  done.append(again);
  box.replaceChildren(done);
  form = null;
  again.focus();
}
