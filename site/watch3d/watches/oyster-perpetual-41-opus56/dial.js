// The dial: a gloss green lacquer plate, white print, applied markers and coronet, the engraved rehaut and the steel ledge.
// - The plate is one flat ring with a painted canvas: the same painter runs twice, for colour and for height and gloss.
//   Every letter is this file's own drawing, stretched to the extents measured on the maker's front picture.
// - Markers are swept bevelled frames of white gold round sunk lume pads. The coronet is inflated from its outline.
// - The lacquer reflects the markers by a trick: a mirrored copy lies under the plate, which lets a little of it through,
//   more of it at a low angle. Studio reflections come from the clear coat as usual.
// - The rehaut has its true shape, but its shading normals lean towards the viewer: a true mirror that steep would show
//   only the dark back of the studio. Its letters are a normal map alone, same steel and same gloss as the ground.
// - A stated trick, as on the bezel and hands: the white gold and the steel here mirror small rooms of their own (room),
//   because the kit's studio is mostly dim walls and turns them grey. The frames' end bevels are toned a little darker.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, arc } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { D } from './dims.js';
import { grain, GREEN, WHITE } from './finish.js';
import { coronetOutline, drawCoronet } from './coronet.js';

const SHEEN = '0.030';         // the most light the lacquer's clear coat may add, linear (the green itself is about 0.16)
const HALF = D.dialR + 0.22;   // half the painted canvas, mm: the plate runs on under the rehaut
const HOLE = 0.85;             // hidden by the hands' lowest disc

// ---------------------------------------------------------------------------------------------------------------- print
// ROLEX, drawn in units of its cap height: [width, draw]. Heavy stems and thin slabs with round ends, as measured on the
// maker's front picture: stems 0.25 of the cap, slabs 0.13.
const STEM = 0.245, SLAB = 0.13, FOOT = SLAB / 2, HEAD = 1 - SLAB / 2;
/** Lines joined end to end, `w` thick, with round ends and corners. */
function rule(x, w, ...pts) {
  x.lineWidth = w; x.beginPath();
  pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
  x.stroke();
}
/** A slab from its outer left to its outer right end. */
const slab = (x, a, b, y) => rule(x, SLAB, [a + SLAB / 2, y], [b - SLAB / 2, y]);
const stem = (x, mid) => { x.fillRect(mid - STEM / 2, FOOT, STEM, 1 - SLAB); };
/** The pointed serif at the end of an arm: from the arm at height y, `up` tall, its outer edge at `right`. */
function beak(x, right, y, up) {
  x.lineWidth = 0.07; x.beginPath();
  x.moveTo(right - 0.3, y); x.quadraticCurveTo(right - 0.15, y + up * 0.25, right - 0.115, y + up * 0.86);
  x.lineTo(right - 0.035, y + up * 0.86); x.lineTo(right - 0.035, y); x.closePath();
  x.fill(); x.stroke();
}
const SERIF = {
  R: [1.256, (x) => {
    x.beginPath();
    x.moveTo(0.2, 1); x.lineTo(0.8, 1); x.bezierCurveTo(1.08, 1, 1.2, 0.87, 1.2, 0.69); x.bezierCurveTo(1.2, 0.5, 1.06, 0.385, 0.8, 0.385); x.lineTo(0.2, 0.385); x.closePath();
    x.moveTo(0.3, 0.855); x.lineTo(0.74, 0.855); x.bezierCurveTo(0.88, 0.855, 0.945, 0.79, 0.945, 0.695); x.bezierCurveTo(0.945, 0.59, 0.88, 0.53, 0.74, 0.53); x.lineTo(0.3, 0.53); x.closePath();
    x.fill('evenodd');
    stem(x, 0.245); slab(x, 0, 0.5, HEAD); slab(x, 0, 0.48, FOOT); slab(x, 0.78, 1.256, FOOT);
    x.beginPath(); x.moveTo(0.66, 0.42); x.lineTo(0.94, 0.42); x.quadraticCurveTo(1.02, 0.25, 1.16, 0.1); x.lineTo(0.87, 0.08); x.closePath(); x.fill();
  }],
  O: [1.152, (x) => {
    x.beginPath(); x.ellipse(0.576, 0.5, 0.576, 0.52, 0, 0, TAU); x.ellipse(0.576, 0.5, 0.335, 0.385, 0, 0, TAU); x.fill('evenodd');
  }],
  L: [1.028, (x) => { stem(x, 0.25); slab(x, 0.02, 0.48, HEAD); slab(x, 0, 1.0, FOOT); beak(x, 1.028, FOOT, 0.27); }],
  E: [1.13, (x) => {
    stem(x, 0.21); slab(x, 0, 1.09, HEAD); slab(x, 0, 1.11, FOOT); beak(x, 1.13, FOOT, 0.27); beak(x, 1.108, HEAD, -0.27);
    rule(x, 0.145, [0.25, 0.51], [0.68, 0.51]);
    x.lineWidth = 0.08; x.beginPath(); x.moveTo(0.62, 0.51); x.quadraticCurveTo(0.7, 0.55, 0.73, 0.62); x.lineTo(0.77, 0.62); x.lineTo(0.77, 0.4); x.lineTo(0.73, 0.4); x.quadraticCurveTo(0.7, 0.47, 0.62, 0.51); x.closePath(); x.fill(); x.stroke();
  }],
  X: [1.232, (x) => {
    slab(x, 0, 0.47, HEAD); slab(x, 0.83, 1.232, HEAD); slab(x, 0.01, 0.45, FOOT); slab(x, 0.76, 1.232, FOOT);
    x.lineCap = 'butt'; rule(x, 0.205, [0.255, 0.89], [0.965, 0.11]); rule(x, 0.15, [0.255, 0.11], [0.975, 0.89]); x.lineCap = 'round';
  }],
};
/** One slab-serif letter between x0 and x1, its foot at y0 and `cap` tall. */
function serif(x, ch, x0, x1, y0, cap) {
  const [w, draw] = SERIF[ch];
  x.save();
  x.translate(x0, y0); x.scale((x1 - x0) / w, cap);
  x.strokeStyle = x.fillStyle; x.lineCap = x.lineJoin = 'round';
  draw(x);
  x.restore();
}

