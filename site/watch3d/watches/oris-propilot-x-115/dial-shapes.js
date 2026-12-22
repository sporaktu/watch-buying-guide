// Outlines of the dial, its print and the hands, as plain numbers: no three.js here, so the measuring tools can lay them
// over the photographs. Millimetres, the hands' axis at 0, 12 o'clock +Y, 3 o'clock +X. Angles called deg are clock angles
// (clockwise from 12), angles called at are mathematical (anticlockwise from 3), both in degrees.
//
// Traced on the maker's front picture (10019) and a reviewer's (wa) after laying both on the plane of the dial. That plane
// was set by 44 minute strokes at r 15.65, which land within 0.02 on both pictures; edges were taken where the two agree.
// [M] measured on both, [E] an estimate.

import { D } from './dims.js';

const RAD = Math.PI / 180;

// NOT IN DIMS: the centres of the two small dials. dims.js has (-6.19, -5.61) and (7.55, -0.04), read before the plane was
// set by the strokes. Fitted to the seconds strokes on five pictures and to the reserve's white arc on five pictures.
export const SEC = [-6.07, -5.51];
export const PWR = [7.51, 0.02];
// NOT IN DIMS: lengths of three hands on the same plane (dims.js: 15.55, 4.0, 6.3). [M] within 0.08
export const MINUTE_LEN = 15.78, SEC_LEN = 3.88, PWR_LEN = 6.22;

/** Clock angle of the reserve's mark for each number of days left, 0 to 10. [M] read on both pictures, within 0.3. */
export const PWR_DEG = [212, 166, 128, 96.2, 70.2, 50.1, 32.1, 15.2, -0.7, -15.7, -29.6];

// ---------------------------------------------------------------------------------------------------- small helpers

/** A point at radius r and clock angle deg about c. */
export const polar = (r, deg, c = [0, 0]) => [c[0] + r * Math.sin(deg * RAD), c[1] + r * Math.cos(deg * RAD)];
const clock = (p, c = [0, 0]) => Math.atan2(p[0] - c[0], p[1] - c[1]) / RAD;
/** Points along an arc by clock angle, from d0 to d1 (either way round), about 0.3 apart and at most 8 degrees. */
function arc(c, r, d0, d1, round = 0) {
  const n = Math.max(2, Math.ceil(Math.abs(d1 - d0) * RAD * r / 0.3), Math.ceil(Math.abs(d1 - d0) / 8));
  return Array.from({ length: n + 1 }, (_, i) => [...polar(r, d0 + (d1 - d0) * i / n, c), i === 0 || i === n ? round : 0]);
}
/** The same between two points that lie near the circle; cw: clockwise. */
function along(c, r, a, b, cw, round = 0) {
  const d0 = clock(a, c); let d1 = clock(b, c);
  if (cw) while (d1 < d0) d1 += 360; else while (d1 > d0) d1 -= 360;
  return arc(c, r, d0, d1, round);
}
/** Round the corners of a closed outline: the third number of a point is its radius. */
export function rounded(pts, def = 0) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], r = b[2] ?? def;
    const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    if (lu < 1e-6) continue;
    const turn = Math.PI - Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (lu * lv || 1))));
    if (!r || turn < 0.06) { out.push([b[0], b[1]]); continue; }
    const t = Math.min(r * Math.tan(turn / 2), lu * 0.48, lv * 0.48), k = Math.max(2, Math.ceil(turn / 0.3));
    const p = [b[0] + u[0] / lu * t, b[1] + u[1] / lu * t], q = [b[0] + v[0] / lv * t, b[1] + v[1] / lv * t];
    for (let j = 0; j <= k; j++) {                     // a quadratic through the corner: near enough to an arc at this size
      const s = j / k; out.push([(1 - s) ** 2 * p[0] + 2 * s * (1 - s) * b[0] + s * s * q[0], (1 - s) ** 2 * p[1] + 2 * s * (1 - s) * b[1] + s * s * q[1]]);
    }
  }
  return out;
}
/** A smooth closed line through points; a point with a third number is a corner. */
function spline(pts, steps = 6) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p1 = pts[i], p2 = pts[(i + 1) % n], p0 = p1[2] ? p1 : pts[(i + n - 1) % n], p3 = p2[2] ? p2 : pts[(i + 2) % n];
    const straight = p1[2] && p2[2];
    for (let j = 0; j < (straight ? 1 : steps); j++) {
      const t = j / steps, f = k => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3);
      out.push([f(0), f(1)]);
    }
  }
  return out;
}
/** A rectangle w wide along the circle, from r0 to r1, at a clock angle about c. */
export const stroke = (c, deg, r0, r1, w) => {
  const s = Math.sin(deg * RAD), k = Math.cos(deg * RAD);
  return [[-w / 2, r0], [w / 2, r0], [w / 2, r1], [-w / 2, r1]].map(([x, y]) => [c[0] + x * k + y * s, c[1] - x * s + y * k]);
};

