// The dial's lettering as strokes (this file is the Seamaster 007 Edition's, whose dial carries the same words; smallPrint
// takes this dial's own places for them) and outlines traced from the pictures, and the two raised shapes it is made of: a
// raised stroke (ribbon) and a raised plate with holes (plate). hands.js cuts its skeleton hands from the same plate.
// Everything is in millimetres from the dial's centre, +y up. Traced on Omega's front picture (26.02 px/mm) and on
// Time+Tide's macro of the dial, laid flat over it by eleven points of OMEGA and PROFESSIONAL.
//
// A piece of lettering is { line, closed?, w } (a centre line and the stroke's width) or { poly, holes? } (an outline).
import * as THREE from '../../vendor/three.module.js';
import { omegaOutline } from './logo.js';

const DEG = Math.PI / 180;

/** Catmull-Rom through the points, n steps between each two. */
export function smooth(p, n = 5) {
  const out = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  out.push([...p[p.length - 1]]);
  return out;
}
/** Points of an ellipse from angle a0 to a1, degrees anticlockwise from +x. A whole one is left open for `closed`. */
export function oval(cx, cy, rx, ry, a0 = 0, a1 = 360, n = 32, square = 2) {
  const out = [], e = 2 / square, whole = Math.abs(a1 - a0) >= 360;
  for (let i = 0; i < (whole ? n : n + 1); i++) {
    const a = (a0 + (a1 - a0) * i / n) * DEG, c = Math.cos(a), s = Math.sin(a);
    out.push([cx + rx * Math.sign(c) * Math.abs(c) ** e, cy + ry * Math.sign(s) * Math.abs(s) ** e]);
  }
  return out;
}
/** Corners rounded: points are [x, y, radius, tag]; the tag belongs to the edge that leaves the point. */
export function bend(pts, { closed = false, r: every = 0, steps = 3 } = {}) {
  const n = pts.length, out = [];
  pts.forEach((p, i) => {
    const r = p[2] ?? every, end = !closed && (i === 0 || i === n - 1), a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const ax = a[0] - p[0], ay = a[1] - p[1], bx = b[0] - p[0], by = b[1] - p[1], la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    const cos = (ax * bx + ay * by) / (la * lb || 1), half = Math.acos(Math.min(1, Math.max(-1, cos))) / 2;
    if (end || r < 1e-6 || half < 1e-3 || half > Math.PI / 2 - 1e-3) { out.push([p[0], p[1], p[3]]); return; }
    const d = Math.min(r / Math.tan(half), la * 0.49, lb * 0.49), rr = d * Math.tan(half);
    const mx = ax / la + bx / lb, my = ay / la + by / lb, m = Math.hypot(mx, my), k = rr / Math.sin(half) / m;
    const cx = p[0] + mx * k, cy = p[1] + my * k, s0 = Math.atan2(p[1] + ay / la * d - cy, p[0] + ax / la * d - cx);
    let turn = Math.atan2(p[1] + by / lb * d - cy, p[0] + bx / lb * d - cx) - s0;
    if (turn > Math.PI) turn -= 2 * Math.PI; if (turn < -Math.PI) turn += 2 * Math.PI;
    for (let j = 0; j <= steps; j++) out.push([cx + rr * Math.cos(s0 + turn * j / steps), cy + rr * Math.sin(s0 + turn * j / steps), p[3]]);
  });
  return out;
}

// ---------------------------------------------------------------------------------------------
// The Seamaster script: centre lines, letter by letter in the order a pen would draw them. The last r is hidden by the
// minute hand on the two good pictures; it was read from Monochrome's pictures 8, 11 and 14 (7 px/mm), scaled by OMEGA.

