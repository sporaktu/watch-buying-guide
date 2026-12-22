// The words on the 6190's dial as pen strokes, measured on the maker's front picture (15.16 px/mm). [R] all. Jost, the
// only font here, is narrower and has another M, R, 2 and 6, so the letters are drawn.
// A stroke is [width, x0, y0, seg, seg, ...] along its middle line, with segments as in numerals.js; ends are cut square,
// or level where the width is given as a negative number.
// Millimetres from the dial's centre, y up. No three.js here, so node can load and check it.
import { points } from './numerals.js';

const W = 0.15;                             // the pen of both lines
const TOP = -3.51, MID = -3.785, LOW = -4.025;     // middle lines of a capital's bars
const CAP = -3.435, BASE = -4.1;            // where its stems end
const K = 0.5523;                           // handle length of a quarter circle

/** An ellipse from angle a0 to a1 (degrees, anticlockwise from 3 o'clock) as one stroke. */
function oval(w, cx, cy, rx, ry, a0 = 0, a1 = 360) {
  const n = Math.max(1, Math.round(Math.abs(a1 - a0) / 60)), d = (a1 - a0) / n * Math.PI / 180;
  const k = 4 / 3 * Math.tan(d / 4);
  const at = (a) => [cx + rx * Math.cos(a), cy + ry * Math.sin(a)], out = [w, ...at(a0 * Math.PI / 180)];
  for (let i = 0; i < n; i++) {
    const a = a0 * Math.PI / 180 + d * i, b = a + d, [x, y] = at(a), [u, v] = at(b);
    out.push([x - k * rx * Math.sin(a), y + k * ry * Math.cos(a), u + k * rx * Math.sin(b), v - k * ry * Math.cos(b), u, v]);
  }
  return out;
}
const line = (w, x0, y0, ...to) => [w, x0, y0, ...to];
const O = (x) => [oval(W, x, -3.768, 0.277, 0.268)];
const R = (x) => {
  const r = 0.165, c = x + 0.27, y = TOP - r;
  return [line(W, x, BASE, [x, CAP]),
    [W, x, TOP, [c, TOP], [c + K * r, TOP, c + r, y + K * r, c + r, y], [c + r, y - K * r, c + K * r, y - r, c, y - r],
      [x, y - r]],
    line(-W, x + 0.255, -3.83, [x + 0.485, BASE])];
};
const E = (x) => [line(W, x, BASE, [x, CAP]), line(W, x, TOP, [x + 0.505, TOP]), line(W, x, MID, [x + 0.425, MID]),
  line(W, x, LOW, [x + 0.505, LOW])];

const CHRONOMETRE = [
  oval(W, -3.663, -3.768, 0.277, 0.268, 44, 316),
  line(W, -3.214, BASE, [-3.214, CAP]), line(W, -2.735, BASE, [-2.735, CAP]), line(W, -3.214, -3.765, [-2.735, -3.765]),
  ...R(-2.436), ...O(-1.465),
  line(W, -0.924, BASE, [-0.924, CAP]), line(W, -0.44, BASE, [-0.44, CAP]), line(-0.17, -0.9, CAP, [-0.464, BASE]),
  ...O(0.1),
  line(W, 0.65, BASE, [0.65, CAP]), line(W, 1.26, BASE, [1.26, CAP]),
  line(-0.15, 0.68, CAP, [0.955, -4.05]), line(-0.15, 1.23, CAP, [0.955, -4.05]),
  ...E(1.545), line(0.12, 1.685, -3.262, [1.815, -3.39]),
  line(W, 2.095, TOP, [2.735, TOP]), line(W, 2.415, BASE, [2.415, TOP]),
  ...R(2.887), ...E(3.603),
];

const zero = (x) => [oval(0.15, x, -4.775, 0.236, 0.268)];
const six = (x) => [oval(0.15, x, -4.89, 0.209, 0.152),
  [0.15, x + 0.24, -4.55, [x + 0.12, -4.5, x + 0.03, -4.49, x - 0.04, -4.512],
    [x - 0.17, -4.555, x - 0.214, -4.7, x - 0.209, -4.89]]];
