// [View · 홀] 관리자 화면을 그린다. Supabase를 직접 부르지 않는다.
// 보안: 글자는 모두 textContent 로만 넣는다. innerHTML 금지.
//
// 화면 순서: 로그인 → (처음이면) 인증 앱 등록 / (다음부터) 6자리 숫자 입력 → 소식 관리

import { CATEGORY } from './newsView.js?v=202612151210';
import { formatDot, toIsoDate } from '../utils/date.js?v=202612151210';

export const MAX_PHOTOS = 10;

// ───────── 작은 도우미 ─────────

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function button(label, className, type = 'button') {
  const b = el('button', className, label);
  b.type = type;
  return b;
}

let fieldCount = 0;

// 이름표 + 입력 칸 + (선택) 도움말
function field(labelText, input, hint) {
  const id = `f-${++fieldCount}`;
  input.id = id;
  const wrap = el('div', 'admin-field');
  const label = el('label', null, labelText);
  label.htmlFor = id;
  wrap.append(label, input);
  if (hint) {
    const help = el('p', 'admin-hint', hint);
    help.id = `${id}-hint`;
    input.setAttribute('aria-describedby', help.id);
    wrap.append(help);
  }
  return wrap;
}

function input(type, { name, autocomplete, required = true, ...rest } = {}) {
  const node = el('input');
  node.type = type;
  if (name) node.name = name;
  if (autocomplete) node.autocomplete = autocomplete;
  node.required = required;
  Object.assign(node, rest);
  return node;
}

function codeInput() {
  return input('text', {
    name: 'code',
    autocomplete: 'one-time-code',
    inputMode: 'numeric',
    pattern: '[0-9]{6}',
    maxLength: 6,
    placeholder: '6자리 숫자',
  });
}

function statusLine() {
  const p = el('p', 'admin-status');
  p.id = 'admin-status';
  p.setAttribute('role', 'status');
  p.setAttribute('aria-live', 'polite');
  return p;
}

function root() {
  return document.getElementById('admin-root');
}

// 가운데 작은 카드 (로그인·인증 화면)
function card(title, ...children) {
  const box = el('section', 'admin-card');
  const heading = el('h1', null, title);
  box.append(heading, ...children);
  root().replaceChildren(box);
  return box;
}

function form(onSubmit, ...children) {
  const f = el('form', 'admin-form');
  f.append(...children);
  f.addEventListener('submit', (event) => {
    event.preventDefault();
    onSubmit(new FormData(f));
  });
  return f;
}

// ───────── 공통 ─────────

// 안내 글 (tone: 'info' | 'error' | 'ok')
export function setStatus(text, tone = 'info') {
  const line = document.getElementById('admin-status');
  if (!line) return;
  line.textContent = text;
  line.dataset.tone = tone;
}

// 저장 중에는 버튼을 눌러도 두 번 보내지 않게 잠근다.
export function setBusy(busy) {
  for (const node of root().querySelectorAll('button, input, select, textarea')) {
    if (busy) {
      node.dataset.wasDisabled = node.disabled ? '1' : '';
      node.disabled = true;
    } else {
      node.disabled = node.dataset.wasDisabled === '1';
    }
  }
}

// 맨 위 막대: 로그인한 이메일 + 로그아웃
export function renderUserBar(email, onLogout) {
  const box = document.getElementById('admin-user');
  if (!email) {
    box.replaceChildren();
    return;
  }
  const logout = button('로그아웃', 'btn btn-ghost btn-sm');
  logout.addEventListener('click', onLogout);
  box.replaceChildren(el('span', 'admin-email', email), logout);
}

export function showSetupNeeded() {
  card('설정이 필요합니다', el('p', null, 'js/config.js 에 Supabase 주소와 공개 열쇠를 넣어 주세요.'));
}

export function showLoading() {
  card('확인하는 중입니다', el('p', 'admin-muted', '잠시만 기다려 주세요.'));
}

// ───────── 로그인 ─────────