const S_PEN = 0.135, PEN = 0.115;
const SCRIPT = [
  [S_PEN, [-3.43, 4.18], [-3.437, 4.06], [-3.40, 3.94], [-3.30, 3.84], [-3.15, 3.785], [-2.95, 3.765], [-2.75, 3.79], [-2.60, 3.86], [-2.515, 3.97],
    [-2.495, 4.09], [-2.54, 4.21], [-2.65, 4.30], [-2.80, 4.355], [-2.95, 4.41], [-3.07, 4.49], [-3.14, 4.59], [-3.135, 4.70], [-3.05, 4.80],
    [-2.90, 4.87], [-2.70, 4.89], [-2.50, 4.865], [-2.33, 4.79], [-2.23, 4.68], [-2.195, 4.55]],
  // e, and its tail up to the a
  [PEN, [-2.31, 4.065], [-2.17, 4.13], [-2.00, 4.195], [-1.85, 4.255], [-1.70, 4.33], [-1.585, 4.42], [-1.565, 4.50], [-1.65, 4.56], [-1.79, 4.57],
    [-1.93, 4.525], [-2.03, 4.43], [-2.08, 4.31], [-2.08, 4.18], [-2.03, 4.06], [-1.92, 3.99], [-1.79, 3.975], [-1.66, 4.01], [-1.52, 4.08], [-1.37, 4.165]],
  // a: the bowl, then the stem and its tail into the m
  [PEN, [-0.93, 4.49], [-1.02, 4.55], [-1.12, 4.56], [-1.22, 4.51], [-1.30, 4.415], [-1.36, 4.29], [-1.385, 4.16], [-1.35, 4.05], [-1.27, 3.985],
    [-1.18, 3.985], [-1.10, 4.055], [-1.04, 4.18], [-0.98, 4.32], [-0.93, 4.44]],
  [PEN, [-0.82, 4.55], [-0.88, 4.44], [-0.94, 4.30], [-1.00, 4.14], [-1.005, 4.03], [-0.95, 3.985], [-0.86, 4.01], [-0.76, 4.065], [-0.66, 4.15]],
  // m
  [PEN, [-0.45, 4.55], [-0.53, 4.41], [-0.62, 4.24], [-0.70, 4.09], [-0.77, 3.99]],
  [PEN, [-0.54, 4.40], [-0.42, 4.485], [-0.29, 4.545], [-0.195, 4.545], [-0.165, 4.475], [-0.195, 4.375], [-0.26, 4.25], [-0.33, 4.12], [-0.395, 3.99]],
  [PEN, [-0.20, 4.38], [-0.09, 4.455], [0.03, 4.52], [0.13, 4.555], [0.205, 4.53], [0.225, 4.45], [0.195, 4.35], [0.14, 4.23], [0.09, 4.12], [0.08, 4.03],
    [0.125, 3.985], [0.21, 4.015], [0.33, 4.08], [0.48, 4.155]],
  // a
  [PEN, [0.93, 4.48], [0.84, 4.545], [0.74, 4.555], [0.64, 4.505], [0.56, 4.41], [0.50, 4.29], [0.48, 4.16], [0.51, 4.05], [0.59, 3.985], [0.68, 3.985],
    [0.77, 4.05], [0.83, 4.17], [0.88, 4.31], [0.93, 4.44]],
  [PEN, [1.05, 4.54], [0.985, 4.43], [0.925, 4.29], [0.865, 4.13], [0.86, 4.03], [0.905, 3.985], [0.98, 4.03], [1.07, 4.12], [1.19, 4.245], [1.32, 4.385],
    [1.45, 4.53], [1.565, 4.655]],
  // s
  [PEN, [1.565, 4.655], [1.545, 4.55], [1.555, 4.45], [1.595, 4.34], [1.63, 4.23], [1.61, 4.115], [1.52, 4.025], [1.39, 3.975], [1.27, 3.985], [1.175, 4.055]],
  // t: from the s up, down again and on to the e; its bar
  [PEN, [1.62, 4.19], [1.73, 4.245], [1.83, 4.325], [1.91, 4.45], [1.98, 4.58], [2.06, 4.71], [2.14, 4.835], [2.205, 4.925]],
  [PEN, [2.03, 4.66], [1.96, 4.51], [1.89, 4.35], [1.825, 4.20], [1.785, 4.08], [1.80, 3.995], [1.87, 3.985], [1.97, 4.035], [2.09, 4.10], [2.22, 4.16]],
  [PEN, [1.87, 4.665], [2.00, 4.66], [2.14, 4.665], [2.285, 4.66]],
  // e, its tail and the r's upstroke
  [PEN, [2.18, 4.145], [2.30, 4.195], [2.43, 4.255], [2.56, 4.325], [2.675, 4.415], [2.70, 4.495], [2.63, 4.555], [2.50, 4.57], [2.36, 4.525], [2.26, 4.43],
    [2.21, 4.31], [2.215, 4.17], [2.28, 4.05], [2.39, 3.985], [2.52, 3.975], [2.66, 4.01], [2.79, 4.085], [2.90, 4.195], [2.985, 4.33], [3.075, 4.49], [3.175, 4.655]],
  [PEN, [3.175, 4.655], [3.18, 4.55], [3.25, 4.46], [3.335, 4.38], [3.32, 4.26], [3.265, 4.14], [3.245, 4.04], [3.295, 3.98], [3.39, 4.005], [3.50, 4.10]],
];
export const seamaster = () => SCRIPT.map(([w, ...p]) => ({ line: smooth(p, 4), w }));