const DEPTH = [
  [0.15, -2.875, -4.565, [-2.81, -4.51, -2.71, -4.485, -2.625, -4.485], [-2.52, -4.485, -2.458, -4.545, -2.458, -4.62],
    [-2.458, -4.75, -2.66, -4.79, -2.76, -4.87], [-2.815, -4.915, -2.85, -4.955, -2.866, -5.0]],
  line(0.15, -2.94, -5.02, [-2.38, -5.02]),
  ...zero(-2.007), ...zero(-1.306),
  // m: thick slanted stems, thin shoulders
  line(0.12, -0.83, -4.72, [-0.953, -5.1]), line(0.045, -0.92, -4.765, [-0.82, -4.735]),
  [0.05, -0.875, -4.87, [-0.8, -4.78, -0.72, -4.735, -0.62, -4.752]],
  [0.12, -0.635, -4.735, [-0.6, -4.76, -0.6, -4.8, -0.615, -4.84], [-0.745, -5.1]],
  [0.05, -0.665, -4.87, [-0.59, -4.78, -0.51, -4.735, -0.41, -4.752]],
  [0.12, -0.425, -4.735, [-0.385, -4.76, -0.39, -4.81, -0.408, -4.86], [-0.44, -4.95],
    [-0.475, -5.045, -0.45, -5.075, -0.4, -5.07]],
  line(0.045, -0.43, -5.09, [-0.35, -5.02]),
  line(0.135, -0.145, -4.735, [0.34, -4.735]), line(0.135, -0.145, -4.935, [0.34, -4.935]),
  ...six(0.841), ...six(1.461), ...zero(2.124),
  // ft: one sign, the f's hook running down into the t
  [0.115, 2.265, -5.285, [2.38, -5.34, 2.44, -5.26, 2.465, -5.17], [2.6, -4.72],
    [2.66, -4.52, 2.75, -4.37, 2.84, -4.37], [2.92, -4.37, 2.94, -4.43, 2.915, -4.5], [2.75, -4.95],
    [2.72, -5.05, 2.75, -5.075, 2.82, -5.065]],
  line(0.06, 2.53, -4.695, [2.99, -4.695]), line(0.045, 2.79, -5.09, [2.88, -5.02]),
];

// The foot's words stand on a ring: x along it from 6 o'clock at radius 13.5, y up from the letters' own foot.
const FOOT_W = 0.115, H = 0.5;
const S = (x) => [[FOOT_W, x + 0.15, H - 0.13, [x + 0.12, H - 0.03, x - 0.14, H - 0.02, x - 0.14, H - 0.145],
  [x - 0.14, H - 0.29, x + 0.165, H - 0.2, x + 0.165, 0.16], [x + 0.165, 0.02, x - 0.15, 0.02, x - 0.165, 0.15]]];
const L = (x) => [line(FOOT_W, x, 0, [x, H]), line(FOOT_W, x, 0.057, [x + 0.27, 0.057])];
const SERICA = [...L(-3.99), ...S(-3.245),
  line(FOOT_W, -2.89, 0, [-2.89, H]), line(FOOT_W, -2.89, H - 0.057, [-2.6, H - 0.057]),
  line(FOOT_W, -2.89, 0.255, [-2.62, 0.255]), line(FOOT_W, -2.89, 0.057, [-2.6, 0.057]),
  line(FOOT_W, -2.5, 0, [-2.5, H]),
  [FOOT_W, -2.5, H - 0.057, [-2.32, H - 0.057], [-2.17, H - 0.057, -2.17, 0.215, -2.32, 0.215], [-2.5, 0.215]],
  [FOOT_W, -2.33, 0.215, [-2.21, 0.215, -2.22, 0.14, -2.2, 0]],
  line(FOOT_W, -1.985, 0, [-1.985, H]), oval(FOOT_W, -1.62, 0.25, 0.185, 0.2, 38, 322),
  line(-FOOT_W, -1.335, 0, [-1.155, H]),
  line(-FOOT_W, -0.975, 0, [-1.155, H]), line(0.1, -1.27, 0.15, [-1.04, 0.15])];
const SWISS = [...S(1.155),
  line(-0.11, 1.45, H, [1.585, 0]), line(-0.11, 1.715, H, [1.585, 0]), line(-0.11, 1.715, H, [1.85, 0]),
  line(-0.11, 1.98, H, [1.85, 0]),
  line(FOOT_W, 2.145, 0, [2.145, H]), ...S(2.49), ...S(2.95), ...L(3.555)];
const FOOT_R = 13.81, FLAT = 0.04;          // radius of the letters' foot at 6 o'clock, and how much less a mm away from it
const UPRIGHT = 0.05;                        // the picture is turned 0.2 degrees clockwise: this turns the ring back

/** Every stroke as { w, at: points, level } in dial coordinates. */
export function strokes() {
  const flat = [...CHRONOMETRE, ...DEPTH].map(([w, ...path]) => ({ w: Math.abs(w), level: w < 0, at: walk(path) }));
  const ring = [...SERICA, ...SWISS].map(([w, ...path]) => ({ w: Math.abs(w), level: w < 0, at: walk(path).map(([x, y]) => {
    const a = (x + UPRIGHT) / 13.5, r = FOOT_R - FLAT * Math.abs(x) - y;
    return [r * Math.sin(a), -r * Math.cos(a)];
  }) }));
  return [...flat, ...ring];
}
/** An open path as points, its end included. */
function walk(path) {
  const end = path[path.length - 1].slice(-2), out = points(path, 0.035);
  return Math.hypot(end[0] - out[0][0], end[1] - out[0][1]) < 1e-6 ? [...out, out[0]] : [...out, end];
}
