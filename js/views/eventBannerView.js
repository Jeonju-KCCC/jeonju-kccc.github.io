// [View · 화면] 들어올 때 뜨는 행사 배너(예수님 생일 카페).
// 배너 내용은 index.html 에 적혀 있고, 여기서는 열기·닫기·버튼 연결만 한다.

const $ = (id) => document.getElementById(id);

export function exists() {
  return Boolean($('event-banner'));
}

export function open() {
  const box = $('event-banner');
  if (!box || box.open) return;
  box.showModal();
  document.body.classList.add('dialog-open');
}

// 닫힌 뒤 할 일. 브라우저에 따라 'close' 알림이 늦거나 안 올 수 있어서,
// 직접 닫을 때도 바로 부르고, 한 번만 실행되게 막는다.
let afterClose = null;

function finish() {
  document.body.classList.remove('dialog-open');
  const run = afterClose;
  afterClose = null;
  run?.();
}

export function close() {
  const box = $('event-banner');
  if (box?.open) box.close();
  finish();
}

export function skipChecked() {
  return Boolean($('event-skip')?.checked);
}

// onClose: 배너가 닫힐 때 (✕, 닫기, Esc, 바깥 누르기 모두)
// onCopy(account): 계좌번호 복사 버튼
// onLetter: 책임간사 편지 읽기 버튼
export function bind({ onClose, onCopy, onLetter }) {
  const box = $('event-banner');
  if (!box) return;

  afterClose = onClose;
  box.addEventListener('close', finish); // Esc 키로 닫을 때
  // 포스터 바깥(어두운 부분)을 누르면 닫기
  box.addEventListener('click', (event) => {
    if (event.target === box) close();
  });
  $('event-x')?.addEventListener('click', close);
  $('event-close')?.addEventListener('click', close);

  const copy = $('event-copy');
  copy?.addEventListener('click', () => onCopy(copy.dataset.account));

  $('event-letter')?.addEventListener('click', (event) => {
    event.preventDefault();
    onLetter();
  });
}

export function showCopyResult(ok) {
  const box = $('event-status');
  if (!box) return;
  box.textContent = ok
    ? '계좌번호를 복사했습니다. 은행 앱에 붙여 넣어 주세요.'
    : '복사가 안 되었습니다. 계좌번호를 길게 눌러 직접 복사해 주세요.';
}

// 홈 화면의 '책임간사 편지' 칸에 있는 '편지 읽기' 링크로 편지를 연다.
// 편지가 아직 안 불러와졌으면 편지 칸으로 내려가기만 한다.
export function openLetter() {
  const link = document.querySelector('#letter .letter-read');
  if (link) {
    link.click();
    return true;
  }
  document.getElementById('letter')?.scrollIntoView({ behavior: 'smooth' });
  return false;
}