// ---------------------------------------------------------------------------------------------
// OMEGA, in pixels of an enlargement of the front picture: 260 to the millimetre, x from -3.2, y down from 8.4.

const at = ([u, v]) => [u / 260 - 3.2, 8.4 - v / 260];
const soft = (poly, r = 0.022) => bend(poly.map(p => [p[0], p[1], r]), { closed: true, steps: 2 });
export function omega() {
  const m = [[385, 803], [476, 489], [494, 489], [571, 678], [648, 489], [666, 489], [757, 803], [702, 803], [652, 628], [578, 803], [564, 803], [490, 628], [440, 803]];
  const e = [[787, 803], [787, 492], [978, 492], [978, 548], [843, 548], [843, 620], [973, 620], [973, 675], [843, 675], [843, 748], [978, 748], [978, 803]];
  const a = [[1320, 803], [1473, 487], [1491, 487], [1645, 803], [1587, 803], [1558, 742], [1406, 742], [1378, 803]], hole = [[1433, 692], [1482, 592], [1531, 692]];
  const ring = (u, a0, a1, n) => { const [x, y] = at([u, 646.5]); return oval(x, y, 134.5 / 260, 133 / 260, a0, a1, n); };
  return [
    { poly: omegaOutline(1.516, 5).map(([x, y]) => [x, y + 7.592]) },
    { line: ring(222, 0, 360, 56), closed: true, w: 0.225 },
    { poly: soft(m.map(at)) }, { poly: soft(e.map(at)) },
    { line: ring(1175, 33, 353, 48), w: 0.225, butt: true },
    { poly: soft([[1165, 632], [1329, 632], [1335, 645], [1334, 672], [1322, 690], [1290, 688], [1165, 688]].map(at)) },
    { poly: soft(a.map(at)), holes: [soft(hole.map(at), 0.012)] },
  ];
}
/** The broad arrow: three legs with square-cut ends, meeting in one point. */
export const arrow = () => [{ poly: soft([[0, -5.625], [1.285, -7.82], [1.055, -7.99], [0.152, -6.44], [0.152, -8.22], [-0.152, -8.22], [-0.152, -6.44], [-1.055, -7.99], [-1.285, -7.82]], 0.02) }];

// ---------------------------------------------------------------------------------------------
// The small lines. A letter is drawn by its centre lines inside the box its ink fills: l, r, b, t are the box brought in
// by half the stroke, so the strokes' round ends touch the box. `sq` is the wide squared cut of PROFESSIONAL and SWISS MADE.

