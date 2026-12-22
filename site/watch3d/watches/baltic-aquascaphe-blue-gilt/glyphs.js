// Every letter, figure and mark on this watch, drawn from its own outlines: the wordmark with its hooked C, the crown's B, the
// small dial text, the engraved capitals of the case back, the bezel's figures, the dial's 12 and the little fish.
// All draw on a canvas whose units are mm with +Y up (kit/type.js mmCanvas), in the current strokeStyle and fillStyle.
// Shapes read off Baltic's pictures; letters no picture shows larger than a few pixels follow the ones that can be read.
import { DEG, polar } from '../../kit/type.js';

/** One stroke from a list of steps: ['M',x,y] ['L',x,y] ['A',cx,cy,r,from,to] (degrees, anticlockwise from 3; the sign of
 *  to - from gives the sense) ['Q',cx,cy,x,y] ['Z']. */
function stroke(x, path) {
  x.beginPath();
  for (const s of path) {
    if (s[0] === 'M') x.moveTo(s[1], s[2]);
    else if (s[0] === 'L') x.lineTo(s[1], s[2]);
    else if (s[0] === 'A') x.arc(s[1], s[2], s[3], s[4] * DEG, s[5] * DEG, s[5] < s[4]);
    else if (s[0] === 'Q') x.quadraticCurveTo(s[1], s[2], s[3], s[4]);
    else x.closePath();
  }
  x.stroke();
}

// ---- the wordmark. Units of the letters' height, 0 at the left bottom, 5.90 wide. [R] traced on the dial at 26.85 px/mm
const WORDMARK = [
  [['M', 0.055, 0.055], ['L', 0.055, 0.945], ['L', 0.42, 0.945], ['A', 0.42, 0.73, 0.215, 90, -90], ['L', 0.055, 0.515]],
  [['M', 0.42, 0.515], ['L', 0.44, 0.515], ['A', 0.44, 0.285, 0.23, 90, -90], ['L', 0, 0.055]],
  [['M', 1.165, 0], ['L', 1.51, 0.945], ['L', 1.565, 0.945], ['L', 1.915, 0]], [['M', 1.28, 0.3], ['L', 1.8, 0.3]],
  [['M', 2.386, 1], ['L', 2.386, 0.055], ['L', 2.91, 0.055]],
  [['M', 3.17, 0.945], ['L', 3.855, 0.945]], [['M', 3.51, 0.945], ['L', 3.51, 0]],
  [['M', 4.333, 1], ['L', 4.333, 0]],
  [['M', 5.34 + 0.445 * Math.cos(47 * DEG), 0.497 + 0.445 * Math.sin(47 * DEG)], ['A', 5.34, 0.497, 0.445, 47, 322], ['Q', 5.79, 0.33, 5.845, 0.495]],
];
/** BALTIC, `h` high and `w` wide, centred on the origin. pen: the stroke in units of h (0.115 on the dial, 0.07 on the clasp). */
export function baltic(x, h, w, pen = 0.115) {
  x.save(); x.scale(w / 5.9, h); x.translate(-2.95, -0.5);
  x.lineWidth = pen; x.lineCap = 'butt'; x.lineJoin = 'miter';
  for (const p of WORDMARK) stroke(x, p);
  x.restore();
}
/** The crown's B as two closed outlines, [outer, upper hole, lower hole], `h` high, centred: for a raised part. [R] */
export function crownB(h, n = 14) {
  const P = 0.13, bowl = (cx, cy, r, a0, a1) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  const put = (l) => l.map(([a, b]) => [(a - 0.375) * h, (b - 0.5) * h]);
  const outer = [[0, 0], ...bowl(0.47, 0.285, 0.285, -90, 58), ...bowl(0.44, 0.755, 0.245, -48, 90), [0, 1]];
  return [outer, [[P, 0.57], [0.44, 0.57], ...bowl(0.44, 0.72, 0.15, -90, 90).slice(1), [P, 0.87]], [[P, P], [0.47, P], ...bowl(0.47, 0.285, 0.155, -90, 90).slice(1), [P, 0.44]]].map(put);
}

