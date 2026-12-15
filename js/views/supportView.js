// [View · 화면] 후원 안내 칸: 계좌번호 복사 버튼과 안내 문구.

const button = () => document.getElementById('support-copy');
const status = () => document.getElementById('support-status');

export function bindCopy(onCopy) {
  const btn = button();
  if (!btn) return;
  btn.addEventListener('click', () => onCopy(btn.dataset.account));
}

export function showCopyResult(ok) {
  const box = status();
  if (!box) return;
  box.textContent = ok
    ? '계좌번호를 복사했습니다. 은행 앱에 붙여 넣어 주세요.'
    : '복사가 안 되었습니다. 계좌번호를 길게 눌러 직접 복사해 주세요.';
}
