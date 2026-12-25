// Everything printed on the plate as outlines in mm from the plate's middle, drawn letter by letter from looking at Casio's three-quarter pictures of the
// ABL-100WE-1A and the ABL-100WEG-9A laid flat (62 px a mm) [R]. Plain numbers, no three.js: node checks them.
//
// Places. The two flat pictures do not lie alike: the thin line, which is the plate's own middle, stands 0.14 to the left in the steel one and 0.18 to the right
// in the gold one. So each word was read against that line in both, and the mean taken; the two then agree to 0.05, STEP TRACKER to 0.16.
import { roundPoly } from '../../kit/geo.js';

const e = 0.03;      // the ink rounds every corner a little
const box = (x0, y0, x1, y1) => [[[x0, y0, e], [x1, y0, e], [x1, y1, e], [x0, y1, e]]];
const inner = (s) => s.q ?? Math.max(0.05, s.R - s.V * 0.75);

// A letter is a list of pieces [outline, ...holes], one capital high, standing on y = 0 from x = 0 to w. Pieces overlap: they are one ink. s: the word's style:
// V, H the upright and level strokes, R and q the round of the corners outside and in; the rest are heights and widths single letters need.
const DRAW = {
  I: (w) => [box(0, 0, w, 1)],
  L: (w, s) => [box(0, 0, s.V, 1), box(0, 0, w, s.H)],
  T: (w, s) => [box(0, 1 - s.H, w, 1), box((w - s.V) / 2, 0, (w + s.V) / 2, 1)],
  E: (w, s) => [box(0, 0, s.V, 1), box(0, 0, w, s.H), box(0, 0.505 - s.H * 0.46, w * 0.94, 0.505 + s.H * 0.46), box(0, 1 - s.H, w, 1)],
  H: (w, s) => [box(0, 0, s.V, 1), box(w - s.V, 0, w, 1), box(0, 0.53 - s.H / 2, w, 0.53 + s.H / 2)],
  O: (w, s) => [[[[0, 0, s.R], [w, 0, s.R], [w, 1, s.R], [0, 1, s.R]], [[s.V, s.H, inner(s)], [w - s.V, s.H, inner(s)], [w - s.V, 1 - s.H, inner(s)], [s.V, 1 - s.H, inner(s)]]]],
  D: (w, s) => [[[[0, 0, e], [w, 0, s.R], [w, 1, s.R], [0, 1, e]], [[s.V, s.H, e], [w - s.V, s.H, inner(s)], [w - s.V, 1 - s.H, inner(s)], [s.V, 1 - s.H, e]]]],
  C: (w, s) => { const { V, H, R } = s, q = inner(s), [lo, hi] = s.gap || [0.40, 0.655]; return [[[[w, lo, e], [w - V, lo, e], [w - V, H, q], [V, H, q], [V, 1 - H, q], [w - V, 1 - H, q], [w - V, hi, e], [w, hi, e], [w, 1, R], [0, 1, R], [0, 0, R], [w, 0, R]]]]; },
  G: (w, s) => { const { V, H, R } = s, q = inner(s); return [[[[0, 0, R], [w, 0, R], [w, 0.53, e], [w * 0.47, 0.53, e], [w * 0.47, 0.53 - H * 0.9, e], [w - V, 0.53 - H * 0.9, e], [w - V, H, q], [V, H, q], [V, 1 - H, q], [w - V, 1 - H, q], [w - V, 0.68, e], [w, 0.68, e], [w, 1, R], [0, 1, R]]]]; },
  J: (w, s) => { const { V, H, R } = s, q = inner(s); return [[[[0, 0, R], [w, 0, R], [w, 1, e], [w - V, 1, e], [w - V, H, q], [V, H, q], [V, 0.43, e], [0, 0.43, e]]]]; },
  U: (w, s) => { const { V, H, R } = s, q = inner(s); return [[[[0, 0, R], [w, 0, R], [w, 1, e], [w - V, 1, e], [w - V, H, q], [V, H, q], [V, 1, e], [0, 1, e]]]]; },
  P: (w, s) => { const { V, H, R } = s, q = inner(s); return [[[[0, 0, e], [V, 0, e], [V, 0.32, e], [w, 0.32, R], [w, 1, R], [0, 1, e]], [[V, 0.32 + H * 0.9, e], [w - V, 0.32 + H * 0.9, q], [w - V, 1 - H, q], [V, 1 - H, e]]]]; },
  R: (w, s) => {
    const { V, H, R } = s, q = inner(s), y = 0.36;
    return [[[[0, 0, e], [V, 0, e], [V, y, e], [w - V, y, q], [w - V, 0, e], [w, 0, e], [w, y + H * 0.30, R * 0.45], [w - V * 0.32, y + H * 0.52, 0.02], [w, y + H * 0.85, R * 0.5], [w, 1, R], [0, 1, e]], [[V, y + H * 0.9, e], [w - V, y + H * 0.9, q], [w - V, 1 - H, q], [V, 1 - H, e]]]];
  },
  // the middle stroke falls a little from left to right
  S: (w, s) => {
    const { V, H, R } = s, q = inner(s), u = 0.5 + H * 0.5, l = 0.5 - H * 0.5, k = 0.025, [lo, hi] = s.ends || [0.325, 0.675];
    return [[[[w, hi, e], [w - V, hi, e], [w - V, 1 - H, q], [V, 1 - H, q], [V, u + k, q], [w, u - k, R * 0.95], [w, 0, R], [0, 0, R], [0, lo, e], [V, lo, e], [V, H, q], [w - V, H, q], [w - V, l - k, q], [0, l + k, R * 0.95], [0, 1, R], [w, 1, R]]]];
  },
  // top: the flat top's width; foot: a leg's; bar: the crossbar from and to
  A: (w, s) => {
    const { top, foot, bar: [y0, y1], tip } = s.A, lean = (w - top) / 2, x = (y) => foot + lean * y, half = Math.max(0.03, w / 2 - x(tip));
    return [[[[0, 0, e], [foot, 0, e], [x(y0), y0, e], [w - x(y0), y0, e], [w - foot, 0, e], [w, 0, e], [w - lean, 1, 0.05], [lean, 1, 0.05]], [[x(y1), y1, 0.02], [w - x(y1), y1, 0.02], [w / 2 + half, tip, 0.03], [w / 2 - half, tip, 0.03]]]];
  },
  K: (w, s) => { const k = w / 0.84; return [box(0, 0, s.V, 1), [[[0.15, 0.55, 0], [0.21 * k, 0.61, 0.01], [0.55 * k, 1, e], [0.80 * k, 1, e], [0.43 * k, 0.545, 0.01], [w, 0, e], [0.60 * k, 0, e], [0.27 * k, 0.44, 0.01], [0.15, 0.40, 0]]]]; },
  // flat: how wide its shoulders are; tip: half the point's width at the foot; low, high: where the two cuts end
  M: (w, s) => { const { V } = s, { flat, tip, low, high } = s.M, c = w / 2; return [[[[0, 0, e], [V, 0, e], [V, high, 0.01], [c - tip, 0, e], [c + tip, 0, e], [w - V, high, 0.01], [w - V, 0, e], [w, 0, e], [w, 1, e], [w - flat, 1, e], [c, low, 0.01], [flat, 1, e], [0, 1, e]]]]; },
  N: (w, s) => { const { V } = s, { flat, high } = s.N; return [[[[0, 0, e], [V, 0, e], [V, high, 0.01], [w - flat, 0, e], [w, 0, e], [w, 1, e], [w - V, 1, e], [w - V, 1 - high, 0.01], [flat, 1, e], [0, 1, e]]]]; },
  W: (w, s) => {
    const { arm, from, foot, tip, low, at, high } = s.W, c = w / 2;
    return [[[[0, 1, e], [from, 0, e], [from + foot, 0, e], [c, high, 0.01], [w - from - foot, 0, e], [w - from, 0, e], [w, 1, e], [w - arm, 1, e], [w - at, low, 0.01], [c + tip, 1, e], [c - tip, 1, e], [at, low, 0.01], [arm, 1, e]]]];
  },
};
// Bluetooth's lower case: a condensed bold grotesque. X: the height of the small letters
const X = 0.745, V = 0.175, U = 0.13, o = 0.02;
Object.assign(DRAW, {
  B: (w) => [[[[0, 0, e], [w, 0, 0.2], [w, 0.515, 0.14], [w - 0.055, 0.52, 0.02], [w - 0.015, 0.53, 0.13], [w - 0.015, 1, 0.19], [0, 1, e]], [[V, 0.145, 0.02], [w - 0.17, 0.145, 0.09], [w - 0.17, 0.445, 0.08], [V, 0.445, 0.02]], [[V, 0.585, 0.02], [w - 0.185, 0.585, 0.07], [w - 0.185, 0.855, 0.07], [V, 0.855, 0.02]]]],
  l: (w) => [box(0, 0, w, 1)],
  u: (w) => [box(w - V, 0, w, X), [[[0, X, e], [V, X, e], [V, U, 0.075], [w - V, U, 0.075], [w - V, X, e], [w - 0.03, X, e], [w - 0.03, -o, 0.18], [0, -o, 0.18]]]],
  e: (w) => [[[[w, 0.31, e], [V, 0.31, 0.01], [V, U, 0.07], [w - V, U, 0.07], [w - V, 0.245, e], [w, 0.245, e], [w, -o, 0.23], [0, -o, 0.23], [0, X + o, 0.23], [w, X + o, 0.23]], [[V, 0.45, 0.01], [w - V, 0.45, 0.01], [w - V, X - U, 0.07], [V, X - U, 0.07]]]],
  o: (w) => [[[[0, -o, 0.24], [w, -o, 0.24], [w, X + o, 0.24], [0, X + o, 0.24]], [[V, U, 0.07], [w - V, U, 0.07], [w - V, X - U, 0.07], [V, X - U, 0.07]]]],
  t: (w) => { const a = 0.08, b = a + V; return [[[[a, 0.945, e], [b, 0.945, e], [b, X, 0.01], [w, X, e], [w, X - 0.125, e], [b, X - 0.125, 0.01], [b, 0.125, 0.05], [w, 0.125, e], [w, -o, e], [a, -o, 0.15], [a, X - 0.125, 0.01], [0, X - 0.125, e], [0, X, e], [a, X, 0.01]]]]; },
  h: (w) => [box(0, 0, V, 1), [[[w - V, 0, e], [w, 0, e], [w, X + o, 0.18], [0.1, X + o, 0.12], [0.1, 0.45, 0], [V, 0.45, 0], [V, X - U, 0.07], [w - V, X - U, 0.07]]]],
  // the R of the shield, before it leans: its leg runs out slantwise from under the bowl
  r: (w) => { const v = 0.245, h = 0.21; return [box(0, 0, v, 1), [[[0, 0.30, e], [w - 0.03, 0.30, 0.33], [w - 0.03, 1, 0.33], [0, 1, e]], [[v, 0.30 + h * 0.95, e], [w - 0.30, 0.30 + h * 0.95, 0.12], [w - 0.30, 1 - h, 0.12], [v, 1 - h, e]]], [[[w * 0.75, 0, e], [w, 0, e], [w * 0.80, 0.37, e], [w * 0.52, 0.34, e]]]]; },
});