// ---- a light sans for the small dial text and the case back: units of cap height; a glyph is [strokes, width between outer edges]
const O = (cx, cy, rx, ry, a0 = 0, a1 = 360) => { const n = 28, p = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * DEG; p.push([i ? 'L' : 'M', cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return p; };
const S = [['M', 0.6, 0.76], ['Q', 0.56, 0.93, 0.35, 0.93], ['Q', 0.1, 0.93, 0.1, 0.73], ['Q', 0.1, 0.56, 0.36, 0.51], ['Q', 0.645, 0.455, 0.645, 0.27], ['Q', 0.645, 0.065, 0.36, 0.065], ['Q', 0.1, 0.065, 0.07, 0.26]];
const CAPS = {
  A: [[[['M', 0.06, 0], ['L', 0.445, 0.95], ['L', 0.83, 0]], [['M', 0.2, 0.32], ['L', 0.69, 0.32]]], 0.89],
  B: [[[['M', 0.07, 0.065], ['L', 0.07, 0.935], ['L', 0.35, 0.935], ['A', 0.35, 0.725, 0.21, 90, -90], ['L', 0.07, 0.515]], [['M', 0.35, 0.515], ['L', 0.38, 0.515], ['A', 0.38, 0.29, 0.225, 90, -90], ['L', 0.07, 0.065]]], 0.68],
  C: [[O(0.5, 0.5, 0.435, 0.435, 46, 314)], 0.86],
  D: [[[['M', 0.07, 0.065], ['L', 0.07, 0.935], ['L', 0.3, 0.935], ['A', 0.3, 0.5, 0.435, 90, -90], ['Z']]], 0.8],
  E: [[[['M', 0.59, 0.935], ['L', 0.07, 0.935], ['L', 0.07, 0.065], ['L', 0.59, 0.065]], [['M', 0.07, 0.51], ['L', 0.54, 0.51]]], 0.64],
  F: [[[['M', 0.57, 0.935], ['L', 0.07, 0.935], ['L', 0.07, 0]], [['M', 0.07, 0.49], ['L', 0.52, 0.49]]], 0.6],
  H: [[[['M', 0.07, 0], ['L', 0.07, 1]], [['M', 0.7, 0], ['L', 0.7, 1]], [['M', 0.07, 0.51], ['L', 0.7, 0.51]]], 0.77],
  I: [[[['M', 0.07, 0], ['L', 0.07, 1]]], 0.14],
  L: [[[['M', 0.07, 1], ['L', 0.07, 0.065], ['L', 0.55, 0.065]]], 0.58],
  M: [[[['M', 0.07, 0], ['L', 0.07, 0.94], ['L', 0.48, 0.16], ['L', 0.89, 0.94], ['L', 0.89, 0]]], 0.96],
  N: [[[['M', 0.07, 0], ['L', 0.07, 0.93], ['L', 0.7, 0.07], ['L', 0.7, 1]]], 0.77],
  P: [[[['M', 0.07, 0], ['L', 0.07, 0.935], ['L', 0.34, 0.935], ['A', 0.34, 0.69, 0.245, 90, -90], ['L', 0.07, 0.445]]], 0.65],
  Q: [[O(0.475, 0.5, 0.41, 0.435), [['M', 0.6, 0.26], ['L', 0.88, -0.02]]], 0.95],
  R: [[[['M', 0.07, 0], ['L', 0.07, 0.935], ['L', 0.34, 0.935], ['A', 0.34, 0.7, 0.235, 90, -90], ['L', 0.07, 0.465]], [['M', 0.36, 0.465], ['L', 0.62, 0]]], 0.68],
  S: [[S], 0.72],
  T: [[[['M', 0.02, 0.935], ['L', 0.7, 0.935]], [['M', 0.36, 0.935], ['L', 0.36, 0]]], 0.72],
  U: [[[['M', 0.07, 1], ['L', 0.07, 0.37], ['A', 0.385, 0.38, 0.315, 180, 360], ['L', 0.7, 1]]], 0.77],
  W: [[[['M', 0.05, 1], ['L', 0.33, 0.05], ['L', 0.63, 0.9], ['L', 0.93, 0.05], ['L', 1.21, 1]]], 1.26],
  Y: [[[['M', 0.05, 1], ['L', 0.4, 0.47], ['L', 0.75, 1]], [['M', 0.4, 0.47], ['L', 0.4, 0]]], 0.8],
  0: [[O(0.35, 0.5, 0.285, 0.435)], 0.7],
  2: [[[['M', 0.07, 0.7], ['Q', 0.09, 0.935, 0.33, 0.935], ['Q', 0.57, 0.935, 0.57, 0.7], ['Q', 0.57, 0.55, 0.4, 0.38], ['L', 0.09, 0.065], ['L', 0.62, 0.065]]], 0.65],
  ' ': [[], 0.36],
};
/** The letters of a line with the place of each one's middle, for a line `w` wide in all: the gaps take up the rest. */
function spaced(str, h, w) {
  const chars = [...str], sum = chars.reduce((s, c) => s + CAPS[c][1] * h, 0), gap = (w - sum) / Math.max(1, chars.length - 1);
  let at = -w / 2;
  return chars.map((c) => { const l = CAPS[c][1] * h, m = at + l / 2; at += l + gap; return [c, m]; });
}
function cap(x, c, h, pen) {
  x.save(); x.scale(h, h); x.translate(-CAPS[c][1] / 2, -0.5); x.lineWidth = pen; x.lineCap = 'butt'; x.lineJoin = 'round';
  for (const p of CAPS[c][0]) stroke(x, p);
  x.restore();
}
/** A straight line of capitals `h` high and `w` wide, centred on the origin. pen in units of h. */
export function caps(x, str, h, w, pen = 0.135) {
  for (const [c, m] of spaced(str, h, w)) { x.save(); x.translate(m, 0); cap(x, c, h, pen); x.restore(); }
}
/** Capitals round a circle, tops outward: r is the radius of the letters' middle, deg the clock angle of the line's middle,
 *  span the angle it covers. */
export function capsRound(x, str, r, deg, span, h, pen = 0.17) {
  for (const [c, m] of spaced(str, h, span * DEG * r)) {
    const a = deg + m / r / DEG, [px, py] = polar(r, a);
    x.save(); x.translate(px, py); x.rotate(-a * DEG); cap(x, c, h, pen); x.restore();
  }
}
/** The little outlined fish beside 20ATM, `h` high, centred; swims to the right. */
export function fish(x, h, pen = 0.1) {
  x.save(); x.scale(h, h); x.translate(-1.29, -0.5); x.lineWidth = pen; x.lineJoin = 'round'; x.lineCap = 'round';
  stroke(x, [['M', 0.09, 1], ['L', 0.49, 0.48], ['L', 0.04, -0.01], ['Z']]);
  stroke(x, [['M', 0.49, 0.48], ['L', 1.88, 1.04], ['L', 2.53, 0.55], ['L', 1.92, -0.05], ['Z']]);
  stroke(x, [['M', 1.86, 1.04], ['L', 1.92, -0.05]]);
  x.beginPath(); x.arc(2.05, 0.65, 0.085, 0, 7); x.fill();
  x.restore();
}
/** Everything engraved round the case back: [text, middle in clock degrees as one looks at it, span]. [R] */
export const BACK_TEXT = { r: 13.89, h: 0.81, dotR: 0.215, rings: [12.57, 15.16], ringW: 0.15,
  lines: [['BALTIC WATCHES', 11.5, 50], ['STAINLESS STEEL', 71.9, 48.1], ['20ATM', 113.75, 17.5], ['SAPPHIRE CRYSTAL', 169.5, 52.7], ['AQUASCAPHE', 228.5, 38.4], ['ASSEMBLED IN FRANCE', 300.6, 65.3]],
  fish: 128.25, dots: [42.1, 101.2, 137.9, 201.1, 260.4, 340.6] };

// ---- the bezel's figures. Units of their height; [strokes, left edge, right edge]. [R]
const turn = (cx, cy, r, a0, a1) => ['A', cx, cy, r, a0, a1];
const BEZEL = {
  0: { s: [[['M', 0.0665, 0.3035], ['L', 0.0665, 0.6965], turn(0.303, 0.697, 0.2365, 180, 0), ['L', 0.5395, 0.3035], turn(0.303, 0.303, 0.2365, 0, -180), ['Z']]], w: 0.606 },
  1: { s: [[['M', 0.23, 0], ['L', 0.23, 1]], [['M', 0.045, 0.8], ['L', 0.2, 0.93]]], w: 0.31, pen: [0.163, 0.12] },
  3: { s: [[['M', 0.264 + 0.216 * Math.cos(155 * DEG), 0.718 + 0.216 * Math.sin(155 * DEG)], turn(0.264, 0.718, 0.216, 155, -62), ['L', 0.27, 0.527]], [['M', 0.27 + 0.236 * Math.cos(72 * DEG), 0.302 + 0.236 * Math.sin(72 * DEG)], turn(0.27, 0.302, 0.236, 72, -160)]], w: 0.573 },
  4: { s: [[['M', 0.51, 0], ['L', 0.51, 0.936], ['L', 0.21, 0.936], ['L', 0.085, 0.353], ['L', 0.706, 0.353]]], w: 0.706 },
  5: { s: [[['M', 0.58, 0.938], ['L', 0.09, 0.938], ['L', 0.069, 0.49], turn(0.31, 0.331, 0.264, 141, -147)]], w: 0.641 },
};
const PAIR = { 15: 0.177, 45: 0.07, 30: 0.21 };
/** 15, 30 or 45, `h` high, centred on the origin. */
export function bezelFigures(x, str, h, pen = 0.133) {
  const g = [...str].map(c => BEZEL[c]), gap = PAIR[str], w = g[0].w + gap + g[1].w;
  x.save(); x.scale(h, h); x.translate(-w / 2, -0.5); x.lineCap = 'butt'; x.lineJoin = 'miter';
  g.forEach((q, i) => { x.save(); if (i) x.translate(g[0].w + gap, 0); q.s.forEach((p, k) => { x.lineWidth = q.pen ? q.pen[k] : pen; stroke(x, p); }); x.restore(); });
  x.restore();
}

// ---- the dial's 12, 2.82 high and 2.55 wide, centred on the origin. The 1 is a plain bar. [R] mm
const P2 = [[376, 428], [395, 330], [440, 255], [505, 214], [572, 203], [650, 222], [710, 280], [735, 360], [720, 440], [680, 505], [405, 805]].map(([a, b]) => [(a - 457.5) / 261, (157 + 368 - b) / 261]);
/** Adds the 12 to the canvas; grow widens every stroke by that many mm, for the paler edge round the lume. */
export function twelve(x, grow = 0) {
  x.save(); x.lineCap = 'butt'; x.lineJoin = 'round';
  const w = 0.42 + 2 * grow, h = 1.41 + grow;
  x.fillRect(-1.27 - grow, -h, w, 2 * h);
  x.lineWidth = w; x.beginPath(); x.moveTo(...P2[0]);
  for (let i = 1; i < P2.length - 2; i++) { const [a, b] = P2[i], [c, d] = P2[i + 1]; x.quadraticCurveTo(a, b, (a + c) / 2, (b + d) / 2); }
  x.lineTo(...P2.at(-1)); x.stroke();
  x.fillRect(-0.404 - grow, -h, 1.678 + 2 * grow, 0.395 + 2 * grow);
  x.beginPath(); x.moveTo(-0.404 - grow, -1.1); x.lineTo(-0.404 - grow, -0.9 + grow); x.lineTo(-0.2, -0.78 + grow); x.lineTo(0.1, -1.1); x.closePath(); x.fill();
  x.restore();
}