// The sans lines: letters as centre lines in a unit box, stroked at the line's own weight, so stretching a letter to its
// measured width never changes how thick it is. 'M' move, 'L' lines, 'C' curves.
const S = [['M', 0.97, 0.8], ['C', 0.9, 0.96, 0.7, 1, 0.5, 1], ['C', 0.22, 1, 0.05, 0.9, 0.05, 0.75], ['C', 0.05, 0.42, 1, 0.62, 1, 0.26], ['C', 1, 0.08, 0.8, 0, 0.5, 0], ['C', 0.25, 0, 0.06, 0.06, 0, 0.23]];
const BOWL = [['M', 0, 0], ['L', 0, 1, 0.58, 1], ['C', 0.86, 1, 1, 0.9, 1, 0.72], ['C', 1, 0.53, 0.86, 0.43, 0.58, 0.43], ['L', 0, 0.43]];
const SANS = {
  A: [['M', 0, 0], ['L', 0.5, 1, 1, 0], ['M', 0.17, 0.29], ['L', 0.83, 0.29]],
  C: [['M', 1, 0.76], ['C', 0.97, 0.92, 0.8, 1, 0.53, 1], ['C', 0.18, 1, 0, 0.86, 0, 0.62], ['L', 0, 0.38], ['C', 0, 0.14, 0.18, 0, 0.53, 0], ['C', 0.8, 0, 0.97, 0.08, 1, 0.24]],
  D: [['M', 0, 0], ['L', 0, 1, 0.42, 1], ['C', 0.82, 1, 1, 0.82, 1, 0.5], ['C', 1, 0.18, 0.82, 0, 0.42, 0], ['L', 0, 0]],
  E: [['M', 1, 1], ['L', 0, 1, 0, 0, 1, 0], ['M', 0, 0.51], ['L', 0.88, 0.51]],
  F: [['M', 1, 1], ['L', 0, 1, 0, 0], ['M', 0, 0.48], ['L', 0.86, 0.48]],
  G: [['M', 1, 0.78], ['C', 0.95, 0.93, 0.78, 1, 0.53, 1], ['C', 0.18, 1, 0, 0.86, 0, 0.62], ['L', 0, 0.38], ['C', 0, 0.14, 0.18, 0, 0.53, 0], ['C', 0.8, 0, 1, 0.08, 1, 0.3], ['L', 1, 0.46, 0.56, 0.46]],
  H: [['M', 0, 0], ['L', 0, 1], ['M', 1, 0], ['L', 1, 1], ['M', 0, 0.5], ['L', 1, 0.5]],
  I: [['M', 0.5, 0], ['L', 0.5, 1]],
  L: [['M', 0, 1], ['L', 0, 0, 1, 0]],
  M: [['M', 0, 0], ['L', 0, 1, 0.5, 0.27, 1, 1, 1, 0]],
  N: [['M', 0, 0], ['L', 0, 1, 1, 0, 1, 1]],
  O: [['M', 0.5, 1], ['C', 0.16, 1, 0, 0.84, 0, 0.6], ['L', 0, 0.4], ['C', 0, 0.16, 0.16, 0, 0.5, 0], ['C', 0.84, 0, 1, 0.16, 1, 0.4], ['L', 1, 0.6], ['C', 1, 0.84, 0.84, 1, 0.5, 1]],
  P: BOWL,
  R: [...BOWL, ['M', 0.56, 0.43], ['L', 1, 0]],
  S,
  T: [['M', 0, 1], ['L', 1, 1], ['M', 0.5, 1], ['L', 0.5, 0]],
  U: [['M', 0, 1], ['L', 0, 0.36], ['C', 0, 0.12, 0.18, 0, 0.5, 0], ['C', 0.82, 0, 1, 0.12, 1, 0.36], ['L', 1, 1]],
  V: [['M', 0, 1], ['L', 0.5, 0, 1, 1]],
  W: [['M', 0, 1], ['L', 0.25, 0, 0.5, 0.95, 0.75, 0, 1, 1]],
  Y: [['M', 0, 1], ['L', 0.5, 0.45, 1, 1], ['M', 0.5, 0.45], ['L', 0.5, 0]],
  // only for the engraving between the lugs (case.js): its 3 has a flat top
  X: [['M', 0, 1], ['L', 1, 0], ['M', 1, 1], ['L', 0, 0]],
  '.': [['M', 0.5, 0], ['L', 0.5, 0.001]],
  0: [['M', 0.5, 1], ['C', 0.16, 1, 0, 0.84, 0, 0.6], ['L', 0, 0.4], ['C', 0, 0.16, 0.16, 0, 0.5, 0], ['C', 0.84, 0, 1, 0.16, 1, 0.4], ['L', 1, 0.6], ['C', 1, 0.84, 0.84, 1, 0.5, 1]],
  1: [['M', 0.1, 0.76], ['L', 0.55, 1, 0.55, 0]],
  2: [['M', 0, 0.76], ['C', 0, 0.92, 0.2, 1, 0.5, 1], ['C', 0.8, 1, 1, 0.9, 1, 0.72], ['C', 1, 0.48, 0.4, 0.3, 0, 0], ['L', 1, 0]],
  3: [['M', 0.05, 1], ['L', 0.95, 1, 0.45, 0.6], ['C', 0.8, 0.6, 1, 0.5, 1, 0.3], ['C', 1, 0.1, 0.8, 0, 0.5, 0], ['C', 0.2, 0, 0.03, 0.08, 0, 0.22]],
  4: [['M', 0.72, 0], ['L', 0.72, 1, 0, 0.3, 1, 0.3]],
};
/** One sans letter with its ink from x0 to x1 and y0 to y0 + cap, `w` thick, its corners a little rounded. */
export function sans(x, ch, x0, x1, y0, cap, w) {
  const ax = x0 + w / 2, ay = y0 + w / 2, sx = x1 - x0 - w, sy = cap - w, soft = w * 0.3;
  const X = (u) => ax + u * sx, Y = (v) => ay + v * sy;
  const path = new Path2D();
  for (const [op, ...n] of SANS[ch]) {
    if (op === 'M') path.moveTo(X(n[0]), Y(n[1]));
    else if (op === 'L') for (let i = 0; i < n.length; i += 2) path.lineTo(X(n[i]), Y(n[i + 1]));
    else path.bezierCurveTo(X(n[0]), Y(n[1]), X(n[2]), Y(n[3]), X(n[4]), Y(n[5]));
  }
  x.save();
  x.strokeStyle = x.fillStyle; x.lineCap = 'square'; x.lineJoin = 'round'; x.lineWidth = w - 2 * soft;
  for (let i = 0; i < 8; i++) {
    x.save(); x.translate(soft * Math.cos(i * TAU / 8), soft * Math.sin(i * TAU / 8)); x.stroke(path); x.restore();
  }
  x.restore();
}

