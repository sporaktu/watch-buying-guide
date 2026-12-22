// Doxa's lettering, numerals and jumping fish, drawn here from looking at the maker's pictures (no font, nothing traced).
// Every shape is a list of drawing commands: M move, L line, Q and C curves, Z close; +Y is up. A stroke glyph carries
// centre lines to be stroked with a pen, an outline glyph is filled. No three.js, so node can load it.

const K = 0.5523;

/** Run commands on a canvas path (or anything with the same calls: THREE.Shape has them too). */
export function trace(x, cmds) {
  for (let i = 0; i < cmds.length;) {
    const c = cmds[i++];
    if (c === 'M') x.moveTo(cmds[i++], cmds[i++]);
    else if (c === 'L') x.lineTo(cmds[i++], cmds[i++]);
    else if (c === 'Q') x.quadraticCurveTo(cmds[i++], cmds[i++], cmds[i++], cmds[i++]);
    else if (c === 'C') x.bezierCurveTo(cmds[i++], cmds[i++], cmds[i++], cmds[i++], cmds[i++], cmds[i++]);
    else if (c === 'Z') x.closePath();
  }
}

/** The commands with every point sent through f([x, y]) -> [x, y]. */
export function mapped(cmds, f) {
  const out = [];
  for (let i = 0; i < cmds.length;) {
    if (typeof cmds[i] === 'string') { out.push(cmds[i++]); continue; }
    out.push(...f([cmds[i], cmds[i + 1]])); i += 2;
  }
  return out;
}

/** Closed polylines (lists of [x, y]) of the commands, curves cut in n pieces. */
export function polylines(cmds, n = 10) {
  const out = []; let cur = null, p = [0, 0];
  const at = (k) => [cmds[k], cmds[k + 1]];
  for (let i = 0; i < cmds.length;) {
    const c = cmds[i++];
    if (c === 'M') { p = at(i); i += 2; cur = [p]; out.push(cur); }
    else if (c === 'L') { p = at(i); i += 2; cur.push(p); }
    else if (c === 'Q') { const a = at(i), b = at(i + 2); i += 4; for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t; cur.push([0, 1].map(q => u * u * p[q] + 2 * u * t * a[q] + t * t * b[q])); } p = b; }
    else if (c === 'C') { const a = at(i), b = at(i + 2), d = at(i + 4); i += 6; for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t; cur.push([0, 1].map(q => u ** 3 * p[q] + 3 * u * u * t * a[q] + 3 * u * t * t * b[q] + t ** 3 * d[q])); } p = d; }
  }
  return out;
}

// A squarish oval, as the wordmark's O: k near 0.55 is an ellipse, more is squarer. dir -1 runs clockwise (a hole).
function oval(cx, cy, a, b, k = K, dir = 1) {
  const s = dir;
  return ['M', cx + a, cy, 'C', cx + a, cy + s * k * b, cx + k * a, cy + s * b, cx, cy + s * b, 'C', cx - k * a, cy + s * b, cx - a, cy + s * k * b, cx - a, cy,
    'C', cx - a, cy - s * k * b, cx - k * a, cy - s * b, cx, cy - s * b, 'C', cx + k * a, cy - s * b, cx + a, cy - s * k * b, cx + a, cy, 'Z'];
}

