// [Model · 창고] 관리자 로그인과 2단계 인증. 화면은 그리지 않는다.
//
// 관리자 권한은 이 파일이 아니라 데이터베이스(RLS)가 정한다.
// 관리자 명단(admins)에 있고, 2단계 인증(aal2)까지 마친 로그인만 소식을 쓰고 지울 수 있다.

import { supabase } from '../lib/supabase.js?v=202612160837';

function auth() {
  if (!supabase) throw new Error('NOT_CONFIGURED');
  return supabase.auth;
}

function check({ data, error }) {
  if (error) throw error;
  return data;
}

// 지금 로그인한 계정 (없으면 null)
export async function getUser() {
  const { session } = check(await auth().getSession());
  return session?.user ?? null;
}

// 로그인 상태가 바뀔 때마다 callback(event) 을 부른다.
export function onAuthChange(callback) {
  auth().onAuthStateChange((event) => callback(event));
}

export async function signIn(email, password) {
  check(await auth().signInWithPassword({ email, password }));
}

export async function signOut() {
  await auth().signOut();
}

// 비밀번호 재설정 메일 보내기. 메일 속 링크를 누르면 redirectTo 주소로 돌아온다.
export async function sendPasswordReset(email, redirectTo) {
  check(await auth().resetPasswordForEmail(email, { redirectTo }));
}

// 초대받은 첫 로그인, 또는 재설정 링크로 들어왔을 때 새 비밀번호 정하기
export async function setPassword(password) {
  check(await auth().updateUser({ password }));
}

// ───────── 2단계 인증 (휴대폰 인증 앱의 6자리 숫자) ─────────

// 'aal1' = 비밀번호만 통과, 'aal2' = 2단계 인증까지 통과
export async function getAssuranceLevel() {
  return check(await auth().mfa.getAuthenticatorAssuranceLevel()).currentLevel;
}

// 등록을 마친 인증 앱 (없으면 null)
export async function getVerifiedFactor() {
  const factors = check(await auth().mfa.listFactors());
  return factors.totp[0] ?? null;
}

// 인증 앱 새로 등록하기: 화면에 보여 줄 QR 코드와 직접 입력용 글자를 돌려준다.
export async function startEnroll() {
  // 지난번에 등록하다 만 것이 남아 있으면 먼저 지운다.
  const factors = check(await auth().mfa.listFactors());
  for (const factor of factors.all) {
    if (factor.status === 'unverified') await auth().mfa.unenroll({ factorId: factor.id });
  }
  const data = check(await auth().mfa.enroll({ factorType: 'totp', friendlyName: '전주CCC 관리자' }));
  return { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
}

// 인증 앱의 6자리 숫자 확인 (등록할 때와 로그인할 때 모두 사용)
export async function verifyCode(factorId, code) {
  check(await auth().mfa.challengeAndVerify({ factorId, code }));
}

// 관리자 명단에 있는지 (명단은 본인 줄만 읽을 수 있다)
export async function isAdmin(userId) {
  const data = check(
    await supabase.from('admins').select('user_id').eq('user_id', userId).maybeSingle(),
  );
  return data !== null;
}