// Left and right edge of every letter, mm, measured on the maker's front picture; ~ marks one hidden there by the seconds
// hand and set from its neighbours.
const ROLEX = { y0: 6.345, cap: 0.835, at: { R: [-2.79, -1.73], O: [-1.57, -0.58], L: [-0.36, 0.49], E: [0.67, 1.61], X: [1.75, 2.8] } };
const LINES = [
  { text: 'OYSTERPERPETUAL', y0: 5.425, cap: 0.65, w: 0.116, at: [[-5.08, -4.5], [-4.47, -3.85], [-3.79, -3.18], [-3.09, -2.54], [-2.45, -1.9], [-1.79, -1.2],
    [-0.78, -0.15], [-0.1, 0.42], [0.54, 1.14], [1.23, 1.85], [1.91, 2.46], [2.53, 3.1], [3.14, 3.78], [3.82, 4.52], [4.63, 5.11]] },
  { text: 'SUPERLATIVECHRONOMETER', y0: -6.365, cap: 0.59, w: 0.076, at: [[-4.77, -4.38], [-4.33, -3.96], [-3.87, -3.5], [-3.46, -3.11], [-3.0, -2.62], [-2.56, -2.25],
    [-2.21, -1.8], [-1.82, -1.44], [-1.37, -1.26], [-1.2, -0.8] /* ~ */, [-0.71, -0.36] /* ~ */,
    [-0.08, 0.27], [0.36, 0.75], [0.82, 1.19], [1.26, 1.63], [1.72, 2.11], [2.18, 2.57], [2.64, 3.1], [3.17, 3.52], [3.58, 3.93], [4.0, 4.33], [4.44, 4.81]] },
  { text: 'OFFICIALLYCERTIFIED', y0: -7.125, cap: 0.59, w: 0.076, at: [[-3.66, -3.29], [-3.2, -2.87], [-2.78, -2.46], [-2.37, -2.26], [-2.17, -1.82], [-1.73, -1.62], [-1.56, -1.12],
    [-1.05, -0.73] /* ~ */, [-0.66, -0.37], [-0.33, 0.04], [0.31, 0.68], [0.77, 1.1], [1.21, 1.58], [1.62, 1.97], [2.04, 2.15], [2.24, 2.56], [2.65, 2.76], [2.87, 3.2], [3.31, 3.68]] },
];
// SWISS and MADE follow the edge with their feet outward: x of each letter's left and right edge along the foot circle
const EDGE = { r: 14.965, cap: 0.345, w: 0.066, text: 'SWISSMADE',
  at: [[-2.66, -2.24], [-2.22, -1.68], [-1.65, -1.56], [-1.5, -1.13], [-1.09, -0.71], [0.73, 1.22], [1.28, 1.76], [1.8, 2.24], [2.31, 2.66]] };
const EDGE_CORONET = { y: -14.795, h: 0.655, w: 0.71 };
const PRINTED = Array.from({ length: 60 }, (_, i) => i).filter(i => i % 5 && (i < 29 || i > 31));

