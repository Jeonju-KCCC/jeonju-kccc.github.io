// [Controller · 주방] 관리자 화면의 순서를 정하고, Model과 View를 잇는다.
// 화면 요소를 직접 만들지 않는다.
//
// 순서: 로그인 → (초대·재설정 링크면) 비밀번호 정하기 → 2단계 인증 → 관리자 명단 확인 → 소식 관리
//
// ⚠️ 여기서 화면을 숨기는 것은 편의일 뿐이다. 진짜 잠금은 데이터베이스 RLS 가 한다.
//    관리자 명단에 없거나 2단계 인증을 안 했으면 소식을 쓰려 해도 데이터베이스가 거절한다.

import { isConfigured, authLink } from '../lib/supabase.js?v=202612160837';
import * as authModel from '../models/authModel.js?v=202612160837';
import * as newsModel from '../models/adminNewsModel.js?v=202612160837';
import * as postModel from '../models/adminPostModel.js?v=202612160837';
import * as view from '../views/adminView.js?v=202612160837';
import { shrinkPhoto } from '../utils/image.js?v=202612160837';
import { getYoutubeId } from '../utils/youtube.js?v=202612160837';

const IDLE_LIMIT_MS = 30 * 60 * 1000; // 30분 동안 아무것도 안 하면 자동 로그아웃
const MIN_PASSWORD = 10;

let needsPassword = authLink.type === 'invite' || authLink.type === 'recovery';
let currentUser = null;

// ───────── 오류를 쉬운 말로 ─────────

function friendly(error) {
  const code = error?.code ?? '';
  const message = error?.message ?? '';
  if (code === 'invalid_credentials' || message.includes('Invalid login')) return '이메일 또는 비밀번호가 맞지 않습니다.';
  if (code === 'mfa_verification_failed' || message.includes('Invalid TOTP')) return '숫자가 맞지 않습니다. 앱에 나온 새 숫자로 다시 넣어 주세요.';
  if (code.startsWith('over_') || message.includes('rate limit')) return '너무 여러 번 시도했습니다. 잠시 후 다시 해 주세요.';
  if (code === 'weak_password') return '비밀번호가 너무 쉽습니다. 더 길게 정해 주세요.';
  if (code === 'same_password') return '지금 쓰는 비밀번호와 다르게 정해 주세요.';
  if (code === '42501' || message.includes('row-level security')) return '권한이 없습니다. 로그아웃 후 다시 로그인해 주세요.';
  if (message === 'IMAGE_UNSUPPORTED') return '이 사진 형식은 열 수 없습니다. 휴대폰에서 올리거나 JPG로 바꿔 주세요.';
  if (message.includes('Failed to fetch')) return '인터넷 연결을 확인해 주세요.';
  return '문제가 생겼습니다. 잠시 후 다시 시도해 주세요.';
}

function fail(error) {
  console.error(error);
  view.setStatus(friendly(error), 'error');
  view.setBusy(false);
}

// ───────── 화면 순서 정하기 ─────────

async function route(notice) {
  view.showLoading();
  try {
    currentUser = await authModel.getUser();
    view.renderUserBar(currentUser?.email ?? null, logout);

    if (!currentUser) return showLogin(notice);
    if (needsPassword) return showSetPassword();

    const factor = await authModel.getVerifiedFactor();
    if (!factor) return await showEnroll();
    if ((await authModel.getAssuranceLevel()) !== 'aal2') return showVerify(factor.id);

    if (!(await authModel.isAdmin(currentUser.id))) return view.showNotAdmin(currentUser.id);
    return await showDashboard(notice);
  } catch (error) {
    console.error(error);
    view.showLogin({ onSubmit: login, onForgot: forgot, notice: { text: friendly(error), tone: 'error' } });
  }
}

// ───────── 로그인 ─────────

function showLogin(notice) {
  view.showLogin({ onSubmit: login, onForgot: forgot, notice });
}

async function login(email, password) {
  view.setBusy(true);
  view.setStatus('확인하는 중입니다…');
  try {
    await authModel.signIn(email, password);
    await route();
  } catch (error) {
    fail(error);
  }
}