const SANS = { V: 0.215, H: 0.185, R: 0.29, A: { top: 0.42, foot: 0.225, bar: [0.24, 0.41], tip: 0.80 }, M: { flat: 0.37, tip: 0.115, low: 0.30, high: 0.80 } };
const WIDE = { V: 0.315, H: 0.185, R: 0.30, A: { top: 0.38, foot: 0.33, bar: [0.21, 0.38], tip: 0.74 }, W: { arm: 0.29, from: 0.125, foot: 0.385, tip: 0.165, low: 0.33, at: 0.42, high: 0.55 }, ends: [0.32, 0.69] };
// at: every letter from and to, along the word, read on the picture; only their proportions count, for the word is fitted to box [x0, y0, x1, y1], mm. The words by
// the buttons follow the plate's edge, which bulges at 3 and 9: mid is the word's middle, turn its angle, long and cap its size.
export const WORDS = [
  { ink: 'casio', text: 'CASIO', box: [-9.43, 9.86, -2.76, 11.08], style: { V: 0.25, H: 0.19, R: 0.38, q: 0.12, gap: [0.405, 0.62], ends: [0.305, 0.68], A: { top: 0.455, foot: 0.275, bar: [0.225, 0.41], tip: 0.84 } },
    at: [[-9.6, -8.13], [-8.13, -6.55], [-6.53, -5.18], [-4.95, -4.64], [-4.4, -2.95]] },
  { ink: 'step', text: 'STEP', box: [-0.86, 9.98, 2.44, 10.92], style: SANS, at: [[-1.08, -0.35], [-0.24, 0.50], [0.67, 1.32], [1.51, 2.23]] },
  { ink: 'step', text: 'TRACKER', box: [3.15, 9.98, 9.59, 10.92], style: SANS, at: [[2.93, 3.66], [3.86, 4.61], [4.81, 5.69], [5.80, 6.55], [6.80, 7.60], [7.76, 8.42], [8.61, 9.36]] },
  { ink: 'illuminator', text: 'ILLUMINATOR', box: [-5.66, 7.79, 6.29, 8.90], lean: 0.193, style: { V: 0.262, H: 0.205, R: 0.27, A: { top: 0.38, foot: 0.265, bar: [0.225, 0.41], tip: 0.83 }, M: { flat: 0.41, tip: 0.12, low: 0.38, high: 0.70 }, N: { flat: 0.445, high: 0.75 } },
    at: [[-5.80, -5.51], [-5.12, -4.34], [-4.15, -3.38], [-3.14, -2.26], [-1.97, -0.65], [-0.30, -0.02], [0.30, 1.36], [1.62, 2.66], [2.71, 3.61], [3.77, 4.75], [5.06, 5.98]] },
  { ink: 'water', text: 'WATER', box: [-8.09, -8.765, -3.20, -7.99], style: WIDE, at: [[-7.95, -6.86], [-6.70, -5.86], [-5.76, -5.0], [-4.78, -4.07], [-3.81, -3.04]] },
  { ink: 'water', text: 'RESIST', box: [3.255, -8.765, 8.32, -7.99], style: WIDE, at: [[3.43, 4.22], [4.46, 5.16], [5.38, 6.16], [6.35, 6.60], [6.81, 7.58], [7.75, 8.51]] },
  { ink: 'bluetooth', text: 'Bluetooth', box: [-2.41, -11.61, 2.29, -10.515], style: SANS, at: [[-2.58, -2.0], [-1.93, -1.735], [-1.65, -1.13], [-1.04, -0.51], [-0.48, -0.08], [-0.04, 0.49], [0.56, 1.10], [1.13, 1.52], [1.58, 2.13]] },
  { ink: 'words', text: 'ADJUST', mid: [-12.16, 2.57], turn: -91.7, long: 5.10, cap: 0.90, style: SANS, at: [[0, 0.86], [1.02, 1.79], [1.87, 2.49], [2.69, 3.44], [3.58, 4.29], [4.39, 5.11]] },
  { ink: 'words', text: 'MODE', mid: [-12.08, -3.13], turn: -88.3, long: 3.72, cap: 0.90, style: SANS, at: [[1.27, 2.28], [2.43, 3.25], [3.39, 4.18], [4.34, 5.0]] },
  { ink: 'words', text: 'LIGHT', mid: [12.15, 3.285], turn: 91.7, long: 3.61, cap: 0.885, style: SANS, at: [[1.50, 2.10], [2.25, 2.44], [2.61, 3.37], [3.54, 4.31], [4.39, 5.11]] },
  { ink: 'words', text: 'SEARCH', mid: [12.12, -2.55], turn: 88.4, long: 5.17, cap: 0.885, style: SANS, at: [[-5.12, -4.41], [-4.24, -3.60], [-3.49, -2.65], [-2.48, -1.75], [-1.61, -0.87], [-0.70, 0.06]] },
];
const DOTS = { x: 12.05, y: 6.14, r: 0.46 };
// solid, and leaning like the word
const HEADS = [[[-7.14, 8.13], [-5.905, 7.79], [-5.70, 8.84], [-7.08, 8.47]].map(([x, y], i) => [x - (i === 1 ? 0.18 : i === 2 ? 0.205 : 0), y, 0.03]), [[6.51, 7.86], [7.735, 8.13], [7.81, 8.46], [6.70, 8.82]].map(([x, y]) => [x, y, 0.03])];
const RULE = { x: 10.94, y: -9.89, thick: 0.24, cut: 0.13 };      // its ends are cut slantwise, longer above
/** The shield round WR about its own middle: outside 4.96 x 1.70, the lower corners cut by 0.66, its line 0.14 [R]. */
export const SHIELD = { mid: [0, -8.385], w: 4.96, h: 1.70, cut: 0.66, line: 0.14, wr: [-1.645, -0.465, 1.645, 0.435] };

