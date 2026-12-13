// Cloudflare Turnstile(사람 확인)을 불러와 지정한 칸에 붙인다.
// 대부분은 자동으로 통과되고, 자동 글쓰기 프로그램(봇)만 걸러 낸다.
// 확인 결과(토큰)는 글 접수 함수가 Cloudflare 에 다시 물어 진짜인지 검증한다.

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let loading = null;

function loadScript() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('TURNSTILE_LOAD')));
    script.onerror = () => {
      loading = null;
      reject(new Error('TURNSTILE_LOAD'));
    };
    document.head.append(script);
  });
  return loading;
}

// container 에 확인 상자를 그리고, 토큰을 꺼내는 도구를 돌려준다.
export async function mountTurnstile(container, siteKey, { onChange } = {}) {
  const turnstile = await loadScript();
  let token = '';
  const widgetId = turnstile.render(container, {
    sitekey: siteKey,
    language: 'ko',
    theme: 'light',
    callback: (value) => { token = value; onChange?.(true); },
    'expired-callback': () => { token = ''; onChange?.(false); },
    'error-callback': () => { token = ''; onChange?.(false); },
  });
  return {
    getToken: () => token,
    reset: () => { token = ''; turnstile.reset(widgetId); onChange?.(false); },
    remove: () => turnstile.remove(widgetId),
  };
}
