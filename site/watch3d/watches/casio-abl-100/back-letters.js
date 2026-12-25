// What is engraved in the back, read off Arno Welzel's picture of an ABL-100WE-1A from behind (18.15 px a mm, the middle between the four screws) [R]. The single
// lines are strokes of a round, narrow engraver's sans; CASIO, the shield and the KC sign are cut broad. The serial number on the picture is that one watch's own and is
// left off. Millimeters from the middle, seen from behind with 12 up, x to the right. Plain numbers, no canvas: node checks them.
import { moved, round } from '../casio-a1000d/engrave.js';
import { shield, wordmark } from './dial-print.js';

const DEG = Math.PI / 180;
/** An open or closed line through the points [x, y, r], its corners rounded by r. */
function bend(pts) {
  const out = [];
  pts.forEach((p, i) => {
    const a = pts[i - 1], b = pts[i + 1], r = p[2] || 0;
    if (!a || !b || !r) { out.push([p[0], p[1]]); return; }
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), d = Math.min(r, la * 0.5, lb * 0.5), q = [p[0] + (a[0] - p[0]) / la * d, p[1] + (a[1] - p[1]) / la * d], s = [p[0] + (b[0] - p[0]) / lb * d, p[1] + (b[1] - p[1]) / lb * d];
    for (let k = 0; k <= 6; k++) { const t = k / 6, u = 1 - t, w = 1.75; const n = u * u + w * u * t + t * t; out.push([(q[0] * u * u + p[0] * w * u * t + s[0] * t * t) / n, (q[1] * u * u + p[1] * w * u * t + s[1] * t * t) / n]); }
  });
  return out;
}
const loop = (x0, y0, x1, y1, r) => { const m = (x0 + x1) / 2; return bend([[m, y1], [x1, y1, r], [x1, y0, r], [x0, y0, r], [x0, y1, r], [m, y1]]); };
const arc = (cx, cy, r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });

// [width, ...strokes] in capitals of height 1
const R = 0.27, S = [[0.56, 0.75], [0.56, 1, R], [0.02, 1, R], [0.02, 0.54, 0.22], [0.58, 0.49, 0.22], [0.58, 0, R], [0, 0, R], [0, 0.26]];
const GLYPHS = {
  A: [0.66, [[0, 0], [0.33, 1], [0.66, 0]], [[0.12, 0.34], [0.54, 0.34]]],
  B: [0.57, [[0, 0.53], [0, 1], [0.52, 1, 0.23], [0.52, 0.53, 0.23], [0, 0.53]], [[0.2, 0.53], [0.57, 0.53, 0.24], [0.57, 0, 0.24], [0, 0], [0, 0.53]]],
  C: [0.58, [[0.58, 0.71], [0.58, 1, R], [0, 1, R], [0, 0, R], [0.58, 0, R], [0.58, 0.29]]],
  D: [0.58, [[0, 0], [0, 1], [0.58, 1, 0.3], [0.58, 0, 0.3], [0, 0]]],
  E: [0.50, [[0.50, 1], [0, 1], [0, 0], [0.50, 0]], [[0, 0.52], [0.44, 0.52]]],
  F: [0.50, [[0.50, 1], [0, 1], [0, 0]], [[0, 0.50], [0.42, 0.50]]],
  G: [0.58, [[0.58, 0.74], [0.58, 1, R], [0, 1, R], [0, 0, R], [0.58, 0, R], [0.58, 0.46], [0.32, 0.46]]],
  H: [0.57, [[0, 0], [0, 1]], [[0.57, 0], [0.57, 1]], [[0, 0.52], [0.57, 0.52]]],
  I: [0, [[0, 0], [0, 1]]],
  J: [0.46, [[0.46, 1], [0.46, 0, 0.23], [0, 0, 0.23], [0, 0.28]]],
  K: [0.57, [[0, 0], [0, 1]], [[0.55, 1], [0, 0.36]], [[0.19, 0.58], [0.57, 0]]],
  L: [0.47, [[0, 1], [0, 0], [0.47, 0]]],
  M: [0.74, [[0, 0], [0, 1], [0.37, 0.06], [0.74, 1], [0.74, 0]]],
  N: [0.58, [[0, 0], [0, 1], [0.58, 0], [0.58, 1]]],
  O: [0.58, loop(0, 0, 0.58, 1, R)],
  Q: [0.58, loop(0, 0, 0.58, 1, R), [[0.36, 0.22], [0.62, -0.04]]],
  R: [0.57, [[0, 0], [0, 1], [0.54, 1, 0.24], [0.54, 0.48, 0.24], [0, 0.48]], [[0.3, 0.48], [0.57, 0]]],
  S: [0.58, S],
  T: [0.60, [[0, 1], [0.60, 1]], [[0.30, 1], [0.30, 0]]],
  U: [0.57, [[0, 1], [0, 0, R], [0.57, 0, R], [0.57, 1]]],
  W: [0.88, [[0, 1], [0.22, 0], [0.44, 0.94], [0.66, 0], [0.88, 1]]],
  0: [0.57, loop(0, 0, 0.57, 1, R)],
  1: [0.20, [[0, 0.78], [0.20, 1], [0.20, 0]]],
  2: [0.56, [[0, 0.74], [0, 1, R], [0.56, 1, R], [0.56, 0.58, 0.2], [0, 0], [0.56, 0]]],
  3: [0.56, [[0, 0.76], [0, 1, 0.26], [0.54, 1, 0.26], [0.54, 0.53, 0.2], [0.2, 0.53]], [[0.2, 0.53], [0.56, 0.53, 0.22], [0.56, 0, R], [0, 0, R], [0, 0.25]]],
  4: [0.58, [[0.42, 0], [0.42, 1], [0, 0.27], [0.58, 0.27]]],
  5: [0.56, [[0.52, 1], [0.06, 1], [0.02, 0.54], [0.3, 0.63, 0.1], [0.56, 0.6, 0.22], [0.56, 0, R], [0, 0, R], [0, 0.24]]],
  6: [0.56, loop(0, 0, 0.56, 0.58, 0.25), [[0, 0.3], [0, 1, R], [0.54, 1, R], [0.54, 0.78]]],
  8: [0.56, loop(0.03, 0.53, 0.53, 1, 0.22), loop(0, 0, 0.56, 0.53, 0.24)],
  9: [0.56, loop(0, 0.42, 0.56, 1, 0.25), [[0.56, 0.7], [0.56, 0, R], [0.02, 0, R], [0.02, 0.22]]],
  '-': [0.46, [[0, 0.47], [0.46, 0.47]]],
  '~': [0.17, [[0, 0.44], [0.17, 0.44]]],          // the short hyphen of WATER-RESISTANT
  ':': [0.02, [[0, 0.05], [0.02, 0.05]], [[0, 0.65], [0.02, 0.65]]],
  '/': [0.34, [[0, -0.05], [0.34, 1.05]]],
};
// a turning cutter leaves no points: every sharp turn that has no round of its own gets a small one
const sharp = (l, i) => { const a = l[i - 1], p = l[i], b = l[i + 1]; if (!a || !b) return false; const u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]]; return (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v)) < -0.05; };
for (const g of Object.values(GLYPHS)) for (let i = 1; i < g.length; i++) if (g[i].length < 14) g[i] = bend(g[i].map((p, k, l) => (p.length < 3 && sharp(l, k) ? [p[0], p[1], 0.07] : p)));