export function showLogin({ onSubmit, onForgot, notice }) {
  const email = input('email', { name: 'email', autocomplete: 'username' });
  const password = input('password', { name: 'password', autocomplete: 'current-password' });
  const submit = button('로그인', 'btn btn-dark', 'submit');
  const forgot = button('비밀번호를 잊었어요', 'admin-link');
  forgot.addEventListener('click', () => onForgot(email.value.trim()));

  card(
    '관리자 로그인',
    el('p', 'admin-muted', '초대받은 관리자만 로그인할 수 있습니다.'),
    form(
      (data) => onSubmit(String(data.get('email')).trim(), String(data.get('password'))),
      field('이메일', email),
      field('비밀번호', password),
      submit,
    ),
    forgot,
    statusLine(),
  );
  if (notice) setStatus(notice.text, notice.tone);
  email.focus();
}

// 초대받고 처음 들어왔을 때, 또는 비밀번호 재설정 링크로 들어왔을 때
export function showSetPassword({ onSubmit, isInvite }) {
  const password = input('password', { name: 'password', autocomplete: 'new-password', minLength: 10 });
  const again = input('password', { name: 'again', autocomplete: 'new-password', minLength: 10 });
  card(
    isInvite ? '환영합니다! 비밀번호를 정해 주세요' : '새 비밀번호 정하기',
    form(
      (data) => onSubmit(String(data.get('password')), String(data.get('again'))),
      field('새 비밀번호', password, '10자 이상. 다른 사이트에서 쓰지 않는 비밀번호로 정해 주세요.'),
      field('한 번 더', again),
      button('비밀번호 저장', 'btn btn-dark', 'submit'),
    ),
    statusLine(),
  );
  password.focus();
}

// ───────── 2단계 인증 ─────────

// 처음 한 번: 휴대폰 인증 앱에 QR 코드 등록
export function showEnroll({ qrCode, secret, onSubmit }) {
  const steps = el('ol', 'admin-steps');
  steps.append(
    el('li', null, '휴대폰에 인증 앱을 설치합니다. (Google Authenticator 또는 Microsoft Authenticator, 무료)'),
    el('li', null, '앱에서 + 를 누르고 아래 QR 코드를 찍습니다.'),
    el('li', null, '앱에 나온 6자리 숫자를 아래 칸에 넣습니다.'),
  );

  const qr = el('img', 'admin-qr');
  qr.src = qrCode; // Supabase가 만든 그림(data:image/svg+xml) — 외부로 나가지 않는다
  qr.alt = '인증 앱 등록용 QR 코드';
  qr.width = 200;
  qr.height = 200;

  const manual = el('details', 'admin-manual');
  manual.append(el('summary', null, 'QR 코드를 찍을 수 없나요?'));
  manual.append(el('p', null, '인증 앱에서 "설정 키 입력"을 고르고 아래 글자를 넣어 주세요.'));
  manual.append(el('code', 'admin-secret', secret));

  const code = codeInput();
  card(
    '2단계 인증 등록 (처음 한 번)',
    el('p', 'admin-muted', '비밀번호가 새어 나가도 내 휴대폰 없이는 들어올 수 없게 하는 장치입니다.'),
    steps,
    qr,
    manual,
    form((data) => onSubmit(String(data.get('code')).trim()), field('6자리 숫자', code), button('등록 마치기', 'btn btn-dark', 'submit')),
    statusLine(),
  );
}

// 다음부터: 6자리 숫자만
export function showVerify({ onSubmit }) {
  const code = codeInput();
  card(
    '2단계 인증',
    el('p', 'admin-muted', '휴대폰 인증 앱에 나온 6자리 숫자를 넣어 주세요.'),
    form((data) => onSubmit(String(data.get('code')).trim()), field('6자리 숫자', code), button('확인', 'btn btn-dark', 'submit')),
    statusLine(),
  );
  code.focus();
}

// 로그인은 됐지만 관리자 명단에 없을 때
export function showNotAdmin(userId) {
  card(
    '아직 관리자 명단에 없습니다',
    el('p', null, '로그인과 2단계 인증은 잘 되었습니다. 기존 관리자에게 아래 계정 번호를 전해 주세요.'),
    el('code', 'admin-secret', userId),
    el('p', 'admin-muted', '기존 관리자가 Supabase SQL Editor에서 이 번호를 관리자 명단에 넣으면, 다시 들어왔을 때 관리 화면이 열립니다.'),
  );
}

