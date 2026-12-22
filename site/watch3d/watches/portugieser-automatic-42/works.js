// The calibre 52011 but for its winding, drawn from behind (calibre.js has the frame and the heights): mainplate, train, barrels,
// bridges with their gold lettering, screws, jewels, escapement and balance. The ceramic wheel, its pawls and the rotor are rotor.js.
//
// The outlines are traced on the maker's straight-on picture (atlas-maker.jpg, 81.75 px a mm at full size) and, where its rotor
// lies over the bridges, on SJX's photograph turned to the same frame (atlas-sjx.jpg).
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, insetPoly, polyArea, merge, rng } from '../../kit/geo.js';
import { makeFinishes, plate, wheel, gearOutline, crossings, ringPts, jewel, screw, centred, hairspring, beat } from '../../kit/finishes.js';
import { H, AT, pt } from './calibre.js';
import { COL } from './finish.js';

// ------------------------------------------------------------------------------------------------------------- outlines
// A node is [x, y, r]: a corner turned with a curve that begins r before it. SOFT: as far as the neighbours allow.
const SOFT = 9;
/** Nodes to a closed line of points, every rounded corner a short curve. An outward corner too tight for the bevel stays sharp:
 *  the bevel's inner line would fold there. `hole`: the metal is outside the line. */
function path(nodes, hole = false, steps = 5) {
  const n = nodes.length, out = [], sense = (polyArea(nodes) > 0 ? 1 : -1) * (hole ? -1 : 1);
  nodes.forEach((p, i) => {
    const a = nodes[(i + n - 1) % n], b = nodes[(i + 1) % n];
    const outward = ((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) * sense > 0, r = outward && (p[2] || 0) < 0.21 ? 0 : p[2] || 0;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    if (r < 1e-3 || la < 1e-6 || lb < 1e-6) { out.push([p[0], p[1]]); return; }
    const da = Math.min(r, la * 0.495) / la, db = Math.min(r, lb * 0.495) / lb;
    const A = [p[0] + (a[0] - p[0]) * da, p[1] + (a[1] - p[1]) * da], B = [p[0] + (b[0] - p[0]) * db, p[1] + (b[1] - p[1]) * db];
    for (let k = 0; k <= steps; k++) { const t = k / steps, u = 1 - t; out.push([u * u * A[0] + 2 * u * t * p[0] + t * t * B[0], u * u * A[1] + 2 * u * t * p[1] + t * t * B[1]]); }
  });
  return out.filter((p, i) => { const q = out[(i + 1) % out.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.012; });
}
// NOT IN DIMS: the rings of the bridges (stripes, lettering, both outer edges) have their middle here on the maker's picture, not on
// the rotor's axis: the rotor stands nearer the camera. Everything traced keeps the picture's places, so the rings do too.
const C = [0, -0.35];
const clock = (x, y) => (Math.atan2(x, y) / DEG + 360) % 360;
const ringClock = (x, y) => clock(x - C[0], y - C[1]);
/** Nodes along a circle about c from clock angle a0 to a1 (either way round). */
function arc(r, a0, a1, c = C, step = 3) {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / step)), out = [];
  for (let i = 0; i <= n; i++) { const p = pt(r, a0 + (a1 - a0) * i / n); out.push([c[0] + p[0], c[1] + p[1]]); }
  return out;
}
const round = (nodes, r0, r1 = r0) => { nodes[0][2] = r0; nodes[nodes.length - 1][2] = r1; return nodes; };

/** The line without the points at which a bevel b wide would fold over itself. */
function safe(loop, b, hole = false) {
  let l = loop.slice();
  if ((polyArea(l) < 0) !== hole) l.reverse();
  for (let turn = 0; turn < 60; turn++) {
    const q = insetPoly(l, b), n = l.length;
    const i = l.findIndex((p, k) => { const m = (k + 1) % n; return (l[m][0] - p[0]) * (q[m][0] - q[k][0]) + (l[m][1] - p[1]) * (q[m][1] - q[k][1]) <= 0; });
    if (i < 0) break;
    const a = l[(i + n - 1) % n], c = l[i], d = l[(i + 1) % n], e = l[(i + 2) % n];
    const X = a[0] - c[0], Y = a[1] - c[1], U = e[0] - d[0], V = e[1] - d[1], D = X * V - Y * U, t = Math.abs(D) > 1e-9 ? ((d[0] - c[0]) * V - (d[1] - c[1]) * U) / D : 9;
    const meet = [c[0] + X * t, c[1] + Y * t], mid = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2];
    l[i] = Math.hypot(meet[0] - mid[0], meet[1] - mid[1]) < 0.12 ? meet : mid;
    l.splice((i + 1) % n, 1);
  }
  return l;
}
/** An opening with two round ends, from a to b, r half its width. */
function slot(a, b, r, n = 9) {
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]), out = [];
  for (let i = 0; i <= n; i++) { const q = t - Math.PI / 2 + Math.PI * i / n; out.push([b[0] + r * Math.cos(q), b[1] + r * Math.sin(q)]); }
  for (let i = 0; i <= n; i++) { const q = t + Math.PI / 2 + Math.PI * i / n; out.push([a[0] + r * Math.cos(q), a[1] + r * Math.sin(q)]); }
  return out;
}

// The bridges' screws stand in notches that open outward. [x, y, radius of the notch, slot's angle]
const NOTCH = {
  seal: [-12.93, 7.47, 1.0, -60], left: [-8.17, 12.48, 0.98, -14], right: [8.07, 12.55, 0.98, 83], swiss: [14.2, 5.1, 1.02, 75],
  adj: [15.1, -1.6, 1.05, -55], low: [0.45, -15.5, 1.02, 30], inter: [-14.55, -4.85, 1.05, 60],
};
const FACE = 15.03, LEDGE = 16.4;   // [R] the upper face's outer edge and the lower step's, about C
const from = (r, a) => { const p = pt(r, a); return [C[0] + p[0], C[1] + p[1]]; };
/** The upper face's outer edge from a0 to a1 (clockwise), going round the inside of every notch it meets. */
function rim(a0, a1, names, R = FACE) {
  const out = [];
  let at = a0;
  for (const k of names) {
    const [x, y, r] = NOTCH[k], d = Math.hypot(x - C[0], y - C[1]), ac = a0 + ((ringClock(x, y) - a0) % 360 + 360) % 360;
    const open = Math.acos((R * R + d * d - r * r) / (2 * R * d)) / DEG;
    out.push(...round(arc(R, at, ac - open), 0, 0.14));
    const p = from(R, ac - open), q = from(R, ac + open), b0 = clock(p[0] - x, p[1] - y), b1 = clock(q[0] - x, q[1] - y);
    const sweep = -(((b0 - b1) % 360 + 360) % 360), ring = arc(r, b0, b0 + sweep, [x, y], 12);
    out.push(...ring.slice(1, -1));
    at = ac + open;
  }
  out.push(...round(arc(R, at, a1), names.length ? 0.14 : 0, 0));
  return out;
}
const UNDER = 14.7;                 // the lower step runs this far in, under the face
/** One side of a notch as the lower step meets it: from under the face, along the notch, out to radius R. side -1: anticlockwise of it. */
function side(k, s, R) {
  const [x, y, r] = NOTCH[k], X = x - C[0], Y = y - C[1], d = Math.hypot(X, Y), e = [X / d, Y / d], t = [e[1], -e[0]], out = [];
  const at = (g) => [X + r * (Math.sin(g * DEG) * e[0] + s * Math.cos(g * DEG) * t[0]), Y + r * (Math.sin(g * DEG) * e[1] + s * Math.cos(g * DEG) * t[1])];
  let g0 = -80;
  while (g0 < 0 && Math.hypot(...at(g0)) < UNDER) g0 += 1;
  for (const g of [g0, g0 * 0.66, g0 * 0.33, 0]) out.push(at(g));
  const far = Math.sqrt(R * R - r * r);
  out.push([far * e[0] + s * r * t[0], far * e[1] + s * r * t[1], 0.12]);
  for (const p of out) { p[0] += C[0]; p[1] += C[1]; }
  return out;
}
/** A length of the lower step. An end is a notch's name, or the nodes that close it (from the inside outward). */
function step(start, to, R = LEDGE, r = UNDER) {
  const a = typeof start === 'string' ? side(start, 1, R) : start, b = typeof to === 'string' ? side(to, -1, R) : to;
  const oa = a[a.length - 1], ob = b[b.length - 1], ia = a[0], ib = b[0], ang = (p) => ringClock(p[0], p[1]);
  const mid = arc(R, ang(oa), ang(oa) + ((ang(ob) - ang(oa)) % 360 + 360) % 360), inn = arc(r, ang(ib), ang(ib) - ((ang(ib) - ang(ia)) % 360 + 360) % 360);
  return [...a, ...mid.slice(1, -1), ...b.slice().reverse(), ...inn];
}
const end = (a, b = a) => [from(UNDER, a), [...from(FACE + 0.1, a), 0.1], [...from(LEDGE, b), 0.14]];