const dense = (piece) => piece.map(l => roundPoly(l, 0, 6));
const bounds = (pts) => [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))];
/** The pieces of one word, a capital high, laid out from its table: x still in the picture's mm over the capital's height. */
function laid({ text, at, style, lean = 0, cap }) {
  return [...text].flatMap((ch, i) => { const x0 = at[i][0] / cap, w = (at[i][1] - at[i][0]) / cap; return DRAW[ch](w, style).map(piece => dense(piece).map(l => l.map(([x, y]) => [x + x0 + y * lean, y]))); });
}
/** WR in its shield about (0, 0), scaled: for the plate and the back. */
export function shield(kx = 1, ky = kx, line = SHIELD.line) {
  const { w, h, cut, wr: [x0, y0, x1, y1] } = SHIELD, X1 = w / 2, Y1 = h / 2, cap = y1 - y0;
  const ring = (d, r) => { const c = cut - d * 0.586; return roundPoly([[-X1 + d, Y1 - d, r], [-X1 + d, -Y1 + d + c, r * 0.8], [-X1 + d + c, -Y1 + d, r * 0.8], [X1 - d - c, -Y1 + d, r * 0.8], [X1 - d, -Y1 + d + c, r * 0.8], [X1 - d, Y1 - d, r]], 0.1, 6); };
  const W = DRAW.W(1.79 / cap, { W: { arm: 0.335, from: 0.325, foot: 0.40, tip: 0.145, low: 0.30, at: 0.575, high: 0.70 } }).map(dense);
  const R = DRAW.r(1.455).map(p => dense(p).map(l => l.map(([x, y]) => [x + 1.79 / cap + y * 0.31, y])));
  const letters = [...W, ...R], b = bounds(letters.flat(2)), s = (x1 - x0) / (b[2] - b[0]);
  const out = [[ring(0, 0.2), ring(line, 0.08)], ...letters.map(p => p.map(l => l.map(([x, y]) => [x0 + (x - b[0]) * s, y0 + y * cap])))];
  return out.map(p => p.map(l => l.map(([x, y]) => [x * kx, y * ky])));
}