// --------------------------------------------------------------------------------------------------------- the plate

const RING = 15.07;                  // [M] inner edge of the outer ring
const RING6 = 14.62;                 // [M] the same under SWISS MADE, where the ring is wider
const BOSS = 2.66;                   // [M] round middle
// [M] the small seconds' ring is one with the plate (dims.js: 4.5 and 3.1). Between a flat rim outside and one inside lies a
// sunk band with sloped sides; how deep is from its shift between five pictures.
const SEC_OUT = 4.53, SEC_IN = 2.98;
export const BAND = { out: 4.33, floorOut: 4.24, floorIn: 3.28, in: 3.2, depth: 0.12 };
const PWR_OUT = 8.05, PWR_IN = 5.97; // [M] power reserve ring

const O = [0, 0], CORNER = 0.13;     // [M] the plate's corners are cut with a small round tool
const NARROW = 0.05;                 // [E] the same in the sharp corners, where a larger one would eat the point

/** The outer ring's inner edge clockwise from one clock angle to another, with a step inward under each hour named. */
function ring(d0, d1, hours = []) {
  const out = []; let d = d0;
  const step = [[-0.66, RING - 0.02, 0.12], [-0.42, 14.71, 0.08], [0.42, 14.71, 0.08], [0.66, RING - 0.02, 0.12]];   // [M] across, up
  for (const h of hours) {
    const a = h * 30, half = 2.5;
    if (a - half > d + 0.8) out.push(...arc(O, RING, d, a - half - 0.4, out.length ? 0 : NARROW));
    const s = Math.sin(a * RAD), k = Math.cos(a * RAD);
    for (const [x, y, r] of step) out.push([x * k + y * s, -x * s + y * k, r]);
    d = a + half + 0.4;
  }
  if (d1 > d + 0.3) { const last = arc(O, RING, d, d1); last[last.length - 1][2] = NARROW; out.push(...last); } else out.push([...polar(RING, d1), NARROW]);
  return out;
}
const hole = pts => rounded(pts, 0);
const c = (x, y, r = CORNER) => [x, y, r];