const mix = (a, b, k) => a + (b - a) * k;
const GLYPH = {
  A: ({ l, r, b, t }) => { const m = (l + r) / 2, y = 0.3, x = k => mix(l, m, k); return [[[l, b], [m, t]], [[m, t], [r, b]], [[x(y), mix(b, t, y)], [l + r - x(y), mix(b, t, y)]]]; },
  C: ({ l, r, b, t }) => { const R = (t - b) / 2, c = l + R * 1.02, a = Math.acos(Math.min(0.95, (r - c) / R)) / DEG; return [oval(c, (b + t) / 2, R * 1.02, R, a, 360 - a, 22)]; },
  D: ({ l, r, b, t, q }) => [bend([[l, b], [r, b, q], [r, t, q], [l, t], [l, b]], { steps: 4 })],
  E: ({ l, r, b, t }) => { const m = (b + t) / 2; return [[[l, b], [l, t]], [[l, t], [r, t]], [[l, m], [mix(l, r, 0.97), m]], [[l, b], [r, b]]]; },
  F: ({ l, r, b, t }) => { const m = mix(b, t, 0.49); return [[[l, b], [l, t]], [[l, t], [r, t]], [[l, m], [mix(l, r, 0.88), m]]]; },
  H: ({ l, r, b, t }) => { const m = (b + t) / 2; return [[[l, b], [l, t]], [[r, b], [r, t]], [[l, m], [r, m]]]; },
  I: ({ l, r, b, t }) => { const m = (l + r) / 2; return [[[m, b], [m, t]]]; },
  L: ({ l, r, b, t }) => [[[l, t], [l, b]], [[l, b], [r, b]]],
  M: ({ l, r, b, t, sq }) => { const d = sq ? 0 : 0.2 * (r - l), m = (l + r) / 2; return [[[l, b], [l + d, t]], [[l + d, t], [m, sq ? mix(b, t, 0.05) : b]], [[m, sq ? mix(b, t, 0.05) : b], [r - d, t]], [[r - d, t], [r, b]]]; },
  N: ({ l, r, b, t }) => [[[l, b], [l, t]], [[l, t], [r, b]], [[r, b], [r, t]]],
  O: ({ l, r, b, t, q, sq }) => [Object.assign(sq ? bend([[l, b, q], [r, b, q], [r, t, q], [l, t, q]], { closed: true, steps: 4 }) : oval((l + r) / 2, (b + t) / 2, (r - l) / 2, (t - b) / 2, 0, 360, 30), { closed: true })],
  P: ({ l, r, b, t, q }) => { const m = mix(b, t, 0.42); return [[[l, b], [l, t]], bend([[l, t], [r, t, q * 0.75], [r, m, q * 0.75], [l, m]], { steps: 4 })]; },
  R: ({ l, r, b, t, q, sq }) => { const m = mix(b, t, sq ? 0.4 : 0.46), x = sq ? r : mix(l, r, 0.93), k = sq ? q * 0.75 : (t - m) / 2;
    return [[[l, b], [l, t]], bend([[l, t], [x, t, k], [x, m, k], [l, m]], { steps: 5 }), [[mix(l, r, sq ? 0.62 : 0.42), m], [r, b]]]; },
  S: ({ l, r, b, t, q, sq }) => {
    const p = (x, y) => [mix(l, r, x), mix(b, t, y)], k = q * 0.8;
    if (sq) return [bend([[...p(0.97, 0.80), 0], [...p(0.9, 1), k * 0.7], [...p(0, 1), k], [...p(0, 0.55), k], [...p(1, 0.45), k], [...p(1, 0), k], [...p(0.1, 0), k * 0.7], [...p(0.02, 0.2), 0]], { steps: 4 })];
    return [smooth([p(0.93, 0.83), p(0.75, 0.96), p(0.5, 1), p(0.22, 0.93), p(0.09, 0.76), p(0.2, 0.6), p(0.5, 0.505), p(0.82, 0.4), p(0.97, 0.24), p(0.83, 0.06), p(0.5, 0), p(0.2, 0.05), p(0.02, 0.19)], 3)];
  },
  T: ({ l, r, b, t }) => [[[l, t], [r, t]], [[(l + r) / 2, b], [(l + r) / 2, t]]],
  W: ({ l, r, b, t }) => { const x = k => mix(l, r, k); return [[[l, t], [x(0.27), b]], [[x(0.27), b], [x(0.5), t]], [[x(0.5), t], [x(0.73), b]], [[x(0.73), b], [r, t]]]; },
  X: ({ l, r, b, t }) => [[[l, b], [r, t]], [[l, t], [r, b]]],
  0: ({ l, r, b, t }) => { const R = (r - l) / 2; return [Object.assign(bend([[l, b, R], [r, b, R], [r, t, R], [l, t, R]], { closed: true, steps: 6 }), { closed: true })]; },
  1: ({ l, r, b, t }) => { const m = mix(l, r, 0.52); return [[[m, b], [m, t]], [[m, t], [l, mix(b, t, 0.8)]], [[l, b], [r, b]]]; },
  3: ({ l, r, b, t }) => {
    const p = (x, y) => [mix(l, r, x), mix(b, t, y)];
    return [smooth([p(0.04, 0.84), p(0.2, 0.96), p(0.48, 1), p(0.78, 0.94), p(0.92, 0.77), p(0.78, 0.6), p(0.42, 0.535)], 4),
      smooth([p(0.42, 0.535), p(0.8, 0.475), p(1, 0.26), p(0.84, 0.06), p(0.48, 0), p(0.16, 0.05), p(0, 0.2)], 4)];
  },
  m: ({ l, r, b, t }) => { const m = (l + r) / 2, R = (m - l) / 2, arch = (a, c) => bend([[a, mix(b, t, 0.55)], [a, t, R], [c, t, R], [c, b]], { steps: 5 }); return [[[l, b], [l, t]], arch(l, m), arch(m, r)]; },
  f: ({ l, r, b, t, bar }) => { const m = mix(l, r, 0.45); return [bend([[m, b], [m, t, 0.1], [r, t]], { steps: 4 }), [[l, bar], [mix(l, r, 0.98), bar]]]; },
  t: ({ l, r, b, t, bar }) => { const m = mix(l, r, 0.46); return [[[m, b], [m, t]], [[l, bar], [r, bar]]]; },
  '/': ({ l, r, b, t }) => [[[l, b], [r, t]]],
  '-': ({ l, r, b, t }) => [[[l, mix(b, t, 0.41)], [r, mix(b, t, 0.41)]]],
};
/** One letter in the box x0..x1, y0..y1 of its ink, stroke w wide. */
function letter(ch, x0, x1, y0, y1, w, more = {}) {
  const h = w / 2;
  return GLYPH[ch]({ l: x0 + h, r: x1 - h, b: y0 + h, t: y1 - h, q: 0.15, ...more }).map(line => ({ line, closed: line.closed, w }));
}
// Each line: scale and origin of the enlargement it was read from, foot and top (mm), stroke, then [letter, left, right].
const LINES = [
  { k: 270, x: -3.2, y: [2.795, 3.265], w: 0.078, sq: true, set: [['P', -62, 72], ['R', 105, 246], ['O', 268, 430], ['F', 458, 582], ['E', 612, 739], ['S', 765, 908], ['S', 926, 1070], ['I', 1108, 1131],
    ['O', 1165, 1328], ['N', 1355, 1498], ['A', 1530, 1701], ['L', 1735, 1829]] },
  { k: 220, x: -4.4, y: [-2.905, -2.385], w: 0.088, set: [['C', 518, 627], ['O', 655, 775], ['-', 810, 868], ['A', 893, 1006], ['X', 1030, 1115], ['I', 1144, 1166], ['A', 1198, 1312], ['L', 1338, 1411]] },
  { k: 220, x: -4.4, y: [-3.815, -3.31], w: 0.084, set: [['M', 48, 178], ['A', 189, 300], ['S', 306, 378], ['T', 392, 468], ['E', 485, 554], ['R', 578, 656], ['C', 710, 817], ['H', 832, 919], ['R', 943, 1021],
    ['O', 1028, 1146], ['N', 1163, 1252], ['O', 1267, 1386], ['M', 1393, 1526], ['E', 1543, 1613], ['T', 1628, 1705], ['E', 1723, 1791], ['R', 1813, 1892]] },
  { k: 220, x: -4.4, y: [-4.82, -4.175], w: 0.092, set: [['3', 277, 364], ['0', 392, 488], ['0', 515, 611], ['m', 647, 769, -4.375], ['/', 860, 943], ['1', 1040, 1128], ['0', 1152, 1251], ['0', 1276, 1372],
    ['0', 1399, 1498], ['f', 1524, 1580], ['t', 1604, 1660, -4.295]] },
];
// SWISS MADE: [letter, degrees from 6 o'clock towards 3, width]; tops towards the centre.
const SWISS = { r: 15.01, cap: 0.4, w: 0.07, set: [['S', -9.58, 0.45], ['W', -7.34, 0.62], ['I', -5.86, 0.09], ['S', -4.67, 0.42], ['S', -2.8, 0.44], ['M', 3.15, 0.53], ['A', 5.42, 0.45], ['D', 7.28, 0.45], ['E', 9.0, 0.37]] };