// ---- The DOXA wordmark, filled outlines, capitals 1 tall, feet on y = 0, 5.21 wide. [R] aquamarine-479111 at 206.6 px/mm.
const U = 230, X = (v) => (v - 127) / U, Y = (v) => (272 - v) / U, P = (x, y) => [X(x), Y(y)];
export const DOXA = [
  // D, and its hole
  ['M', ...P(127, 272), 'L', ...P(287, 272), 'C', ...P(350, 272), ...P(376, 232), ...P(376, 157), 'C', ...P(376, 82), ...P(350, 42), ...P(287, 42), 'L', ...P(127, 42), 'Z',
    'M', ...P(177, 87), 'L', ...P(280, 87), 'C', ...P(314, 87), ...P(326, 110), ...P(326, 157), 'C', ...P(326, 204), ...P(314, 227), ...P(280, 227), 'L', ...P(177, 227), 'Z'],
  // O
  [...oval(X(566), Y(158), 136 / U, 118 / U, 0.72), ...oval(X(566), Y(158), 87 / U, 71 / U, 0.7, -1)],
  // X
  ['M', ...P(751, 272), 'L', ...P(841, 155), 'L', ...P(754, 42), 'L', ...P(816, 42), 'L', ...P(875, 119), 'L', ...P(935, 42), 'L', ...P(997, 42), 'L', ...P(909, 155), 'L', ...P(1001, 272), 'L', ...P(937, 272), 'L', ...P(875, 192), 'L', ...P(813, 272), 'Z'],
  // A
  ['M', ...P(1044, 272), 'L', ...P(1157, 42), 'L', ...P(1214, 42), 'L', ...P(1327, 272), 'L', ...P(1270, 272), 'L', ...P(1251, 233), 'L', ...P(1120, 233), 'L', ...P(1101, 272), 'Z',
    'M', ...P(1138, 195), 'L', ...P(1233, 195), 'L', ...P(1185.5, 96), 'Z'],
];
export const DOXA_WIDTH = X(1327);

// ---- The wide small letters of "automatic" and "aquamarine", centre lines for one pen, x-height 1 (the pen included),
// feet on y = 0. Each: its advance (its own width), its strokes. [R] the same picture.
export const PEN = 0.235;
const h = PEN / 2, T = 1 - h, B = h;       // the centre lines' top and bottom
const bowlA = (w) => ['M', h * 0.9, 0.735, 'C', h * 1.2, 0.92, w * 0.28, T, w * 0.5, T, 'C', w * 0.78, T, w - h, 0.9, w - h, 0.68, 'L', w - h, 0,
  'M', w - h, 0.6, 'C', w * 0.75, 0.56, h, 0.62, h, 0.3, 'C', h, 0.13, w * 0.25, B * 0.95, w * 0.42, B * 0.95, 'C', w * 0.68, B * 0.95, w - h, 0.2, w - h, 0.42];
const ring = (w) => oval(w / 2, 0.5, w / 2 - h, 0.5 - h, 0.6);
const LOWER = {
  a: [1.2, bowlA(1.2)],
  u: [1.2, ['M', h, 1, 'L', h, 0.42, 'C', h, 0.18, 0.3, B, 0.52, B, 'C', 0.82, B, 1.2 - h, 0.24, 1.2 - h, 0.5, 'M', 1.2 - h, 1, 'L', 1.2 - h, 0]],
  t: [0.88, ['M', 0.37, 1.24, 'L', 0.37, 0.36, 'C', 0.37, 0.16, 0.45, B, 0.62, B, 'L', 0.88, B, 'M', 0, T, 'L', 0.86, T]],
  o: [1.36, ring(1.36)],
  m: [1.94, ['M', h, 1, 'L', h, 0, 'M', h, 0.55, 'C', h, 0.8, 0.3, T, 0.52, T, 'C', 0.8, T, 0.97, 0.85, 0.97, 0.6, 'L', 0.97, 0, 'M', 0.97, 0.55, 'C', 0.97, 0.8, 1.16, T, 1.38, T, 'C', 1.66, T, 1.94 - h, 0.85, 1.94 - h, 0.6, 'L', 1.94 - h, 0]],
  i: [PEN, ['M', h, 1, 'L', h, 0, 'M', h, 1.12, 'L', h, 1.31]],
  c: [1.28, ['M', 1.2, 0.73, 'C', 1.1, 0.92, 0.9, T, 0.68, T, 'C', 0.33, T, h, 0.84, h, 0.5, 'C', h, 0.16, 0.33, B, 0.68, B, 'C', 0.9, B, 1.1, 0.08, 1.2, 0.27]],
  q: [1.22, [...oval(0.61 - 0.02, 0.5, 0.61 - h, 0.5 - h, 0.62), 'M', 1.22 - h, 1, 'L', 1.22 - h, -0.29]],
  r: [0.98, ['M', h, 1, 'L', h, 0, 'M', h, 0.5, 'C', h, 0.78, 0.3, T, 0.62, T, 'C', 0.78, T, 0.88, 0.86, 0.9, 0.66]],
  n: [1.14, ['M', h, 1, 'L', h, 0, 'M', h, 0.5, 'C', h, 0.76, 0.34, T, 0.62, T, 'C', 0.88, T, 1.14 - h, 0.84, 1.14 - h, 0.58, 'L', 1.14 - h, 0]],
  e: [1.26, ['M', h, 0.5, 'L', 1.26 - h, 0.5, 'C', 1.26 - h, 0.84, 0.96, T, 0.63, T, 'C', 0.3, T, h, 0.84, h, 0.5, 'C', h, 0.16, 0.3, B, 0.65, B, 'C', 0.9, B, 1.08, 0.12, 1.19, 0.27]],
};
// where each letter starts, in x-heights, from the word's left end; read off the picture, so the spacing is the real one
const WORDS = {
  automatic: [[0, 1.51, 3.03, 4.12, 5.77, 8.03, 9.51, 10.71, 11.26], 12.57],
  aquamarine: [[0, 1.36, 2.78, 4.05, 5.44, 7.45, 8.83, 10.05, 10.63, 11.84], 13.03],
};