/** A word as strokes, mm: its middle at x 0, capitals cap tall from y 0, spread to width over all. */
export function word(text, cap, width, space = 0.5) {
  const set = [...text].map((c) => { if (c !== ' ' && !GLYPHS[c]) throw new Error(`back: no letter "${c}"`); return GLYPHS[c]; }), wide = set.map(g => (g ? g[0] : space) * cap);
  const gap = (width - wide.reduce((a, b) => a + b, 0)) / (set.length - 1), out = [];
  let x = -width / 2;
  set.forEach((g, i) => { if (g) for (const s of g.slice(1)) out.push(s.map(([a, b]) => [x + a * cap, b * cap])); x += wide[i] + gap; });
  return { strokes: out, gap };
}

// text, the middle's height, from, to, cap, the stroke's width, a space; the ends are read over the ink, so half a stroke comes off each
export const LINES = [
  ['FCC ID : BBQS50W', 7.6, -6.54, 6.91, 1.22, 0.15, 0.24], ['IC : 2388B-S50W', 5.79, -6.40, 6.82, 1.20, 0.15, 0.16], ['CMIIT ID : 2024DJ0429', 3.99, -9.18, 8.42, 1.18, 0.15, 0.3],
  ['3565', -2.17, -5.94, -3.22, 0.92, 0.15], ['ABL-100WE', -2.17, -1.68, 6.40, 1.12, 0.16],
  ['STAINLESS STEEL BACK', -3.96, -7.20, 7.20, 0.94, 0.17, 0.58], ['WATER~RESISTANT', -5.43, -5.60, 5.45, 0.90, 0.17], ['MADE IN THAILAND', -6.88, -4.36, 4.17, 0.76, 0.16, 0.3],
  ['R060', -8.42, 3.73, 7.64, 1.16, 0.16], ['ED', -12.17, -0.96, 0.77, 1.25, 0.16],
];
// round the rim beside the buttons: name in dims.js, text, middle radius, angle (degrees, anticlockwise from the right), length, tops towards the middle or not
export const RIM = [
  ['light', 'LIGHT', 12.95, 161.6, 2.95, false], ['search', 'SEARCH', 13.02, 198.4, 4.2, true], ['adjust', 'ADJUST', 12.95, 17.7, 3.9, false], ['mode', 'MODE/CONNECT', 13.05, -25.5, 8.6, true],
];
const RIM_CAP = 0.88, RIM_LINE = 0.15;
const FRAME = [-6.35, -3.06, -2.84, -1.37];
const SIGNS = [
  // Bluetooth's rune
  [0.19, [[-5.43, 8.9], [-5.43, 11.35]], [[-6.07, 10.72], [-4.72, 9.5], [-5.43, 8.9]], [[-6.07, 9.5], [-4.72, 10.72], [-5.43, 11.35]]],
  // CE: two round arcs, the second with its bar
  [0.21, arc(-2.36, 10.1, 0.95, 80, 280), arc(-0.63, 10.1, 0.95, 80, 280), [[-1.52, 10.1], [-0.72, 10.1]]],
  // UK over CA
  [0.24, bend([[0.85, 11.28], [0.85, 10.32, 0.34], [1.80, 10.32, 0.34], [1.80, 11.28]]), [[2.25, 10.32], [2.25, 11.28]], [[3.12, 11.28], [2.42, 10.80], [3.14, 10.32]],
    bend([[1.88, 9.94], [0.85, 9.94, 0.4], [0.85, 9.0, 0.4], [1.88, 9.0]]), bend([[2.25, 9.0], [2.25, 9.94, 0.36], [3.13, 9.94, 0.36], [3.13, 9.0]]), [[2.25, 9.40], [3.13, 9.40]]],
];
/** KC: a broad stem, two wedges where K's arms leave it, and C as two bows. */
function kc() {
  const bow = (r0, r1, a) => [[...arc(6.44, 10.1, r1, 180 - a, 180 + a), ...arc(6.44, 10.1, r0, 180 + a * 0.98, 180 - a * 0.98)]];
  return [[[[4.42, 8.86], [4.84, 8.86], [4.84, 11.34], [4.42, 11.34]]], [[[4.90, 11.34], [4.90, 10.62], [5.20, 11.34]]], [[[4.90, 8.86], [5.20, 8.86], [4.90, 9.58]]], bow(0.98, 1.30, 78), bow(0.42, 0.74, 66)];
}

