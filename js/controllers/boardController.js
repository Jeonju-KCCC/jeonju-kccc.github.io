// [Controller · 주방] 나눔 게시판: 탭에 맞는 글을 Model 에서 받아 View 에 넘기고, 글쓰기를 연결한다.
// 화면 요소를 직접 만들지 않는다.
//
// 주소 끝으로 바로 열 수 있다.
//   board.html#greeting        안부 탭        board.html#prayer        기도제목 탭
//   board.html#write-greeting  안부 글쓰기    board.html#write-prayer  기도제목 글쓰기

import { isConfigured } from '../lib/supabase.js?v=202612151210';
import { TURNSTILE_SITE_KEY } from '../config.js?v=202612151210';
import { listPosts, pray, submitPost } from '../models/postModel.js?v=202612151210';
import { renderTopbar, renderHeader, renderFooter } from '../views/common.js?v=202612151210';
import * as view from '../views/boardView.js?v=202612151210';
import { mountTurnstile } from '../utils/turnstile.js?v=202612151210';

const PRAYED_KEY = 'jeonjuccc-prayed';
let currentKind = 'greeting';
let human = null; // 사람 확인 상자
let sending = false;

// ───────── '기도할게요'를 누른 글 기억 (이 브라우저에만, 완벽한 차단은 아님) ─────────

function loadPrayed() {
  try {
    return new Set(JSON.parse(localStorage.getItem(PRAYED_KEY) ?? '[]'));
  } catch {
    return new Set();
  }
}

function savePrayed(set) {
  try {
    localStorage.setItem(PRAYED_KEY, JSON.stringify([...set].slice(-500)));
  } catch {
    // 저장이 막힌 브라우저면 그냥 넘어간다
  }
}

// ───────── 목록 ─────────

async function showKind(kind) {
  currentKind = view.KIND[kind] ? kind : 'greeting';
  view.setActiveTab(currentKind);
  if (!isConfigured) return view.showListStatus(currentKind, 'setup');
  view.showListStatus(currentKind, 'loading');
  try {
    const posts = await listPosts({ kind: currentKind });
    if (currentKind !== kind) return; // 그 사이 다른 탭을 눌렀으면 버린다
    view.renderPosts(currentKind, posts, { prayed: loadPrayed(), onPray: handlePray });
  } catch (error) {
    console.error(error);
    view.showListStatus(currentKind, 'error');
  }
}

async function handlePray(post, prayButton) {
  const prayed = loadPrayed();
  if (prayed.has(post.id)) return;
  prayButton.disabled = true;
  try {
    await pray(post.id);
    prayed.add(post.id);
    savePrayed(prayed);
    view.markPrayed(prayButton, post.prayer_count + 1);
  } catch (error) {
    console.error(error);
    prayButton.disabled = false;
  }
}

// ───────── 글쓰기 ─────────

const ERRORS = {
  BAD_NICKNAME: '닉네임을 1~20자로 넣어 주세요.',
  BAD_INTRO: '소개는 40자까지 넣어 주세요.',
  BAD_BODY: '내용을 2000자 안으로 넣어 주세요.',
  BAD_KIND: '글 종류를 골라 주세요.',
  NO_TOKEN: '아래 사람 확인을 먼저 마쳐 주세요.',
  TURNSTILE_FAILED: '사람 확인이 만료되었습니다. 다시 확인한 뒤 보내 주세요.',
  TOO_MANY: '짧은 시간에 글을 여러 번 보냈습니다. 10분쯤 뒤에 다시 보내 주세요.',
  FORBIDDEN_ORIGIN: '이 주소에서는 글을 보낼 수 없습니다.',
};

async function openWrite(kind = currentKind) {
  if (human) return;
  const hasKey = Boolean(TURNSTILE_SITE_KEY);
  const box = view.openWriteForm({ kind, ready: false, onSubmit: send, onClose: closeWrite });
  if (!isConfigured || !hasKey) {
    view.setFormStatus('글쓰기는 곧 열립니다. 조금만 기다려 주세요.', 'info');
    return;
  }
  try {
    human = await mountTurnstile(box, TURNSTILE_SITE_KEY, {
      onChange: (passed) => view.setSendEnabled(passed && !sending),
    });
    view.setFormStatus('', 'info');
  } catch (error) {
    console.error(error);
    view.setFormStatus('사람 확인을 불러오지 못했습니다. 인터넷 연결을 확인하고 새로 고쳐 주세요.', 'error');
  }
}

function closeWrite() {
  human?.remove();
  human = null;
  view.closeWriteForm();
}

async function send(fields) {
  if (sending) return;
  if (!view.KIND[fields.kind]) return view.setFormStatus(ERRORS.BAD_KIND, 'error');
  if (!fields.nickname || fields.nickname.length > view.LIMITS.nickname) return view.setFormStatus(ERRORS.BAD_NICKNAME, 'error');
  if (fields.intro.length > view.LIMITS.intro) return view.setFormStatus(ERRORS.BAD_INTRO, 'error');
  if (!fields.body || fields.body.length > view.LIMITS.body) return view.setFormStatus(ERRORS.BAD_BODY, 'error');
  const token = human?.getToken();
  if (!token) return view.setFormStatus(ERRORS.NO_TOKEN, 'error');

  sending = true;
  view.setSendEnabled(false);
  view.setFormStatus('보내는 중입니다…', 'info');
  try {
    await submitPost({ ...fields, token });
    human?.remove();
    human = null;
    view.showSent(() => view.closeWriteForm());
  } catch (error) {
    console.error(error);
    view.setFormStatus(ERRORS[error.code] ?? '보내지 못했습니다. 잠시 후 다시 시도해 주세요.', 'error');
    sending = false;
    human?.reset(); // 사람 확인 결과는 한 번만 쓸 수 있어 새로 받는다
  } finally {
    sending = false;
  }
}

// ───────── 주소(#…) 읽기 ─────────

function fromHash() {
  const hash = location.hash.slice(1);
  if (hash.startsWith('write-')) return { kind: hash.slice(6), write: true };
  return { kind: hash, write: false };
}

function applyHash() {
  const { kind, write } = fromHash();
  const target = view.KIND[kind] ? kind : currentKind;
  showKind(target);
  if (write) openWrite(target);
}

// ───────── 시작 ─────────

renderTopbar();
renderHeader('board');
renderFooter();

view.bindTabs((kind) => {
  history.replaceState(null, '', `#${kind}`);
  showKind(kind);
});
view.bindWriteOpen(() => openWrite(currentKind));
window.addEventListener('hashchange', applyHash);
applyHash();
