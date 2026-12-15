// [Controller · 주방] 후원 안내: 복사 버튼을 누르면 계좌번호를 클립보드에 넣는다.
// 데이터베이스를 쓰지 않는다. 계좌번호는 index.html 에 그대로 적혀 있다.

import { bindCopy, showCopyResult } from '../views/supportView.js?v=202612151210';

bindCopy(async (account) => {
  try {
    await navigator.clipboard.writeText(account);
    showCopyResult(true);
  } catch {
    showCopyResult(false);
  }
});