/** All of it: lines [{ name, width, strokes }] for single cuts and broad [{ name, pieces }] for wide ones. */
export function engraved() {
  const lines = LINES.map(([text, y, x0, x1, cap, width, space]) => ({ name: text, width, strokes: moved(word(text, cap - width, x1 - x0 - width, space).strokes, (x0 + x1) / 2, y - (cap - width) / 2) }));
  for (const [button, text, r, angle, long, inwards] of RIM) lines.push({ name: text, button, width: RIM_LINE, strokes: round(word(text, RIM_CAP - RIM_LINE, long - RIM_LINE).strokes, RIM_CAP - RIM_LINE, r, angle, inwards) });
  const [x0, y0, x1, y1] = FRAME.map((v, i) => v + (i < 2 ? 0.07 : -0.07));
  lines.push({ name: 'frame', width: 0.14, strokes: [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]] });
  SIGNS.forEach(([width, ...strokes], i) => lines.push({ name: ['Bluetooth', 'CE', 'UKCA'][i], width, strokes }));
  const at = (pieces, dx, dy) => pieces.map(p => p.map(l => l.map(([x, y]) => [x + dx, y + dy])));
  return { lines, broad: [{ name: 'CASIO', pieces: at(wordmark(6.3, 1.12), -0.05, 1.95) }, { name: 'WR', pieces: at(shield(), -0.05, -0.11) }, { name: 'KC', pieces: kc() }] };
}

/** What is wrong with it, in words. btnAt: dims.js, the watch's own axes, whose x runs the other way. */
export function checkEngraving(discR, btnAt) {
  const bad = [], { lines, broad } = engraved(), boxes = [];
  const box = (p) => [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))];
  for (const [text, , x0, x1, cap, width, space] of LINES) { const { gap } = word(text, cap - width, x1 - x0 - width, space); if (gap < width * 1.05) bad.push(`the letters of ${text} touch: ${gap.toFixed(2)} apart`); }
  for (const [, text, , , long] of RIM) { const { gap } = word(text, RIM_CAP - RIM_LINE, long - RIM_LINE); if (gap < RIM_LINE * 1.05) bad.push(`the letters of ${text} touch: ${gap.toFixed(2)} apart`); }
  for (const { name, button, strokes, pieces } of [...lines, ...broad]) {
    const all = strokes ? strokes.flat() : pieces.flat(2);
    if (all.some(p => !Number.isFinite(p[0] + p[1]))) bad.push(`${name} has a point that is no number`);
    if (all.some(p => Math.hypot(...p) > discR)) bad.push(`${name} runs over the edge of the disc`);
    if (!button) { boxes.push([name, box(all)]); continue; }
    const x = -all.reduce((s, q) => s + q[0], 0) / all.length, y = all.reduce((s, q) => s + q[1], 0) / all.length, [bx, by] = btnAt[button];
    if (x * bx < 9 || y * by < 2.5) bad.push(`the word for ${button} is at (${x.toFixed(1)}, ${y.toFixed(1)}), not beside its button`);
  }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const [n, a] = boxes[i], [m, b] = boxes[j]; if (n !== 'frame' && m !== 'frame' && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) bad.push(`${n} runs into ${m}`); }
  return bad;
}