function paintDial(x, ground, ink) {
  x.fillStyle = ground; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.fillStyle = ink; x.strokeStyle = ink; x.lineCap = 'round';
  x.lineWidth = 0.16;
  for (const i of PRINTED) {
    const a = i * 6 * DEG, s = Math.sin(a), c = Math.cos(a), r0 = D.trackR0 + 0.08, r1 = D.trackR1 - 0.08;
    x.beginPath(); x.moveTo(r0 * s, r0 * c); x.lineTo(r1 * s, r1 * c); x.stroke();
  }
  for (const ch of 'ROLEX') serif(x, ch, ...ROLEX.at[ch], ROLEX.y0, ROLEX.cap);
  for (const L of LINES) [...L.text].forEach((ch, i) => sans(x, ch, ...L.at[i], L.y0, L.cap, L.w));
  [...EDGE.text].forEach((ch, i) => {
    const [a, b] = EDGE.at[i], t = Math.asin((a + b) / 2 / EDGE.r), half = (b - a) / 2;
    x.save(); x.rotate(t); x.translate(0, -EDGE.r); sans(x, ch, -half, half, 0, EDGE.cap, EDGE.w); x.restore();
  });
  drawCoronet(x, 0, EDGE_CORONET.y, EDGE_CORONET.h, { w: EDGE_CORONET.w });
}

// ------------------------------------------------------------------------------------------------------------- geometry
/** Collects triangles with given normals and turns each to face the way its normals point. */
function mesher() {
  const P = [], N = [], C = [], I = [];
  let shade = 1;
  const v = (p, n) => { C.push(shade, shade, shade); const l = Math.hypot(n[0], n[1], n[2]) || 1; P.push(p[0], p[1], p[2]); N.push(n[0] / l, n[1] / l, n[2] / l); return P.length / 3 - 1; };
  const tri = (a, b, c) => {
    const at = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]];
    const p = at(P, a), q = at(P, b), r = at(P, c), n = [0, 1, 2].map(k => N[a * 3 + k] + N[b * 3 + k] + N[c * 3 + k]);
    const u = q.map((e, k) => e - p[k]), w = r.map((e, k) => e - p[k]);
    const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.hypot(...f) < 1e-10) return;
    if (f[0] * n[0] + f[1] * n[1] + f[2] * n[2] < 0) I.push(a, c, b); else I.push(a, b, c);
  };
  return { v, tri, tone: (t) => { shade = t; }, quad: (a, b, c, d) => { tri(a, b, c); tri(a, c, d); },
    get tris() { return I.length / 3; }, get top() { let t = -1e9; for (let i = 2; i < P.length; i += 3) t = Math.max(t, P[i]); return t; },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      g.setIndex(I);
      return g;
    } };
}