/** Every small line of print as strokes. On this dial the lines stand elsewhere than on the three-hand dial they were
 *  traced on: PROFESSIONAL moves by `upper`, the three lines under the centre are set by `lines` (dims.js), and SWISS MADE
 *  lies at `swissR`. */
export function smallPrint({ upper = 0, lines, swissR = SWISS.r }) {
  const out = [];
  LINES.forEach(({ k, x, y, w, sq, set }, i) => {
    const low = i > 0, f = low ? lines.size : 1, mid = (y[0] + y[1]) / 2, at = v => (low ? lines.y[i - 1] + (v - mid) * f : v + upper);
    for (const [ch, a, b, top] of set) out.push(...letter(ch, (a / k + x) * f, (b / k + x) * f, at(y[0]), at(top ?? y[1]), low ? lines.w : w, { sq, bar: at(-4.466) }));
  });
  for (const [ch, deg, wide] of SWISS.set) {
    const s = Math.sin(deg * DEG), c = Math.cos(deg * DEG);
    for (const p of letter(ch, -wide / 2, wide / 2, -SWISS.cap / 2, SWISS.cap / 2, SWISS.w, { sq: true, q: 0.11 })) {
      out.push({ ...p, line: p.line.map(([u, v]) => [s * (swissR - v) + c * u, -c * (swissR - v) + s * u]) });
    }
  }
  return out;
}

