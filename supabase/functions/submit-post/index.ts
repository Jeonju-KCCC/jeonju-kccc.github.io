// [글 접수 함수] 나눔 게시판 글을 받아 '승인 대기'로 저장한다.
// Supabase 서버에서 돌아간다. 브라우저는 posts 표에 직접 쓸 수 없고, 반드시 이 함수를 거친다.
//
// 순서
//   ① 우리 홈페이지에서 온 요청인지 확인 (CORS)
//   ② 글자 수·종류 검사
//   ③ 사람 확인(Cloudflare Turnstile) 결과를 Cloudflare 에 직접 물어 검증
//   ④ 같은 곳(IP를 해시로 바꿔 비교)에서 10분에 3건이 넘으면 거절
//   ⑤ posts 에 승인 대기(pending)로 저장 → 관리자가 승인해야 공개
//   ⑥ 하루 지난 횟수 기록 지우기
//
// 필요한 비밀값 (Supabase → Edge Functions → Secrets 에만 둔다. 코드·GitHub 에 넣지 않는다)
//   TURNSTILE_SECRET_KEY : Cloudflare Turnstile 비밀 열쇠
//   (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY 는 Supabase 가 자동으로 넣어 준다)

const ALLOWED_ORIGINS = [
  'https://jeonju-kccc.github.io',
  'http://127.0.0.1:8000', // 내 컴퓨터 미리보기
  'http://localhost:8000',
];

const LIMITS = { nickname: 20, intro: 40, body: 2000 };
const KINDS = ['prayer', 'greeting'];
const WINDOW_MINUTES = 10;
const MAX_IN_WINDOW = 3;

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const TURNSTILE_SECRET = Deno.env.get('TURNSTILE_SECRET_KEY') ?? '';

function corsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info',
    'Vary': 'Origin',
  };
  if (origin && ALLOWED_ORIGINS.includes(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}

function reply(origin: string | null, status: number, code: string): Response {
  return new Response(JSON.stringify({ ok: status === 200, code }), {
    status,
    headers: { ...corsHeaders(origin), 'Content-Type': 'application/json' },
  });
}

// 보이지 않는 조절 문자를 지우고 앞뒤 공백을 자른다 (줄바꿈은 남긴다)
function clean(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0009\u000B-\u001F\u007F​-‏‪-‮⁦-⁩]/g, '').trim();
}

async function sha256(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
}

// 데이터베이스(PostgREST)를 service_role 로 부른다 — 이 열쇠는 서버 안에서만 쓴다
async function db(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });
}

async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  const form = new FormData();
  form.append('secret', TURNSTILE_SECRET);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: form,
  });
  const data = await result.json();
  return data.success === true;
}

Deno.serve(async (request) => {
  const origin = request.headers.get('Origin');

  // ① 다른 사이트에서 온 요청은 받지 않는다
  if (!origin || !ALLOWED_ORIGINS.includes(origin)) return reply(origin, 403, 'FORBIDDEN_ORIGIN');
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(origin) });
  if (request.method !== 'POST') return reply(origin, 405, 'METHOD');
  if (!SUPABASE_URL || !SERVICE_KEY || !TURNSTILE_SECRET) return reply(origin, 500, 'NOT_CONFIGURED');

  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return reply(origin, 400, 'BAD_JSON');
  }

  // ② 글자 수·종류 검사
  const nickname = clean(input.nickname);
  const intro = clean(input.intro);
  const kind = clean(input.kind);
  const body = clean(input.body);
  const token = clean(input.token);

  if (!KINDS.includes(kind)) return reply(origin, 400, 'BAD_KIND');
  if (nickname.length < 1 || nickname.length > LIMITS.nickname) return reply(origin, 400, 'BAD_NICKNAME');
  if (intro.length > LIMITS.intro) return reply(origin, 400, 'BAD_INTRO');
  if (body.length < 1 || body.length > LIMITS.body) return reply(origin, 400, 'BAD_BODY');
  if (!token) return reply(origin, 400, 'NO_TOKEN');

  // ③ 사람 확인
  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim();
  if (!(await verifyTurnstile(token, ip))) return reply(origin, 403, 'TURNSTILE_FAILED');

  // ④ 횟수 제한 (IP 는 그대로 저장하지 않고 해시로만 비교한다)
  const ipHash = await sha256(`${ip}|${SERVICE_KEY.slice(-16)}`);
  const since = new Date(Date.now() - WINDOW_MINUTES * 60 * 1000).toISOString();
  const recent = await db(
    `rate_limits?select=id&ip_hash=eq.${ipHash}&created_at=gt.${encodeURIComponent(since)}`,
    { headers: { Prefer: 'count=exact', Range: '0-0' } },
  );
  const total = Number(recent.headers.get('content-range')?.split('/')[1] ?? '0');
  if (total >= MAX_IN_WINDOW) return reply(origin, 429, 'TOO_MANY');
  await db('rate_limits', { method: 'POST', body: JSON.stringify({ ip_hash: ipHash }) });

  // ⑤ 승인 대기로 저장
  const saved = await db('posts', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ nickname, intro: intro || null, kind, body, status: 'pending' }),
  });
  if (!saved.ok) {
    console.error('posts insert failed', saved.status, await saved.text());
    return reply(origin, 500, 'SAVE_FAILED');
  }

  // ⑥ 하루 지난 횟수 기록 지우기
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  await db(`rate_limits?created_at=lt.${encodeURIComponent(dayAgo)}`, { method: 'DELETE' });

  return reply(origin, 200, 'PENDING');
});
