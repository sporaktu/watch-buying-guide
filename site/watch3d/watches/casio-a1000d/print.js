// The printed words of the dial, drawn from looking at Casio's front picture (4x cut, 78.1 px/mm): ILLUMINATOR, bold and
// narrow and leaning; WATER and RESIST, wide; WR, wide and leaning, in its shield. Plain numbers, no three.js.
// A letter is a list of pieces [outline, ...holes] in a box one capital high, baseline y = 0. Pieces of a letter overlap: they are
// printed in one colour in one plane.
import { roundPoly } from '../../kit/geo.js';

const box = (x0, y0, x1, y1) => [[[x0, y0, 0.012], [x1, y0, 0.012], [x1, y1, 0.012], [x0, y1, 0.012]]];
// w: the letter's width. V, H: its upright and level strokes. R: the round of its corners.
const DRAW = {
  I: (w) => [box(0, 0, w, 1)],
  L: (w, V, H) => [box(0, 0, V, 1), box(0, 0, w, H)],
  T: (w, V, H) => [box(0, 1 - H, w, 1), box((w - V) / 2, 0, (w + V) / 2, 1)],
  E: (w, V, H) => [box(0, 0, V, 1), box(0, 0, w, H), box(0, (1 - H) / 2 + 0.01, w * 0.95, (1 + H) / 2 + 0.01), box(0, 1 - H, w, 1)],
  O: (w, V, H, R) => [[[[0, 0, R], [w, 0, R], [w, 1, R], [0, 1, R]], [[V, H, R - V * 0.6], [w - V, H, R - V * 0.6], [w - V, 1 - H, R - V * 0.6], [V, 1 - H, R - V * 0.6]]]],
  U: (w, V, H, R) => [[[[0, 0, R], [w, 0, R], [w, 1, 0.012], [w - V, 1, 0.012], [w - V, H, R - V * 0.6], [V, H, R - V * 0.6], [V, 1, 0.012], [0, 1, 0.012]]]],
  N: (w, V) => { const d = V * 1.12, b = 1 - V / (w - d); return [[[[0, 0, 0.012], [V, 0, 0.012], [V, b, 0.01], [w - d, 0, 0.012], [w, 0, 0.012], [w, 1, 0.012], [w - V, 1, 0.012], [w - V, 1 - b, 0.01], [d, 1, 0.012], [0, 1, 0.012]]]]; },
  M: (w, stem) => {
    const V = stem * 0.86, d = V * 1.12, e = V * 0.36, c = w / 2, b = 1 - V / (c - e), k = 1 - (c - d) / (c - e);
    return [[[[0, 0, 0.012], [V, 0, 0.012], [V, b, 0.01], [c - e, 0, 0.012], [c + e, 0, 0.012], [w - V, b, 0.01], [w - V, 0, 0.012], [w, 0, 0.012], [w, 1, 0.012], [w - d, 1, 0.012], [c, k, 0.01], [d, 1, 0.012], [0, 1, 0.012]]]];
  },
  W: (w, stem) => {
    const V = stem * 0.92, d = V * 1.12, c = w / 2, x0 = (d + c - d / 2) / 2, a = x0 - d / 2, m = 1 - (x0 - d) / a, k = (c - a - d) / a;
    return [[[[0, 1, 0.012], [a, 0, 0.012], [a + d, 0, 0.012], [c, k, 0.01], [w - a - d, 0, 0.012], [w - a, 0, 0.012], [w, 1, 0.012], [w - d, 1, 0.012], [w - a - d / 2, m, 0.01], [c + d / 2, 1, 0.012], [c - d / 2, 1, 0.012], [a + d / 2, m, 0.01], [d, 1, 0.012]]]];
  },
  A: (w, V, H) => {
    const d = V * 1.06, t = Math.max(V * 1.25, w * 0.30), s = (w - t) / 2, y0 = 0.21, y1 = y0 + H * 0.95, top = 1 - H, x = (y) => d + s * y;
    const hole = x(top) < w / 2 - 0.01 ? [[x(y1), y1, 0.01], [w - x(y1), y1, 0.01], [w - x(top), top, 0.01], [x(top), top, 0.01]] : [[x(y1), y1, 0.01], [w - x(y1), y1, 0.01], [w / 2, (w / 2 - d) / s, 0.01]];
    return [[[[0, 0, 0.012], [d, 0, 0.012], [x(y0), y0, 0.01], [w - x(y0), y0, 0.01], [w - d, 0, 0.012], [w, 0, 0.012], [w - s, 1, 0.03], [s, 1, 0.03]], hole]];
  },
  // the wide leaning R of the shield: its leg runs out slantwise from under the bowl
  r: (w, V, H, R) => {
    const y = 0.38, q = Math.max(0.04, R - V * 0.6);
    return [box(0, 0, V, 1), [[[0, y, 0.012], [w, y, R], [w, 1, R], [0, 1, 0.012]], [[V, y + H, 0.012], [w - V, y + H, q], [w - V, 1 - H, q], [V, 1 - H, 0.012]]],
      [[[w * 0.76, 0, 0.012], [w * 0.95, 0, 0.012], [w * 0.80, y + H * 0.7, 0.012], [w * 0.61, y + H * 0.7, 0.012]]]];
  },
  R: (w, V, H, R) => {
    const y = 0.37, r = Math.min(R, 0.24), q = Math.max(0.04, r - V * 0.6);
    return [box(0, 0, V, 1), [[[0, y, 0.012], [w, y, r], [w, 1, r], [0, 1, 0.012]], [[V, y + H, 0.012], [w - V, y + H, q], [w - V, 1 - H, q], [V, 1 - H, 0.012]]],
      [[[w - V * 1.02, 0, 0.012], [w, 0, 0.012], [w - 0.02, y + H * 0.2, 0.10], [w - V * 0.6, y + H * 0.8, 0.012], [w - V * 1.7, y + H * 0.8, 0.012], [w - V * 1.7, y + H * 0.1, 0.012], [w - V * 1.05, y - 0.02, 0.08]]]];
  },
  S: (w, V, H, R) => {
    const u = (1 + H) / 2, l = (1 - H) / 2, r = Math.min(R, 0.27), q = Math.max(0.04, r - H);
    return [[[[w, 0.70, 0.012], [w - V, 0.70, 0.012], [w - V, 1 - H, q], [V, 1 - H, q], [V, u, q], [w, u, r], [w, 0, r], [0, 0, r], [0, 0.30, 0.012], [V, 0.30, 0.012], [V, H, q], [w - V, H, q], [w - V, l, q], [0, l, r], [0, 1, r], [w, 1, r]]]];
  },
};