async function forgot(email) {
  if (!email) {
    view.setStatus('위 칸에 이메일을 먼저 넣고 다시 눌러 주세요.', 'error');
    return;
  }
  view.setBusy(true);
  try {
    await authModel.sendPasswordReset(email, location.origin + location.pathname);
  } catch (error) {
    console.error(error); // 어떤 이메일이 등록돼 있는지 알려 주지 않으려고 결과는 똑같이 안내한다
  }
  view.setBusy(false);
  view.setStatus('관리자 이메일이 맞다면 비밀번호 재설정 메일이 갑니다. 메일함을 확인해 주세요.', 'ok');
}

async function logout() {
  await authModel.signOut();
  needsPassword = false;
  await route({ text: '로그아웃했습니다.', tone: 'ok' });
}

// ───────── 비밀번호 정하기 ─────────

function showSetPassword() {
  view.showSetPassword({
    isInvite: authLink.type === 'invite',
    onSubmit: async (password, again) => {
      if (password.length < MIN_PASSWORD) return view.setStatus(`비밀번호는 ${MIN_PASSWORD}자 이상으로 정해 주세요.`, 'error');
      if (password !== again) return view.setStatus('두 칸의 비밀번호가 다릅니다.', 'error');
      view.setBusy(true);
      try {
        await authModel.setPassword(password);
        needsPassword = false;
        history.replaceState(null, '', location.pathname);
        await route();
      } catch (error) {
        fail(error);
      }
    },
  });
}

// ───────── 2단계 인증 ─────────

async function showEnroll() {
  const enroll = await authModel.startEnroll();
  view.showEnroll({
    qrCode: enroll.qrCode,
    secret: enroll.secret,
    onSubmit: (code) => verify(enroll.factorId, code),
  });
}

function showVerify(factorId) {
  view.showVerify({ onSubmit: (code) => verify(factorId, code) });
}

async function verify(factorId, code) {
  if (!/^\d{6}$/.test(code)) return view.setStatus('숫자 6자리를 넣어 주세요.', 'error');
  view.setBusy(true);
  try {
    await authModel.verifyCode(factorId, code);
    await route();
  } catch (error) {
    fail(error);
  }
}

// ───────── 소식 관리 ─────────

async function showDashboard(notice) {
  const [items, pendingCount] = await Promise.all([
    newsModel.listAllNews(),
    postModel.countPending().catch((error) => {
      console.error(error);
      return 0;
    }),
  ]);
  view.showDashboard({
    items,
    pendingCount,
    onPosts: () => openPosts('pending'),
    onNew: () => showEditor(null),
    onEdit: (item) => showEditor(item),
    onToggle: togglePublished,
    onDelete: removeNews,
  });
  if (notice) view.setStatus(notice.text, notice.tone);
}

async function reloadDashboard(text) {
  try {
    await showDashboard({ text, tone: 'ok' });
  } catch (error) {
    fail(error);
  }
}

async function togglePublished(item) {
  view.setBusy(true);
  try {
    await newsModel.setPublished(item.id, !item.published);
    await reloadDashboard(item.published ? '홈페이지에서 숨겼습니다.' : '홈페이지에 공개했습니다.');
  } catch (error) {
    fail(error);
  }
}

async function removeNews(item) {
  if (!view.confirmDelete(item)) return;
  view.setBusy(true);
  try {
    await newsModel.deleteNews(item.id);
    await newsModel.removePhotos(item.photos);
    await reloadDashboard('지웠습니다.');
  } catch (error) {
    fail(error);
  }
}

function showEditor(item) {
  view.showEditor({
    item,
    photoUrl: newsModel.photoUrl,
    onCancel: () => reloadDashboard(''),
    onSave: (values) => saveNews(item, values),
  });
}