const HOLES = {
  // above ORIS, between the struts at 11 and 1; the ring dips to a blunt point under the double marker
  top: hole([...along(O, RING, [-5.5, 14.03], [-1.08, 15.03], true), [-0.4, 14.57, 0.12], [0.4, 14.57, 0.12],
    ...along(O, RING, [1.08, 15.03], [5.5, 14.03], true), c(2.86, 11.08), c(-2.84, 11.08)].map((p, i, l) => (i === 0 || Math.hypot(p[0] - 5.5, p[1] - 14.03) < 0.05 ? [p[0], p[1], CORNER] : p))),
  // under ORIS, down to the boss
  neck: hole([c(-2.29, 8.52), c(2.28, 8.52), ...along(O, BOSS, [0.83, 2.55], [-0.83, 2.55], false, 0.1)]),
  // left: from the strut at 11 round to the strut at 9, over the small seconds
  left: hole([...ring(276.3, 333.3, [10, 11]), c(-3.77, 10.3, 0.2), ...along(O, BOSS, [-1.77, 2.0], [-1.66, -2.07], false, 0.1),
    ...along(SEC, SEC_OUT, [-2.0, -3.4], [-8.86, -1.94], false, 0.12)]),
  // right: from the strut at 1 round to the power reserve
  right: hole([...ring(26.5, 71.7, [1, 2]), ...along(PWR, PWR_OUT, [14.05, 4.7], [2.95, 6.66], false, 0.1), c(3.74, 10.48, 0.2)]),
  // left of the small seconds, between the struts at 9 and 8
  nine: hole([c(-13.24, -0.76, 0.22), ...along(SEC, SEC_OUT, [-9.72, -2.84], [-10.6, -5.74], false, 0.12), c(-14.05, -5.52, 0.08), c(-14.6, -3.76, 0.3), [-14.1, -2.2, 0.6]]),
  // under the small seconds, round to the strut at 7
  seven: hole([c(-13.5, -6.72, 0.1), ...along(SEC, SEC_OUT, [-10.42, -6.86], [-3.68, -9.37], false, 0.12), c(-3.66, -10.36, 0.3), ...ring(206.3, 243.2, [7, 8])]),
  // under the power reserve
  four: hole([...along(PWR, PWR_OUT, [3.07, -6.7], [14.05, -4.68], false, 0.1), ...ring(108.3, 153.3, [4, 5]), c(3.82, -10.32, 0.3)]),
  // under BIG CROWN / PROPILOT X, between the struts at 7 and 5
  six: hole([c(-2.86, -11.1), c(2.86, -11.1), ...along(O, RING, [5.5, -14.03], [3.2, -14.73], true, CORNER), ...along(O, RING6, [2.76, -14.36], [-2.76, -14.36], true, 0.1),
    ...along(O, RING, [-3.2, -14.73], [-5.5, -14.03], true, CORNER)]),
  // between the boss and BIG CROWN / PROPILOT X
  low: hole([...along(O, BOSS, [-0.82, -2.55], [0.92, -2.52], false, 0.12), c(2.32, -8.53, 0.08), c(-2.19, -8.53, 0.08)]),
  // inside the power reserve, round its hub
  pwr: hole([c(2.32, 4.46), ...along(PWR, PWR_IN, [3.98, 4.79], [11.76, 4.14], true, 0.14), c(5.83, 0.95, 0.2), c(6.31, -1.77, 0.12), ...along(PWR, PWR_IN, [13.2, -1.77], [4.2, -4.97], true, 0.12),
    c(2.52, -4.95, 0.06), ...along(O, BOSS, [1.75, -2.0], [1.77, 2.0], false, 0.1)]),
  // the window between its two arms
  arms: hole([c(8.96, 0.88, 0.1), ...along(PWR, PWR_IN, [12.68, 2.8], [13.47, -0.3], true, 0.14), c(9.2, -0.3, 0.14)]),
};
// Inside the small seconds' ring: the two arms and the block that carries the pivot stand between these.
const SEC_HOLES = [
  hole([...along(SEC, SEC_IN, [-7.32, -2.86], [-8.62, -7.02], true, 0.1), c(-5.5, -7.17, 0.16), c(-4.68, -4.52, 0.2)]),
  hole([...along(SEC, SEC_IN, [-9.03, -5.84], [-8.4, -3.66], true, 0.14), c(-6.98, -4.5, 0.2), c(-7.36, -5.86, 0.2)]),
];
const circle = (o, r, n) => Array.from({ length: n }, (_, i) => polar(r, i * 360 / n, o));