/** Pieces moved by (dx, dy). */
export const moved = (pieces, dx, dy) => pieces.map(p => p.line ? { ...p, line: p.line.map(([a, b]) => [a + dx, b + dy]) }
  : { ...p, poly: p.poly.map(([a, b]) => [a + dx, b + dy]), holes: p.holes && p.holes.map(h => h.map(([a, b]) => [a + dx, b + dy])) });

/** Draw pieces on a canvas in millimetres, a little thinner than the raised ones that lie on them. */
export function paint(x, pieces, thin = 0) {
  x.lineJoin = 'round';
  for (const p of pieces) {
    x.beginPath();
    for (const loop of p.line ? [p.line] : [p.poly, ...(p.holes || [])]) {
      loop.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])));
      if (p.poly || p.closed) x.closePath();
    }
    if (p.poly) x.fill('evenodd'); else { x.lineCap = p.butt ? 'butt' : 'round'; x.lineWidth = p.w - thin; x.stroke(); }
  }
}

// ---------------------------------------------------------------------------------------------
// raised shapes

/** Collects triangles; every corner has its own normal. build(uv) gives the geometry; uv(x, y, z, nz) its coordinates,
 *  nz being how far the corner's normal points up. */
export function heap() {
  const P = [], N = [];
  const tri = (a, b, c, na, nb, nc) => {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    if (Math.hypot(...g) < 1e-11) return;
    const m = [na[0] + nb[0] + nc[0], na[1] + nb[1] + nc[1], na[2] + nb[2] + nc[2]];     // each face turns to its normals' side
    if (g[0] * m[0] + g[1] * m[1] + g[2] * m[2] >= 0) { P.push(...a, ...b, ...c); N.push(...na, ...nb, ...nc); } else { P.push(...a, ...c, ...b); N.push(...na, ...nc, ...nb); }
  };
  return {
    tri,
    quad(a, b, c, d, na, nb, nc, nd) { tri(a, b, c, na, nb, nc); tri(a, c, d, na, nc, nd); },
    /** The same triangles again on the other side of the line x = 0. */
    mirror() {
      for (let i = 0, n = P.length; i < n; i += 9) for (const k of [0, 6, 3]) { P.push(-P[i + k], P[i + k + 1], P[i + k + 2]); N.push(-N[i + k], N[i + k + 1], N[i + k + 2]); }
    },
    build(uv) {
      const g = new THREE.BufferGeometry(), U = new Float32Array(P.length / 3 * 2);
      for (let i = 0; i < P.length / 3; i++) { const t = uv(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3 + 2]); U[i * 2] = t[0]; U[i * 2 + 1] = t[1]; }
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      return g;
    },
  };
}
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };

/** A raised stroke along a centre line: `flat` has upright sides, a small bevel and a flat top; otherwise it is half round,
 *  as thick enamel from a pad stands. Ends are round unless the piece says butt. */