/** A box outline w by h: at(d) gives its points d further in, each with its outward normal. r = 0 keeps sharp corners. */
function boxOutline(w, h, r = 0, steps = 6) {
  return (d) => {
    const out = [], a = w / 2 - d, b = h / 2 - d, q = Math.max(0, r - d), n = r > 0 ? steps : 1;
    for (let k = 0; k < 4; k++) {
      const sx = k === 0 || k === 3 ? 1 : -1, sy = k < 2 ? 1 : -1;
      for (let i = 0; i <= n; i++) {
        const t = (k + i / n) * 90 * DEG, c = Math.cos(t), s = Math.sin(t);
        out.push([sx * (a - q) + q * c, sy * (b - q) + q * s, c, s]);
      }
    }
    return out;
  };
}
/** Sweep a profile round an outline. Profile points: [inset, height, tilt], tilt 0 = facing out, 90 = facing up. */
function sweep(m, put, outline, profile) {
  const rows = profile.map(([d, z, tilt]) => outline(d).map(([x, y, nx, ny]) => {
    const c = Math.cos(tilt * DEG), s = Math.sin(tilt * DEG);
    return m.v(...put([x, y, z], [nx * c, ny * c, s]));
  }));
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i], n = a.length;
    for (let j = 0; j < n; j++) m.quad(a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]);
  }
}
/** Flat ring facing up between two outlines (the inner optional). */
function flat(m, put, outer, inner, z) {
  const V = (l) => l.map(p => new THREE.Vector2(p[0], p[1]));
  const dedupe = (l) => l.filter((p, i) => { const q = l[(i + 1) % l.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });
  const o = dedupe(outer), h = inner ? dedupe(inner) : [];
  const ids = [...o, ...h].map(p => m.v(...put([p[0], p[1], z], [0, 0, 1])));
  for (const f of THREE.ShapeUtils.triangulateShape(V(o), h.length ? [V(h)] : [])) m.tri(ids[f[0]], ids[f[1]], ids[f[2]]);
}
/** Placement at `deg` clockwise from 12, `r` out, `side` along the edge; +y of the shape points outward. */
const putAt = (deg, r, side = 0) => {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
  return ([x, y, z], [a, b, n]) => [[(x + side) * c + (y + r) * s, -(x + side) * s + (y + r) * c, z + D.dialZ], [a * c + b * s, -a * s + b * c, n]];
};

const TOP = D.markerTop - D.dialZ;
const RIM = 0.12, LUME_IN = 0.205, LUME_Z = TOP - 0.065;   // bevel width, where the lume's opening starts, the lume's height
const END_TONE = 0.55, RIM_TONE = 0.72;
function baton(gold, lume, put, w, len) {
  const box = boxOutline(w, len), foot = TOP - 0.13;
  gold.tone(0.8);
  sweep(gold, put, box, [[0, -0.05, 0], [0, foot, 0]]);
  // the four bevels: the long sides shade as they lie, the ends as if lower, so they stay light grey whichever way they point
  const lo = box(0), hi = box(RIM);
  for (let k = 0; k < 8; k += 2) {
    const a = lo[k + 1], b = lo[(k + 2) % 8], c = hi[(k + 2) % 8], d = hi[k + 1], end = Math.abs(a[1] - b[1]) < 1e-6;
    const nx = end ? 0 : Math.sign(a[0]), ny = end ? Math.sign(a[1]) : 0, t = (end ? 72 : 47) * DEG;
    gold.tone(end ? END_TONE : 1);
    const v = (q, z) => gold.v(...put([q[0], q[1], z], [nx * Math.cos(t), ny * Math.cos(t), Math.sin(t)]));
    gold.quad(v(a, foot), v(b, foot), v(c, TOP), v(d, TOP));
  }
  const hole = boxOutline(w - 2 * LUME_IN, len - 2 * LUME_IN, 0.1, 6);
  gold.tone(RIM_TONE);
  flat(gold, put, box(RIM), hole(0), TOP);
  sweep(gold, put, hole, [[0, TOP, 90], [0.008, TOP - 0.006, 100], [0.02, TOP - 0.03, 110], [0.026, LUME_Z - 0.03, 120]]);
  gold.tone(1);
  // the pad, greyer where the frame shades it
  const rows = [[-0.01, 0.5], [0.035, 0.68], [0.075, 0.93], [0.11, 1]].map(([d, t]) => { lume.tone(t); return hole(d).map(q => lume.v(...put([q[0], q[1], LUME_Z], [0, 0, 1]))); });
  for (let i = 1; i < rows.length; i++) for (let j = 0, n = rows[i].length; j < n; j++) lume.quad(rows[i - 1][j], rows[i - 1][(j + 1) % n], rows[i][(j + 1) % n], rows[i][j]);
  flat(lume, put, hole(0.11), null, LUME_Z);
}
/** A square pip: a very low pyramid with round corners, frosted. */
function pip(m, put) {
  const o = boxOutline(0.8, 0.8, 0.13, 6), wall = 0.06, peak = 0.15, tilt = Math.atan2(0.36, peak - wall) / DEG;
  sweep(m, put, o, [[0, -0.05, 0], [0, wall - 0.03, 0], [0.012, wall - 0.01, 40], [0.04, wall, tilt]]);
  const ring = o(0.04), n = ring.length, s = Math.sin(tilt * DEG), c = Math.cos(tilt * DEG);
  const at = (p, z) => put([p[0], p[1], z], [p[2] * c, p[3] * c, s]);
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n], l = Math.hypot(a[2] + b[2], a[3] + b[3]);
    m.tri(m.v(...at(a, wall)), m.v(...at(b, wall)), m.v(...at([0, 0, (a[2] + b[2]) / l, (a[3] + b[3]) / l], peak)));
  }
}

// --------------------------------------------------------------------------------------------------------------- rooms
const step = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
/** White ahead of the watch; round its horizon white on one side of a line and black on the other, so of a frame's two
 *  long bevels one is white and one black whichever hour it stands at. h: toward the bright side, z: toward the viewer. */
const goldLight = (d) => {
  const h = d.x * Math.cos(105 * DEG) + d.y * Math.sin(105 * DEG);
  const side = 0.02 + 1.25 * step(-0.12, 0.12, h);
  const ahead = 0.92 + 0.35 * h;
  return d.z < -0.3 ? 0.35 : side + (ahead - side) * step(0.3, 0.62, d.z);
};
/** An even light grey ahead, with a soft fall from the middle outward that gives the engraving its light and dark. */
const steelLight = (d) => {
  const away = Math.acos(THREE.MathUtils.clamp(d.z, -1, 1)) / DEG, round = Math.atan2(d.y, d.x);
  const near = 0.35 - 0.0038 * Math.min(away, 60) + 0.018 * Math.sin(round) + 0.035 * Math.cos(3 * round + 0.6);
  return near + (0.6 - near) * step(62, 92, away) - 0.5 * step(100, 130, away);
};
function room(renderer, light) {
  const ball = new THREE.SphereGeometry(10, 192, 128), p = ball.attributes.position, c = new Float32Array(p.count * 3), d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) c.fill(Math.max(0.01, light(d.fromBufferAttribute(p, i).normalize())), i * 3, i * 3 + 3);
  ball.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const paint = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false });
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(ball, paint));
  const pmrem = new THREE.PMREMGenerator(renderer), target = pmrem.fromScene(scene, 0, 0.1, 50, { size: 256 });
  pmrem.dispose(); ball.dispose(); paint.dispose();
  return target;
}

/**
 * The applied coronet, pillowed. On a fine grid, u solves lap(u) = -1 inside the outline with u = 0 on it, and sqrt(2u) is
 * a half-round over a prong and a dome over a ball; tanh flattens the broad foot. The rim is cut where the signed distance
 * to the outline is zero, and a wall drops from it to the plate.
 */