const B = AT.balance, BL = AT.barrelL, BR = AT.barrelR;
const TONGUE = 2.08;                // [R] the bridge's round tongue about each barrel's jewel
const OUT = {
  // --- the big barrel bridge ---
  barrel: path([[-14.1, 1.35, 0.6], [-13.1, 1.12, 0.8], [-12.3, 1.33, 0.4], [-11.75, 1.47, 0.25], [-11.42, 1.1, 0.35], [-11.25, 0.2, SOFT], [-10.8, -0.75, SOFT],
    [-10.0, -1.55, SOFT], [-9.1, -2.05, SOFT], [-8.3, -2.27, 0.6], [-3.25, -3.42, 0.3], ...arc(4.66, 222, 138, [0, 0]), [3.25, -3.42, 0.3], [6.0, -2.95, 0.5], [10.35, -2.22, 0.6], [11.25, -1.9, 0.6],
    [11.9, -1.15, 0.6], [13.0, 0.2, 0.6], [13.55, 0.9, 0.5], [14.2, 1.08, 0.3], ...rim(84.4, 278, ['adj', 'low', 'inter'])]),
  windowL: path([[-10.95, -3.72, 0.45], [-4.4, -5.02, 0.5], [-2.5, -6.25, 0.5], [-1.5, -6.62, 0.45], [-1.5, -11.98, 0.55], [-5.5, -10.95, 0.4], [-5.5, -10.1, 0.4],
    ...arc(TONGUE, 93, -26, BL, 8), [-8.85, -7.98, 0.4], [-9.3, -7.5, 0.35], [-11.05, -4.3, 0.4]], true),
  windowR: path([[10.75, -4.12, 0.5], [4.2, -5.22, 0.5], [1.75, -6.6, 0.3], [1.5, -6.95, 0.3], [1.5, -11.98, 0.55], [5.5, -10.95, 0.4], [5.45, -10.1, 0.4],
    ...arc(TONGUE, -95, 26, BR, 8), [8.8, -7.98, 0.4], [9.25, -7.55, 0.35], [10.8, -4.75, 0.4]], true),
  // --- the train bridge ---
  train: path([[1.55, 8.05, 0.35], [2.2, 8.42, 0.4], [3.0, 8.5, 0.5], [3.9, 8.18, 0.6], [4.9, 7.92, 0.6], [5.9, 8.1, 0.6], [6.7, 8.88, 0.5], [7.4, 9.13, 0.5], [11.7, 9.17, 0.06],
    ...rim(50.9, 82.1, ['swiss']).slice(1), [13.6, 1.68, 0.5], [12.85, 1.32, 0.5], [12.3, 0.62, 0.5], [11.6, -0.35, 0.6], [10.95, -1.25, 0.5], [10.3, -1.62, 0.5], [4.5, -2.66, 0.35], [4.02, -2.5, 0.3],
    [3.95, -1.8, 0.5], [4.12, -0.5, SOFT], [4.05, 1.0, SOFT], [3.72, 2.15, 0.6], [3.1, 2.75, 0.4], [2.2, 3.25, 0.4], [1.72, 3.62, 0.3], [1.55, 4.05, 0.3]]),
  windowT: path([[3.55, 5.98, 0.55], [6.75, 5.98, 0.4], [7.3, 5.68, 0.4], [8.0, 5.56, 0.5], [8.7, 5.78, 0.4], [9.05, 6.2, 0.4], [9.55, 6.38, 0.4], [9.98, 6.05, 0.4], [10.95, 4.1, SOFT], [11.2, 2.75, 0.6], [10.95, 2.05, 0.4], [9.8, 1.78, 0.5],
    [8.95, 1.35, 0.5], [8.35, 0.35, 0.5], [7.8, 0.05, 0.4], [6.6, -0.05, 0.4], [6.15, 0.4, 0.4], [6.05, 1.7, 0.6], [6.3, 2.5, 0.5], [6.1, 3.35, 0.5], [5.35, 3.88, 0.5], [4.75, 4.12, 0.4], [3.95, 5.0, 0.4]], true),
  // --- the bridge that carries the seal ---
  seal: path([...rim(284.3, 313.3, ['seal']), [-8.05, 7.72, 0.35], [-7.6, 7.56, 0.25], [-7.18, 7.9, 0.3], [-7.12, 8.4, 0.3], [-8.45, 9.42, 0.4], [-8.75, 9.95, 0.35], [-8.45, 10.42, 0.35],
    [-7.9, 10.5, 0.3], [-5.6, 10.78, 0.5], [-4.9, 10.6, 0.4], [-4.02, 9.65, 0.4], [-3.98, 9.12, 0.3], [-4.4, 8.8, 0.25], [-7.65, 7.05, 0.35], [-8.05, 6.72, 0.3], [-8.0, 5.1, 0.25], [-8.4, 4.82, 0.2],
    [-9.25, 4.52, 0.5], [-10.1, 4.0, 0.6], [-10.75, 3.28, 0.6], [-11.1, 2.8, 0.3], [-11.5, 2.66, 0.2], [-14.2, 3.28, 0.02]]),
  sealHole: slot([-6.62, 9.55], [-6.15, 9.28], 0.5),
  // --- the two bridges beside the balance: a striped ring, and a frosted part a little lower ---
  right: path([...rim(17.4, 48.2, ['right']), ...arc(13.58, 43.4, 19.9), [4.62, 13.2, 0.4]]),
  rightLow: path([[4.5, 12.2, 0.3], [4.32, 11.55, 0.6], [3.98, 10.95, 0.5], [3.85, 10.4, 0.5], [3.95, 9.85, 0.5], [4.4, 9.42, 0.5], [5.1, 9.33, 0.4], ...arc(13.78, 44.2, 19.8)]),
  left: path([...rim(318.2, 343, ['left']), [-4.32, 13.0, 0.3], ...arc(13.58, 341.2, 326.9)]),
  leftLow: path([[-4.45, 11.28, 0.12], [-4.2, 11.6, 0.15], [-4.36, 12.2, 0.2], ...arc(13.78, 341.3, 327.2)]),
  // --- the balance's bridge: the cock with its two claws, the regulator, the frosted seat on the right ---
  cock: path([[-4.22, 12.58, 0.15], [-4.2, 13.6, 0.5], [-3.98, 14.6, 0.6], [-3.6, 15.5, 0.3], [-2.75, 15.68, 0.3], [-1.15, 14.85, 0.4], [-0.6, 14.82, 0.3], [0.1, 14.98, 0.4], [0.76, 14.86, 0.24], [0.76, 14.36, 0.12],
    ...arc(1.36, 24, -160, B, 9), [-0.4, 11.92, 0.12], [-0.2, 11.56, 0.24], [-0.6, 11.36, 0.24], [-1.2, 11.72, 0.5], [-1.62, 12.35, 0.5], [-1.92, 12.88, 0.35], [-2.35, 12.98, 0.35]]),
  regulator: path([...arc(1.82, -20, 98, B, 9), [1.78, 12.45, 0.3], [2.0, 11.95, 0.4], [2.95, 11.25, 0.35], [3.12, 10.85, 0.3], [2.62, 10.27, 0.3], [2.2, 10.27, 0.25], [1.55, 11.05, 0.5], [1.1, 11.38, 0.4], [0.5, 11.3, 0.4], [-0.1, 11.42, 0.3], [-0.9, 11.8, 0.5], [-1.3, 12.6, SOFT], [-1.3, 13.6, SOFT]]),
  seat: path([[1.4, 14.55, 0.3], [1.52, 14.9, 0.3], [2.9, 15.62, 0.3], [3.65, 15.5, 0.35], [4.0, 15.05, 0.5], [4.3, 14.1, SOFT], [4.42, 13.2, SOFT], [4.42, 12.52, 0.12], [2.2, 12.98, 0.3], [1.95, 13.25, 0.3], [1.82, 13.75, 0.5]]),
};
const LEDGES = [
  step([[14.63, 1.1], [14.98, 1.1, 0.05], [16.25, 1.12, 0.12]], 'adj'), step('adj', end(129.2, 128)), step(end(151, 153.5), 'low'), step('low', end(207.6, 204.8)), step(end(232), 'inter'),
  [[-14.45, -3.7], [-15.0, -3.82], [-15.9, -3.98, 0.08], [-15.98, -2.72, 0.05], [-15.62, -2.58, 0.25], [-15.36, -2.2, 0.3], [-15.36, 1.72, 0.3], [-15.6, 2.02, 0.25], [-15.94, 2.12, 0.05], [-15.98, 2.72, 0.2], [-15.72, 2.92, 0.15], [-15.35, 2.55, 0.3], [-14.75, 1.85], [-14.45, 1.6]],
  step([[11.45, 9.12], [11.8, 9.17], [13.45, 9.25, 0.12]], 'swiss'), step('swiss', [[14.4, 1.7], [14.98, 1.7, 0.05], [16.2, 1.72, 0.12]]),
  [[-14.2, 3.32], [-15.8, 3.55, 0.12], [-15.98, 4.0, 0.3], [-15.24, 6.22, 0.06], [-14.78, 6.55, 0.35], [-14.56, 7.1, 0.35], [-14.62, 7.46, 0.06], [-14.35, 7.48, 0.1], ...side('seal', -1, 16.3).reverse().slice(1), ...arc(UNDER, 295, 284.6)],
  [...side('seal', 1, 16.15), [-12.98, 9.45, 0.4], [-12.5, 10.06, 0.4], [-12.0, 10.18, 0.3], [-11.3, 10.15, 0.3], [-10.9, 9.95, 0.03], ...arc(UNDER, 312.4, 306)],
  step([[4.35, 13.8], [4.2, 14.4, 0.2], [4.02, 15.1, 0.2], [4.14, 15.46, 0.12]], 'right', 16.35), step('right', [[10.9, 9.62], [12.4, 9.65, 0.12], [12.6, 9.95, 0.15]], 16.35),
  step([[-9.5, 10.93], [-9.95, 10.87], [-11.6, 10.66, 0.1], [-11.68, 10.92, 0.12]], 'left', 16.35), step('left', [[-4.35, 13.85], [-4.15, 14.5, 0.2], [-4.06, 15.4, 0.15]], 16.3),
].map((n) => path(n));
/** Every traced line by name, for drawing them over the pictures. */
export const trace = () => ({ safe, ...OUT, ...Object.fromEntries(LEDGES.map((l, i) => [`ledge${i}`, l])), ...Object.fromEntries(Object.entries(NOTCH).map(([k, n]) => [`screw ${k}`, ringPts(0.68, 24, n[0], n[1])])) });


