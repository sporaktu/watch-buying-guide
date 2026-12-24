// The calibre's engraved words as single strokes, the way Patek's engraving machine draws them: one groove a stroke, every I with its two bars, the letters set
// one by one. Read off the maker's straight picture and the macros of the bridges. No three.js.
//   words(text, cap, place)  strokes in mm; place(i) gives [u, v, turn in degrees] for the middle of character i
const arc = (x, y, rx, ry, a, b, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [x + rx * Math.cos(t), y + ry * Math.sin(t)]; });
// each in a box one cap high, its middle at (0, 0)
const bowl = (y0, y1, x0 = -0.26, x1 = 0.27) => { const r = (y1 - y0) / 2; return [[x0, y1], ...arc(x1 - r * 0.95, (y0 + y1) / 2, r * 0.95, r, 90, -90), [x0, y0]]; };
const O = arc(0, 0, 0.29, 0.5, 90, 450, 24), THREE_ = [...arc(0, 0.25, 0.24, 0.25, 150, -90, 9), ...arc(0, -0.24, 0.27, 0.26, 90, -150, 10)];
const S = [...arc(0, 0.25, 0.25, 0.25, 25, 270, 10), ...arc(0, -0.25, 0.27, 0.25, 90, -155, 10)];
export const GLYPHS = {
  A: [[[-0.31, -0.5], [0, 0.5], [0.31, -0.5]], [[-0.2, -0.16], [0.2, -0.16]]],
  C: [arc(0.02, 0, 0.29, 0.5, 48, 312, 16)],
  D: [[[-0.25, -0.5], [-0.25, 0.5], [0, 0.5], ...arc(0, 0, 0.28, 0.5, 90, -90, 12), [-0.25, -0.5]]],
  E: [[[0.27, 0.5], [-0.25, 0.5], [-0.25, -0.5], [0.27, -0.5]], [[-0.25, 0.02], [0.17, 0.02]]],
  G: [[...arc(0.02, 0, 0.29, 0.5, 48, 335, 18), [0.29, -0.05], [0.06, -0.05]]],
  H: [[[-0.27, 0.5], [-0.27, -0.5]], [[0.27, 0.5], [0.27, -0.5]], [[-0.27, 0], [0.27, 0]]],
  I: [[[0, 0.5], [0, -0.5]], [[-0.19, 0.5], [0.19, 0.5]], [[-0.19, -0.5], [0.19, -0.5]]],
  J: [[[-0.02, 0.5], [0.26, 0.5]], [[0.14, 0.5], [0.14, -0.26], ...arc(-0.08, -0.26, 0.22, 0.24, 0, -165, 8)]],
  K: [[[-0.25, 0.5], [-0.25, -0.5]], [[0.28, 0.5], [-0.25, -0.06]], [[-0.07, 0.13], [0.29, -0.5]]],
  L: [[[-0.23, 0.5], [-0.23, -0.5], [0.28, -0.5]]],
  M: [[[-0.3, -0.5], [-0.3, 0.5], [0, -0.1], [0.3, 0.5], [0.3, -0.5]]],
  N: [[[-0.27, -0.5], [-0.27, 0.5], [0.27, -0.5], [0.27, 0.5]]],
  O: [O], 0: [O],
  P: [[[-0.26, -0.5], ...bowl(-0.02, 0.5)]],
  R: [[[-0.26, -0.5], ...bowl(0, 0.5)], [[0.02, 0], [0.28, -0.5]]],
  S: [S],
  T: [[[-0.3, 0.5], [0.3, 0.5]], [[0, 0.5], [0, -0.5]]],
  U: [[[-0.27, 0.5], [-0.27, -0.22], ...arc(0, -0.22, 0.27, 0.28, 180, 360, 10), [0.27, 0.5]]],
  V: [[[-0.29, 0.5], [0, -0.5], [0.29, 0.5]]],
  W: [[[-0.34, 0.5], [-0.17, -0.5], [0, 0.25], [0.17, -0.5], [0.34, 0.5]]],
  X: [[[-0.28, 0.5], [0.28, -0.5]], [[0.28, 0.5], [-0.28, -0.5]]],
  Y: [[[-0.29, 0.5], [0, 0.02], [0.29, 0.5]], [[0, 0.02], [0, -0.5]]],
  '-': [[[-0.17, 0], [0.17, 0]]],
  1: [[[-0.2, 0.27], [0.04, 0.5], [0.04, -0.5]], [[-0.21, -0.5], [0.29, -0.5]]],
  2: [[...arc(0, 0.24, 0.26, 0.26, 165, -35, 10), [-0.28, -0.5], [0.28, -0.5]]],
  3: [THREE_],
  4: [[[0.1, -0.5], [0.1, 0.5], [-0.28, -0.2], [0.28, -0.2]]],
  5: [[[0.24, 0.5], [-0.17, 0.5], [-0.22, 0.05], ...arc(0, -0.19, 0.27, 0.31, 125, -150, 12)]],
  6: [[...arc(0.05, 0.1, 0.32, 0.4, 62, 180, 9), [-0.27, -0.2], ...arc(0, -0.22, 0.27, 0.28, 180, 540, 18)]],
  7: [[[-0.27, 0.5], [0.27, 0.5], [-0.09, -0.5]]],
  8: [[...arc(0, 0.26, 0.22, 0.24, -90, 270, 16)], [...arc(0, -0.24, 0.27, 0.26, 90, 450, 18)]],
  9: [[...arc(-0.05, -0.1, 0.32, 0.4, 242, 360, 9), [0.27, 0.2], ...arc(0, 0.22, 0.27, 0.28, 0, 360, 18)]],
};
export function words(text, cap, place) {
  const out = [];
  [...text].forEach((ch, i) => {
    if (ch === ' ') return;
    const g = GLYPHS[ch]; if (!g) throw new Error(`no letter ${ch}`);
    const [u, v, deg] = place(i), c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180);
    for (const l of g) out.push(l.map(([x, y]) => [u + cap * (x * c - y * s), v + cap * (x * s + y * c)]));
  });
  return out;
}
/** Letters standing on a circle about the calibre's middle, at these angles from the top (or, foot outwards, from the bottom), degrees. */
export const round = (r, degs) => (i) => { const a = degs[i] * Math.PI / 180; return [r * Math.sin(a), r * Math.cos(a), -degs[i]]; };
export const roundFoot = (r, first, last, n) => (i) => { const d = first + (last - first) * i / (n - 1), a = d * Math.PI / 180; return [r * Math.sin(a), -r * Math.cos(a), d]; };
/** Letters along a gentle bend through three points. */
export const bend = (a, m, b, n) => (i) => {
  const t = i / (n - 1), k = [0, 1].map((j) => 2 * m[j] - (a[j] + b[j]) / 2), p = [0, 1].map((j) => (1 - t) ** 2 * a[j] + 2 * t * (1 - t) * k[j] + t * t * b[j]), d = [0, 1].map((j) => (1 - t) * (k[j] - a[j]) + t * (b[j] - k[j]));
  return [p[0], p[1], Math.atan2(d[1], d[0]) * 180 / Math.PI];
};