function coronet(m, h, cy) {
  const { body, hole } = coronetOutline(h, 0, 0, { nBall: 26, nOval: 60 });
  const segs = [body, hole].flatMap(p => p.map((a, i) => [a, p[(i + 1) % p.length]]));
  const step = 0.027, x0 = -1.8, y0 = -h / 2 - 0.08, nx = Math.ceil(3.6 / step) + 1, ny = Math.ceil((h + 0.16) / step) + 1;
  const sd = new Float64Array(nx * ny), u = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const px = x0 + i * step, py = y0 + j * step;
    let best = 1e9, inside = false;
    for (const [a, b] of segs) {
      const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.min(1, Math.max(0, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, (px - a[0] - t * dx) ** 2 + (py - a[1] - t * dy) ** 2);
      if ((a[1] > py) !== (b[1] > py) && px < a[0] + (py - a[1]) / dy * dx) inside = !inside;
    }
    const d = Math.sqrt(best);
    sd[j * nx + i] = (inside ? 1 : -1) * Math.max(d, 1e-4);
  }
  const near = [1, -1, nx, -nx];
  const inner = []; sd.forEach((d, k) => { if (d > 0) inner.push(k); });
  const ratio = (k, q) => Math.max(-4, sd[q] / sd[k]);   // the value just outside, carried through zero at the rim
  for (let it = 0; it < 260; it++) for (const k of inner) {
    let sum = step * step, diag = 4;
    for (const o of near) { const q = k + o; if (sd[q] > 0) sum += u[q]; else diag -= ratio(k, q); }
    u[k] += 1.6 * (sum / diag - u[k]);
  }
  const FOOT = 0.08, RISE = 0.2, SOFT = 0.2, EASE = 0.05;   // EASE keeps the flank from starting upright
  const s = (k) => Math.sqrt(Math.max(0, 2 * u[k]) + EASE * EASE), height = (v) => FOOT + RISE * Math.tanh((v - EASE) / SOFT);
  const val = (k, q) => (sd[q] > 0 ? u[q] : u[k] * ratio(k, q));
  const put = ([x, y, z], n) => [[x, y + cy, z + D.dialZ], n];
  const xy = (k) => [x0 + (k % nx) * step, y0 + Math.floor(k / nx) * step];
  const node = new Map(), cut = new Map();
  const vNode = (k) => {
    if (!node.has(k)) {
      const v = s(k), dh = RISE / SOFT * (1 - Math.tanh((v - EASE) / SOFT) ** 2) / v;
      const gx = (val(k, k + 1) - val(k, k - 1)) / (2 * step) * dh, gy = (val(k, k + nx) - val(k, k - nx)) / (2 * step) * dh;
      const [px, py] = xy(k);
      node.set(k, m.v(...put([px, py, height(s(k))], [-gx, -gy, 1])));
    }
    return node.get(k);
  };
  const outward = (k) => [sd[k - 1] - sd[k + 1], sd[k - nx] - sd[k + nx]];
  const vCut = (a, b) => {
    const id = Math.min(a, b) * 4 + (Math.abs(a - b) === 1 ? 0 : 1);
    if (!cut.has(id)) {
      const t = sd[a] / (sd[a] - sd[b]), p = xy(a), q = xy(b), na = outward(a), nb = outward(b);
      const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t, gx = na[0] * (1 - t) + nb[0] * t, gy = na[1] * (1 - t) + nb[1] * t, l = Math.hypot(gx, gy) || 1;
      const n = [gx / l, gy / l, 0];
      cut.set(id, { rim: m.v(...put([x, y, FOOT], [n[0], n[1], 0.7])), up: m.v(...put([x, y, FOOT], n)), low: m.v(...put([x, y, -0.05], n)) });
    }
    return cut.get(id);
  };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const k = j * nx + i, c = [k, k + 1, k + 1 + nx, k + nx], ins = c.map(q => sd[q] > 0);
    if (!ins.some(Boolean)) continue;
    const poly = [], cuts = [];
    for (let e = 0; e < 4; e++) {
      const a = c[e], b = c[(e + 1) % 4];
      if (ins[e]) poly.push(vNode(a));
      if (ins[e] !== ins[(e + 1) % 4]) { const v = ins[e] ? vCut(a, b) : vCut(b, a); poly.push(v.rim); cuts.push(v); }
    }
    for (let e = 1; e < poly.length - 1; e++) m.tri(poly[0], poly[e], poly[e + 1]);
    if (cuts.length === 2) m.quad(cuts[0].up, cuts[1].up, cuts[1].low, cuts[0].low);
  }
}

// -------------------------------------------------------------------------------------------------------------- rehaut
// One letter to a minute, tops outward; nothing from 26 to 34, where the real watch has its serial number.
const RING = Array.from({ length: 60 }, (_, i) => (i === 0 ? '*' : i <= 25 ? 'ROLEX'[(i - 1) % 5] : i >= 35 ? 'ROLEX'[i % 5] : ' '));
const CELLS = ' *ROLEX', CELL_W = 256, CELL_H = 210;
const LEAN = [64, 80];            // degrees up from the dial's plane that the shading normals point, foot and top
const FLOOR = D.dialZ - 0.22;     // the rehaut runs on below the plate
/**
 * Turns a canvas painted white on black (white is cut away) into the normal map of that cut. Each pass softens the walls,
 * until a thin stroke is one rounded groove; `deep` is how steep they are.
 */