// Each letter: [character, x from, x to] in capitals from the word's left edge at the baseline [R]. box: where the word
// stands on the dial, mm [x0, y0, x1, y1]: the word is fitted to it exactly.
export const WORDS = [
  { text: 'ILLUMINATOR', lean: 14, V: 0.235, H: 0.18, R: 0.27, box: [0.22, 7.26, 8.62, 8.18],
    at: [['I', 0, 0.235], ['L', 0.54, 1.07], ['L', 1.24, 1.78], ['U', 1.98, 2.62], ['M', 2.86, 3.82], ['I', 4.13, 4.365], ['N', 4.56, 5.30], ['A', 5.57, 6.40], ['T', 6.36, 7.02], ['O', 7.22, 7.92], ['R', 8.20, 8.89]] },
  { text: 'WATER', lean: 0, V: 0.205, H: 0.16, R: 0.24, box: [-6.77, -8.70, -2.52, -8.00],
    at: [['W', 0, 1.83], ['A', 1.81, 2.90], ['T', 2.87, 3.76], ['E', 4.01, 4.80], ['R', 5.13, 6.09]] },
  { text: 'RESIST', lean: 0, V: 0.205, H: 0.16, R: 0.24, box: [2.25, -8.70, 6.59, -8.00],
    at: [['R', 0, 0.97], ['E', 1.29, 2.08], ['S', 2.28, 3.30], ['I', 3.545, 3.75], ['S', 3.99, 5.05], ['T', 5.23, 6.14]] },
  { text: 'WR', lean: 12, V: 0.25, H: 0.17, R: 0.26, box: [-1.38, -8.68, 1.24, -8.00],   // [R] 1.32 and 1.18 wide, 0.68 tall
    at: [['W', 0, 1.74], ['r', 1.98, 3.58]] },
];
// The shield: outside 3.78 x 1.25, its line 0.14 thick; the sides are straight for 0.80 and the cut runs in 0.54 [R].
const SHIELD = { x0: -2.01, x1: 1.77, y0: -8.955, y1: -7.705, line: 0.14, cutY: 0.45, cutX: 0.54 };

/** Every printed piece in mm on the dial: [{ word, piece: [outline, ...holes] }]. */
export function printed() {
  const out = [];
  for (const { text, lean, V, H, R, box: b, at } of WORDS) {
    const tan = Math.tan(lean * Math.PI / 180), list = [];
    for (const [ch, x0, x1] of at) for (const piece of DRAW[ch](x1 - x0, V, H, R)) list.push(piece.map(line => roundPoly(line, 0, 6).map(([x, y]) => [x + x0 + y * tan, y])));
    const xs = list.flat(2).map(p => p[0]), lo = Math.min(...xs), k = (b[2] - b[0]) / (Math.max(...xs) - lo);
    for (const piece of list) out.push({ word: text, piece: piece.map(line => line.map(([x, y]) => [b[0] + (x - lo) * k, b[1] + y * (b[3] - b[1])])) });
  }
  const s = SHIELD, ring = (d, r) => {      // d inside the outer line; the cut moves in by d as the sides do
    const l = Math.hypot(s.cutX, s.cutY), nx = s.cutY / l, ny = s.cutX / l, X0 = s.x0 + d, X1 = s.x1 - d, Y0 = s.y0 + d, Y1 = s.y1 - d;
    const c = nx * s.cutX + d, yAt = s.y0 + (c - nx * d) / ny, xIn = (c - ny * d) / nx;     // on the cut: nx (x - x0) + ny (y - y0) = c
    return roundPoly([[s.x0 + xIn, Y0, r], [s.x1 - xIn, Y0, r], [X1, yAt, r], [X1, Y1, r * 1.3], [X0, Y1, r * 1.3], [X0, yAt, r]], 0.1, 6);
  };
  out.push({ word: 'shield', piece: [ring(0, 0.16), ring(s.line, 0.06)] });
  return out;
}