// ───────── 소식 목록 ─────────

export function showDashboard({ items, pendingCount = 0, onNew, onEdit, onToggle, onDelete, onPosts }) {
  const box = el('section', 'admin-panel');

  const head = el('div', 'admin-panel-head');
  const title = el('h1', null, '소식 관리');
  const newButton = button('+ 새 소식 쓰기', 'btn btn-gold');
  newButton.addEventListener('click', onNew);
  head.append(title, newButton);

  // 게시판 승인 대기 글 수 (설계서: 관리자 화면 위쪽에 표시)
  const postsButton = button(
    pendingCount > 0 ? `게시판 글 승인 · 대기 ${pendingCount}개` : '게시판 글 관리',
    pendingCount > 0 ? 'btn btn-dark admin-posts-link' : 'btn btn-ghost admin-posts-link',
  );
  postsButton.addEventListener('click', onPosts);

  const hidden = items.filter((item) => !item.published).length;
  const summary = el('p', 'admin-muted', `소식 ${items.length}개 · 비공개 ${hidden}개`);

  const list = el('ul', 'admin-list');
  for (const item of items) {
    const li = el('li', item.published ? 'admin-item' : 'admin-item is-hidden');

    const meta = el('div', 'admin-item-meta');
    meta.append(el('span', `tag t-${item.category}`, CATEGORY[item.category]?.label ?? '소식'));
    const date = el('time', null, formatDot(item.event_date || item.created_at));
    date.dateTime = toIsoDate(item.event_date || item.created_at);
    meta.append(date);
    if (item.photos.length) meta.append(el('span', null, `사진 ${item.photos.length}`));
    if (!item.published) meta.append(el('span', 'admin-badge', '비공개'));

    const actions = el('div', 'admin-item-actions');
    const edit = button('고치기', 'btn btn-ghost btn-sm');
    const toggle = button(item.published ? '숨기기' : '공개하기', 'btn btn-ghost btn-sm');
    const remove = button('지우기', 'btn btn-ghost btn-sm admin-danger');
    edit.addEventListener('click', () => onEdit(item));
    toggle.addEventListener('click', () => onToggle(item));
    remove.addEventListener('click', () => onDelete(item));
    actions.append(edit, toggle, remove);

    li.append(meta, el('h2', null, item.title), actions);
    list.append(li);
  }

  box.append(postsButton, head, summary, statusLine());
  if (items.length === 0) box.append(el('p', 'admin-muted', '아직 소식이 없습니다. "새 소식 쓰기"를 눌러 시작하세요.'));
  else box.append(list);
  root().replaceChildren(box);
}

// 지우기 전에 한 번 더 묻기
export function confirmDelete(item) {
  return window.confirm(`"${item.title}" 소식을 지울까요?\n사진도 함께 지워지고, 되돌릴 수 없습니다.`);
}

// ───────── 소식 쓰기·고치기 ─────────