export function ribbon(H, { line, closed, w, butt }, z0, z1, { flat = true, bevel = 0.015 } = {}) {
  const h = w / 2, n = line.length;
  // half of the cross-section from the edge to the middle: [across, up, normal across, normal up]
  const Q = Math.SQRT1_2, side = flat
    ? [[[h, z0, 1, 0], [h, z1 - bevel, 1, 0]], [[h, z1 - bevel, Q, Q], [h - bevel, z1, Q, Q]], [[h - bevel, z1, 0, 1], [0, z1, 0, 1]]]
    : [0, 1, 2].map(k => [k, k + 1].map((j) => { const a = j / 3 * Math.PI / 2; return [h * Math.cos(a), z0 + (z1 - z0) * Math.sin(a), Math.cos(a) * 0.85, Math.sin(a)]; }));
  const across = [];                                        // the direction across the stroke at each point, longer in a corner
  for (let i = 0; i < n; i++) {
    const a = line[closed ? (i + n - 1) % n : Math.max(0, i - 1)], p = line[i], b = line[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const d = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]); return l < 1e-9 ? null : [(v[0] - u[0]) / l, (v[1] - u[1]) / l]; };
    const s = d(a, p) || d(p, b), t = d(p, b) || s, m = [s[0] + t[0], s[1] + t[1]], l = Math.hypot(...m) || 1;
    across.push([-m[1] / l, m[0] / l, Math.min(1.6, 2 / l)]);
  }
  const put = (p, c, s, [d, z]) => [p[0] + c[0] * d * s * (c[2] || 1), p[1] + c[1] * d * s * (c[2] || 1), z], nor = (c, s, q) => unit([c[0] * s * q[2], c[1] * s * q[2], q[3]]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n, p = line[i], q = line[j], c = across[i], e = across[j];
    for (const s of [1, -1]) for (const [a, b] of side) H.quad(put(p, c, s, a), put(q, e, s, a), put(q, e, s, b), put(p, c, s, b), nor(c, s, a), nor(e, s, a), nor(e, s, b), nor(c, s, b));
  }
  if (closed) return;
  for (const [i, back] of [[0, 1], [n - 1, -1]]) {
    const p = line[i], [ax, ay] = across[i], out = [ay * -back, ax * back];     // straight out of the end
    if (butt) {
      const f = [...out, 0], c = [ax, ay], [e, g] = [side[0][0], side[side.length - 1][0]], F = [f, f, f, f];
      H.quad(put(p, c, 1, e), put(p, c, -1, e), put(p, c, -1, [h, z1 - bevel]), put(p, c, 1, [h, z1 - bevel]), ...F);
      H.quad(put(p, c, 1, [h, z1 - bevel]), put(p, c, -1, [h, z1 - bevel]), put(p, c, -1, g), put(p, c, 1, g), ...F);
      continue;
    }
    const steps = flat ? 3 : 6, dir = k => { const a = (k / steps - 0.5) * Math.PI, u = Math.sin(a), v = Math.cos(a); return [ax * u + out[0] * v, ay * u + out[1] * v]; };
    for (let k = 0; k < steps; k++) { const c = dir(k), e = dir(k + 1); for (const [a, b] of side) H.quad(put(p, c, 1, a), put(p, e, 1, a), put(p, e, 1, b), put(p, c, 1, b), nor(c, 1, a), nor(e, 1, a), nor(e, 1, b), nor(c, 1, b)); }
  }
}

const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
/**
 * A flat plate standing from z0 to z1, its edges eased by `bevel`. Loops are lists of [x, y, tag]; the tag says what the
 * edge leaving that point is: nothing (a side going down to z0), 'well' (a side going down to `well` only, its edge eased
 * by a third) or 'axis' (no side at all: the other half of the plate joins on there).
 *   slope   how fast the top falls away from x = 0, for the roof of a hand (use it on the half with x >= 0, then mirror)
 *   sides   false leaves the sides out; under adds the face below, without the holes
 */