/** A word in the wide small letters: its left end at x0, feet at y0, `width` mm long. Fills nothing: strokes with the current colour. */
export function smallWord(x, word, x0, y0, width, thick = 1) {
  const [starts, total] = WORDS[word], k = width / total;
  x.save(); x.lineWidth = PEN * k * thick; x.lineCap = 'butt'; x.lineJoin = 'round';
  [...word].forEach((ch, i) => {
    x.beginPath(); trace(x, mapped(LOWER[ch][1], p => [x0 + (starts[i] + p[0]) * k, y0 + p[1] * k])); x.stroke();
  });
  x.restore();
}
export const wordHeight = (word, width) => width / WORDS[word][1];

// ---- "SUB 300", the heavy wide capitals: centre lines, 1 tall with the pen included.
export const HEAVY = 0.31;
const v = HEAVY / 2, V = 1 - v;
const zero = (w) => oval(w / 2, 0.5, w / 2 - v, 0.5 - v * 0.86, 0.6);
const HEAVIES = [                 // [start, strokes], in cap heights
  [0, ['M', 1.03, 0.7, 'C', 0.98, 0.84, 0.8, 0.875, 0.56, 0.875, 'C', 0.32, 0.875, 0.16, 0.82, 0.16, 0.7, 'C', 0.16, 0.57, 0.36, 0.56, 0.58, 0.52, 'C', 0.8, 0.48, 1.0, 0.46, 1.0, 0.31, 'C', 1.0, 0.18, 0.84, 0.125, 0.58, 0.125, 'C', 0.32, 0.125, 0.15, 0.18, 0.11, 0.33]],
  [1.375, ['M', v, 1, 'L', v, 0.44, 'C', v, 0.2, 0.3, v * 0.86, 0.5625, v * 0.86, 'C', 0.83, v * 0.86, 1.125 - v, 0.2, 1.125 - v, 0.44, 'L', 1.125 - v, 1]],
  [2.83, ['M', v, 0, 'L', v, 1, 'M', v, 0.875, 'L', 0.66, 0.875, 'C', 0.99, 0.875, 0.99, 0.53, 0.64, 0.53, 'L', v, 0.53, 'M', 0.6, 0.53, 'C', 1.05, 0.53, 1.05, 0.125, 0.66, 0.125, 'L', v, 0.125]],
  [4.68, ['M', 0.1, 0.7, 'C', 0.14, 0.84, 0.3, 0.875, 0.5, 0.875, 'C', 0.9, 0.875, 0.9, 0.54, 0.52, 0.54, 'L', 0.34, 0.54, 'M', 0.5, 0.54, 'C', 0.96, 0.54, 0.96, 0.125, 0.5, 0.125, 'C', 0.28, 0.125, 0.12, 0.17, 0.09, 0.33]],
  [5.79, zero(1.1)],
  [7.04, zero(1.06)],
];
export const SUB300_WIDTH = 8.1;
export function sub300(x, x0, y0, width) {
  const k = width / SUB300_WIDTH;
  x.save(); x.lineWidth = HEAVY * 0.86 * k; x.lineCap = 'butt'; x.lineJoin = 'miter';
  for (const [s, cmds] of HEAVIES) { x.beginPath(); trace(x, mapped(cmds, p => [x0 + (s + p[0]) * k, y0 + p[1] * k])); x.stroke(); }
  x.restore();
}
export function doxa(x, x0, y0, width) {
  const k = width / DOXA_WIDTH;
  for (const l of DOXA) { x.beginPath(); trace(x, mapped(l, p => [x0 + p[0] * k, y0 + p[1] * k])); x.fill('evenodd'); }
}