/** CASIO as pieces about (0, 0), width by cap mm: the back wears the same word. */
export function wordmark(width, cap) {
  const w = WORDS[0], list = laid({ ...w, cap: 1.23 }), [lo, , hi] = bounds(list.flat(2));
  return list.map(piece => piece.map(l => l.map(([x, y]) => [(x - lo) / (hi - lo) * width - width / 2, (y - 0.5) * cap])));
}

/** All the print: [{ ink: the name of its color in look.plate, word, piece: [outline, ...holes] }], mm. */
export function printed() {
  const out = [];
  for (const w of WORDS) {
    const cap = w.cap || w.box[3] - w.box[1], list = laid({ ...w, cap }), [lo, , hi] = bounds(list.flat(2)), long = w.long || w.box[2] - w.box[0], k = long / (hi - lo);
    const a = (w.turn || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const put = w.box ? ([x, y]) => [w.box[0] + (x - lo) * k, w.box[1] + y * cap] : ([x, y]) => { const u = (x - lo) * k - long / 2, v = (y - 0.5) * cap; return [w.mid[0] + u * c - v * s, w.mid[1] + u * s + v * c]; };
    for (const piece of list) out.push({ ink: w.ink, word: w.text, piece: piece.map(l => l.map(put)) });
  }
  for (const piece of shield()) out.push({ ink: 'water', word: 'WR', piece: piece.map(l => l.map(([x, y]) => [x + SHIELD.mid[0], y + SHIELD.mid[1]])) });
  for (const h of HEADS) out.push({ ink: 'illuminator', word: 'arrowhead', piece: dense([h]) });
  for (const [sx, sy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) out.push({ ink: 'dots', word: 'dot', piece: [Array.from({ length: 48 }, (_, i) => [sx * DOTS.x + DOTS.r * Math.cos(i * Math.PI / 24), sy * DOTS.y + DOTS.r * Math.sin(i * Math.PI / 24)])] });
  const { x, y, thick, cut } = RULE;
  out.push({ ink: 'rule', word: 'rule', piece: dense([[[-x + cut, y - thick / 2, 0.02], [x - cut, y - thick / 2, 0.02], [x, y + thick / 2, 0.02], [-x, y + thick / 2, 0.02]]]) });
  return out;
}

/** What is wrong with the print, in words: every word must stand where it was read, and nothing may touch the window, the thin line or another word. */
export function checkPrint(windowLine, line) {
  const bad = [], boxes = {}, all = printed(), within = (poly, [x, y]) => { let hit = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) hit = !hit; } return hit; };
  for (const { word, piece } of all) {
    if (piece.flat(2).some(v => !Number.isFinite(v))) bad.push(`${word} has a point that is no number`);
    if (piece[0].some(p => within(windowLine, p) || !within(line, p))) bad.push(`${word} runs into the window or over the thin line`);
    if (word !== 'dot' && word !== 'arrowhead') { const b = bounds(piece[0]), a = boxes[word]; boxes[word] = a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b; }
  }
  for (const w of WORDS) if (w.box && boxes[w.text].some((v, i) => Math.abs(v - w.box[i]) > 0.06)) bad.push(`${w.text} stands at ${boxes[w.text].map(v => v.toFixed(2))}, not ${w.box}`);
  const names = Object.keys(boxes);
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) { const a = boxes[names[i]], b = boxes[names[j]]; if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) bad.push(`${names[i]} runs into ${names[j]}`); }
  return bad;
}
