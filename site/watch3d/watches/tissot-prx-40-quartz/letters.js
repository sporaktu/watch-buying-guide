// The watch's lettering, drawn for this watch from Tissot's pictures. No three.js and no canvas here.
//   Outlines, to be filled on the dial or cut into steel: WORDMARK ('TISSOT'), YEAR ('1853'), PRX, CROWN_T. Each is a list of
//   { outline, holes } in cap heights: x centred on 0, y from 0 (baseline) to 1. The dial, the back and the clasp carry the
//   same TISSOT and 1853. (The logo on Tissot's web page is a later, heavier cut and is not used.)
//   Centre lines for the plain sans of the back's ring and of SWISS MADE: textLines(), arcLines(), widthOf(); swissMark().
const DEG = Math.PI / 180;

/** A smooth line through points (centripetal enough for letters: Catmull-Rom), n pieces a span; points may carry a third number, the stroke's width there. */
function smooth(p, n = 8, closed = false) {
  const N = p.length, out = [], at = (i) => (closed ? p[(i + N) % N] : p[Math.max(0, Math.min(N - 1, i))]), spans = closed ? N : N - 1;
  for (let i = 0; i < spans; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) { const t = k / n; out.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); }
  }
  if (!closed) out.push([...p[N - 1]]);
  return out;
}
/** The outline of a stroke along points [x, y, width]. cap 'flat' cuts its ends level (as TISSOT's S is), 'round' rounds them. */
function ribbon(p, cap = 'flat') {
  const L = [], R = [], n = p.length;
  p.forEach(([x, y, w], i) => {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
    if (cap === 'flat' && (i === 0 || i === n - 1)) { nx = Math.sign(nx); ny = 0; }
    L.push([x + nx * w / 2, y + ny * w / 2]); R.push([x - nx * w / 2, y - ny * w / 2]);
  });
  const end = (i, j) => {
    if (cap !== 'round') return [];
    const [x, y, w] = p[i], a = Math.atan2(y - p[j][1], x - p[j][0]);
    return [-60, -30, 0, 30, 60].map(d => [x + w / 2 * Math.cos(a + d * DEG), y + w / 2 * Math.sin(a + d * DEG)]);
  };
  return [...R, ...end(n - 1, n - 2), ...L.reverse(), ...end(0, 1)];
}
const oval = (cx, cy, rx, ry, a0 = 0, a1 = 360, n = 48) => Array.from({ length: n }, (_, i) => { const a = (a0 + (a1 - a0) * i / (Math.abs(a1 - a0) === 360 ? n : n - 1)) * DEG; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const at = (dx, s) => ({ outline: s.outline.map(([x, y]) => [x + dx, y]), holes: (s.holes || []).map(h => h.map(([x, y]) => [x + dx, y])) });
/** Corners rounded: each [x, y, r]; r left out is a sharp corner. */
const rounded = (pts, n = 5) => pts.flatMap(([x, y, r], i) => {
  if (!r) return [[x, y]];
  const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], u = [a[0] - x, a[1] - y], v = [b[0] - x, b[1] - y], lu = Math.hypot(...u), lv = Math.hypot(...v);
  const p = [x + u[0] / lu * r, y + u[1] / lu * r], q = [x + v[0] / lv * r, y + v[1] / lv * r];
  return Array.from({ length: n + 1 }, (_, k) => { const t = k / n, s = 1 - t; return [s * s * p[0] + 2 * s * t * x + t * t * q[0], s * s * p[1] + 2 * s * t * y + t * t * q[1]]; });
});

// --- TISSOT: 47 px to a cap on the maker's front picture; every edge below was read off its rows (m: widths in caps) ---
const T = { outline: [[0, 1], [0, 0.845], [0.464, 0.845], [0.464, 0], [0.664, 0], [0.664, 0.845], [1.128, 0.845], [1.128, 1]].reverse() };
const I = { outline: [[0, 0], [0.2, 0], [0.2, 1], [0, 1]] };
const S = { outline: ribbon(smooth([[0.722, 0.69, 0.235], [0.655, 0.845, 0.2], [0.425, 0.942, 0.142], [0.175, 0.862, 0.205], [0.118, 0.73, 0.225], [0.235, 0.6, 0.215], [0.475, 0.505, 0.2], [0.68, 0.405, 0.22], [0.742, 0.27, 0.23], [0.65, 0.125, 0.205], [0.42, 0.057, 0.142], [0.17, 0.155, 0.2], [0.1, 0.345, 0.215]])) };
const O = { outline: oval(0.517, 0.5, 0.517, 0.515), holes: [oval(0.517, 0.5, 0.31, 0.385)] };
export const WORDMARK = [[0, T], [1.266, I], [1.65, S], [2.632, S], [3.553, O], [4.585, T]].map(([x, s]) => at(x - 2.857, s));

// --- 1853: soft-ended numerals; 36 px high on the same picture, their left edges at 0, 25, 58 and 90 px ---
const W = 0.2, line = (p) => ribbon(p.map(([x, y]) => [x, y, W]), 'round'), c = W / 2;
const one = [{ outline: ribbon([[c, 0.79, W], [0.28, 0.9, W]], 'round') }, { outline: line([[0.3, 0.905], [0.3, c]]) }];
const eight = [{ outline: oval(0.32, 0.735, 0.285, 0.265), holes: [oval(0.32, 0.735, 0.118, 0.11)] }, { outline: oval(0.32, 0.3, 0.33, 0.3), holes: [oval(0.32, 0.29, 0.15, 0.128)] }];
const five = [{ outline: line([[0.54, 1 - c], [0.23, 1 - c]]) }, { outline: line([[0.23, 1 - c], [0.15, 0.56]]) }, { outline: line(smooth([[0.15, 0.545], [0.33, 0.585], [0.5, 0.48], [0.535, 0.31], [0.45, 0.155], [0.28, c], [c, 0.135]], 6)) }];
const three = [{ outline: line(smooth([[0.1, 0.875], [0.28, 0.905], [0.45, 0.83], [0.45, 0.66], [0.33, 0.565], [0.22, 0.545]], 6)) }, { outline: line(smooth([[0.22, 0.545], [0.42, 0.5], [0.52, 0.34], [0.46, 0.17], [0.27, c], [c, 0.13]], 6)) }];
export const YEAR = [[0, one], [0.695, eight], [1.62, five], [2.52, three]].flatMap(([x, g]) => g.map(s => at(x - 1.575, s)));

// --- PRX: slanted, squared; 37 px high on the same picture ---
const px = (list) => list.map(([x, y, r]) => [(x - 440) / 214.6, (740 - y) / 228, r ? r / 220 : 0]);
export const PRX = [
  { outline: rounded(px([[25, 740], [78, 740], [92, 655], [268, 655, 34], [250, 512, 28], [62, 512]])), holes: [px([[112, 565], [211, 565], [218, 603], [105, 603]])] },
  { outline: rounded(px([[317, 740], [370, 740], [385, 655], [440, 655], [475, 740], [528, 740], [495, 655], [560, 655, 34], [540, 512, 28], [355, 512]])), holes: [px([[402, 565], [501, 565], [508, 603], [396, 603]])] },
  { outline: px([[590, 740], [655, 740], [719, 652], [785, 740], [855, 740], [754, 604], [822, 512], [762, 512], [720, 562], [685, 512], [622, 512], [688, 604]]) },
];

/** The raised letter on the crown: a plain bold T, x centred, y centred too. */
export const CROWN_T = [{ outline: [[-0.5, 0.5], [-0.5, 0.27], [-0.13, 0.27], [-0.13, -0.5], [0.13, -0.5], [0.13, 0.27], [0.5, 0.27], [0.5, 0.5]].reverse() }];

// --- the plain sans: [width, ...centre lines], capitals from y 0 to 1. A line whose last point is its first is closed. ---
const bow = (cx, cy, rx, ry, a0, a1, n = Math.max(5, Math.ceil(Math.abs(a1 - a0) / 15))) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const G = {
  A: [0.7, [[0, 0], [0.35, 1], [0.7, 0]], [[0.13, 0.33], [0.57, 0.33]]],
  B: [0.58, [[0, 0], [0, 1], [0.32, 1], ...bow(0.32, 0.765, 0.22, 0.235, 75, -75), [0.32, 0.53], [0, 0.53]], [[0.32, 0.53], ...bow(0.33, 0.265, 0.25, 0.265, 75, -75), [0.32, 0], [0, 0]]],
  C: [0.68, bow(0.36, 0.5, 0.36, 0.5, 42, 318)],
  D: [0.64, [[0, 0], [0, 1], [0.26, 1], ...bow(0.26, 0.5, 0.38, 0.5, 75, -75), [0.26, 0], [0, 0]]],
  E: [0.55, [[0.55, 1], [0, 1], [0, 0], [0.55, 0]], [[0, 0.53], [0.5, 0.53]]],
  H: [0.63, [[0, 0], [0, 1]], [[0.63, 0], [0.63, 1]], [[0, 0.53], [0.63, 0.53]]],
  I: [0, [[0, 0], [0, 1]]],
  L: [0.5, [[0, 1], [0, 0], [0.5, 0]]],
  M: [0.74, [[0, 0], [0, 1], [0.37, 0.05], [0.74, 1], [0.74, 0]]],
  N: [0.63, [[0, 0], [0, 1], [0.63, 0], [0.63, 1]]],
  P: [0.57, [[0, 0], [0, 1], [0.32, 1], ...bow(0.32, 0.725, 0.25, 0.275, 75, -75), [0.32, 0.45], [0, 0.45]]],
  R: [0.62, [[0, 0], [0, 1], [0.34, 1], ...bow(0.34, 0.735, 0.24, 0.265, 75, -75), [0.34, 0.47], [0, 0.47]], [[0.3, 0.47], [0.62, 0]]],
  S: [0.6, [...bow(0.3, 0.745, 0.255, 0.255, 22, 250), ...bow(0.3, 0.265, 0.29, 0.265, 72, -162)]],
  T: [0.66, [[0, 1], [0.66, 1]], [[0.33, 1], [0.33, 0]]],
  V: [0.68, [[0, 1], [0.34, 0], [0.68, 1]]],
  W: [0.95, [[0, 1], [0.23, 0], [0.475, 0.97], [0.72, 0], [0.95, 1]]],
  Y: [0.66, [[0, 1], [0.33, 0.44], [0.66, 1]], [[0.33, 0.44], [0.33, 0]]],
  0: [0.5, bow(0.25, 0.5, 0.25, 0.5, 90, 450)],
  1: [0.25, [[0, 0.76], [0.14, 0.84], [0.25, 1], [0.25, 0]]],
  2: [0.5, [...bow(0.25, 0.73, 0.235, 0.27, 165, -30), [0.1, 0.17], [0, 0], [0.5, 0]]],
  3: [0.5, [...bow(0.24, 0.765, 0.205, 0.235, 160, -80)], bow(0.24, 0.265, 0.255, 0.265, 85, -160)],
  4: [0.55, [[0.42, 0], [0.42, 1], [0, 0.25], [0.55, 0.25]]],
  7: [0.5, [[0, 0.98], [0.5, 0.98], [0.28, 0.55], [0.17, 0]]],
  8: [0.5, bow(0.25, 0.77, 0.205, 0.23, -90, 270), bow(0.25, 0.27, 0.25, 0.27, 90, 450)],
  9: [0.5, bow(0.25, 0.68, 0.245, 0.32, 0, 360), bow(0.05, 0.62, 0.445, 0.62, 8, -72)],
  a: [0.46, [...bow(0.23, 0.52, 0.21, 0.2, 155, 0), [0.44, 0]], [[0.44, 0.42], ...bow(0.2, 0.2, 0.2, 0.2, 80, 280), [0.32, 0.03], [0.44, 0.16]]],
  b: [0.46, [[0, 0], [0, 1]], bow(0.23, 0.36, 0.23, 0.36, 180, -180)],
  f: [0.28, [[0.28, 0.99], [0.17, 0.97], [0.12, 0.84], [0.12, 0]], [[0, 0.7], [0.26, 0.7]]],
  m: [0.74, [[0, 0], [0, 0.72]], [[0, 0.5], ...bow(0.19, 0.52, 0.18, 0.2, 150, 0), [0.37, 0]], [[0.37, 0.5], ...bow(0.56, 0.52, 0.18, 0.2, 150, 0), [0.74, 0]]],
  r: [0.26, [[0, 0], [0, 0.72]], [[0, 0.5], [0.08, 0.66], [0.26, 0.71]]],
  t: [0.28, [[0.12, 0.92], [0.12, 0.12], [0.17, 0.01], [0.28, 0.01]], [[0, 0.7], [0.26, 0.7]]],
  '(': [0.2, bow(0.55, 0.4, 0.55, 0.62, 128, 232)],
  ')': [0.2, bow(-0.35, 0.4, 0.55, 0.62, 52, -52)],
  '/': [0.27, [[0, 0], [0.27, 1]]],
  '-': [0.3, [[0, 0.4], [0.3, 0.4]]],
  ' ': [0.28],
};
const glyph = (ch) => { if (!G[ch]) throw new Error(`letters: no "${ch}"`); return G[ch]; };
/** The dial's SWISS MADE is the same plain sans in a wider cut: [R] each letter's width on the maker's front picture. */
export const DIAL_WIDE = { S: 1.47, W: 1.31, M: 1.3, A: 1.2, D: 1.25, E: 1.3 };
export const widthOf = (text) => [...text].reduce((s, ch) => s + glyph(ch)[0], 0);

/** Centre lines of a line of text in mm, capitals `cap` high from y = 0, spread to `width` over all (from the first letter's
 *  left centre line to the last one's right), centred on x = 0. wide: how much wider than the back's narrow sans each letter is. */
export function textLines(text, cap, width, wide = {}) {
  const k = (ch) => wide[ch] || 1, inked = [...text].reduce((n, ch) => n + glyph(ch)[0] * k(ch), 0), gap = (width - inked * cap) / Math.max(1, text.length - 1), out = [];
  let x = -width / 2;
  for (const ch of text) { for (const s of glyph(ch).slice(1)) out.push(s.map(([a, b]) => [x + a * k(ch) * cap, b * cap])); x += glyph(ch)[0] * k(ch) * cap + gap; }
  return out;
}
/**
 * The same wrapped round a circle. from, to: clock angles in degrees (clockwise from 12) of the text's first and last edge as it is
 * read; foot: the radius its baseline stands on. to > from reads clockwise with the tops outward; to < from the other way, tops inward.
 */
export function arcLines(text, cap, foot, from, to, wide) {
  const out = to > from ? 1 : -1, mid = (foot + out * cap / 2), width = Math.abs(to - from) * DEG * mid, a0 = (from + to) / 2;
  return textLines(text, cap, width, wide).map(s => s.map(([x, y]) => { const a = a0 * DEG + out * x / mid, r = foot + out * y; return [r * Math.sin(a), r * Math.cos(a)]; }));
}
/** The squarish SM (Swiss Made) mark of the back's ring as centre lines, cap 1 from y = 0, x centred, 1.52 wide: the M hangs from the top and its right leg is short. */
export const swissMark = () => [
  [[-0.02, 0.72], [-0.05, 0.93], [-0.16, 0.98], [-0.58, 0.98], [-0.7, 0.86], [-0.7, 0.66], [-0.58, 0.55], [-0.14, 0.49], [-0.02, 0.38], [-0.02, 0.16], [-0.14, 0.02], [-0.6, 0.02], [-0.76, 0.12], [-0.74, 0.3]],
  [[0.22, 0.05], [0.22, 0.96], [0.5, 0.52], [0.76, 0.86], [0.76, 0.34]],
];