// ------------------------------------------------------------------------------------------------------------ lettering
// The bridges' letters are cut with one round tool, so each is a set of lines of one width with round ends: drawn that way, not
// from a font. A glyph is its width and its strokes in a box one cap tall; E is a piece of an ellipse, from angle a to b.
const E = (cx, cy, rx, ry, a, b) => { const n = Math.max(3, Math.ceil(Math.abs(b - a) / 15)); return Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * DEG; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; }); };
const GLYPH = {
  A: [0.68, [[0, 0], [0.34, 1], [0.68, 0]], [[0.12, 0.33], [0.56, 0.33]]],
  B: [0.56, [[0, 0], [0, 1], [0.28, 1], ...E(0.28, 0.76, 0.24, 0.24, 80, -90), [0, 0.52]], [[0.28, 0.52], ...E(0.29, 0.26, 0.27, 0.26, 80, -90), [0, 0]]],
  C: [0.58, [...E(0.3, 0.69, 0.3, 0.31, 18, 180), ...E(0.3, 0.31, 0.3, 0.31, 180, 342)]],
  D: [0.58, [[0, 0], [0, 1], [0.24, 1], ...E(0.24, 0.64, 0.34, 0.36, 80, 0), ...E(0.24, 0.36, 0.34, 0.36, 0, -90), [0, 0]]],
  E: [0.5, [[0.5, 1], [0, 1], [0, 0], [0.5, 0]], [[0, 0.52], [0.44, 0.52]]],
  F: [0.5, [[0.5, 1], [0, 1], [0, 0]], [[0, 0.52], [0.42, 0.52]]],
  H: [0.6, [[0, 0], [0, 1]], [[0.6, 0], [0.6, 1]], [[0, 0.52], [0.6, 0.52]]],
  I: [0.02, [[0.01, 0], [0.01, 1]]],
  J: [0.4, [[0.38, 1], [0.38, 0.25], ...E(0.18, 0.24, 0.2, 0.24, -10, -150)]],
  L: [0.48, [[0, 1], [0, 0], [0.48, 0]]],
  M: [0.74, [[0, 0], [0, 1], [0.37, 0.3], [0.74, 1], [0.74, 0]]],
  N: [0.62, [[0, 0], [0, 1], [0.62, 0], [0.62, 1]]],
  O: [0.6, [...E(0.3, 0.69, 0.3, 0.31, 0, 180), ...E(0.3, 0.31, 0.3, 0.31, 180, 360), [0.6, 0.69]]],
  P: [0.56, [[0, 0], [0, 1], [0.29, 1], ...E(0.29, 0.73, 0.27, 0.27, 80, -90), [0, 0.46]]],
  R: [0.58, [[0, 0], [0, 1], [0.29, 1], ...E(0.29, 0.74, 0.27, 0.26, 80, -90), [0, 0.48]], [[0.28, 0.48], [0.58, 0]]],
  S: [0.56, [...E(0.28, 0.745, 0.26, 0.255, 25, 255), ...E(0.28, 0.255, 0.28, 0.255, 78, -155)]],
  T: [0.62, [[0, 1], [0.62, 1]], [[0.31, 1], [0.31, 0]]],
  U: [0.58, [[0, 1], [0, 0.29], ...E(0.29, 0.29, 0.29, 0.29, 190, 350), [0.58, 0.29], [0.58, 1]]],
  V: [0.66, [[0, 1], [0.33, 0], [0.66, 1]]],
  W: [0.92, [[0, 1], [0.23, 0], [0.46, 0.96], [0.69, 0], [0.92, 1]]],
  Y: [0.64, [[0, 1], [0.32, 0.46], [0.64, 1]], [[0.32, 0.46], [0.32, 0]]],
  0: [0.54, [...E(0.27, 0.69, 0.27, 0.31, 0, 180), ...E(0.27, 0.31, 0.27, 0.31, 180, 360), [0.54, 0.69]]],
  1: [0.28, [[0, 0.74], [0.26, 1], [0.26, 0]]],
  2: [0.54, [...E(0.27, 0.73, 0.26, 0.27, 165, -35), [0, 0], [0.54, 0]]],
  3: [0.54, [...E(0.26, 0.76, 0.24, 0.24, 150, -80), ...E(0.26, 0.27, 0.28, 0.27, 80, -150)]],
  5: [0.54, [[0.5, 1], [0.07, 1], [0.03, 0.56], ...E(0.26, 0.33, 0.28, 0.33, 122, -150)]],
  '-': [0.3, [[0, 0.44], [0.3, 0.44]]], '.': [0.02, [[0.01, 0], [0.01, 0.015]]], ' ': [0.34],
  '(': [0.2, E(0.62, 0.5, 0.62, 0.78, 137, 223)], ')': [0.2, E(-0.42, 0.5, 0.62, 0.78, 43, -43)],
};
/** Places a line of letters on a ring about c, from clock angle a0 to a1, and hands out each stroke in mm. up: tops outward. */
function ringText(str, r, a0, a1, cap, c, up, draw) {
  const gl = [...str].map((ch) => GLYPH[ch]), dir = Math.sign(a1 - a0), span = Math.abs(a1 - a0) * DEG * r;
  const gap = (span - gl.reduce((s, g) => s + g[0], 0) * cap) / (gl.length - 1);
  let at = 0;
  for (const g of gl) {
    const th = (a0 + dir * (at + g[0] * cap / 2) / r / DEG) * DEG, o = [c[0] + r * Math.sin(th), c[1] + r * Math.cos(th)], k = up ? 1 : -1, u = [k * Math.sin(th), k * Math.cos(th)], x = [u[1], -u[0]];
    for (const s of g.slice(1)) draw(s.map(([a, b]) => { const X = (a - g[0] / 2) * cap, Y = (b - 0.5) * cap; return [o[0] + X * x[0] + Y * u[0], o[1] + X * x[1] + Y * u[1]]; }));
    at += g[0] * cap + gap;
  }
}
// [R] The ring of lettering about C: radius of its middle, cap height and each phrase's first and last angle, on SJX's photograph
// for the lower half and on the maker's picture for both ends.
const TEXT_R = 13.5, STROKE = 0.14, TEXT_CAP = 0.93 - STROKE;   // the glyphs are drawn along the middle of their strokes
const WORDS = [['INTERNATIONAL WATCH CO.', 263.9, 201.2], ['THIRTY-ONE (31) JEWELS', 197.2, 142], ['ADJ. TO FIVE (5) POS.', 137.2, 88.6], ['SWISS MADE', 79.7, 49.7]];
const SEAL = [-10.14, 6.56], SEAL_R = 1.68;   // NOT IN DIMS: AT.seal is (-10.1, 6.7); the ring's four sides on the maker's picture give this