async function saveNews(item, { fields, photos }) {
  if (!fields.title) return view.setStatus('제목을 넣어 주세요.', 'error');
  if (fields.video_url && !getYoutubeId(fields.video_url)) {
    return view.setStatus('유튜브 주소가 아닙니다. 유튜브의 "공유" 버튼으로 받은 주소를 넣어 주세요.', 'error');
  }

  view.setBusy(true);
  const uploaded = [];
  try {
    // 1) 새 사진을 줄여서 올리기
    const total = photos.filter((photo) => typeof photo !== 'string').length;
    const finalPaths = [];
    for (const photo of photos) {
      if (typeof photo === 'string') {
        finalPaths.push(photo);
        continue;
      }
      view.setStatus(`사진 올리는 중… (${uploaded.length + 1} / ${total})`);
      const path = await newsModel.uploadPhoto(await shrinkPhoto(photo));
      uploaded.push(path);
      finalPaths.push(path);
    }

    // 2) 소식 저장
    view.setStatus('저장하는 중…');
    const data = { ...fields, photos: finalPaths };
    if (item) await newsModel.updateNews(item.id, data);
    else await newsModel.createNews(data, currentUser.id);

    // 3) 고치면서 뺀 사진은 창고에서도 지우기
    if (item) await newsModel.removePhotos(item.photos.filter((path) => !finalPaths.includes(path)));

    await reloadDashboard(fields.published ? '저장했습니다. 홈페이지에 공개되었습니다.' : '비공개로 저장했습니다.');
  } catch (error) {
    await newsModel.removePhotos(uploaded); // 저장에 실패하면 방금 올린 사진도 치운다
    fail(error);
  }
}

// ───────── 나눔 게시판 글 승인 ─────────
// 방문자가 보낸 글은 '승인 대기'로 들어온다. 승인한 글만 게시판에 공개된다.

async function openPosts(status, notice) {
  view.setBusy(true);
  try {
    const posts = await postModel.listByStatus(status);
    view.showPosts({
      status,
      posts,
      onStatus: (next) => openPosts(next),
      onApprove: (post) => changePost(post, 'approved', '승인했습니다. 게시판에 공개되었습니다.', status),
      onReject: (post) => changePost(post, 'rejected', '거절했습니다. 게시판에 나오지 않습니다.', status),
      onHide: (post) => changePost(post, 'rejected', '게시판에서 내렸습니다.', status),
      onDelete: (post) => removePost(post, status),
      onBack: () => reloadDashboard(''),
    });
    if (notice) view.setStatus(notice, 'ok');
  } catch (error) {
    fail(error);
  }
}

async function changePost(post, next, message, status) {
  view.setBusy(true);
  try {
    await postModel.setStatus(post.id, next);
    await openPosts(status, message);
  } catch (error) {
    fail(error);
  }
}

async function removePost(post, status) {
  if (!view.confirmDeletePost(post)) return;
  view.setBusy(true);
  try {
    await postModel.deletePost(post.id);
    await openPosts(status, '지웠습니다.');
  } catch (error) {
    fail(error);
  }
}

// ───────── 오래 자리를 비우면 자동 로그아웃 ─────────

let lastActive = Date.now();
for (const type of ['pointerdown', 'keydown', 'scroll']) {
  window.addEventListener(type, () => { lastActive = Date.now(); }, { passive: true });
}
setInterval(async () => {
  if (!currentUser || Date.now() - lastActive < IDLE_LIMIT_MS) return;
  currentUser = null;
  await authModel.signOut();
  await route({ text: '30분 동안 사용하지 않아 자동으로 로그아웃했습니다.', tone: 'info' });
}, 60 * 1000);

// ───────── 시작 ─────────

if (!isConfigured) {
  view.showSetupNeeded();
} else {
  authModel.onAuthChange((event) => {
    if (event === 'PASSWORD_RECOVERY' && !needsPassword) {
      needsPassword = true;
      route();
    }
  });

  if (authLink.errorCode) {
    history.replaceState(null, '', location.pathname);
    route({ text: '메일 링크가 만료되었거나 이미 사용되었습니다. 비밀번호 재설정을 다시 요청해 주세요.', tone: 'error' });
  } else {
    route();
  }
}
