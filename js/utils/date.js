// 날짜를 여러 모양으로 보여 준다. 모든 시간은 한국 시간 기준.
//   formatDot   : 2026. 11. 22.
//   formatShort : 11. 22.
//   formatLong  : 2026년 11월 22일
//   toIsoDate   : 2026-11-22  (<time datetime="…"> 에 넣는 값)

const seoulParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

// '2026-11-22' 또는 '2026-11-22T10:00:00Z' → { y: 2026, m: 11, d: 22 }
function parts(value) {
  if (!value) return null;

  // event_date 처럼 날짜만 있는 값은 시간대 계산 없이 그대로 쓴다.
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (dateOnly) return { y: Number(dateOnly[1]), m: Number(dateOnly[2]), d: Number(dateOnly[3]) };

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const [y, m, d] = seoulParts.format(date).split('-').map(Number);
  return { y, m, d };
}

export function formatDot(value) {
  const p = parts(value);
  return p ? `${p.y}. ${p.m}. ${p.d}.` : '';
}

export function formatShort(value) {
  const p = parts(value);
  return p ? `${p.m}. ${p.d}.` : '';
}

export function formatLong(value) {
  const p = parts(value);
  return p ? `${p.y}년 ${p.m}월 ${p.d}일` : '';
}

export function toIsoDate(value) {
  const p = parts(value);
  if (!p) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${p.y}-${pad(p.m)}-${pad(p.d)}`;
}

// 대표 소식 그림 아래 작은 영문 라벨용: 2026 AUTUMN
export function seasonLabel(value) {
  const p = parts(value);
  if (!p) return '';
  const season = p.m >= 3 && p.m <= 5 ? 'Spring' : p.m >= 6 && p.m <= 8 ? 'Summer' : p.m >= 9 && p.m <= 11 ? 'Autumn' : 'Winter';
  return `${p.y} ${season}`;
}

// 예전 이름 (다른 파일에서 쓰던 이름을 그대로 둔다)
export const formatDate = formatLong;