/** The plate outside the sunk band of the small seconds, and the part of it inside. */
export const PLATE = { outline: circle(O, D.dialR, 300), holes: [...Object.values(HOLES), circle(SEC, BAND.out, 144)] };
export const SEC_PLATE = { outline: circle(SEC, BAND.in, 144), holes: SEC_HOLES };

// --------------------------------------------------------------------------------------------------------- the print

const band = (o, r0, r1, d0, d1) => [...arc(o, r1, d0, d1), ...arc(o, r0, d1, d0)].map(p => [p[0], p[1]]);
const P_IN = 7.62, P_OUT = 7.9;      // [M] the reserve's white line
const P_SEC = [6.41, 7.5];           // [M] the white sector from 1 to 0

/** Minute strokes. [M] 0.12 wide, 15.24 to 16.06; the two beside 3 and the two beside 6 begin further out. */
export const MINUTES = [];
for (let i = 0; i < 60; i++) {
  if (i % 5 === 0) continue;
  const r0 = i === 14 || i === 16 ? 15.42 : i === 29 || i === 31 ? 15.48 : 15.24;
  MINUTES.push(rounded(stroke(O, i * 6, r0, 16.06, 0.115), 0.05));
}
/** The twelve strokes of the small seconds, round at their ends as all strokes are. [M] */
export const SECONDS = Array.from({ length: 12 }, (_, i) => rounded(stroke(SEC, i * 30, 3.29, 4.2, 0.105), 0.05));

/** The reserve: strokes, the white line with its box at 10 and sector at 0, and the piece of line beyond the gap at 2. [M] */
const boxAt = (() => {               // corners of the box behind 10, read one by one: its sides are not all square to its axis
  const outer = polar(P_OUT, -34.6, PWR), inner = [3.77, 5.29], right = [4.81, 5.92], up = polar(7.51, -24.25, PWR);
  const g0 = polar(7.51, -32.9, PWR), g1 = polar(P_IN, -32.9, PWR);
  return { inner, right, up, g0, g1, outer };
})();
export const RESERVE = [
  ...PWR_DEG.map(d => rounded(stroke(PWR, d, 6.06, 6.4, 0.11), 0.05)),
  // line and box in one piece; the dark line in the box is the plate, left bare
  [...arc(PWR, P_OUT, -34.6, 128.6), ...arc(PWR, P_IN, 128.6, -32.9), ...arc(PWR, 7.51, -32.9, -24.25), boxAt.right, boxAt.inner].map(p => [p[0], p[1]]),
  // line and sector in one piece, joined at the 0
  [...arc(PWR, P_OUT, 130.9, 212.5), ...arc(PWR, P_SEC[0], 212.5, 165.9), ...arc(PWR, P_SEC[1], 165.9, 205.2), ...arc(PWR, P_IN, 205.2, 130.9)].map(p => [p[0], p[1]]),
];
/** The figures: text, middle (radius, clock angle), black or white, tops to the middle or away. [M] */
export const FIGURES = [
  ['10', 6.97, -29.7, true, false], ['9', 6.97, -15.7, false, false], ['8', 6.97, -0.7, false, false], ['7', 6.97, 15.3, false, false], ['6', 6.97, 32.2, false, false],
  ['5', 6.97, 50.0, false, false], ['4', 6.97, 70.3, false, false], ['3', 6.97, 96.2, false, true], ['2', 6.97, 127.9, false, true], ['1', 6.97, 162.6, false, true], ['0', 6.98, 208.8, true, true],
];
export const FIGURE_CAP = 0.9;       // [M]

/** Hour blocks of lume. [M] 0.44 wide, 14.9 to 16.14; 3 is short, 12 is double with slanted feet. */
export const HOURS = [];
for (let h = 1; h < 12; h++) HOURS.push(rounded(stroke(O, h * 30, h === 3 ? 15.65 : 14.9, h === 3 ? 16.22 : 16.14, 0.44), 0.05));
for (const s of [-1, 1]) HOURS.push(rounded([[0.1 * s, 14.71], [0.77 * s, 15.12], [0.77 * s, 16.13], [0.1 * s, 16.13]], 0.05));