export function cutNormals(x, w, h, passes, deep) {
  const px = x.getImageData(0, 0, w, h), src = px.data;
  let H = Float32Array.from({ length: w * h }, (_, i) => src[i * 4] / 255);
  for (let pass = 0; pass < passes; pass++) {
    const B = H.slice();
    for (let j = 2; j < h - 2; j++) for (let i = 2; i < w - 2; i++) {
      const k = j * w + i;
      B[k] = (H[k] * 2 + H[k - 1] + H[k + 1] + H[k - w] + H[k + w] + H[k - 2] + H[k + 2] + H[k - 2 * w] + H[k + 2 * w]) / 10;
    }
    H = B;
  }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, gx = i && i < w - 1 ? (H[k + 1] - H[k - 1]) * deep : 0, gy = j && j < h - 1 ? (H[k - w] - H[k + w]) * deep : 0;
    const l = Math.hypot(gx, gy, 1);   // cut in, so the slope is the drawing's own, not its reverse
    src[k * 4] = 127.5 + 127.5 * gx / l; src[k * 4 + 1] = 127.5 + 127.5 * gy / l; src[k * 4 + 2] = 127.5 + 127.5 / l; src[k * 4 + 3] = 255;
  }
  x.putImageData(px, 0, 0);
}

/** The engraving as a normal map: one cell to each character, cut with soft edges. */
function engraving(aniso) {
  const w = CELL_W * CELLS.length, c = document.createElement('canvas');
  c.width = w; c.height = CELL_H;
  const x = c.getContext('2d', { willReadFrequently: true });
  const cellMM = TAU * (D.dialR + D.rehautR) / 2 / 60, tallMM = Math.hypot(D.rehautR - D.dialR, D.rehautZ - D.dialZ);
  x.fillStyle = '#000'; x.fillRect(0, 0, w, CELL_H); x.fillStyle = '#fff';
  [...CELLS].forEach((ch, i) => {
    if (ch === ' ') return;
    x.save();
    x.translate((i + 0.5) * CELL_W, CELL_H); x.scale(CELL_W / cellMM, -CELL_H / tallMM);
    const cap = 0.72, y0 = (tallMM - cap) / 2;
    if (ch === '*') drawCoronet(x, 0, tallMM / 2, 0.84);
    else { const half = SERIF[ch][0] * cap * 0.44; serif(x, ch, -half, half, y0, cap); }
    x.restore();
  });
  cutNormals(x, w, CELL_H, 34, 2.5);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = aniso;
  return t;
}
function rehautGeometry(per = 8, rows = 5) {
  const P = [], N = [], U = [], I = [];
  const dr = D.rehautR - D.dialR, dz = D.rehautZ - D.dialZ;
  for (let m = 0; m < 60; m++) {
    const cell = CELLS.indexOf(RING[m]), base = P.length / 3;
    for (let i = 0; i <= per; i++) {
      const a = (m - 0.5 + i / per) * 6 * DEG, s = Math.sin(a), c = Math.cos(a);
      for (let j = -1; j <= rows; j++) {
        const t = Math.max(0, j / rows), r = D.dialR + dr * t, e = (LEAN[0] + (LEAN[1] - LEAN[0]) * t) * DEG;
        P.push(r * s, r * c, j < 0 ? FLOOR : D.dialZ + dz * t);
        N.push(-Math.cos(e) * s, -Math.cos(e) * c, Math.sin(e));
        U.push((cell + 0.01 + 0.98 * i / per) / CELLS.length, 0.004 + 0.992 * t);
      }
    }
    const n = rows + 2;
    for (let i = 0; i < per; i++) for (let j = 0; j < rows + 1; j++) {
      const a = base + i * n + j, b = a + n;
      I.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}
/** The rounded lip on top of the rehaut (the thin bright line) and the ledge out to the bezel. */
function ledgeGeometry() {
  const r = D.rehautR, z = D.rehautZ, lip = 0.045;
  const end = [D.ledgeR, D.ledgeZ], start = [r + 0.13, z + 0.01];
  const sag = 0.032, face = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; face.push([start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t - sag * 4 * t * (1 - t)]); }
  // listed from the outside in: that is anticlockwise for a face that looks up
  return lathe([face.reverse(), [[start[0], start[1]], ...arc(r + lip, z, lip, 20 * DEG, 200 * DEG, 10)]], { segs: 240 });
}

// --------------------------------------------------------------------------------------------------------------- build
export async function buildDial({ M, F, renderer, report }) {
  const group = new THREE.Group();
  const began = performance.now();
  const add = (g, mat, name, { cast = false, receive = true } = {}) => {
    const o = new THREE.Mesh(g, mat); o.name = name; o.castShadow = cast; o.receiveShadow = receive; group.add(o); return o;
  };

  // plate
  const canvas = (size, ground, ink) => {
    const { c, x } = mmCanvas(size, HALF);
    paintDial(x, ground, ink);
    const t = new THREE.CanvasTexture(c); t.anisotropy = M.maxAniso; return t;
  };
  // the studio lights a matt body brighter than the maker's picture shows it, so the green is painted darker by this much
  const ground = `#${new THREE.Color(GREEN).multiplyScalar(0.74).getHexString()}`;
  const map = canvas(Math.min(4096, renderer.capabilities.maxTextureSize), ground, WHITE);
  map.colorSpace = THREE.SRGBColorSpace;
  const surface = canvas(2048, 'rgb(0,140,0)', 'rgb(255,120,0)');   // red: height, green: roughness
  const lacquer = F.lacquer.clone();
  Object.assign(lacquer, { map, bumpMap: surface, bumpScale: 1.2, roughnessMap: surface, roughness: 1, transparent: true, envMapIntensity: 0.4, specularIntensity: 0.1, clearcoatRoughness: 0.2 });
  // The clear coat's reflections (room and lamps together) are held under SHEEN, softly: left alone they reach many times
  // the green's own light at a low angle and wash the whole dial out to pale grey green. Weak ones pass unchanged.
  // Then: how much of the mirrored markers comes through, a few hundredths square on, more towards a low angle.
  lacquer.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 coat = (clearcoatSpecularDirect + clearcoatSpecularIndirect) * material.clearcoat;
        float hold = ${SHEEN} / (${SHEEN} + max(coat.r, max(coat.g, coat.b)));
        clearcoatSpecularDirect *= hold; clearcoatSpecularIndirect *= hold; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>',
      'diffuseColor.a = 1.0 - (0.05 + 0.45 * pow(1.0 - saturate(dot(normalize(vNormal), normalize(vViewPosition))), 2.5));\n#include <opaque_fragment>');
  };
  const disc = new THREE.RingGeometry(HOLE, D.dialR + 0.2, 160, 1), p = disc.attributes.position, uv = disc.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * HALF), 0.5 + p.getY(i) / (2 * HALF));
  const plate = add(disc, lacquer, 'plate');
  plate.position.z = D.dialZ;
  plate.renderOrder = -1;   // before the crystal, which is see-through too

  // markers, pips, coronet
  const gold = mesher(), lume = mesher(), pips = mesher();
  for (let h = 1; h < 12; h++) {
    if (h % 3 === 0) {
      const w = 1.29, len = D.doubleR1 - D.doubleR0, mid = (D.doubleR0 + D.doubleR1) / 2;
      for (const side of [-w / 2, w / 2]) baton(gold, lume, putAt(h * 30, mid, side), w, len);
    } else baton(gold, lume, putAt(h * 30, (D.batonR0 + D.batonR1) / 2), 1.28, D.batonR1 - D.batonR0);
  }
  for (let h = 0; h < 12; h++) if (h !== 6) pip(pips, putAt(h * 30, D.pipMid));
  coronet(gold, 3.71, 11.855);
  const goldGeo = gold.geometry(), lumeGeo = lume.geometry(), pipGeo = pips.geometry();
  const goldRoom = room(renderer, goldLight), steelRoom = room(renderer, steelLight);
  const frame = F.gold.clone(), frost = F.gold.clone(), pad = grain(F.lume.clone());
  Object.assign(frame, { envMap: goldRoom.texture, envMapIntensity: 1, vertexColors: true });
  Object.assign(frost, { envMap: goldRoom.texture, envMapIntensity: 0.95, roughness: 0.38 });
  frost.color.set(0xf6f6f4);
  pad.color.set(0xeef2f7); pad.vertexColors = true;
  add(goldGeo, frame, 'markers', { cast: true });
  add(pipGeo, frost, 'pips', { cast: true });
  add(lumeGeo, pad, 'marker-lume');

  // their reflection, on a dark floor
  const under = (g) => {
    const q = g.clone(), P = q.attributes.position, N = q.attributes.normal, ix = q.index;
    for (let i = 0; i < P.count; i++) { P.setZ(i, 2 * D.dialZ - P.getZ(i)); N.setZ(i, -N.getZ(i)); }
    for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); }
    return q;
  };
  const glint = new THREE.MeshBasicMaterial({ color: 0xc9cdcb }), glow = new THREE.MeshBasicMaterial({ color: 0xeef0ec });
  add(under(goldGeo), glint, 'markers-mirrored', { receive: false });
  add(under(pipGeo), glow, 'pips-mirrored', { receive: false });
  add(under(lumeGeo), glow, 'lume-mirrored', { receive: false });
  const floor = add(new THREE.CircleGeometry(D.dialR + 0.2, 96), new THREE.MeshBasicMaterial({ color: GREEN }), 'floor', { receive: false });
  floor.position.z = D.dialZ - TOP - 0.05;

  // rehaut and ledge
  const steel = F.rehaut.clone(), bright = F.rehaut.clone();
  for (const m of [steel, bright]) { m.color.set(0xf2f2f1); m.envMap = steelRoom.texture; }
  steel.envMapIntensity = 1.52; bright.envMapIntensity = 3.3; steel.roughness = 0.26;
  // the stage's lamps are warm, and a point of light on a cut letter sparkles: these two take their light from the room alone
  for (const m of [steel, bright]) m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular = vec3(0.0); reflectedLight.directDiffuse = vec3(0.0);');
  };
  steel.normalMap = engraving(M.maxAniso);
  add(rehautGeometry(), steel, 'rehaut');
  add(ledgeGeometry(), bright, 'ledge');

  let triangles = 0;
  group.traverse(o => { if (o.geometry) triangles += o.geometry.index.count / 3; });
  report.dial = { triangles, calls: group.children.length, ms: Math.round(performance.now() - began), minuteMarks: PRINTED.length };
  if (PRINTED.length !== 46) report.warnings.push(`dial: ${PRINTED.length} minute marks, not 46`);
  if (gold.top > D.markerTop + 1e-4) report.warnings.push(`dial: markers reach ${gold.top.toFixed(3)}, over D.markerTop`);
  return { group, dispose: () => { goldRoom.dispose(); steelRoom.dispose(); } };
}