// item 이 없으면 새 소식. photoUrl(path) 로 이미 올린 사진 주소를 만든다.
// onSave({ fields, photos }) — photos 는 화면 순서대로 (첫 사진이 대표 사진)
export function showEditor({ item, photoUrl, onSave, onCancel }) {
  const box = el('section', 'admin-panel');
  const back = button('← 목록으로', 'admin-link');
  back.addEventListener('click', onCancel);
  box.append(back, el('h1', null, item ? '소식 고치기' : '새 소식 쓰기'));

  const category = el('select');
  category.name = 'category';
  category.required = true;
  for (const [value, info] of Object.entries(CATEGORY)) {
    const option = el('option', null, info.label);
    option.value = value;
    category.append(option);
  }
  category.value = item?.category ?? 'campus';

  const title = input('text', { name: 'title', maxLength: 100, value: item?.title ?? '' });
  const date = input('date', { name: 'event_date', required: false, value: item?.event_date ?? toIsoDate(new Date()) });
  const body = el('textarea');
  body.name = 'body';
  body.maxLength = 5000;
  body.rows = 10;
  body.value = item?.body ?? '';
  const video = input('url', {
    name: 'video_url',
    required: false,
    placeholder: 'https://youtu.be/…',
    value: item?.video_url ?? '',
  });
  const published = input('checkbox', { name: 'published', required: false, checked: item?.published ?? true });

  // 사진: 이미 올린 것(path) + 새로 고른 것(file)
  const photos = (item?.photos ?? []).map((path) => ({ path, url: photoUrl(path) }));
  const grid = el('ul', 'admin-photos');
  const picker = input('file', { required: false, accept: 'image/*', multiple: true });
  const pickerLabel = el('label', 'btn btn-ghost admin-pick', '사진 고르기');
  picker.className = 'sr-only';
  pickerLabel.append(picker);
  const photoHint = el('p', 'admin-hint');

  function drawPhotos() {
    grid.replaceChildren(
      ...photos.map((photo, index) => {
        const li = el('li');
        const img = el('img');
        img.src = photo.url;
        img.alt = `사진 ${index + 1}`;
        li.append(img);
        if (index === 0) li.append(el('span', 'admin-cover', '대표'));
        const tools = el('div', 'admin-photo-tools');
        if (index > 0) {
          const first = button('대표로', 'admin-photo-btn');
          first.addEventListener('click', () => {
            photos.unshift(...photos.splice(index, 1));
            drawPhotos();
          });
          tools.append(first);
        }
        const remove = button('빼기', 'admin-photo-btn');
        remove.setAttribute('aria-label', `사진 ${index + 1} 빼기`);
        remove.addEventListener('click', () => {
          const [gone] = photos.splice(index, 1);
          if (gone.file) URL.revokeObjectURL(gone.url);
          drawPhotos();
        });
        tools.append(remove);
        li.append(tools);
        return li;
      }),
    );
    photoHint.textContent = `${photos.length} / ${MAX_PHOTOS}장 · 첫 사진이 대표 사진입니다. 올릴 때 자동으로 줄이고 촬영 위치 정보를 지웁니다.`;
  }

  picker.addEventListener('change', () => {
    for (const file of picker.files) {
      if (photos.length >= MAX_PHOTOS) {
        setStatus(`사진은 ${MAX_PHOTOS}장까지 넣을 수 있습니다.`, 'error');
        break;
      }
      photos.push({ file, url: URL.createObjectURL(file) });
    }
    picker.value = '';
    drawPhotos();
  });
  drawPhotos();

  const photoField = el('div', 'admin-field');
  photoField.append(el('span', 'admin-label', '사진'), grid, pickerLabel, photoHint);

  const publishWrap = el('label', 'admin-check');
  publishWrap.append(published, el('span', null, '저장하면 바로 홈페이지에 공개'));

  const save = button(item ? '고친 내용 저장' : '소식 올리기', 'btn btn-dark', 'submit');
  const cancel = button('취소', 'btn btn-ghost');
  cancel.addEventListener('click', onCancel);
  const actions = el('div', 'admin-actions');
  actions.append(save, cancel);

  const caution = el(
    'p',
    'admin-caution',
    '올리기 전에 확인: 실명·연락처, 선교 지역과 인원, 이름표가 보이는 사진은 넣지 않습니다.',
  );

  box.append(
    form(
      (data) => {
        onSave({
          fields: {
            category: String(data.get('category')),
            title: String(data.get('title')).trim(),
            event_date: String(data.get('event_date')) || null,
            body: String(data.get('body')).trim() || null,
            video_url: String(data.get('video_url')).trim() || null,
            published: data.get('published') === 'on',
          },
          photos: photos.map((photo) => photo.path ?? photo.file), // 문자열 = 이미 올린 사진, File = 새 사진
        });
      },
      field('종류', category),
      field('제목', title, '100자까지'),
      field('날짜', date, '행사가 있었던 날. 비워 두면 올린 날로 보입니다.'),
      field('내용', body, '5000자까지. 줄바꿈은 그대로 보입니다. 줄 맨 앞에 "## "를 쓰면 소제목, 한 줄에 [사진2]처럼 쓰면 그 자리에 2번째 사진이 들어갑니다.'),
      photoField,
      field('유튜브 주소 (선택)', video, '학생 얼굴이 많거나 선교 관련 영상은 유튜브에서 "일부 공개"로 올려 주세요.'),
      publishWrap,
      caution,
      actions,
    ),
    statusLine(),
  );
  root().replaceChildren(box);
  window.scrollTo(0, 0);
  if (!item) title.focus();
}