export function plate(H, outer, holes, z0, z1, { bevel = 0.03, slope = 0, well = z0, under = false, sides = true } = {}) {
  const top = x => z1 - slope * x, up = unit([slope, 0, 1]);
  const turn = (loop, ccw) => {
    if (area(loop) > 0 === ccw) return loop;
    const r = [...loop].reverse();                          // the tag stays with its edge
    return r.map((p, i) => [p[0], p[1], r[(i + 1) % r.length][2]]);
  };
  const loops = [turn(outer, true), ...holes.map(h => turn(h, false))].map(l => l.filter((p, i) => { const q = l[(i + 1) % l.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > 1e-6; }));
  const inner = [];
  for (const loop of loops) {
    const n = loop.length, ease = loop.map(p => (p[2] === 'axis' ? 0 : p[2] === 'well' ? bevel / 3 : bevel));
    const out = loop.map((p, i) => { const q = loop[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, (p[0] - q[0]) / l]; });
    const inset = loop.map((p, i) => {
      const k = (i + n - 1) % n, [a, b] = out[k], [c, d] = out[i], det = a * d - b * c, ea = -ease[k], eb = -ease[i];
      if (Math.abs(det) < 0.02) return [p[0] + c * eb, p[1] + d * eb];
      return [p[0] + (ea * d - eb * b) / det, p[1] + (a * eb - c * ea) / det];
    });
    inner.push(inset);
    if (!sides) continue;
    const at = (i, e) => {                                  // a side's normal at a corner: shared where the turn is gentle
      const a = out[i], b = out[e];
      return a[0] * b[0] + a[1] * b[1] > 0.8 ? unit([a[0] + b[0], a[1] + b[1], 0]) : [...a, 0];
    };
    for (let i = 0; i < n; i++) {
      if (loop[i][2] === 'axis') continue;
      const j = (i + 1) % n, p = loop[i], q = loop[j], a = inset[i], b = inset[j], np = at(i, (i + n - 1) % n), nq = at(i, j), foot = loop[i][2] === 'well' ? well : z0, e = ease[i];
      const P = [p[0], p[1], top(p[0]) - e], R = [q[0], q[1], top(q[0]) - e], cp = unit([np[0] + up[0], np[1] + up[1], np[2] + up[2]]), cq = unit([nq[0] + up[0], nq[1] + up[1], nq[2] + up[2]]);
      H.quad([p[0], p[1], foot], [q[0], q[1], foot], R, P, np, nq, nq, np);
      if (e > 0) H.quad(P, R, [b[0], b[1], top(b[0])], [a[0], a[1], top(a[0])], cp, cq, cq, cp);
    }
  }
  face(H, inner, top, up);
  if (under) face(H, [loops[0]], () => z0, [0, 0, -1]);
}
/** A flat face over an outline, less its holes: z(x) its height, nor its normal. */
export function face(H, loops, z, nor) {
  const v = loops.map(l => l.map(p => new THREE.Vector2(p[0], p[1]))), all = v.flat();
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v[0], v.slice(1))) H.tri(...[a, b, c].map(i => [all[i].x, all[i].y, z(all[i].x)]), nor, nor, nor);
}
/** Several pieces of lettering in one geometry. */
export function raised(pieces, z0, z1, { flat = true, bevel = 0.015 } = {}, H = heap()) {
  for (const p of pieces) { if (p.poly) plate(H, p.poly, p.holes || [], z0, z1, { bevel }); else ribbon(H, p, z0, z1, { flat, bevel }); }
  return H;
}

// ---------------------------------------------------------------------------------------------
// the lume's skin, for the markers and the hands

export const LUME_TILE = 3;                                 // mm of one tile of the maps below
const skins = new WeakMap();
/** Dried Super-LumiNova: a fine grit and a faint unevenness of colour. Coordinates: mm / LUME_TILE. */
export function lumeSkin(M, material) {
  if (!skins.has(M)) {
    const n = 256; let a = 77;
    const r = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
    const field = (cells) => {                              // smooth noise that repeats, `cells` across the tile
      const v = Float32Array.from({ length: cells * cells }, r), f = t => t * t * (3 - 2 * t);
      return (x, y) => { const u = x / n * cells, w = y / n * cells, i = Math.floor(u), j = Math.floor(w), s = f(u - i), t = f(w - j), g = (p, q) => v[(q % cells) * cells + (p % cells)];
        return (g(i, j) * (1 - s) + g(i + 1, j) * s) * (1 - t) + (g(i, j + 1) * (1 - s) + g(i + 1, j + 1) * s) * t; };
    };
    const grit = field(96), grit2 = field(48), cloud = field(9), cloud2 = field(20), h = new Float32Array(n * n), col = new Uint8Array(n * n * 4), nor = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = y * n + x; h[i] = grit(x, y) + grit2(x, y) * 0.8;
      const c = 240 + 10 * (cloud(x, y) - 0.5) + 9 * (cloud2(x, y) - 0.5) + 16 * (grit(x, y) - 0.5), k = i * 4;
      col[k] = col[k + 1] = col[k + 2] = c; col[k + 3] = 255;   // Omega's is a plain white, and the room's lamps are warm
    }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const H = (u, v) => h[((v + n) % n) * n + ((u + n) % n)], dx = (H(x + 1, y) - H(x - 1, y)) * 0.55, dy = (H(x, y + 1) - H(x, y - 1)) * 0.55, l = Math.hypot(dx, dy, 1), k = (y * n + x) * 4;
      nor[k] = 127.5 - 127.5 * dx / l; nor[k + 1] = 127.5 - 127.5 * dy / l; nor[k + 2] = 127.5 + 127.5 / l; nor[k + 3] = 255;
    }
    skins.set(M, [tile(col, n, M.maxAniso, true), tile(nor, n, M.maxAniso, false)]);
  }
  const m = material.clone(), [map, normalMap] = skins.get(M);
  m.map = map; m.normalMap = normalMap; m.normalScale.setScalar(0.5);
  return m;
}
/** A square of RGBA bytes as a repeating texture. */
export function tile(data, size, aniso, srgb) {
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