// ---- One-stroke capitals and figures for the small lines (SWISS MADE, the case back). 1 tall. [width, strokes]
export const PLAIN = {
  ' ': [0.32, []], '.': [0.08, ['M', 0.04, 0, 'L', 0.04, 0.09]], '-': [0.32, ['M', 0, 0.42, 'L', 0.32, 0.42]], '/': [0.4, ['M', 0, 0, 'L', 0.4, 1]],
  '°': [0.26, oval(0.13, 0.84, 0.12, 0.13)], ':': [0.08, ['M', 0.04, 0, 'L', 0.04, 0.09, 'M', 0.04, 0.55, 'L', 0.04, 0.64]],
  A: [0.74, ['M', 0, 0, 'L', 0.37, 1, 'L', 0.74, 0, 'M', 0.13, 0.32, 'L', 0.61, 0.32]],
  B: [0.6, ['M', 0, 0.53, 'L', 0.32, 0.53, 'C', 0.62, 0.53, 0.62, 1, 0.3, 1, 'L', 0, 1, 'L', 0, 0, 'L', 0.34, 0, 'C', 0.68, 0, 0.68, 0.53, 0.32, 0.53]],
  C: [0.7, ['M', 0.69, 0.72, 'C', 0.6, 1.08, 0, 1.12, 0, 0.5, 'C', 0, -0.12, 0.6, -0.08, 0.69, 0.28]],
  D: [0.66, ['M', 0, 0, 'L', 0, 1, 'L', 0.26, 1, 'C', 0.79, 1, 0.79, 0, 0.26, 0, 'L', 0, 0]],
  E: [0.54, ['M', 0.54, 1, 'L', 0, 1, 'L', 0, 0, 'L', 0.54, 0, 'M', 0, 0.53, 'L', 0.48, 0.53]],
  F: [0.52, ['M', 0.52, 1, 'L', 0, 1, 'L', 0, 0, 'M', 0, 0.52, 'L', 0.46, 0.52]],
  G: [0.74, ['M', 0.7, 0.74, 'C', 0.6, 1.1, 0, 1.12, 0, 0.5, 'C', 0, -0.1, 0.58, -0.1, 0.72, 0.22, 'L', 0.72, 0.46, 'L', 0.4, 0.46]],
  H: [0.64, ['M', 0, 0, 'L', 0, 1, 'M', 0.64, 0, 'L', 0.64, 1, 'M', 0, 0.53, 'L', 0.64, 0.53]],
  I: [0.02, ['M', 0.01, 0, 'L', 0.01, 1]],
  J: [0.44, ['M', 0.44, 1, 'L', 0.44, 0.28, 'C', 0.44, -0.08, 0, -0.1, 0, 0.26]],
  K: [0.64, ['M', 0, 0, 'L', 0, 1, 'M', 0.6, 1, 'L', 0, 0.36, 'M', 0.22, 0.6, 'L', 0.64, 0]],
  L: [0.5, ['M', 0, 1, 'L', 0, 0, 'L', 0.5, 0]],
  M: [0.78, ['M', 0, 0, 'L', 0, 1, 'L', 0.39, 0.08, 'L', 0.78, 1, 'L', 0.78, 0]],
  N: [0.66, ['M', 0, 0, 'L', 0, 1, 'L', 0.66, 0, 'L', 0.66, 1]],
  O: [0.8, oval(0.4, 0.5, 0.4, 0.5)],
  P: [0.6, ['M', 0, 0, 'L', 0, 1, 'L', 0.32, 1, 'C', 0.68, 1, 0.68, 0.45, 0.32, 0.45, 'L', 0, 0.45]],
  Q: [0.8, [...oval(0.4, 0.5, 0.4, 0.5), 'M', 0.48, 0.24, 'L', 0.82, -0.06]],
  R: [0.62, ['M', 0, 0, 'L', 0, 1, 'L', 0.32, 1, 'C', 0.7, 1, 0.7, 0.47, 0.32, 0.47, 'L', 0, 0.47, 'M', 0.34, 0.47, 'L', 0.62, 0]],
  S: [0.6, ['M', 0.57, 0.74, 'C', 0.52, 1.08, 0.03, 1.08, 0.03, 0.75, 'C', 0.03, 0.42, 0.6, 0.6, 0.6, 0.25, 'C', 0.6, -0.08, 0.05, -0.08, 0, 0.27]],
  T: [0.62, ['M', 0, 1, 'L', 0.62, 1, 'M', 0.31, 1, 'L', 0.31, 0]],
  U: [0.62, ['M', 0, 1, 'L', 0, 0.32, 'C', 0, -0.1, 0.62, -0.1, 0.62, 0.32, 'L', 0.62, 1]],
  V: [0.7, ['M', 0, 1, 'L', 0.35, 0, 'L', 0.7, 1]],
  W: [0.98, ['M', 0, 1, 'L', 0.25, 0, 'L', 0.49, 0.94, 'L', 0.73, 0, 'L', 0.98, 1]],
  X: [0.68, ['M', 0, 0, 'L', 0.68, 1, 'M', 0, 1, 'L', 0.68, 0]],
  Y: [0.68, ['M', 0, 1, 'L', 0.34, 0.45, 'L', 0.68, 1, 'M', 0.34, 0.45, 'L', 0.34, 0]],
  Z: [0.6, ['M', 0, 1, 'L', 0.6, 1, 'L', 0, 0, 'L', 0.6, 0]],
  0: [0.6, oval(0.3, 0.5, 0.3, 0.5, 0.62)],
  1: [0.3, ['M', 0, 0.76, 'L', 0.28, 1, 'L', 0.28, 0]],
  2: [0.56, ['M', 0.02, 0.72, 'C', 0.04, 1.1, 0.56, 1.1, 0.54, 0.7, 'C', 0.53, 0.45, 0.1, 0.3, 0, 0, 'L', 0.56, 0]],
  3: [0.56, ['M', 0.03, 0.78, 'C', 0.1, 1.1, 0.53, 1.05, 0.53, 0.77, 'C', 0.53, 0.6, 0.4, 0.53, 0.22, 0.53, 'M', 0.22, 0.53, 'C', 0.42, 0.53, 0.56, 0.45, 0.56, 0.27, 'C', 0.56, -0.08, 0.06, -0.1, 0, 0.24]],
  4: [0.62, ['M', 0.46, 0, 'L', 0.46, 1, 'L', 0, 0.28, 'L', 0.62, 0.28]],
  5: [0.56, ['M', 0.5, 1, 'L', 0.1, 1, 'L', 0.05, 0.5, 'C', 0.2, 0.7, 0.56, 0.66, 0.56, 0.32, 'C', 0.56, -0.1, 0.06, -0.1, 0, 0.22]],
  6: [0.58, ['M', 0.5, 0.86, 'C', 0.36, 1.08, 0, 1.02, 0, 0.42, 'C', 0, -0.14, 0.58, -0.12, 0.58, 0.3, 'C', 0.58, 0.68, 0.08, 0.68, 0, 0.36]],
  7: [0.54, ['M', 0, 1, 'L', 0.54, 1, 'L', 0.16, 0]],
  8: [0.58, [...oval(0.29, 0.76, 0.245, 0.24), ...oval(0.29, 0.265, 0.29, 0.265)]],
  9: [0.58, ['M', 0.08, 0.14, 'C', 0.22, -0.08, 0.58, -0.02, 0.58, 0.58, 'C', 0.58, 1.14, 0, 1.12, 0, 0.7, 'C', 0, 0.32, 0.5, 0.32, 0.58, 0.64]],
};
const GAP = 0.2;
export function plainWidth(str, cap, gap = GAP) { return ([...str].reduce((s, c) => s + PLAIN[c][0] + gap, -gap)) * cap; }
/** One line of plain capitals from the canvas's origin, centred, feet on y = 0. */
export function plain(x, str, cap, pen, gap = GAP) {
  let at = -plainWidth(str, cap, gap) / 2;
  x.save(); x.lineWidth = pen; x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 3;
  for (const ch of str) {
    x.beginPath(); trace(x, mapped(PLAIN[ch][1], p => [at + p[0] * cap, p[1] * cap])); x.stroke();
    at += (PLAIN[ch][0] + gap) * cap;
  }
  x.restore();
}
/** A line of plain capitals round a circle, centred at `deg` clockwise from 12. inward: their tops point at the centre;
 *  narrow squeezes the letters. */