/** ORIS, the logo. [M] traced letter by letter; the I and the stem of the R are 0.33 wide. */
const oval = (x, y, rx, ry, p) => Array.from({ length: 64 }, (_, i) => {   // a circle pulled a little toward a square
  const a = i / 64 * 2 * Math.PI, k = Math.cos(a), s = Math.sin(a);
  return [x + rx * Math.sign(k) * Math.abs(k) ** (2 / p), y + ry * Math.sign(s) * Math.abs(s) ** (2 / p)];
});
const Y0 = 9.085, Y1 = 10.575;
export const ORIS = [
  { outline: oval(-1.895, 9.835, 0.83, 0.775, 2.08), holes: [oval(-1.89, 9.835, 0.515, 0.555, 2.08)] },
  {
    outline: spline([[-0.83, Y0, 1], [-0.505, Y0, 1], [-0.505, 9.7, 1], [-0.02, 9.7, 1], [0.09, 9.665], [0.15, 9.56], [0.185, 9.38], [0.22, Y0, 1], [0.555, Y0, 1], [0.49, 9.27], [0.44, 9.54], [0.375, 9.7], [0.26, 9.8, 1], [0.44, 9.93], [0.52, 10.17], [0.45, 10.41], [0.3, 10.53], [0.08, Y1, 1], [-0.83, Y1, 1]]),
    holes: [spline([[-0.505, 9.925, 1], [0.0, 9.925, 1], [0.14, 9.99], [0.2, 10.15], [0.14, 10.3], [0.0, 10.365, 1], [-0.505, 10.365, 1]])],
  },
  { outline: [[0.83, Y0], [1.16, Y0], [1.16, Y1], [0.83, Y1]], holes: [] },
  {
    outline: spline([[2.725, 10.12, 1], [2.71, 10.26], [2.55, 10.45], [2.31, 10.57], [2.09, 10.605], [1.8, 10.555], [1.555, 10.385], [1.45, 10.14], [1.51, 9.935], [1.7, 9.775], [1.95, 9.705], [2.24, 9.645], [2.385, 9.57], [2.445, 9.455], [2.365, 9.33], [2.13, 9.265], [1.89, 9.3], [1.76, 9.415], [1.725, 9.575, 1],
      [1.41, 9.575, 1], [1.445, 9.375], [1.585, 9.185], [1.83, 9.08], [2.1, 9.055], [2.4, 9.1], [2.655, 9.255], [2.76, 9.5], [2.69, 9.755], [2.52, 9.89], [2.25, 9.965], [1.95, 10.015], [1.8, 10.085], [1.75, 10.2], [1.83, 10.335], [2.1, 10.4], [2.32, 10.345], [2.4, 10.23], [2.41, 10.12, 1]]),
    holes: [],
  },
];

/** Print set in type: text, middle, height of its capitals, length. [M] */
export const LINES = [
  { text: 'BIG CROWN', at: [0, -9.3], cap: 0.6, fit: 4.84 },
  { text: 'PROPILOT X', at: [0.01, -10.3], cap: 0.61, fit: 4.92 },
  { text: '10 DAYS', at: [10.86, -1.04], cap: 0.78, fit: 4.2 },
];
/** The same along the edge: middle by clock angle, tops to the middle. [M] */
export const CURVED = [{ text: 'SWISS', deg: 186.05, r: 15.07, cap: 0.5, fit: 2.18 }, { text: 'MADE', deg: 173.95, r: 15.07, cap: 0.5, fit: 2.02 }];

// --------------------------------------------------------------------------------------------------------- the hands