// ───────── 나눔 게시판 글 승인 ─────────

const POST_STATUS = {
  pending: '승인 대기',
  approved: '공개 중',
  rejected: '거절함',
};
const POST_KIND = { greeting: '안부', prayer: '기도제목' };

// status: 지금 보고 있는 칸. onApprove·onReject·onHide·onDelete(post)
export function showPosts({ status, posts, onStatus, onApprove, onReject, onHide, onDelete, onBack }) {
  const box = el('section', 'admin-panel');
  const back = button('← 소식 관리로', 'admin-link');
  back.addEventListener('click', onBack);

  const tabs = el('div', 'admin-tabs');
  tabs.setAttribute('role', 'group');
  tabs.setAttribute('aria-label', '글 상태');
  for (const [value, label] of Object.entries(POST_STATUS)) {
    const tab = button(label, value === status ? 'btn btn-dark btn-sm' : 'btn btn-ghost btn-sm');
    tab.setAttribute('aria-pressed', String(value === status));
    tab.addEventListener('click', () => onStatus(value));
    tabs.append(tab);
  }

  const guide = el(
    'p',
    'admin-caution',
    '전화번호·주소·다른 사람의 실명이나 건강 정보, 선교 지역·이름이 들어간 글은 승인하지 말고 거절하거나 지워 주세요.',
  );

  box.append(back, el('h1', null, '게시판 글 관리'), tabs, guide, statusLine());

  if (posts.length === 0) {
    box.append(el('p', 'admin-muted', status === 'pending' ? '승인을 기다리는 글이 없습니다.' : '글이 없습니다.'));
    root().replaceChildren(box);
    return;
  }

  const list = el('ul', 'admin-list');
  for (const post of posts) {
    const li = el('li', 'admin-item');

    const meta = el('div', 'admin-item-meta');
    meta.append(el('span', `tag ${post.kind === 'prayer' ? 't-prayer' : 't-center'}`, POST_KIND[post.kind] ?? post.kind));
    const date = el('time', null, formatDot(post.created_at));
    date.dateTime = toIsoDate(post.created_at);
    meta.append(date);
    if (post.kind === 'prayer' && post.status === 'approved') meta.append(el('span', null, `기도 ${post.prayer_count}`));

    const who = el('h2', null, post.intro ? `${post.nickname} · ${post.intro}` : post.nickname);
    const body = el('p', 'admin-post-body', post.body);

    const actions = el('div', 'admin-item-actions');
    if (post.status !== 'approved') {
      const approve = button('승인(공개)', 'btn btn-gold btn-sm');
      approve.addEventListener('click', () => onApprove(post));
      actions.append(approve);
    }
    if (post.status === 'pending') {
      const reject = button('거절', 'btn btn-ghost btn-sm');
      reject.addEventListener('click', () => onReject(post));
      actions.append(reject);
    }
    if (post.status === 'approved') {
      const hide = button('내리기', 'btn btn-ghost btn-sm');
      hide.addEventListener('click', () => onHide(post));
      actions.append(hide);
    }
    const remove = button('지우기', 'btn btn-ghost btn-sm admin-danger');
    remove.addEventListener('click', () => onDelete(post));
    actions.append(remove);

    li.append(meta, who, body, actions);
    list.append(li);
  }
  box.append(list);
  root().replaceChildren(box);
}

export function confirmDeletePost(post) {
  return window.confirm(`${post.nickname} 님의 글을 지울까요?\n되돌릴 수 없습니다.`);
}