export function plainArc(x, str, r, deg, cap, pen, { inward = false, gap = GAP, narrow = 1 } = {}) {
  const total = [...str].reduce((t, ch) => t + PLAIN[ch][0] * narrow + gap, -gap) * cap, s = inward ? -1 : 1;
  let at = -total / 2;
  for (const ch of str) {
    const w = PLAIN[ch][0] * narrow * cap, a = (deg + s * (at + w / 2) / r * 180 / Math.PI) * Math.PI / 180;
    x.save(); x.translate(r * Math.sin(a), r * Math.cos(a)); x.rotate(-a + (inward ? Math.PI : 0));
    x.lineWidth = pen; x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 3;
    x.beginPath(); trace(x, mapped(PLAIN[ch][1], p => [-w / 2 + p[0] * narrow * cap, p[1] * cap])); x.stroke(); x.restore();
    at += w + gap * cap;
  }
}

// ---- The bezel's figures: one pen, square bodies with cut corners, 1 tall and FIG wide on the centre lines. [R] the maker's front picture.
export const FIG = 0.72;
const c = 0.13, W = FIG;
const box = ['M', c, 0, 'L', W - c, 0, 'L', W, c, 'L', W, 1 - c, 'L', W - c, 1, 'L', c, 1, 'L', 0, 1 - c, 'L', 0, c, 'Z'];
const FIGURES = {
  0: [W, box],
  1: [0, ['M', 0, 0, 'L', 0, 1]],
  2: [W, ['M', 0, 1 - c, 'L', c * 0.8, 1, 'L', W - c, 1, 'L', W, 1 - c, 'L', W, 0.62, 'L', 0, 0.12, 'L', 0, 0, 'L', W, 0]],
  3: [W, ['M', 0, 0.86, 'L', c, 1, 'L', W - c, 1, 'L', W, 1 - c, 'L', W, 0.64, 'L', W - c * 0.8, 0.54, 'L', 0.16, 0.54, 'M', W - c * 0.8, 0.54, 'L', W, 0.44, 'L', W, c, 'L', W - c, 0, 'L', c, 0, 'L', 0, 0.14]],
  4: [W + 0.05, ['M', 0.27, 1, 'L', 0, 0.3, 'L', W + 0.05, 0.3, 'M', W - 0.1, 0.52, 'L', W - 0.1, 0]],
  5: [W, ['M', W, 1, 'L', 0.03, 1, 'L', 0.03, 0.57, 'L', W - c, 0.57, 'L', W, 0.57 - c, 'L', W, c, 'L', W - c, 0, 'L', c, 0, 'L', 0, 0.12]],
  6: [W, ['M', W * 0.92, 1, 'L', c, 1, 'L', 0, 1 - c, 'L', 0, c, 'L', c, 0, 'L', W - c, 0, 'L', W, c, 'L', W, 0.55 - c, 'L', W - c, 0.55, 'L', 0, 0.55]],
};
/** Width of a figure pair, between the outer centre lines. */
export function figuresWidth(str, cap, gap = 0.3) { return ([...str].reduce((s, d) => s + FIGURES[d][0] + gap, -gap)) * cap; }
/** Figures from the canvas's origin, centred, their centre lines' feet on y = 0. */
export function figures(x, str, cap, pen, gap = 0.3) {
  let at = -figuresWidth(str, cap, gap) / 2;
  x.save(); x.lineWidth = pen; x.lineCap = 'round'; x.lineJoin = 'round';
  for (const d of str) {
    x.beginPath(); trace(x, mapped(FIGURES[d][1], p => [at + p[0] * cap, p[1] * cap])); x.stroke();
    at += (FIGURES[d][0] + gap) * cap;
  }
  x.restore();
}