const HALF = 17;                    // the engraving's sheet reaches this far each way
function canvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d', { willReadFrequently: true })];   // kept off the graphics card: a lost canvas would come back blank
}
/** The gold in the bridges: white is bare metal, anything else is cut and filled (kit/finishes.js). */
function engraving(aniso) {
  const [c, x] = canvas(4096), k = 4096 / (2 * HALF);
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 4096, 4096);
  x.setTransform(k, 0, 0, -k, 2048, 2048);
  x.lineCap = x.lineJoin = 'round';
  const lines = [];
  const pass = (w, colour) => { x.strokeStyle = colour; for (const [l, q] of lines) { x.lineWidth = q * w; x.beginPath(); l.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.stroke(); } };
  const gold = (list) => { lines.length = 0; lines.push(...list); pass(1, '#8f5f22'); pass(0.74, '#e0a64c'); pass(0.34, '#f6cd84'); };
  const ring = [];
  for (const [w, a, b] of WORDS) ringText(w, TEXT_R, a, b, TEXT_CAP, C, false, (l) => ring.push([l, STROKE]));
  gold(ring);
  // the seal: two names in a ring, and IWC in a fish drawn as an eye
  const [sx, sy] = SEAL, seal = [], put = (l, w) => seal.push([l.map((p) => [sx + p[0], sy + p[1]]), w]);
  put(E(0, 0, SEAL_R, SEAL_R, 0, 360).concat([[SEAL_R, 0]]), 0.055);
  ringText('PROBUS', 1.35, -54, 54, 0.265, [0, 0], true, (l) => put(l, 0.055));
  ringText('SCAFUSIA', 1.37, 238.5, 121.5, 0.265, [0, 0], false, (l) => put(l, 0.055));
  const lid = (x0, y0, top, s) => Array.from({ length: 25 }, (_, i) => { const t = i / 12 - 1; return [x0 * t, s * (y0 + (top - y0) * Math.pow(Math.cos(t * Math.PI / 2), 0.9))]; });
  for (const s of [1, -1]) { put(lid(1.63, 0, 0.69, s), 0.055); put(lid(0.95, 0.52, 1.06, s), 0.05); }
  const T = 0.33, serif = (x0, y0, w) => put([[x0 - w, y0], [x0 + w, y0]], 0.036);
  put([[-0.72, -T], [-0.72, T]], 0.095); serif(-0.72, T, 0.13); serif(-0.72, -T, 0.13);
  put([[-0.42, T], [-0.22, -T]], 0.09); put([[-0.22, -T], [-0.03, T]], 0.04); put([[-0.07, T], [0.13, -T]], 0.09); put([[0.13, -T], [0.33, T]], 0.04);
  serif(-0.43, T, 0.11); serif(-0.06, T, 0.1); serif(0.33, T, 0.09);
  put(E(0.72, 0, 0.29, T, 48, 312), 0.045); put(E(0.75, 0, 0.3, T, 125, 235), 0.09); put([[0.93, 0.13], [0.93, T]], 0.045); put([[0.94, -0.13], [0.93, -0.22]], 0.04);
  gold(seal);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  t.repeat.set(1 / (2 * HALF), 1 / (2 * HALF)); t.offset.set(0.5, 0.5);
  return t;
}
/** The lamps throw no shadow behind the dial, so the bridges' shade on what lies below them is painted: their outlines, blurred. */
function shade() {
  const n = 1024, half = 19, k = n / (2 * half), [m, a] = canvas(n), [c, x] = canvas(n);
  a.setTransform(k, 0, 0, -k, n / 2, n / 2);
  const fill = (l) => { a.beginPath(); l.forEach((p, i) => (i ? a.lineTo(p[0], p[1]) : a.moveTo(p[0], p[1]))); a.closePath(); a.fill(); };
  for (const key of ['barrel', 'train', 'seal', 'right', 'rightLow', 'left', 'leftLow', 'cock', 'seat']) fill(OUT[key]);
  LEDGES.forEach(fill);
  fill(ringPts(3.2, 40));                                        // the rotor's hub
  a.globalCompositeOperation = 'destination-out';
  for (const key of ['windowL', 'windowR', 'windowT', 'sealHole']) fill(OUT[key]);
  // the outline itself is drawn off the sheet; only its shadow falls on it
  x.shadowColor = 'rgba(0,0,0,0.94)'; x.shadowBlur = 1.5 * k; x.shadowOffsetX = 2 * n;
  x.drawImage(m, -2 * n, 0);
  const t = new THREE.CanvasTexture(c);
  t.repeat.set(1 / (2 * half), 1 / (2 * half)); t.offset.set(0.5, 0.5); t.anisotropy = 4;
  return t;
}
/** The fine tooth of a blasted surface: a tileable normal map, 1.8 mm to a tile. */
function tooth(size = 256) {
  const r = rng(52011), h = Float32Array.from({ length: size * size }, () => r() + r() - 1), d = new Uint8Array(size * size * 4), at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (at(x + 1, y) - at(x - 1, y)) * 0.3, v = (at(x, y + 1) - at(x, y - 1)) * 0.3, l = Math.hypot(u, v, 1), k = (y * size + x) * 4;
    d[k] = (-u / l * 0.5 + 0.5) * 255; d[k + 1] = (-v / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 1.8, 1 / 1.8); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

/** The kit's rings with this maker's grain. [R] measured at 26 places on the maker's picture: the scratches lie some 70 degrees off
 *  the radius at a ring's inner edge and swing to 30 at its outer one, always to the same side, and are finer and more even than the
 *  kit's. Only this copy's shader text is changed; were the kit's text to change, the rings fall back to the kit's own grain. */
function slanted(m) {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    base(shader, renderer);
    shader.fragmentShader = shader.fragmentShader
      .replace('clamp( f * w / rho, -0.96, 0.96 )', 'clamp( 0.7 - f * w / rho, -0.96, 0.96 )')
      .replace('v - rho * cs +', 'v + rho * cs +')
      .replaceAll('w / 26.0', 'w / 30.0')
      .replaceAll('a.x * f1 * 0.6 + b.x * f2 * 0.8 + c.x * f3,', 'a.x * f1 * 1.1 + b.x * f2 * 0.3,')
      .replaceAll('a.y * f1 + b.y * f2 * 0.7 + c.y * f3 * 0.5 )', 'a.y * f1 * 1.2 + b.y * f2 * 0.2 )');
  };
  m.customProgramCacheKey = () => `${key}-slanted`;
  return m;
}

// ------------------------------------------------------------------------------------------------------------ small parts
const loose = (g) => {
  const o = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv', 'finCentre'].includes(k)) o.deleteAttribute(k);
  if (!o.attributes.uv) o.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(o.attributes.position.count * 2), 2));
  return o;
};
const mm = (g) => { const p = g.attributes.position, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { u[i * 2] = p.getX(i); u[i * 2 + 1] = p.getY(i); } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; };
/** Turned parts about `at`: each run of [radius, height] points is one smooth surface, given from the middle outward. */
function turned(at, runs, segs = 40) {
  return merge((Array.isArray(runs[0][0]) ? runs : [runs]).map((run) => {
    const g = new THREE.LatheGeometry(run.map((p) => new THREE.Vector2(Math.max(p[0], 1e-4), p[1])).reverse(), segs);
    g.rotateX(Math.PI / 2); g.translate(at[0], at[1], 0);
    return mm(loose(g));
  }));
}
/** A flat face at height z. */
const flat = (outline, z, holes = []) => plate(outline, { holes, z0: z - 0.01, z1: z, bevel: 0 }).top;
/** A rounded bar along points [x, y], half its width r, standing h over z: raised letters, wire springs. */
function rib(line, r, z, h) {
  const pts = line.filter((p, i) => !i || Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) > 1e-3), n = pts.length, turn = (i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const rows = pts.map((p, i) => [p, turn(i), 1]), first = rows[0], last = rows[n - 1];
  const cap = (row, s) => [0.45, 0.85, 1].map((t) => [[row[0][0] + s * r * t * row[1][0], row[0][1] + s * r * t * row[1][1]], row[1], Math.sqrt(1 - t * t) + 0.02]);
  const all = [...cap(first, -1).reverse(), ...rows, ...cap(last, 1)];
  return mm(loose(gridGeo(all.length, 7, (i, j, o) => { const [p, t, w] = all[i], a = Math.PI * j / 6; o[0] = p[0] - t[1] * r * w * Math.cos(a); o[1] = p[1] + t[0] * r * w * Math.cos(a); o[2] = z + h * w * Math.sin(a); }, null, { flip: true })));
}
/** A round wire through points [x, y, z]. */
const wire = (pts, r, n = 60) => loose(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 8));
const sector = (r0, r1, a0, a1) => [...arc(r1, a0, a1, [0, 0]), ...arc(r0, a1, a0, [0, 0])];

