// [View · 홀] 사진이 없을 때 쓰는 그림(SVG)과 작은 아이콘.
// 그림은 mockup/home.html 시안의 SVG를 그대로 옮긴 것이다.
// 보안: innerHTML 없이 요소를 하나씩 만든다.

const NS = 'http://www.w3.org/2000/svg';
let uid = 0; // 한 화면에 그림이 여러 개여도 그라데이션 이름이 겹치지 않게

// s('rect', { width: 10 }, [자식들]) 처럼 SVG 요소를 만든다.
function s(tag, attrs = {}, children = []) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  for (const child of children) node.append(child);
  return node;
}

function gradient(id, stops, attrs = { x1: 0, y1: 0, x2: 1, y2: 1 }) {
  return s('linearGradient', { id, ...attrs },
    stops.map(([offset, color, opacity]) =>
      s('stop', { offset, 'stop-color': color, ...(opacity !== undefined && { 'stop-opacity': opacity }) })));
}

function rects(list, attrs) {
  return list.map(([x, y, width, height, rx = 2]) => s('rect', { x, y, width, height, rx, ...attrs }));
}

// ───────── 대표 소식 그림: 새벽 하늘 + 해 + 캠퍼스 건물 ─────────
export function featuredArt() {
  const n = ++uid;
  const id = (name) => `${name}-${n}`;

  return s('svg', { viewBox: '0 0 720 334', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' }, [
    s('defs', {}, [
      gradient(id('sky'), [['0%', '#fffdf8'], ['48%', '#fdf6e6'], ['100%', '#f8e3ba']], { x1: 0, y1: 0, x2: 0.35, y2: 1 }),
      s('radialGradient', { id: id('sun'), cx: '50%', cy: '50%', r: '50%' }, [
        s('stop', { offset: '0%', 'stop-color': '#fbbf24', 'stop-opacity': 0.8 }),
        s('stop', { offset: '52%', 'stop-color': '#f59e0b', 'stop-opacity': 0.24 }),
        s('stop', { offset: '100%', 'stop-color': '#f59e0b', 'stop-opacity': 0 }),
      ]),
      gradient(id('hill'), [['0%', '#111827', 0.07], ['100%', '#111827', 0.015]], { x1: 0, y1: 0, x2: 0, y2: 1 }),
      gradient(id('fade'), [['0%', '#fdf6e6', 0], ['100%', '#fdf6e6', 0.85]], { x1: 0, y1: 0, x2: 0, y2: 1 }),
      s('pattern', { id: id('dots'), width: 16, height: 16, patternUnits: 'userSpaceOnUse' }, [
        s('circle', { cx: 1.4, cy: 1.4, r: 1.1, fill: '#111827', opacity: 0.1 }),
      ]),
    ]),
    s('rect', { width: 720, height: 334, fill: `url(#${id('sky')})` }),
    s('circle', { cx: 556, cy: 112, r: 185, fill: `url(#${id('sun')})` }),
    s('circle', { cx: 556, cy: 112, r: 44, fill: '#f59e0b', opacity: 0.42 }),
    s('g', { stroke: '#f59e0b', 'stroke-width': 1.1, opacity: 0.22, fill: 'none' }, [
      s('path', { d: 'M0 244 Q 150 216 300 244 T 600 238 T 900 246' }),
      s('path', { d: 'M0 272 Q 150 244 300 272 T 600 266 T 900 274' }),
      s('path', { d: 'M0 300 Q 150 272 300 300 T 600 294 T 900 302' }),
    ]),
    s('g', { fill: '#111827', opacity: 0.09 }, rects([
      [86, 196, 52, 82], [144, 214, 34, 64], [184, 204, 64, 74], [254, 222, 40, 56],
      [470, 208, 46, 70], [522, 224, 30, 54], [558, 214, 38, 64],
    ])),
    s('g', { fill: '#f59e0b', opacity: 0.5 }, rects([
      [96, 212, 7, 7, 1.5], [110, 212, 7, 7, 1.5], [96, 228, 7, 7, 1.5], [196, 220, 7, 7, 1.5],
      [210, 220, 7, 7, 1.5], [480, 224, 6, 6, 1.5], [492, 224, 6, 6, 1.5],
    ])),
    s('path', { d: 'M0 334 L0 288 Q 120 258 250 286 T 520 282 Q 630 278 720 292 L720 334Z', fill: `url(#${id('hill')})` }),
    s('g', { fill: '#111827', opacity: 0.16 }, [
      s('rect', { x: 612, y: 248, width: 5, height: 32, rx: 2.5 }),
      s('circle', { cx: 614.5, cy: 243, r: 10 }),
      s('rect', { x: 646, y: 256, width: 4.5, height: 24, rx: 2.25 }),
      s('circle', { cx: 648, cy: 252, r: 8 }),
    ]),
    s('rect', { x: 0, y: 0, width: 150, height: 334, fill: `url(#${id('dots')})`, opacity: 0.6 }),
    s('rect', { x: 0, y: 250, width: 720, height: 84, fill: `url(#${id('fade')})` }),
  ]);
}