// ---- The jumping fish with its diver, head to the left. Units of the crown's end radius, the crown's middle at 0,0, so
// the fish is 1.48 long. [R] aquamarine-818020 at 7x, squeezed back to round.
const FRONT = ['M', -0.774, -0.281, 'C', -0.70, -0.13, -0.48, 0.16, -0.043, 0.200, 'C', -0.07, 0.0, -0.17, -0.27, -0.405, -0.392,
  'C', -0.33, -0.375, -0.02, -0.235, 0.06, 0.004, 'C', 0.17, -0.01, 0.30, -0.10, 0.402, -0.232, 'C', 0.53, -0.14, 0.62, -0.05, 0.707, 0.075,
  'L', 0.572, -0.468, 'C', 0.50, -0.40, 0.46, -0.34, 0.395, -0.285, 'C', 0.24, -0.38, 0.0, -0.535, -0.262, -0.540, 'C', -0.46, -0.535, -0.64, -0.41, -0.774, -0.281, 'Z'];
export const FISH = {
  body: FRONT,
  eye: oval(-0.505, -0.275, 0.098, 0.105),            // a hole
  head: oval(0.158, 0.232, 0.136, 0.158),             // the diver's head, over the back
  // the line-drawn fish of the clasp is the same figure, its outlines cut as grooves
  lines: () => [FISH.body, FISH.eye, FISH.head],
};
export const FISH_LENGTH = 0.774 + 0.707;
/** The solid fish, on a canvas whose origin is the crown's middle; k is the crown's end radius in mm. */
export function fish(x, k) {
  const put = (l) => mapped(l, p => [p[0] * k, p[1] * k]);
  x.beginPath(); trace(x, put(FISH.body)); trace(x, put(FISH.eye)); x.fill('evenodd');
  x.beginPath(); trace(x, put(FISH.head)); x.fill();
}
export function fishLines(x, k, pen) {
  x.save(); x.lineWidth = pen; x.lineJoin = 'round';
  for (const l of FISH.lines()) { x.beginPath(); trace(x, mapped(l, p => [p[0] * k, p[1] * k])); x.stroke(); }
  x.restore();
}
