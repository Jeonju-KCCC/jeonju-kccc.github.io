// [Controller · 주방] 홈에 들어오면 '예수님 생일 카페' 배너를 띄운다.
//
// 띄우지 않는 경우
//   · 행사가 끝난 뒤 (2026년 12월 25일 0시, 한국 시간부터)
//   · 오늘 '오늘 하루 보지 않기'를 고른 경우 (이 기기의 브라우저에만 기억)
//   · 카톡으로 받은 소식 링크(#news-번호)로 바로 들어온 경우

import * as view from '../views/eventBannerView.js?v=202612151214';

const END_AT = Date.parse('2026-12-25T00:00:00+09:00');
const SKIP_KEY = 'jeonjuccc-event-skip';

function todayKey() {
  // 한국 날짜 (예: 2026-12-20)
  return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function skippedToday() {
  try {
    return localStorage.getItem(SKIP_KEY) === todayKey();
  } catch {
    return false;
  }
}

function rememberSkip() {
  try {
    localStorage.setItem(SKIP_KEY, todayKey());
  } catch {
    // 저장이 막힌 브라우저면 그냥 넘어간다 (다음에 다시 보일 뿐)
  }
}

let goToLetter = false;

function start() {
  if (!view.exists()) return;
  if (Date.now() >= END_AT) return;
  if (skippedToday()) return;
  if (location.hash.startsWith('#news-')) return;

  view.bind({
    onClose: () => {
      if (view.skipChecked()) rememberSkip();
      if (goToLetter) {
        goToLetter = false;
        // 편지 칸이 아직 비어 있으면 잠깐 기다렸다가 한 번 더 시도
        if (!view.openLetter()) setTimeout(view.openLetter, 1200);
      }
    },
    onCopy: async (account) => {
      try {
        await navigator.clipboard.writeText(account);
        view.showCopyResult(true);
      } catch {
        view.showCopyResult(false);
      }
    },
    onLetter: () => {
      goToLetter = true;
      view.close();
    },
  });

  view.open();
}

start();