// ───────── 카드 위 88px 그림: 종류마다 색과 모양이 다르다 ─────────
const CARD_ART = {
  campus: (g) => [
    s('rect', { width: 400, height: 110, fill: g('#fef3c7', '#fffbeb') }),
    s('g', { stroke: '#f59e0b', opacity: 0.32, fill: 'none', 'stroke-width': 1.2 }, [
      s('path', { d: 'M-20 92 Q 80 62 180 88 T 420 84' }),
      s('path', { d: 'M-20 112 Q 80 82 180 108 T 420 104' }),
    ]),
    s('circle', { cx: 316, cy: 34, r: 22, fill: '#fbbf24', opacity: 0.45 }),
  ],
  center: (g) => [
    s('rect', { width: 400, height: 110, fill: g('#e0f2fe', '#f8fafc') }),
    s('g', { fill: '#0c4a6e', opacity: 0.18 }, rects([[46, 46, 58, 64, 3], [120, 30, 44, 80, 3], [182, 54, 66, 56, 3], [264, 38, 40, 72, 3]])),
    s('g', { fill: '#f59e0b', opacity: 0.55 }, rects([[58, 60, 10, 10], [132, 44, 9, 9], [196, 68, 10, 10], [276, 52, 9, 9]])),
  ],
  nazareth: (g) => [
    s('rect', { width: 400, height: 110, fill: g('#ede9fe', '#faf8ff') }),
    s('g', { stroke: '#5b21b6', opacity: 0.22, fill: 'none', 'stroke-width': 1.4 }, [
      s('circle', { cx: 150, cy: 55, r: 17 }),
      s('circle', { cx: 232, cy: 42, r: 12 }),
      s('circle', { cx: 262, cy: 80, r: 9 }),
      s('path', { d: 'M167 55h53M167 58l62 22' }),
    ]),
    s('circle', { cx: 330, cy: 28, r: 26, fill: '#fbbf24', opacity: 0.3 }),
  ],
  prayer: (g) => [
    s('rect', { width: 400, height: 110, fill: g('#ffe4e6', '#fff8f8') }),
    s('g', { stroke: '#9f1239', opacity: 0.2, fill: 'none', 'stroke-width': 1.3 }, [
      s('circle', { cx: 200, cy: 62, r: 16 }),
      s('circle', { cx: 200, cy: 62, r: 30 }),
      s('circle', { cx: 200, cy: 62, r: 46 }),
    ]),
    s('circle', { cx: 318, cy: 30, r: 20, fill: '#fbbf24', opacity: 0.35 }),
  ],
  event: (g) => [
    s('rect', { width: 400, height: 110, fill: g('#dcfce7', '#f7fdf9') }),
    s('g', { fill: '#14532d', opacity: 0.18 }, rects([[46, 46, 58, 64, 3], [120, 30, 44, 80, 3], [182, 54, 66, 56, 3], [264, 38, 40, 72, 3]])),
    s('g', { fill: '#f59e0b', opacity: 0.55 }, rects([[58, 60, 10, 10], [132, 44, 9, 9], [196, 68, 10, 10], [276, 52, 9, 9]])),
  ],
};

export function cardArt(category) {
  const draw = CARD_ART[category] ?? CARD_ART.campus;
  const defs = s('defs');
  const g = (from, to) => {
    const id = `cv-${++uid}`;
    defs.append(gradient(id, [['0%', from], ['100%', to]]));
    return `url(#${id})`;
  };
  const shapes = draw(g);
  return s('svg', { viewBox: '0 0 400 110', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, [defs, ...shapes]);
}

// ───────── 작은 아이콘 ─────────
export function arrowIcon(size = 14) {
  return s('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' }, [
    s('path', {
      d: 'M3 8h9M8.5 4l4 4-4 4',
      stroke: 'currentColor',
      'stroke-width': 1.7,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }),
  ]);
}

export function brandMarkIcon() {
  return s('svg', { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true' }, [
    s('path', {
      d: 'M12 3.2v6.1M12 14.7v6.1M3.2 12h6.1M14.7 12h6.1',
      stroke: '#111827',
      'stroke-width': 2.1,
      'stroke-linecap': 'round',
    }),
    s('circle', { cx: 12, cy: 12, r: 2.4, fill: '#111827' }),
  ]);
}