// Each points up the +Y axis from its own pivot. Read off plates turned so that the hand stands upright, at its own height.
const both = right => [...right, ...right.slice().reverse().filter(p => Math.abs(p[0]) > 1e-6).map(p => [-p[0], ...p.slice(1)])];
/** Tail, round hub, neck, blade: half widths, and heights where they change. thin: the same drawn in by that much all round. */
function blade({ tail, tailEnd, hubR, neck, neckAt, shoulder, wide, wideAt, tip, tipAt, len }, thin = 0) {
  const t = tail - thin, n = neck - thin, r = hubR - thin, at = Math.asin(t / r) / RAD, an = Math.atan2(n, neckAt) / RAD + 14;
  const right = [[t, tailEnd + thin, thin ? 0 : 0.1], [t, -r * Math.cos(at * RAD), 0.06], ...arc(O, r, 180 - at - 1, an).slice(0, -1).map(p => [p[0], p[1]]), polar(r, an), [n, neckAt, 0.06],
    [n, shoulder + thin * 0.4, 0.1], [wide - thin, wideAt + thin * 0.4], [tip - thin, tipAt - thin * 0.4], [0, len - thin * 1.4]];
  return rounded(both(right));
}
const HOUR = { tail: 0.765, tailEnd: -1.62, hubR: 1.24, neck: 0.79, neckAt: 1.02, shoulder: 1.76, wide: 1.2, wideAt: 2.22, tip: 0.765, tipAt: 9.4, len: D.hourLen };
const MINUTE = { tail: 0.665, tailEnd: -1.48, hubR: 1.06, neck: 0.665, neckAt: 0.92, shoulder: 1.75, wide: 1.075, wideAt: 2.2, tip: 0.575, tipAt: 15.2, len: MINUTE_LEN };
// `window` is the long opening in the frame, `core` the body under it that shows white there.
export const HANDS = {
  // [M] the hour hand is 2.4 wide at its shoulder, the minute hand 2.15
  hour: { outline: blade(HOUR), core: blade(HOUR, 0.12), window: rounded(both([[0.54, 2.02, 0.12], [0.815, 2.34, 0.12], [0.395, 9.22, 0.1], [0, 9.68, 0.06]])) },
  minute: { outline: blade(MINUTE), core: blade(MINUTE, 0.12), window: rounded(both([[0.29, 1.88, 0.1], [0.69, 2.26, 0.12], [0.225, 14.98, 0.1], [0, 15.3, 0.06]])) },
  // [M] the front part of both small hands is white from `white` to the tip
  seconds: { outline: blade({ tail: 0.33, tailEnd: -1.72, hubR: 0.72, neck: 0.31, neckAt: 0.67, shoulder: 1.1, wide: 0.345, wideAt: 1.12, tip: 0.36, tipAt: 3.3, len: SEC_LEN }), white: 1.1 },
  reserve: { outline: blade({ tail: 0.33, tailEnd: -2.02, hubR: 0.83, neck: 0.335, neckAt: 0.78, shoulder: 0.98, wide: 0.345, wideAt: 1.0, tip: 0.345, tipAt: 5.75, len: PWR_LEN }), white: 1.0 },
};
export const CAP_R = 0.44;           // [M] the polished cap over the axis
export const CAP_HOLE = circle(O, 0.485, 40);   // [M] the hole it stands in: a dark line shows round it

// ----------------------------------------------------------------------------------------- for the measuring tools

/** Everything at the height of the dial's face, for over.py. */
export const SHAPES = {
  plate: { outline: PLATE.outline, holes: PLATE.holes }, seconds: { outline: SEC_PLATE.outline, holes: SEC_PLATE.holes },
  ...Object.fromEntries([...MINUTES, ...SECONDS, ...RESERVE, ...HOURS].map((o, i) => [`print${i}`, { outline: o, holes: [] }])),
  ...Object.fromEntries(ORIS.map((o, i) => [`oris${i}`, o])),
};
/** The hour and minute hand turned to where they stand on a picture. */
export const turned = (list, deg) => list.map(([x, y]) => { const s = Math.sin(deg * RAD), k = Math.cos(deg * RAD); return [x * k + y * s, -x * s + y * k]; });