export async function buildWorks({ M, frozen, report }) {
  const group = new THREE.Group(), K = makeFinishes(M);
  const grain = tooth(), spare = [K.gold, K.rose, K.blued];
  const blasted = (o) => new THREE.MeshPhysicalMaterial({ metalness: 1, normalMap: grain, normalScale: new THREE.Vector2(0.35, 0.35), ...o });
  const steel = 0xefede9;           // rhodium plating, a little warm: the lamps behind the watch are a little blue
  const mat = {
    // three broad waves across the bridges, [R] 2.75 from ridge to ridge, one of them on the upper face's edge
    stripe: slanted(K.circular({ color: steel, centre: C, width: 2.75, r0: 1.28, dish: 0.1, arc: 2.3, roughness: 0.32, anisotropy: 0.55, tone: 0.42, relief: 0.05, map: engraving(M.maxAniso), engrave: 0.008 })),
    edge: M.polished,
    frost: blasted({ color: 0xbebdbb, roughness: 0.5, normalScale: new THREE.Vector2(0.55, 0.55) }),
    perlage: K.perlage({ color: 0x9a9895, pitch: 1.12, spot: 1.2, dish: 0.018, relief: 0.05, tone: 0.3, roughness: 0.44, anisotropy: 0.34, glare: 0.2 }),
    perlageFine: K.perlage({ color: 0xa3a19d, pitch: 0.74, spot: 0.78, dish: 0.018, relief: 0.05, tone: 0.3, roughness: 0.44, anisotropy: 0.34, glare: 0.2 }),
    floor: blasted({ color: 0x92908d, roughness: 0.34, normalScale: new THREE.Vector2(0.2, 0.2) }),
    snail: K.snail({ color: 0xc9c7c3, ownCentre: true, arms: 230, twist: 8.2, dish: 0.26, roughness: 0.27, tone: 0.22 }),
    wheel: K.grain({ color: 0xc4c2be, ownCentre: true, fine: 0.045, tone: 0.2 }),
    gilt: K.grain({ color: 0xcfa257, ownCentre: true, fine: 0.045, roughness: 0.32, tone: 0.2 }),
    gold: K.gold.clone(),
    arm: blasted({ color: 0xc6a167, roughness: 0.36, normalScale: new THREE.Vector2(0.5, 0.5) }),
    cock: K.brushed({ color: 0xcbcac7, angle: 4 * DEG, fine: 0.024, tone: 0.12, relief: 0.045, roughness: 0.33, anisotropy: 0.7, glare: 0.3 }),
    regulator: K.brushed({ color: 0xd2d1ce, angle: -20 * DEG, fine: 0.026, tone: 0.12, relief: 0.045, roughness: 0.33, glare: 0.3 }),
    screw: new THREE.MeshPhysicalMaterial({ color: 0xd3d2cf, metalness: 1, roughness: 0.16 }),
    slot: new THREE.MeshStandardMaterial({ color: 0x4c4c4e, metalness: 1, roughness: 0.45 }),
    deep: K.snail({ color: 0x6a6966, ownCentre: true, arms: 230, twist: 8.2, dish: 0.26, roughness: 0.3, tone: 0.2 }),       // the drums' lids, in the bridges' shade
    mirror: new THREE.MeshPhysicalMaterial({ color: 0x1f2022, metalness: 1, roughness: 0.09 }),   // [R] the ring inside a ratchet is polished black
    ruby: K.ruby, dark: K.shadow,
    black: new THREE.MeshPhysicalMaterial({ color: 0x55565a, metalness: 1, roughness: 0.28 }),     // the click and the pallets' lever: dark steel
    shade: new THREE.MeshBasicMaterial({ color: 0x000000, map: shade(), transparent: true, depthWrite: false }),
    touch: new THREE.MeshBasicMaterial({ color: 0x000000, vertexColors: true, transparent: true, depthWrite: false }),
  };
  mat.gold.color.setHex(0xe9c284);
  mat.ruby.color.setHex(0x74063c); mat.ruby.emissive.setHex(0x460430); mat.ruby.emissiveIntensity = 0.42; mat.ruby.envMapIntensity = 0.9;

  const bag = {};
  const add = (key, ...gs) => { for (const g of gs) (bag[key] ||= []).push(loose(g)); };
  // the shade lies on every low face, a hair above it
  const under = (g, z) => { const s = g.clone(); s.translate(0, 0, 0.014); add('shade', s); return z; };
  /** A plate: its finished top in `key`, its polished edge, and the bridges' shade on it when it lies low. */
  const slab = (key, line, z0, z1, { holes = [], bevel = 0.13, holeBevel = 0.12, low = false, edge = 'edge', at = null } = {}) => {
    const p = plate(safe(line, bevel), { holes: holes.map((h) => safe(h, holeBevel, true)), z0, z1, bevel, holeBevel });
    if (low) under(p.top);
    add(key, at ? centred(p.top, at) : p.top); add(edge, p.edge);
    return p;
  };
  /** A soft dark line on a face at height z, from line a (dark) to line b (gone). */
  const touch = (a, b, z, dark = 0.55, closed = true) => {
    const P = [], N = [], U = [], Q = [], n = a.length, put = (p, k) => { P.push(p[0], p[1], z); N.push(0, 0, 1); U.push(0, 0); Q.push(0, 0, 0, k); };
    for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n; put(a[i], dark); put(a[j], dark); put(b[j], 0); put(a[i], dark); put(b[j], 0); put(b[i], 0); }
    const g = new THREE.BufferGeometry();
    for (const [k, v, w] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', Q, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, w));
    (bag.touch ||= []).push(g);
  };
  const halo = (at, r, w, z, dark) => touch(ringPts(r * 0.94, 32, ...at), ringPts(r + w, 32, ...at), z, dark);

  // ---- jewels, screws and pins. Each returns the hole it needs in its plate: the hole's bevel is the top of its polished sink.
  const setJewel = ([x, y, r, R, pivot = 0], z, deep = 0.16) => {
    const at = [x, y];
    add('edge', turned(at, [[r * 0.98, z - deep], [R - 0.2, z - deep + 0.015], [R - 0.1, z - 0.1]], 48));
    if (pivot) {                    // the barrels' and the winding wheels': a ring of ruby round a broad steel pivot with a domed end
      add('ruby', turned(at, [[pivot, z - 0.3], [pivot + 0.03, z - 0.17], [pivot + (r - pivot) * 0.35, z - 0.12], [r * 0.9, z - 0.1], [r, z - 0.17], [r, z - 0.4]], 48));
      add('edge', turned(at, [[0, z - 0.05], [pivot * 0.5, z - 0.065], [pivot * 0.8, z - 0.1], [pivot * 0.96, z - 0.16], [pivot, z - 0.24], [pivot, z - 0.5]], 36));
    } else { const j = jewel(at, r, z - 0.08, { segs: 36 }); add('ruby', j.stone); add('edge', j.pivot); }
    return ringPts(R - 0.1, 44, x, y);
  };
  const setScrew = (x, y, r, z0, z1, deg) => { const s = screw([x, y], r, z0, z1, deg, { slot: 0.13, bevel: 0.07 }); add('screw', s.head); add('slot', s.slot); };
  const setPin = (x, y, r, R, z) => {
    add('edge', turned([x, y], [[0, z - 0.02], [r * 0.6, z - 0.03], [r * 0.95, z - 0.08], [r, z - 0.3]], 24)); add('dark', turned([x, y], [[r * 0.9, z - 0.25], [R, z - 0.24]], 24));
    return ringPts(R, 28, x, y);
  };

  // ---- mainplate: the face with its well for balance and train, raised pads round the rim, and the sunk places of the case screws
  const PAD = H.bridgeLow - 0.05, WELL = H.plate - 0.42, SUNK = H.plate + 0.3;   // [E] heights
  const wellArc = arc(5.35, 109, -209, B, 6);
  const well = path([...wellArc, [2.6, 7.2, 0.5], [2.6, 3.0, 1], [4.0, -3.2, 1], [10.6, -2.8, 1], [12.3, 2, 1], [11.8, 7.4, 1.5], [8.8, 11.2, 1]]);
  slab('perlage', ringPts(18.55, 180), H.plateBottom, H.plate, { holes: [well], bevel: 0.08, low: true });
  const floorB = flat(ringPts(5.7, 80, ...B), WELL); under(floorB); add('floor', floorB);
  const floorT = flat(path([[2.2, 7.6], [2.2, 2.8], [3.6, -3.6], [11, -3.2], [12.8, 2], [12.2, 7.6], [9, 11.6], [5.9, 11.9], [5.0, 9.6], [3.6, 7.9]]), WELL + 0.02); under(floorT); add('perlageFine', floorT);
  const pads = [
    path([[-13.45, 11.85, 0.1], [-12.05, 10.38, 0.1], [-10.5, 10.2], [-4.75, 10.9], [-5.05, 13], [-4.75, 15.3, 0.3], [-5.05, 17.35, 0.1], ...arc(18.45, 344, 313, [0, 0])]),
    path([[6.2, 13.0], [6.28, 14.72, 0.3], [7.05, 16.4, 0.1], ...arc(18.45, 24, 45, [0, 0]), [12.6, 12.35, 0.3], [11.0, 11.32, 0.3], [9.6, 11.15], [7.4, 11.3]]),
    path([...arc(18.45, 279.5, 250.5, [0, 0]), [-15.9, -6.2, 0.2], [-15.9, -2.72, 0.1], [-16.2, -2.62, 0.3], [-16.36, -2.2, 0.3], [-16.36, 1.7, 0.3], [-16.15, 2.05, 0.25], [-15.9, 2.12, 0.1], [-15.9, 2.92, 0.1]]),
    path([...sector(14.9, 18.45, 86.6, 121)]),
    path([...sector(15.6, 18.45, 193, 204)]),
  ];
  const post = [-17.15, -2.2];
  pads.forEach((l, i) => slab('perlage', l, H.plate - 0.05, PAD, { bevel: 0.1, holeBevel: 0.08, low: true, holes: i === 2 ? [ringPts(0.52, 32, ...post)] : [] }));
  add('edge', turned(post, [[0, PAD - 0.06], [0.16, PAD - 0.08], [0.27, PAD - 0.16], [0.28, PAD - 0.4]], 28), turned(post, [[0.26, PAD - 0.3], [0.44, PAD - 0.26], [0.52, PAD - 0.07]], 32));
  for (const k of ['seal', 'swiss', 'low', 'inter']) slab('floor', ringPts(1.5, 40, NOTCH[k][0], NOTCH[k][1]), H.plate, PAD - 0.01, { bevel: 0.08, low: true });
  // the plate between the winding work and the train, with its small perlage, and the rotor's post in the middle of it
  slab('perlageFine', path([...arc(5.3, 241.6, 155, B, 6), [2.3, 3.4, 0.5], [4.6, 2.0, 0.5], [4.6, -2.4], [3.6, -4.4], [0, -5.2], [-3.6, -4.4], [-9.6, -2.5], [-10.0, -0.5], [-10.3, 2.2], [-11.3, 3.2], [-10.5, 5.0], [-8.6, 7.6], [-6, 10.2]]), PAD - 0.3, PAD - 0.01, { holes: [ringPts(3.3, 72)], holeBevel: 0.1, low: true });
  add('floor', turned([0, 0], [[[1.2, H.trainLow], [3.35, H.trainLow]], [[2.2, H.trainLow], [2.2, H.bridge - 0.4]], [[1.3, H.bridge - 0.33], [2.12, H.bridge - 0.33], [2.2, H.bridge - 0.4]]], 64));
  add('edge', turned([0, 0], [[[0, H.rotorLow], [1.12, H.rotorLow]], [[1.12, H.rotorLow], [1.2, H.rotorLow - 0.08], [1.2, H.bridge - 0.4]]], 48));
  // [R] the case screws stand in three sunk, blasted places, two and two, with a hole between each pair
  for (const [a0, a1, a] of [[279, 312, 294.7], [48, 87, 71.6], [156, 193.5, 177.5]]) {
    const f = flat(path(sector(14.7, 18.45, a0, a1)), SUNK), h = pt(16.45, a);
    under(f); add('floor', f); add('dark', turned(h, [[0, SUNK + 0.02], [0.6, SUNK + 0.02]], 32)); add('edge', turned(h, [[0.6, SUNK + 0.015], [0.68, SUNK + 0.03]], 32));
  }
  for (const [x, y, deg] of [[-13.95, 9.95, 156], [-16.62, 4.6, 46], [15.0, 8.35, 105], [17.05, 2.35, 112], [3.75, -17.0, 20], [-2.15, -17.2, 20]]) { setScrew(x, y, 0.76, SUNK - 0.1, SUNK + 0.5, deg); halo([x, y], 0.76, 0.35, SUNK + 0.03, 0.7); }
  setScrew(12.85, 10.75, 0.5, SUNK - 0.1, SUNK + 0.35, 70); halo([12.85, 10.75], 0.5, 0.4, SUNK + 0.03, 0.8);
  // C.52011 stands up out of the plate's rim; the movement's own number after it is left off
  ringText('C.52011', 17.3, 103.2, 88.4, 0.74, [0, 0], false, (l) => add('edge', rib(l, 0.075, PAD - 0.005, 0.07)));

  // ---- barrels: drum, its lid, the ratchet wheel over it, and the wheel that winds both
  const ratchet = (at, R, teeth, hub) => {
    const z = H.ratchetHigh, t = plate(gearOutline(R, teeth, 0.37, { phase: 0.02 }), { z0: H.ratchetLow, z1: z - 0.05, bevel: 0 }), f = plate(ringPts(R - 0.36, 110), { holes: hub ? [ringPts(hub, 72)] : [], z0: z - 0.06, z1: z, bevel: 0.035 });
    for (const p of [t, f]) for (const g of [p.top, p.edge]) g.translate(at[0], at[1], 0);
    for (const p of [t, f]) mm(p.top);
    under(f.top); add('snail', centred(f.top, at)); add('screw', t.top); add('edge', t.edge, f.edge);
  };
  for (const at of [BL, BR]) {
    const drum = plate(gearOutline(6.0, 108, 0.34), { z0: H.trainLow, z1: H.trainHigh - 0.2, bevel: 0 });
    for (const g of [drum.top, drum.edge]) g.translate(at[0], at[1], 0);
    add('screw', mm(drum.top)); add('edge', drum.edge); under(drum.top);
    slab('deep', ringPts(5.62, 110, ...at), H.trainHigh - 0.25, H.trainHigh, { bevel: 0.07, low: true, at });
    ratchet(at, 4.3, 66, 2.84);
    halo(at, 6.0, 1.0, H.plate + 0.03, 0.9);
    // the polished ring inside it, a little hollow
    add('mirror', turned(at, [[1.7, H.ratchetHigh - 0.2], [2.1, H.ratchetHigh - 0.13], [2.45, H.ratchetHigh - 0.12], [2.74, H.ratchetHigh - 0.05]], 96)); add('dark', turned(at, [[2.7, H.ratchetHigh - 0.22], [2.9, H.ratchetHigh - 0.21]], 72));
  }
  ratchet(AT.crownWheels[1], 3.43, 53, 0);
  const lid = flat(path([[-5.2, -4.4], [5.2, -4.4], [5.2, -12.6], [-5.2, -12.6]]), H.trainHigh - 0.06); under(lid); add('deep', centred(lid, AT.crownWheels[1]));

  // ---- keyless work at the crown's side: the winding pinion seen on edge in its slot, the crown wheel it turns, the click
  {
    const pin = plate(gearOutline(1.42, 20, 0.4), { z0: -16.28, z1: -15.62, bevel: 0 });
    for (const g of [pin.top, pin.edge]) { g.rotateY(Math.PI / 2); g.translate(0, -0.45, PAD - 1.35); add('edge', g); }
    const w = plate(gearOutline(2.87, 29, 0.5, { phase: 0.11 }), { z0: PAD - 0.5, z1: PAD - 0.12, bevel: 0 });
    for (const g of [w.top, w.edge]) g.translate(-13.1, -0.95, 0);
    under(w.top); add('wheel', centred(mm(w.top), [-13.1, -0.95])); add('edge', w.edge);
    slab('black', path([[-14.4, 3.6], [-14.36, 3.15, 0.2], [-14.16, 2.7, 0.4], [-14.2, 2.0, 0.4], [-14.0, 1.68, 0.2], [-13.78, 1.75, 0.2], [-13.45, 2.32, 0.4], [-12.2, 2.62, 0.4], [-11.0, 2.1, 0.1], [-10.95, 2.6, 0.1], [-12, 3.3], [-13.4, 3.8]]), PAD - 0.2, PAD - 0.02, { bevel: 0.05 });
  }

  // ---- going train under the bridges
  const turnedWheel = (at, spec, key) => { const w = wheel(spec); for (const g of [w.top, w.edge]) g.translate(at[0], at[1], 0); mm(w.top); under(w.top); add(key, centred(w.top, at)); if (key === 'gilt') add(key, centred(w.edge, at)); else add('edge', w.edge); };
  turnedWheel(AT.centre, { r: 5.3, teeth: 78, depth: 0.3, rim: 0.98, hub: 1.5, spokes: 10, spokeW: 0.58, z0: H.trainHigh - 0.42, z1: H.trainHigh - 0.2, bevel: 0.04, phase: 0.02 }, 'wheel');
  turnedWheel(AT.third, { r: 4.45, teeth: 84, depth: 0.24, rim: 0.7, hub: 0.9, spokes: 5, spokeW: 0.55, z0: H.trainLow - 0.2, z1: H.trainLow - 0.04, bevel: 0.03, phase: 0.4 }, 'gilt');

  // ---- the bridges. Every opening and sink is cut through and bevelled.
  const stripe = (line, holes, z0 = H.bridgeLow) => slab('stripe', line, z0, H.bridge, { holes });
  stripe(OUT.barrel, [OUT.windowL, OUT.windowR, ...[[...BL, 0.88, 1.06, 0.42], [...BR, 0.88, 1.06, 0.42], [...AT.crownWheels[0], 0.64, 0.8, 0.27], [...AT.crownWheels[1], 0.68, 0.84, 0.28]].map((j) => setJewel(j, H.bridge)), setPin(-13.15, -0.78, 0.2, 0.27, H.bridge)]);
  stripe(OUT.train, [OUT.windowT, ...[[...AT.fourth, 0.6, 0.78], [5.12, 2.6, 0.55, 0.72], [...AT.third, 0.56, 0.72]].map((j) => setJewel(j, H.bridge))]);
  stripe(OUT.seal, [OUT.sealHole, setPin(-13.15, 3.75, 0.2, 0.27, H.bridge)]);
  stripe(OUT.right, []); stripe(OUT.left, []);
  LEDGES.forEach((l) => slab('stripe', l, H.bridgeLow, H.bridgeStep, { bevel: 0.1 }));
  // [R] the frosted parts lie a little lower than the stripes; the escape wheel's jewel is in the right one
  const LOW = H.bridge - 0.16;
  slab('frost', OUT.rightLow, H.bridgeLow + 0.1, LOW, { holes: [setJewel([5.05, 10.54, 0.5, 0.7], LOW)] });
  slab('frost', OUT.leftLow, H.bridgeLow + 0.1, LOW);
  // the line of shade at the foot of each step
  const along = (r0, r1, a0, a1, z, d) => touch(arc(r0, a0, a1), arc(r1, a0, a1), z, d, false);
  for (const [a0, a1] of [[284.5, 296], [305, 313], [318.5, 326], [331.5, 342.8], [17.6, 28], [35.5, 48], [51, 64.6], [73.2, 82], [84.5, 90.4], [98.8, 128.9], [151.2, 174.2], [182, 207.3], [232.2, 247.5], [257, 277.8]]) along(FACE - 0.05, FACE + 0.42, a0, a1, H.bridgeStep + 0.012, 0.6);
  along(13.62, 13.3, 20, 43.3, LOW + 0.012, 0.6); along(13.62, 13.3, 327.2, 341, LOW + 0.012, 0.6);
  for (const [x, y, , deg] of Object.values(NOTCH)) { setScrew(x, y, 0.68, PAD - 0.1, H.bridgeStep + 0.12, deg); halo([x, y], 0.68, 0.34, PAD + 0.012, 0.75); }
  // the sunk floor beside the seal, with its slot, the wire spring that lies in it, and the gilt bush in the hole
  slab('floor', path([[-11.2, 9.7], [-10.4, 10.25], [-8.0, 10.6], [-6.6, 8.2], [-7.4, 7.3], [-8.2, 7.4]]), H.bridgeLow, H.bridgeStep - 0.1, { holes: [slot([-10.15, 9.52], [-7.95, 7.98], 0.2)], bevel: 0, holeBevel: 0.05, low: true });
  add('dark', flat(slot([-10.15, 9.52], [-7.95, 7.98], 0.3), H.bridgeLow - 0.02));
  const zw = H.bridgeStep + 0.1;
  add('edge', wire([[-9.3, 8.2, zw - 0.2], [-9.2, 8.6, zw], [-9.05, 8.95, zw], [-8.65, 9.08, zw], [-8.3, 8.85, zw], [-8.2, 8.45, zw], [-8.4, 8.0, zw], [-8.55, 7.8, zw - 0.2]], 0.075));
  add('gold', turned([-6.25, 9.15], [[0.28, H.bridge - 0.75], [0.36, H.bridge - 0.55], [0.6, H.bridge - 0.55], [0.7, H.bridge - 0.6]], 36)); add('edge', turned([-6.25, 9.15], [[0, H.bridge - 0.75], [0.2, H.bridge - 0.78], [0.3, H.bridge - 0.9]], 28)); add('dark', flat(ringPts(0.95, 32, -6.4, 9.4), H.bridge - 0.95));

  // ---- under the balance: the blasted cover, the pallets' bridge with its jewel, small screws
  slab('floor', path([...arc(3.45, 290, 430, B, 6), [2.2, 13.2, 0.5], [-2.2, 13.2, 0.5]]), WELL - 0.05, WELL + 0.2, { bevel: 0.05, low: true });
  for (const [x, y, r, d] of [[1.9, 15.25, 0.42, 40], [-2.35, 11.65, 0.32, 100]]) { setScrew(x, y, r, WELL, WELL + 0.42, d); halo([x, y], r, 0.25, WELL + 0.23, 0.7); }
  slab('frost', path([[1.75, 12.7, 0.3], [2.3, 13.1, 0.3], [3.1, 12.75, 0.4], [3.42, 11.9, 0.4], [3.15, 11.05, 0.4], [2.5, 10.8, 0.4], [1.95, 11.15, 0.4]]), H.trainLow - 0.1, H.balanceLow - 0.12, { bevel: 0.06, holeBevel: 0.05, holes: [setJewel([2.62, 11.6, 0.33, 0.44], H.balanceLow - 0.12, 0.1)] });

  // ---- the balance's bridge: seat, cock, regulator and the shock setting in the middle
  const zc = H.balanceCock;
  slab('frost', OUT.seat, zc - 0.85, zc);
  slab('regulator', OUT.regulator, zc - 0.4, zc - 0.1, { bevel: 0.08, holeBevel: 0.05, holes: [ringPts(1.0, 60, ...B)] });
  slab('cock', OUT.cock, zc - 0.75, zc, { bevel: 0.09 });
  setScrew(-2.98, 14.22, 0.68, zc - 0.1, zc + 0.17, 65); halo([-2.98, 14.22], 0.68, 0.2, zc + 0.012, 0.6);
  touch(insetPoly(polyArea(OUT.cock) < 0 ? OUT.cock.slice().reverse() : OUT.cock, 0.05), insetPoly(polyArea(OUT.cock) < 0 ? OUT.cock.slice().reverse() : OUT.cock, -0.2), zc - 0.088, 0.55);
  add('edge', turned(B, [[[1.0, zc - 0.3], [1.02, zc - 0.03], [1.08, zc + 0.02]], [[1.08, zc + 0.02], [1.17, zc + 0.045], [1.27, zc + 0.02]], [[1.27, zc + 0.02], [1.33, zc - 0.05], [1.34, zc - 0.2]], [[0.68, zc - 0.3], [0.7, zc - 0.15], [0.76, zc - 0.1], [0.86, zc - 0.1], [0.92, zc - 0.17], [0.92, zc - 0.3]]], 72));
  add('dark', turned(B, [[0.5, zc - 0.28], [1.03, zc - 0.27]], 48));
  add('ruby', turned(B, [[0, zc - 0.13], [0.1, zc - 0.125], [0.24, zc - 0.1], [0.42, zc - 0.095], [0.54, zc - 0.12], [0.6, zc - 0.2], [0.6, zc - 0.32]], 48));
  const lyre = (l) => add('gold', wire(l.map(([x, y]) => [B[0] + x, B[1] + y, zc - 0.03]), 0.05, 72));
  lyre([[-0.93, 0], [-0.86, 0.28], [-0.62, 0.6], [-0.35, 0.77], [-0.2, 0.72], [-0.02, 0.56], [0.25, 0.5], [0.45, 0.63], [0.6, 0.56], [0.74, 0.3], [0.84, 0.04], [0.97, 0.02]]);
  lyre([[-0.93, 0.02], [-0.85, -0.22], [-0.66, -0.45], [-0.48, -0.6], [-0.33, -0.55], [-0.08, -0.42], [0.12, -0.46], [0.3, -0.7], [0.48, -0.64], [0.68, -0.36], [0.9, -0.33]]);
  add('gold', wire([[B[0] - 0.9, B[1] - 0.26, zc - 0.02], [B[0] - 0.96, B[1], zc - 0.02], [B[0] - 0.9, B[1] + 0.28, zc - 0.02]], 0.085, 16));
  add('edge', turned([2.35, 11.05], [[[0, zc + 0.03], [0.2, zc + 0.015], [0.27, zc - 0.03]], [[0.27, zc - 0.03], [0.28, zc - 0.12]], [[0.28, zc - 0.13], [0.33, zc - 0.095]]], 32));
  {
    const stud = turned([0, 0], [[[0, 0.52], [0.13, 0.51], [0.17, 0.46]], [[0.17, 0.46], [0.17, 0.3]], [[0.11, 0.29], [0.11, 0.2]], [[0.17, 0.2], [0.17, -0.2]]], 20);
    stud.rotateX(Math.PI / 2); stud.rotateZ(48 * DEG); stud.translate(2.82, 10.55, zc - 0.32); add('edge', stud);
  }

  // ---- what stands still, one mesh to a finish
  const meshes = {};
  const mesh = (g, m, name, into = group) => { const o = new THREE.Mesh(g, m); o.name = name; into.add(o); return (meshes[name] = o); };
  const LAST = { shade: 1, touch: 2 };
  for (const [key, list] of Object.entries(bag)) {
    const own = list.some((g) => g.attributes.finCentre);
    if (own) for (const g of list) if (!g.attributes.finCentre) centred(g, [0, 0]);
    const o = mesh(merge(list), mat[key], key);
    if (LAST[key]) o.renderOrder = LAST[key];
  }

  // ---- what moves
  const part = (at, z, name) => { const g = new THREE.Group(); g.position.set(at[0], at[1], z); g.name = name; group.add(g); return g; };
  const one = (w) => merge([loose(w.top), loose(w.edge)]);
  // the fourth wheel, once a minute; from behind it goes round anticlockwise
  const fourth = part(AT.fourth, 0, 'fourth wheel');
  mesh(centred(one(wheel({ r: 3.6, teeth: 80, depth: 0.24, rim: 0.72, hub: 0.8, spokes: 5, spokeW: 0.6, z0: H.trainLow + 0.02, z1: H.trainLow + 0.16, bevel: 0.03, phase: 0.5 })), [0, 0]), mat.gilt, 'fourth wheel', fourth);
  // the escape wheel is cut away to a lattice: a ring of small triangles between two thin rims
  const escape = part(AT.escape, 0, 'escape wheel');
  {
    const n = 20, r = AT.escapeR + 0.07, p = TAU / n, line = [], holes = crossings(0.42, 1.74, 4, 0.16, { steps: 10 }), at = (rad, a) => [rad * Math.cos(a), rad * Math.sin(a)];
    for (let i = 0; i < n; i++) {
      const a = i * p;
      line.push(at(r - 0.27, a - p * 0.12), at(r - 0.02, a + p * 0.02), at(r, a + p * 0.2), at(r - 0.05, a + p * 0.24), at(r - 0.2, a + p * 0.16), at(r - 0.29, a + p * 0.4));
      holes.push(i % 2 ? [at(1.86, a - p * 0.36), at(1.86, a + p * 0.36), at(2.05, a)] : [at(2.07, a - p * 0.34), at(2.07, a + p * 0.34), at(1.87, a)]);
    }
    mesh(one(plate(line, { holes, z0: H.balanceLow - 0.32, z1: H.balanceLow - 0.22, bevel: 0, holeBevel: 0 })), mat.screw, 'escape wheel', escape);
  }
  // the lever: two arms to the escape wheel, a fork to the balance; its stones stand still, they move less than their own width
  const lever = part([2.62, 11.6], 0, 'pallets');
  mesh(one(plate(path([[-0.2, 0.32, 0.1], [-1.55, 1.1, 0.1], [-1.72, 0.9, 0.05], [-1.45, 0.72, 0.1], [-0.42, 0, 0.2], [-0.35, -0.9, 0.3], [-0.2, -1.75, 0.1], [0.12, -1.72, 0.1], [0.2, -0.75, 0.4], [0.5, -0.1, 0.3], [1.5, 0.62, 0.1], [1.42, 0.95, 0.1], [0.35, 0.45, 0.3]]), { z0: H.balanceLow - 0.42, z1: H.balanceLow - 0.34, bevel: 0.03 })), mat.black, 'pallets', lever);

  const balance = part(B, 0, 'balance');
  {
    const R = AT.balanceR, r = R - 0.33, z0 = H.balanceLow, z1 = H.balanceHigh, list = [turned([0, 0], [
      [[r, z0], [r, z1 - 0.06]].reverse().map((p) => p), [[r, z1 - 0.06], [r + 0.04, z1 - 0.03]], [[r + 0.04, z1 - 0.03], [r + 0.1, z1 - 0.009], [r + 0.165, z1], [R - 0.1, z1 - 0.009], [R - 0.04, z1 - 0.03]], [[R - 0.04, z1 - 0.03], [R, z1 - 0.06]], [[R, z1 - 0.06], [R, z0]]], 160)];
    // four screws through the rim, their points inside [R]
    for (const a of [81, 171, 261, 351]) {
      const thread = Array.from({ length: 9 }, (_, i) => [0.085 + (i % 2) * 0.035, r - 0.04 - i * 0.032]);
      const g = turned([0, 0], [[[0, R + 0.25], [0.13, R + 0.25], [0.16, R + 0.22]], [[0.16, R + 0.22], [0.16, R + 0.08]], [[0.1, R + 0.08], [0.1, R - 0.05]], [[0.1, r + 0.05], [0.1, r - 0.02]]], 18);
      const tip = turned([0, 0], [[...thread, [0.05, r - 0.38], [0.004, r - 0.46]]], 14);
      for (const h of [g, tip]) { h.rotateY(Math.PI / 2); h.rotateZ(a * DEG); h.translate(0, 0, (z0 + z1) / 2); list.push(h); }
    }
    mesh(merge(list.map(loose)), mat.gold, 'balance rim', balance);
    const arm = [], half = [[0.75, 0.52], [1.2, 0.36], [1.8, 0.33], [2.6, 0.36], [3.3, 0.45], [3.8, 0.58], [r + 0.1, 0.8]], hub = 0.8, line = [];
    for (const k of [0, 1]) {
      const s = k ? -1 : 1, w = [...half.map(([x, y]) => [x, -y]), ...half.slice().reverse().map(([x, y]) => [x, y])];
      line.push(...w.map(([x, y]) => [s * x, s * y]));
      line.push(...[60, 90, 120].map((q) => [s * hub * Math.cos(q * DEG), s * hub * Math.sin(q * DEG)]));
    }
    const p = plate(line, { z0: z1 - 0.42, z1: z1 - 0.26, bevel: 0.03 });
    arm.push(loose(p.top), loose(p.edge));
    const g = merge(arm); g.rotateZ(35.6 * DEG);
    mesh(g, mat.arm, 'balance arms', balance);
  }
  const spring = hairspring({ r0: 0.62, r1: 2.5, turns: 15, width: 0.03, height: 0.13, z: H.hairspring - 0.1, color: 0xb9bcc2, segs: 40 });
  mm(spring.geometry); spring.position.set(B[0], B[1], 0); group.add(spring);
  // [R] the last turn leaves the coils, rises and comes in to the stud: the Breguet curve
  mesh(wire([...Array.from({ length: 14 }, (_, i) => { const t = i / 13, a = (120 + 158 * t) * DEG, r = 2.52 + 0.62 * Math.sin(t * Math.PI * 0.62); return [B[0] + r * Math.cos(a), B[1] + r * Math.sin(a), H.hairspring + 0.02 + 0.3 * t]; }), [1.6, 10.1, H.hairspring + 0.34], [2.55, 10.72, H.hairspring + 0.36]], 0.022, 90), mat.screw, 'overcoil');

  for (const o of Object.values(meshes)) { o.castShadow = false; o.receiveShadow = false; }
  for (const [k, l] of Object.entries(OUT)) if (Math.abs(polyArea(safe(l, 0.13, /window|Hole/.test(k)))) < 0.9 * Math.abs(polyArea(l))) report.warnings.push(`works: the outline ${k} folds`);

  const tick = (date) => {
    const b = beat(date, 4), secs = (date.getTime() / 1000) % 60;
    const a = b.swing * 260 * DEG;
    balance.rotation.z = a; spring.userData.wind(a);
    escape.rotation.z = -((b.beats % 40) + b.step) * Math.PI / 20;
    lever.rotation.z = 5 * DEG * Math.max(-1, Math.min(1, b.swing * 9));
    fourth.rotation.z = (Math.floor(secs * 8) / 8) * TAU / 60;
  };
  if (frozen) tick(new Date(0));
  const dispose = () => { for (const m of spare) m.dispose(); for (const m of Object.values(mat)) if (m !== M.polished) m.dispose(); grain.dispose(); };
  return { group, tick, dispose };
}
