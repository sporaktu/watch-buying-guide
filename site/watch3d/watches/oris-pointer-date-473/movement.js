// Calibre 473 as it shows through the sapphire back: three bridges at one height, brushed top to bottom, with broad
// polished edges that meet in two dark seams; the power reserve display with its blue hand over a toothed ring and a
// spiral spring; jewels at the bottom of deep polished sinks; the balance under its sunk cock; the click in its window.
//
// Where things are was read off two pictures flattened to millimetres (the maker's back, and Monochrome's, which is
// nearly straight on): x to the right, y up, as you look at the back with 12 o'clock at the top and the crown on the
// left. How deep things lie comes from the maker's picture, taken at a slant: 1 mm deeper shifts a part by 0.22 to the
// left and 0.32 down against its place on the straight picture. Heights here run up toward the glass, z = -(the watch's z).
//
// The upper bridge is its own mirror image about a line through the movement's centre, 26.3 degrees clockwise of 12
// o'clock: barrels, screws, seam and scale all pair up across it. So half of it is written down, in (u, v): v along that
// line, u across it.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, roundPoly, insetPoly, polyArea, merge, lathe, gridGeo } from '../../kit/geo.js';
import { arcLetters, letters, onCircle, polar } from '../../kit/type.js';
import { makeFinishes, plate, wheel, jewel, screw, hairspring, beat, ringPts, gearOutline, centred } from '../../kit/finishes.js';
import { D } from './dims.js';
import { studioLight } from './finish.js';
import { ORIS } from './emblem.js';

// ---- heights
const BR = -D.bridgeZ;            // the bridges' brushed face
const UNDER = BR - 1.45;          // their underside, and the floor of the sinks [R: the jewels lie 1.3 to 1.7 down]
const ARM = BR - 1.15;            // the sunk arm of the balance cock [R: about 1 down]
const MID = 1.9;                  // [E] the main plate's upper deck, under the barrels
const FLOOR = 0.45;               // [E] the bottom of the balance's well
const EDGE = D.mvtR - 0.1;        // the bridges' rim, out of sight under the ring
const BEVEL = 0.18, GAP = 0.1, GAP2 = 0.03;   // [R] the polished edges; half the slit between two bridges, a dark line on every picture; the short seam's
const PRINT = 0.02;

// ---- places, mm
const AXIS = 26.3 * DEG, SA = Math.sin(AXIS), CA = Math.cos(AXIS);
const uv = (u, v) => [u * CA + v * SA, -u * SA + v * CA];
const HUB = uv(0, 4.85);                       // the power reserve hand
const BARREL = [uv(-6.845, 3.93), uv(6.845, 3.93)];   // the two large rubies: the barrels' upper pivots
const SINKS = [[0.05, 0.1, 1.36, 0.58], [-2.35, -2.5, 1.3, 0.45], [1.85, -4.15, 1.27, 0.46], [6.65, -7.1, 1.27, 0.58]];   // x, y, bore, stone
const [CENTRE, ESCAPE, FOURTH] = SINKS;
const WELL = [-5.12, -7.47], WELL_R = 5.78;    // the balance's opening
const BALANCE = [-5.2, -7.45];
const PALLET = [-3.85, -4.9];
const CLICK = [-12.2, 4.0];
const ADJUST = [[-4.85, -9.62], [-2.25, -9.65]];
const WINDOW_R = 3.95;                         // the crescent windows round the hub
const RESERVE = 60;               // hours: half wound, as on Monochrome's picture, since the watch is running. It does not run down.
const hourAt = (h) => 146.3 - 2 * h;           // [R] degrees clockwise from 12: 2 degrees an hour, 240 for the five days

// ------------------------------------------------------------------------------------------ small tools

const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; return m; };
const loose = (g) => (g.index ? g.toNonIndexed() : g);
const join = (list) => merge(list.map(loose));
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const at = (c, r, deg) => [c[0] + r * Math.cos(deg * DEG), c[1] + r * Math.sin(deg * DEG)];   // anticlockwise from +x
const head = (c, p) => Math.atan2(p[1] - c[1], p[0] - c[0]) / DEG;
const hole = (c, r, n = 40) => ringPts(r, n, c[0], c[1]);

/** Points round a circle from angle a0 to a1, degrees. */
function sweep(c, r, a0, a1, step = 4) {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / step)), out = [];
  for (let i = 0; i <= n; i++) out.push(at(c, r, a0 + (a1 - a0) * i / n));
  return out;
}
/** Round a circle clockwise from point p to point q, both on it. */
const clockwise = (c, r, p, q, step) => { const a = head(c, p); let b = head(c, q); while (b > a - 1e-6) b -= 360; return sweep(c, r, a, b, step); };
/** Where two circles cross: of the two points, the one nearer to `near`. */
function meet(c, r, k, s, near) {
  const d = dist(c, k), a = (d * d + r * r - s * s) / (2 * d), h = Math.sqrt(Math.max(0, r * r - a * a));
  const x = (k[0] - c[0]) / d, y = (k[1] - c[1]) / d, m = [c[0] + x * a, c[1] + y * a];
  const p = [m[0] - y * h, m[1] + x * h], q = [m[0] + y * h, m[1] - x * h];
  return dist(p, near) < dist(q, near) ? p : q;
}
const clock = (deg, r = EDGE) => polar(r, deg);
const clockOf = (p) => Math.atan2(p[0], p[1]) / DEG;
/** The rim from clock angle c0 down to c1 (anticlockwise), with bites: each a run of circles [x, y, r] followed on its inner side. */
function rim(c0, c1, bites = []) {
  const out = [], run = (a, b) => { const n = Math.max(1, Math.ceil((a - b) / 3)); for (let i = 0; i <= n; i++) out.push(clock(a + (b - a) * i / n)); };
  let from = c0;
  for (const bite of bites) {
    const [first, last] = [bite[0], bite[bite.length - 1]], ahead = (c) => clock(clockOf(c) + 20), behind = (c) => clock(clockOf(c) - 20);
    let p = meet([0, 0], EDGE, first, first[2], ahead(first));
    const end = meet([0, 0], EDGE, last, last[2], behind(last)), turn = (q) => { let a = clockOf(q); while (a > from) a -= 360; while (a < from - 360) a += 360; return a; };
    run(from, turn(p));
    bite.forEach((c, i) => { const q = i + 1 < bite.length ? meet(c, c[2], bite[i + 1], bite[i + 1][2], [0, 0]) : end; out.push(...clockwise(c, c[2], p, q, 9)); p = q; });
    from = turn(end);
  }
  run(from, c1);
  return out;
}
/** A smooth line through points (Catmull-Rom), open. */
function smooth(P, n = 6) {
  const out = [];
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
    for (let k = 0; k < n; k++) { const t = k / n, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); out.push([f(0), f(1)]); }
  }
  out.push(P[P.length - 1]);
  return out;
}
const smoothClosed = (P, n = 6) => smooth([P[P.length - 1], ...P, P[0], P[1]], n).slice(n, -n - 1);
/** An open line moved d to its left. */
const beside = (P, d) => P.map((p, i) => {
  const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = dist(a, b) || 1;
  return [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d];
});
/** A closed outline without points closer than 0.02 to the last. */
const tidy = (P) => P.filter((p, i) => dist(p, P[(i + P.length - 1) % P.length]) > 0.02);
/** The outline of a bar along a line, `w` wide (one width, or one for each point), its ends round. */
function bar(P, w, cap = 6) {
  const h = (i) => (Array.isArray(w) ? w[i] : w) / 2, n = P.length, L = [], R = [];
  P.forEach((p, i) => { const [l] = beside([P[Math.max(0, i - 1)], P[Math.min(n - 1, i + 1)]], 1), a = P[Math.max(0, i - 1)], k = [l[0] - a[0], l[1] - a[1]]; L.push([p[0] + k[0] * h(i), p[1] + k[1] * h(i)]); R.push([p[0] - k[0] * h(i), p[1] - k[1] * h(i)]); });
  const end = (c, from, r) => { const a = head(c, from); return sweep(c, r, a, a + 180, 180 / cap).slice(1, -1); };
  return tidy([...R, ...end(P[n - 1], R[n - 1], h(n - 1)), ...L.reverse(), ...end(P[0], L[n - 1], h(0))]);
}
/** A box l along and w across, turned by deg about its middle, its corners rounded. */
const box = (c, l, w, deg, r = 0.12) => roundPoly([[-l, -w], [l, -w], [l, w], [-l, w]].map(([x, y]) => add(c, [(x * Math.cos(deg * DEG) - y * Math.sin(deg * DEG)) / 2, (x * Math.sin(deg * DEG) + y * Math.cos(deg * DEG)) / 2])), r, 4);

/** Vertex colour by a function of the point: the lamps cast no shadows in here, so depth is told by shading. */
function shade(g, f) {
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = f(p.getX(i), p.getY(i), p.getZ(i));
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
/** A flat disc facing up at z, in rings so that it can be shaded; UVs in mm. */
function disc(r, z, c = [0, 0], n = 48, rings = 1) {
  const g = loose(new THREE.RingGeometry(1e-4, r, n, rings));
  g.translate(c[0], c[1], z);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i), p.getY(i));
  return g;
}

// ------------------------------------------------------------------------------------------ the outlines

/** The long seam from its left end to its right, on the middle of the slit. [R] */
function longSeam() {
  const half = [];
  for (let i = 1; i <= 10; i++) { const u = 0.345 * i; half.push([u, 3.79 - 0.6 * (u / 3.45) ** 2]); }
  half.push(...sweep([4.42, 3.75], 0.75, -109, 4.2, 9));              // the turn before the ruby...
  half.push(...sweep([6.845, 3.93], 1.68, 184.2, 10, 5).slice(1));    // ...over it...
  half.push(...sweep([9.04, 4.316], 0.55, 190, 250.8, 10).slice(1));  // ...and out
  half.push(...roundPoly([[8.859, 3.797, 0], [11.35, 2.95, 0.5], [13.25, 4.45, 0]], 0, 6).slice(1));
  return [...half.map(([u, v]) => uv(-u, v)).reverse(), uv(0, 3.79), ...half.map(([u, v]) => uv(u, v))];
}
const SEAM = longSeam();
const SEAM2 = smooth([[-0.5, -10.58], [0.1, -11.78], [1.05, -12.95], [2.35, -14.05], [3.1, -14.57]], 5);   // [R]
const cutout = (s) => smooth([[13.25, 4.45], [12.05, 6.1], [11.38, 7.2], [10.85, 8.5], [10.5, 9.8], [10.15, 10.91]].map(([u, v]) => uv(s * u, v)), 5);

/** The bridge over the two barrels, with the power reserve display. */
function upperBridge() {
  const turn = (s) => clockOf(uv(s * 10.15, 10.91));
  return tidy([...beside(SEAM, GAP), ...cutout(1).slice(1, -1),
    ...rim(turn(1), turn(-1), [[[9.72, 10.76, 0.55]], [[7.25, 12.6, 1.25]]]), ...cutout(-1).reverse().slice(1, -1)]);
}
/** The crescent window in it: half a ring round the hub, its corners rounded. */
function crescent() {
  const P = [];
  for (let a = 9; a <= 171.01; a += 4.5) P.push([WINDOW_R * Math.cos(a * DEG), WINDOW_R * Math.sin(a * DEG), 0]);
  P.push([-3.95, -0.1, 0.45], [-1.42, 0.24, 0.2]);
  for (let a = 152; a >= 28; a -= 12.4) P.push([1.27 * Math.cos(a * DEG), 1.27 * Math.sin(a * DEG), 0]);
  P.push([1.42, 0.24, 0.2], [3.95, -0.1, 0.45]);
  return roundPoly(P, 0, 6).map(([u, v]) => uv(u, v + 4.85));
}
/** The bridge over the train: from the long seam down to the balance and the short seam. */
function trainBridge() {
  const top = beside(SEAM, -GAP).reverse(), out = (p) => dist(p, HUB) > WINDOW_R + 0.05;
  const i = top.findIndex((p) => !out(p)), j = top.length - 1 - top.slice().reverse().findIndex((p) => !out(p));
  const a = at(HUB, WINDOW_R, head(HUB, top[i - 1])), b = at(HUB, WINDOW_R, head(HUB, top[j + 1]));
  const c0 = meet(HUB, WINDOW_R, CENTRE, CENTRE[2], [1.5, 1]), c1 = meet(HUB, WINDOW_R, CENTRE, CENTRE[2], [-1, 1]);
  const seam2 = beside(SEAM2, GAP2), last = seam2[seam2.length - 1], first = seam2[0];
  const start = at(WELL, WELL_R, head(WELL, first)), e0 = meet(WELL, WELL_R, ESCAPE, ESCAPE[2], [-4, -2]), e1 = meet(WELL, WELL_R, ESCAPE, ESCAPE[2], [-1, -3]);
  // the strip between the well and the rim runs out to nothing under the ring; it is cut off square before that
  const stop = 225, neck = clock(stop, 14.435);
  return tidy([...rim(clockOf(last), 103.2, [[[6.0, -12.75, 1.15]]]), uv(14.0, 3.73),
    ...top.slice(0, i), ...clockwise(HUB, WINDOW_R, a, c0), ...clockwise(CENTRE, CENTRE[2], c0, c1, 9), ...clockwise(HUB, WINDOW_R, c1, b), ...top.slice(j + 1),
    uv(-14.0, 3.73), ...rim(309.4, stop, [[[-13.75, -2.15, 1.65], [-13.45, -4.3, 1.2]], [[-12.75, -6.68, 0.7]]]),
    ...clockwise(WELL, WELL_R, neck, e0), ...clockwise(ESCAPE, ESCAPE[2], e0, e1, 9), ...clockwise(WELL, WELL_R, e1, start), ...seam2]);
}
const CLICK_WINDOW = smoothClosed([[-10.95, 6.95], [-11.8, 6.77], [-12.6, 6.55], [-12.98, 6.2], [-12.82, 5.6], [-13.35, 5.15], [-13.75, 4.5], [-13.88, 3.8], [-13.55, 3.0], [-12.9, 2.45], [-12.2, 2.28],
  [-11.4, 2.6], [-10.6, 2.72], [-9.95, 2.78], [-9.5, 3.3], [-9.6, 4.0], [-9.98, 4.95], [-10.15, 6.0], [-10.4, 6.75]], 5);
/** The balance's own bridge at the bottom: full height below, cut away in steps for the regulator's two adjusters. */
function balanceBridge() {
  const [one, two] = ADJUST, seam2 = beside(SEAM2, -GAP2).reverse();
  return tidy([...seam2, ...sweep([-1.06, -10.4], 0.27, 25, 150, 25), ...sweep(two, 1.08, -32, -148, 8), [-3.3, -10.42], [-3.75, -10.72],
    ...sweep(one, 1.24, -70, -108, 8), ...smooth([[-5.2, -11.02], [-5.0, -11.5], [-4.97, -12.0], [-5.1, -12.5], [-5.4, -13.1], [-5.8, -13.72]], 4),
    ...rim(202.9, 197.6).slice(1), ...smooth([[-4.42, -13.9], [-4.05, -13.15], [-3.35, -12.8], [-2.65, -12.93], [-1.9, -13.15], [-0.9, -13.2], [-0.2, -13.28], [0.35, -13.65], [0.62, -14.2]], 5),
    ...rim(177.4, clockOf(seam2[0]))]);
}
/** The sunk arm that reaches from it over the balance. */
function cockArm() {
  const R = 2.08, tangent = 32;
  return tidy([...sweep(BALANCE, R, tangent, 250, 6), [-5.35, -10.2], [-4.85, -11.6], [-1.0, -11.6], [-0.72, -10.72]]);
}
/** The regulator: a ring round the shock setting with a two-pronged arm for the pins and a toothed tail. */
function regulator() {
  const c = BALANCE, R = 1.9, f = 207, dir = [Math.cos(f * DEG), Math.sin(f * DEG)], n = [-dir[1], dir[0]];
  const prong = (s, t) => add(c, [dir[0] * s + n[0] * t, dir[1] * s + n[1] * t]), s = (t) => Math.sqrt(R * R - t * t);
  const teeth = [], T = 14, a0 = -66, a1 = -14, p = (a1 - a0) / T;
  for (let i = 0; i < T; i++) { const a = a0 + i * p; teeth.push(at(c, 2.9, a), at(c, 3.03, a + p * 0.3), at(c, 3.03, a + p * 0.6), at(c, 2.9, a + p * 0.9)); }
  const tail = [at(c, 1.9, -38), at(c, 2.3, -40), at(c, 2.35, -64), ...teeth, at(c, 1.9, 8)];
  const e0 = head(c, prong(s(-0.62), -0.62)), e1 = head(c, prong(s(0.72), 0.72));
  const lo = Math.min((e0 + 360) % 360, (e1 + 360) % 360), hi = Math.max((e0 + 360) % 360, (e1 + 360) % 360);
  // n points clockwise-side out: the prongs in the order the outline meets them
  const order = (e0 + 360) % 360 < (e1 + 360) % 360 ? -1 : 1, q = (x, t) => prong(x, order * t), w0 = order < 0 ? 0.62 : 0.72, w1 = order < 0 ? -0.72 : -0.62;
  const fork = [q(3.35, w0), q(3.35, w0 - 0.36), q(2.1, w0 - 0.36), q(2.1, w1 + 0.36), q(3.35, w1 + 0.36), q(3.35, w1)];
  return tidy([...tail, ...sweep(c, R, 8, lo, 6), ...fork, ...sweep(c, R, hi, 322, 6)]);
}

/** Take out the points beside a corner that a bevel of width d would push past each other. */
function eased(P, d) {
  let Q = P.slice();
  for (let guard = 0; guard < 80; guard++) {
    const I = insetPoly(Q, d), n = Q.length, turn = (i) => { const a = Q[(i + n - 1) % n], b = Q[i], c = Q[(i + 1) % n]; return Math.abs(((head(a, b) - head(b, c) + 540) % 360) - 180); };
    const bad = Q.findIndex((p, i) => { const j = (i + 1) % n; return (Q[j][0] - p[0]) * (I[j][0] - I[i][0]) + (Q[j][1] - p[1]) * (I[j][1] - I[i][1]) <= 0; });
    if (bad < 0) break;
    const next = (bad + 1) % n, out = turn(bad) < turn(next) ? bad : next;
    Q = Q.filter((_, i) => i !== out);
  }
  return Q;
}
const turnedLeft = (P) => (polyArea(P) < 0 ? P.slice().reverse() : P);

/** Every outline that is cut with a bevel, for the check below (and for laying over the pictures). */
export const SHAPES = {
  upper: [eased(turnedLeft(upperBridge()), BEVEL), crescent()], train: [eased(turnedLeft(trainBridge()), BEVEL), CLICK_WINDOW],
  balance: [eased(turnedLeft(balanceBridge()), BEVEL)], arm: [eased(turnedLeft(cockArm()), 0.08)], regulator: [eased(turnedLeft(regulator()), 0.02)],
};
/** A bevel wider than the metal folds the outline over itself: true if any two sides of the moved-in outline cross. */
function folds(outline, d) {
  const P = insetPoly(polyArea(outline) < 0 ? outline.slice().reverse() : outline, d), n = P.length;
  const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    const a = P[i], b = P[(i + 1) % n], c = P[j], e = P[(j + 1) % n];
    if (side(a, b, c) * side(a, b, e) < -1e-12 && side(c, e, a) * side(c, e, b) < -1e-12) return a;
  }
  return null;
}

// ------------------------------------------------------------------------------------------ the lettering

/** A canvas in mm, y up, w by h about (cx, cy), drawn by the processor (stroked arcs came back blank from the card). */
function canvas(cx, cy, w, h, k) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  const x = c.getContext('2d', { willReadFrequently: true });
  x.setTransform(k, 0, 0, -k, c.width / 2 - cx * k, c.height / 2 + cy * k);
  return { c, x };
}
/** Its texture, for parts whose UVs are mm. */
function mmTexture(c, cx, cy, w, h, aniso) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  t.repeat.set(1 / w, 1 / h); t.offset.set(0.5 - cx / w, 0.5 - cy / h);
  return t;
}
const about = (x, c, fn) => { x.save(); x.translate(c[0], c[1]); fn(); x.restore(); };

/** The engraving on the bridges: thin letters, filled grey. [R] */
function paintEngraving(x) {
  const INK = '#6a6d72', CAP = 0.6;
  x.fillStyle = INK; x.strokeStyle = INK; x.lineCap = 'round'; x.lineJoin = 'round';
  about(x, BALANCE, () => {
    // ORIS in the maker's own letters. On the bridge they are cut with a thin tool, so the outlines are pared down from inside.
    const R = 6.42;
    for (const { outer, holes } of ORIS) {
      const xs = outer.map((p) => p[0]), mid = (Math.min(...xs) + Math.max(...xs)) / 2;
      onCircle(x, R, -64.6 + mid * CAP / R / DEG, () => {
        x.scale(CAP, CAP); x.translate(-mid, -0.5);
        x.beginPath();
        for (const P of [outer, ...holes]) { P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); }
        x.fill('evenodd');
        x.strokeStyle = '#ffffff'; x.lineWidth = 0.12; x.stroke(); x.strokeStyle = INK;
      });
    }
    arcLetters(x, 'SWISS MADE', R, -19.2, CAP, { weight: 350, fit: 5.75 });
  });
  // along the short seam, feet to it: on the circle through three letters read off the picture
  const [cx, cy, r] = circle([0.42, -10.42], [1.6, -12.05], [3.22, -13.38]);
  about(x, [cx, cy], () => arcLetters(x, 'CAL. 473-2', r, clockOf([1.68 - cx, -12.13 - cy]), CAP, { weight: 350, inward: true, fit: 4.55 }));
  arcLetters(x, 'SN.00234', 13.45, 136.2, CAP, { weight: 350, inward: true, fit: 4.05 });
  // which way the ratchet turns, beside the click
  x.lineWidth = 0.05;
  const line = (...P) => { x.beginPath(); P.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.stroke(); };
  line(...smooth([[-9.45, 6.6], [-9.37, 5.75], [-9.15, 4.95], [-8.82, 4.2]]));
  line([-9.2, 4.25], [-8.82, 4.2], [-8.72, 4.56]);
  // minus and plus round the adjuster
  const c = ADJUST[1], ends = [at(c, 1.42, 221), at(c, 1.42, 314)];
  line(...sweep(c, 1.42, 221, 314, 5));
  line(add(ends[0], [0.02, -0.2]), ends[0], add(ends[0], [0.21, 0]));
  line(add(ends[1], [-0.2, -0.02]), ends[1], add(ends[1], [0.02, -0.21]));
  line([-3.52, -10.86], [-3.38, -11.04]);
  line([-1.22, -11.0], [-1.04, -11.18]); line([-1.04, -11.0], [-1.22, -11.18]);
}
function circle(a, b, c) {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])), q = (p) => p[0] * p[0] + p[1] * p[1];
  const x = (q(a) * (b[1] - c[1]) + q(b) * (c[1] - a[1]) + q(c) * (a[1] - b[1])) / d, y = (q(a) * (c[0] - b[0]) + q(b) * (a[0] - c[0]) + q(c) * (b[0] - a[0])) / d;
  return [x, y, dist([x, y], a)];
}

/** The power reserve scale, white on clear (the blue is the material's), the hub at the origin. [R] */
function paintScale(x) {
  const R = 6.2, W = 0.095, arc = (a, b) => { x.beginPath(); x.arc(0, 0, R, (90 - a) * DEG, (90 - b) * DEG, true); x.stroke(); };
  x.fillStyle = '#ffffff'; x.strokeStyle = '#ffffff'; x.lineWidth = W; x.lineJoin = 'miter';
  arc(-53.5, 66); arc(75.3, 106.5);           // broken by the jewel
  for (const h of [24, 48, 72, 96]) {
    const a = polar(5.96, hourAt(h)), b = polar(5.3, hourAt(h));
    x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
    onCircle(x, 6.72, hourAt(h), () => letters(x, String(h), 0.74, { weight: 400, tracking: 0.07 }));
  }
  onCircle(x, 6.74, -88.4, () => letters(x, '120', 0.74, { weight: 400, tracking: 0.07 }));
  onCircle(x, 6.76, 147.2, () => letters(x, '0', 0.74, { weight: 400 }));
  // the two ends: a stroke along the scale and a wedge inside it, filled at 120, in outline at 0
  for (const s of [-1, 1]) {
    const p = (u, v) => uv(s * u, v), go = (f, q) => x[f](q[0], q[1]);
    x.lineWidth = W; x.beginPath(); go('moveTo', p(5.98, -1.68)); go('lineTo', p(5.32, -3.18)); x.stroke();
    const a = p(5.71, -1.94), b = p(5.19, -3.02), c = p(4.38, -2.63), k = p(5.35, -2.86);
    x.beginPath(); go('moveTo', a); go('lineTo', b); go('lineTo', c); x.quadraticCurveTo(k[0], k[1], a[0], a[1]); x.closePath();
    if (s < 0) x.fill(); else { x.lineWidth = 0.075; x.stroke(); }
  }
  // the punch marks beside the large rubies
  for (const q of [[-3.38, 7.2], [7.7, 1.72]]) { x.beginPath(); x.arc(q[0] - HUB[0], q[1] - HUB[1], 0.05, 0, TAU); x.fill(); }
}

// ------------------------------------------------------------------------------------------ parts of its own

/** A balance: rim and four arms that spread where they meet it. The openings are quarters with rounded corners. */
function balanceWheel(R, r1, hub, half, z0, z1) {
  const f = 0.62, k = half + f, q = Math.sqrt((r1 - f) ** 2 - k * k), a = head([0, 0], [q, k]);   // the corner's circle touches arm and rim
  const inner = Math.asin(half / hub) / DEG, holes = [];
  const quarter = [...sweep([0, 0], hub, 90 - inner, inner, 12), ...sweep([q, k], f, -90, a, 12), ...sweep([0, 0], r1, a, 90 - a, 5).slice(1, -1), ...sweep([k, q], f, 90 - a, 180, 12)];
  for (let i = 0; i < 4; i++) holes.push(tidy(quarter).map(([x, y]) => [x * Math.cos(i * TAU / 4) - y * Math.sin(i * TAU / 4), x * Math.sin(i * TAU / 4) + y * Math.cos(i * TAU / 4)]));
  return plate(ringPts(R, 120), { holes, z0, z1, bevel: 0.05, holeBevel: 0.04 });
}
/** A flat spring wound from r0 to r1, `w` wide: its top and both sides. */
function spiral(c, r0, r1, turns, w, z0, z1) {
  const n = Math.round(turns * 44), P = [], N = [], U = [];
  const put = (i, side, z, nr, nz) => { const t = i / n, a = TAU * turns * t, r = r0 + (r1 - r0) * t + side * w / 2, x = c[0] + r * Math.cos(a), y = c[1] + r * Math.sin(a); P.push(x, y, z); N.push(nr * Math.cos(a), nr * Math.sin(a), nz); U.push(x, y); };
  for (let i = 0; i < n; i++) for (const [s0, za, s1, zb, nr, nz] of [[-1, z1, -1, z0, -1, 0], [1, z1, -1, z1, 0, 1], [1, z0, 1, z1, 1, 0]]) {
    put(i, s0, za, nr, nz); put(i + 1, s0, za, nr, nz); put(i + 1, s1, zb, nr, nz); put(i, s0, za, nr, nz); put(i + 1, s1, zb, nr, nz); put(i, s1, zb, nr, nz);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
}

// ------------------------------------------------------------------------------------------ the movement

/** Build the calibre, facing +Z (back.js turns it round). Returns { group, tick(date), dispose }. */
export function buildMovement({ M, F, aniso = 8, report }) {
  const K = makeFinishes(M), group = new THREE.Group();
  group.name = 'calibre 473';
  for (const [name, loops] of Object.entries(SHAPES)) loops.forEach((l, i) => {
    const at = folds(l, i ? -0.12 : { arm: 0.08, regulator: 0.02 }[name] || BEVEL);
    if (at) report.warnings.push(`movement: the bevel of ${name} ${i} folds over near ${at.map((n) => n.toFixed(2))}`);
  });

  // ---- the materials
  const EC = [-0.4, -3.5], ES = 23.2, engraving = canvas(EC[0], EC[1], ES, ES, 128);
  engraving.x.fillStyle = '#ffffff'; engraving.x.fillRect(-30, -30, 60, 60);
  paintEngraving(engraving.x);
  // the stones here are a deep purple red on every picture, not the kit's bright red
  const ruby = K.ruby.clone();
  ruby.color.set(0x4e102e); ruby.emissive.set(0x300a20); ruby.emissiveIntensity = 0.5; ruby.envMapIntensity = 0.8; ruby.specularIntensity = 0.9;
  // NOT IN DIMS: COL.scale (0x2b5c9c) comes out much brighter under the stage's lamps than on the maker's back, where the
  // hand reads 74, 89, 108 and the filled wedge 62, 97, 138; so both are darker copies of F.scale, the hand the greyer
  const blue = F.scale.clone(), printBlue = F.scale.clone();
  blue.color.set(0x35465f); printBlue.color.set(0x334d72);
  // F.dark mirrors the blue of the room's upper half; the gaps on the pictures are a warm black
  const dark = F.dark.clone();
  dark.color.set(0x24211f); dark.envMapIntensity = F.dark.envMapIntensity * 0.45;
  const mats = {
    // the bridges' face: fine straight brushing from 12 to 6
    bridge: K.brushed({ angle: 90 * DEG, fine: 0.018, color: 0xc8cacd, roughness: 0.36, relief: 0.045, tone: 0.09, map: mmTexture(engraving.c, EC[0], EC[1], ES, ES, aniso), engrave: 0.003 }),
    sunk: K.brushed({ angle: 90 * DEG, color: 0xbdbfc3, roughness: 0.33 }),
    // turned faces, each grained about its own middle
    turned: K.grain({ ownCentre: true, color: 0xc6c8cc, roughness: 0.3, relief: 0.045, tone: 0.1 }),
    well: K.grain({ centre: BALANCE, color: 0x929398, roughness: 0.44, relief: 0.03, tone: 0.08 }),
    walls: M.polishedAO, polished: M.polished, ruby, gold: K.gold, dark, blue,
    copper: K.grain({ ownCentre: true, color: 0x9a8270, roughness: 0.36 }),     // the barrels' and the train's wheels
    rose: new THREE.MeshPhysicalMaterial({ color: 0xe0a585, metalness: 1, roughness: 0.2 }),
    // the escape wheel and lever are silicon, violet by its oxide
    silicon: new THREE.MeshPhysicalMaterial({ color: 0x5f5480, metalness: 0.85, roughness: 0.24 }),
  };
  mats.turned.vertexColors = mats.sunk.vertexColors = mats.well.vertexColors = mats.copper.vertexColors = true;
  for (const k of ['bridge', 'sunk', 'turned']) studioLight(mats[k], 0.78);   // [R] the bridges read 191, 192, 189 on the maker's picture
  const own = [mats.bridge, mats.sunk, mats.turned, mats.well, mats.copper, mats.rose, mats.silicon, ruby, blue, printBlue, dark, K.ruby, K.gold, K.rose, K.blued, K.shadow];

  // ---- where the still parts gather, one list a material
  const still = Object.fromEntries(Object.keys(mats).map((k) => [k, []]));
  const LIT = () => 1, down = (z0, z1, low) => (x, y, z) => (z > z1 - 0.3 ? 1 : low + (1 - low) * Math.max(0, z - z0) / (z1 - z0));
  const turned = (g, c, f = LIT, to = 'turned') => still[to].push(shade(centred(loose(g), c), f));
  const wall = (g, f = LIT) => still.walls.push(shade(loose(g), f));
  /** A plate whose top takes a finish and whose edge is polished, darker toward its foot. */
  const cut = (outline, o, to, lit) => { const p = plate(outline, o); still[to].push(lit ? shade(loose(p.top), () => lit) : loose(p.top)); wall(p.edge, down(o.z0, o.z1, 0.34)); };
  const stone = (c, r, z) => { const j = jewel(c, r, z, { segs: 28 }); still.ruby.push(j.stone); still.polished.push(j.pivot); };
  const fix = (c, r, z0, z1, deg) => { const s = screw(c, r, z0, z1, deg); still.polished.push(s.head); still.dark.push(s.slot); };

  // ---- the three bridges
  const small = [uv(-3.85, 8.85), uv(3.85, 8.85), [10.5, 3.7]], big = [[uv(-10.53, 4.72), -73], [uv(10.53, 4.72), 24], [[6.05, 10.55], -53]];
  const pins = [uv(-12.03, 4.58), uv(12.03, 4.58)];
  const RUBY = 0.98, STONE = 0.42, BORE = 0.9;
  const [, , third, fourth] = SINKS, bevels = { z0: UNDER, z1: BR, bevel: BEVEL, holeBevel: 0.12 };
  // the large rubies sit in the upper line's neighbours: the seam runs over them, so they belong to the train bridge
  cut(SHAPES.upper[0], { ...bevels, holes: [SHAPES.upper[1], ...small.map((c) => hole(c, STONE + 0.02, 32)), ...big.map(([c]) => hole(c, BORE)), ...pins.map((c) => hole(c, 0.31, 24))] }, 'bridge');
  cut(SHAPES.train[0], { ...bevels, holes: [CLICK_WINDOW, ...BARREL.map((c) => hole(c, RUBY + 0.02, 56)), ...[third, fourth].map((c) => hole(c, c[2], 48))] }, 'bridge');
  cut(SHAPES.balance[0], { ...bevels }, 'bridge');
  // what shows down the slits: nothing, dark
  still.dark.push(join([SEAM, SEAM2].map((s) => plate(tidy([...beside(s, 0.5), ...beside(s, -0.5).reverse()]), { z0: UNDER + 0.25, z1: UNDER + 0.3, bevel: 0 }).top)));

  for (const c of small) stone(c, STONE, BR - 0.09);
  for (const [c, deg] of big) {
    turned(disc(BORE + 0.05, BR - 0.3, c, 40, 4), c, (x, y) => 1 - 0.45 * Math.max(0, (dist([x, y], c) - 0.66) / 0.25));
    fix(c, 0.66, BR - 0.4, BR - 0.05, deg);
  }
  for (const c of pins) { const p = plate(hole(c, 0.27, 24), { z0: BR - 0.3, z1: BR - 0.02, bevel: 0.04 }); turned(p.top, c); wall(p.edge); }
  // the large rubies: a dished stone, its underside cut in rays that show through as a ring of facets
  for (const c of BARREL) {
    const z = BR - 0.03, g = lathe([[[RUBY, z - 0.4], [RUBY, z - 0.07], [RUBY - 0.05, z], [0.88, z], [0.8, z - 0.012], [0.72, z - 0.012], [0.66, z], [0.6, z - 0.01], [0.42, z - 0.13], [0.26, z - 0.2], [0.17, z - 0.24], [0.17, z - 0.4]]],
      { segs: 132, mod: (r, h, a) => [r, h - (r > 0.7 && r < 0.85 ? 0.018 * (1 + Math.cos(44 * a)) : 0)] });
    g.translate(c[0], c[1], 0);
    still.ruby.push(g);
    still.polished.push(plate(hole(c, 0.17, 20), { z0: z - 0.4, z1: z - 0.13, bevel: 0.05 }).top, plate(hole(c, 0.17, 20), { z0: z - 0.4, z1: z - 0.13, bevel: 0.05 }).edge);
  }
  // the sinks: a turned floor far down, the jewel in its middle. The one beside the balance stands out into the well.
  for (const c of SINKS) {
    const p = plate(hole(c, c[2] - 0.02, 48), { z0: UNDER - 0.5, z1: UNDER + 0.02, bevel: 0.05 });
    turned(p.top, c, LIT); wall(p.edge);
    turned(disc(c[2] - 0.08, UNDER + 0.04, c, 48, 6), c, (x, y) => 1 - 0.4 * Math.max(0, dist([x, y], c) / c[2] - 0.55));
    stone(c, c[3], UNDER + 0.09);
  }

  // ---- the power reserve display: a toothed ring and a spiral spring under the crescents, the scale, the hand
  const RING = BR - 0.34;
  {
    // a dark floor under it, cut away where the centre jewel's sink breaks into the window
    const q0 = meet(HUB, 4.15, CENTRE, CENTRE[2], [2, 0]), q1 = meet(HUB, 4.15, CENTRE, CENTRE[2], [-2, 1]);
    still.dark.push(plate(tidy([...clockwise(HUB, 4.15, q1, q0, 5), ...clockwise(CENTRE, CENTRE[2], q1, q0, 9).reverse()]), { z0: RING - 0.42, z1: RING - 0.38, bevel: 0 }).top);
    // the sink's own wall there, up to that floor: without it the barrel's teeth showed through the gap
    const a1 = head(CENTRE, q0); let a0 = head(CENTRE, q1); while (a0 < a1) a0 += 360;
    wall(gridGeo(2, 25, (i, j, o) => { [o[0], o[1]] = at(CENTRE, CENTRE[2] + 0.01, a1 + (a0 - a1) * j / 24); o[2] = i ? RING - 0.38 : UNDER - 0.1; }, (i, j, o) => { o[0] = j / 8; o[1] = i / 2; }), down(UNDER, RING - 0.38, 0.34));
  }
  {
    const teeth = gearOutline(3.55, 100, 0.17).map((p) => add(p, HUB)), p = plate(teeth, { holes: [hole(HUB, 2.98, 88)], z0: RING - 0.2, z1: RING, bevel: 0, holeBevel: 0.03 });
    turned(p.top, HUB); wall(p.edge, down(RING - 0.2, RING, 0.6));
    turned(spiral(HUB, 1.0, 2.84, 10, 0.088, RING - 0.3, RING - 0.06), HUB);
  }
  const scale = canvas(0, 0, 14.8, 14.8, 138);
  paintScale(scale.x);
  const print = printBlue;
  print.map = mmTexture(scale.c, HUB[0], HUB[1], 14.8, 14.8, aniso);
  Object.assign(print, { transparent: true, depthWrite: false });
  {
    const g = loose(new THREE.PlaneGeometry(14.8, 14.8));
    g.translate(HUB[0], HUB[1], BR + PRINT);
    for (let i = 0, p = g.attributes.position; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i), p.getY(i));
    const m = mesh(g, print, 'power reserve scale');
    m.renderOrder = 1;
    group.add(m);
    const a = 90 - hourAt(RESERVE), turn = (P) => P.map(([x, y]) => at(HUB, Math.hypot(x, y), a + Math.atan2(y, x) / DEG));
    for (const o of [bar([[-2.2, 0], [-0.6, 0]], [0.36, 0.42], 8), bar([[0.6, 0], [5.8, 0]], [0.46, 0.24], 8)]) { const p = plate(turn(o), { z0: BR + 0.07, z1: BR + 0.17, bevel: 0.025 }); still.blue.push(p.top, p.edge); }
    const boss = plate(hole(HUB, 0.8, 48), { holes: [hole(HUB, 0.2, 20)], z0: BR + 0.05, z1: BR + 0.2, bevel: 0.04 });
    still.blue.push(boss.top, boss.edge);
    still.gold.push(...Object.values(plate(hole(HUB, 0.19, 20), { z0: BR, z1: BR + 0.21, bevel: 0.05 })));
  }

  // ---- the barrels' wheels, seen at the two edges of the upper bridge and, with the click, in its window
  BARREL.forEach((c, i) => {
    const gear = (R, n, depth, z0, z1, phase) => { const p = plate(gearOutline(R, n, depth, { phase }).map((q) => add(q, c)), { holes: [hole(c, 3.4, 40)], z0, z1, bevel: 0 }); turned(p.top, c, () => 0.62, 'copper'); turned(p.edge, c, () => 0.4, 'copper'); };
    gear(6.45, 84, 0.42, 2.44, 2.68, i * 0.02);        // the ratchet wheel...
    gear(6.62, 134, 0.2, 1.98, 2.3, 0);                // ...over the barrel's own teeth
  });
  {
    // the click's seat: the plate beside the ratchet wheel, cut round it
    const seat = tidy([...sweep(BARREL[0], 6.68, 172, 224, 3), [-10.2, 1.6], [-14.6, 1.6], [-14.6, 7.4], [-11.2, 7.4]]);
    cut(seat, { z0: MID, z1: 2.36, bevel: 0.05 }, 'sunk', 0.66);
    const lever = smoothClosed([[-12.2, 5.72], [-12.45, 4.95], [-13.2, 4.6], [-13.36, 3.95], [-13.05, 3.25], [-12.3, 2.88], [-11.6, 3.12], [-11.15, 3.52], [-10.35, 3.66], [-10.3, 3.8], [-10.95, 4.12], [-11.45, 4.45], [-11.75, 4.95], [-12.05, 5.7]], 4);
    const p = plate(lever, { z0: 2.4, z1: 2.62, bevel: 0.025 });
    still.polished.push(p.top, p.edge);
    fix(CLICK, 0.72, 2.6, 2.78, -78);
    still.dark.push(disc(0.13, 2.65, [-11.33, 3.88], 14));
  }

  // ---- what stands in the cut-outs along the rim: screws and holes, dark at the bottom
  for (const [c, r, z] of [[[-13.7, -1.75], 1.5, 2.5], [[-13.45, -4.3], 1.1, 2.5], [[6.0, -12.75], 1.1, 2.5], [[-2.0, -14.1], 2.7, 2.5]]) turned(disc(r + 0.2, z, c, 40, 3), c, () => 0.62);
  fix([-13.5, -4.3], 0.72, 2.5, 2.7, -8); fix([-13.7, -1.68], 0.74, 2.5, 2.74, 35);
  fix([-3.25, -13.75], 0.62, 2.5, 2.7, -40); fix([6.05, -12.9], 0.74, 2.5, 2.7, 20);
  still.dark.push(disc(0.75, 2.53, [-0.6, -13.95], 28));

  // ---- the main plate: a dark deck under everything, the balance's well through it with a grained floor
  const e = [ESCAPE[0], ESCAPE[1]], WR = WELL_R + 0.18, ER = 2.65, w0 = meet(WELL, WR, e, ER, [-5, -1]), w1 = meet(WELL, WR, e, ER, [0.5, -4]);
  const open = tidy([...clockwise(e, ER, w0, w1, 8), ...clockwise(WELL, WR, w1, w0)]);
  // the well reaches past the plate's rim at the lower left, under the ring: there the holder ring is its wall
  { const p = plate(ringPts(EDGE + 0.7, 120), { holes: [open], z0: FLOOR, z1: MID, bevel: 0 }); still.dark.push(p.top); wall(p.edge, down(FLOOR, MID + 0.6, 0.3)); }
  still.well.push(shade(disc(WR + 0.3, FLOOR, WELL, 72, 12), (x, y) => { const d = WR - dist([x, y], WELL); return 0.42 + 0.58 * Math.min(1, Math.max(0, d) / 1.6); }));
  still.dark.push(disc(2.6, FLOOR + 0.03, e, 48));                   // the escape wheel's recess
  still.dark.push(disc(EDGE + 0.7, FLOOR - 0.03, [0, 0], 96));
  // the slot in the well's wall that lets the fourth wheel through
  still.dark.push(gridGeo(2, 29, (i, j, o) => { [o[0], o[1]] = at(WELL, WR - 0.03, -46 + 74 * j / 28); o[2] = i ? 1.57 : 1.15; }, (i, j, o) => { o[0] = j / 28; o[1] = i; }));
  // the holder ring that fills the case round the movement
  // its bore is the well's wall at the lower left, and as dark there as the rest of that wall
  wall(lathe([[[D.mvtR, BR - 0.12], [D.mvtR, FLOOR]]], { segs: 144 }), down(FLOOR, BR - 0.12, 0.2));
  const holder = lathe([[[D.mvtR, BR - 0.12], [D.mvtR + 0.12, BR]], [[D.mvtR + 0.12, BR], [D.backR - 0.3, BR]]].map((r) => r.slice().reverse()), { segs: 144 });
  group.add(mesh(holder, M.satin, 'holder ring'));

  // ---- the balance cock's arm and the regulator on it
  cut(SHAPES.arm[0], { z0: ARM - 0.45, z1: ARM, bevel: 0.08 }, 'sunk', 0.92);
  const c = BALANCE, REG = ARM + 0.2, TOP = REG + 0.16;
  ADJUST.forEach((a, i) => {
    const z = i ? [REG - 0.03, REG + 0.13] : [ARM + 0.03, ARM + 0.15], r = i ? 0.8 : 0.76;
    const p = plate(gearOutline(r, 22, 0.13, { phase: i * 0.1 }).map((q) => add(q, a)), { z0: z[0], z1: z[1], bevel: 0 });
    turned(p.top, a, () => 0.72); wall(p.edge, () => 0.6);
    const boss = plate(hole(a, 0.33, 24), { z0: z[1] - 0.02, z1: z[1] + 0.08, bevel: 0.05 });
    turned(boss.top, a); wall(boss.edge);
    still.dark.push(loose(disc(0.2, z[1] + 0.1, a, 4)));             // the square for the key
  });
  const lay = (outline, holes, z0, z1, to, bevel = 0.04) => { const p = plate(outline, { holes, z0, z1, bevel, holeBevel: bevel }); still[to].push(p.top, p.edge); };
  lay(SHAPES.regulator[0], [hole(c, 1.52, 64)], REG, TOP, 'polished', 0.02);
  // the stud's arm, a slot down its middle, over the ring's edge
  const S = 156, stud = at(c, 3.1, S);
  lay(roundPoly([[1.62, -0.33], [3.2, -0.33], [3.2, 0.33], [1.62, 0.33]].map(([x, y]) => at(c, Math.hypot(x, y), S + Math.atan2(y, x) / DEG)), 0.06, 3), [box(at(c, 2.4, S), 0.72, 0.24, S, 0.11)], TOP + 0.02, TOP + 0.14, 'polished', 0.03);
  lay(box(stud, 0.9, 0.62, S), [], ARM - 0.2, TOP + 0.24, 'gold');
  lay(box(at(c, 3.12, 209.5), 0.62, 1.0, 207), [], ARM - 0.2, TOP + 0.1, 'gold');
  for (const p of [stud, at(c, 3.12, 209.5)]) still.polished.push(...Object.values(plate(hole(p, 0.1, 14), { z0: TOP, z1: TOP + (p === stud ? 0.28 : 0.14), bevel: 0.03 })));
  // the shock setting: an open rose ring, a steel seat, the cap jewel under its gold lyre spring
  {
    const ring = [...sweep(c, 1.5, 0, 340, 5), ...sweep(c, 1.28, 340, 0, 5)];
    lay(ring, [], REG, TOP + 0.05, 'rose', 0.03);
    const seat = plate(hole(c, 1.24, 56), { holes: [hole(c, 0.76, 40)], z0: ARM, z1: TOP - 0.03, bevel: 0.05, holeBevel: 0.1 });
    turned(seat.top, c); wall(seat.edge);
    const j = jewel(c, 0.74, TOP - 0.02, { pivot: false, segs: 36 });
    still.ruby.push(j.stone, disc(0.4, TOP - 0.2, c, 24));
    const near = (a, b, w) => { const d = ((a - b + 540) % 360) - 180; return Math.exp(-(d / w) * (d / w)); };
    const r = (a) => 0.92 - 0.24 * (near(a, 145, 20) + near(a, 325, 20)) + 0.2 * (near(a, 50, 13) + near(a, 235, 13));
    const line = (d) => { const o = []; for (let a = 0; a < 360; a += 6) o.push(at(c, r(a) + d, a)); return o; };
    lay(line(0.09), [line(-0.09)], TOP + 0.0, TOP + 0.08, 'gold', 0.02);
  }

  // ---- low in the well: the pallet bridge with its jewel and two screws, the fourth wheel beside it
  const PB = 1.2;
  cut(smoothClosed([[-8.15, -4.75], [-7.6, -4.2], [-6.4, -4.02], [-5.0, -4.3], [-3.7, -4.12], [-2.95, -4.6], [-2.6, -5.7], [-1.95, -6.7], [-2.0, -7.6], [-2.8, -8.05], [-4.2, -7.3], [-6.2, -6.4], [-7.8, -5.6]], 5), { z0: 0.98, z1: PB, bevel: 0.07 }, 'sunk', 0.72);
  stone(PALLET, 0.42, PB + 0.02);
  fix([-6.2, -4.8], 0.52, PB, PB + 0.16, 78); fix([-2.6, -7.0], 0.5, PB, PB + 0.16, -5);
  still.polished.push(...Object.values(plate(hole([-7.4, -4.87], 0.17, 16), { z0: PB, z1: PB + 0.08, bevel: 0.04 })));

  // ---- the still meshes
  const fixed = new THREE.Group();
  fixed.name = 'plates and bridges';
  for (const [k, list] of Object.entries(still)) if (list.length) fixed.add(mesh(join(list), mats[k], `movement-${k}`));
  group.add(fixed);

  // ---- what turns
  const turning = (p, name) => { const g = new THREE.Group(); g.position.set(p[0], p[1], 0); g.name = name; group.add(g); return g; };
  const train = turning(FOURTH, 'fourth wheel');
  { const w = wheel({ r: 4.0, teeth: 90, depth: 0.16, rim: 0.42, hub: 0.7, spokes: 5, spokeW: 0.42, z0: 1.3, z1: 1.42 }); train.add(mesh(shade(centred(join([w.top, w.edge]), [0, 0]), () => 0.85), mats.copper, 'fourth wheel')); }
  const TEETH = 20, escape = turning(ESCAPE, 'escape wheel');
  { const w = wheel({ r: 2.28, teeth: TEETH, depth: 0.42, club: true, spokes: 5, rim: 0.2, hub: 0.42, spokeW: 0.2, z0: 0.78, z1: 0.9, bevel: 0.02 }); escape.add(mesh(join([w.top, w.edge]), mats.silicon, 'escape wheel')); }
  const fork = turning(PALLET, 'pallet lever');
  {
    // jewels toward the escape wheel, horns toward the balance; in its own frame the balance lies along +x
    const parts = [bar([[-0.95, 0.95], [-0.45, 0.35], [0, 0], [-0.45, -0.35], [-0.95, -0.95]], [0.26, 0.24, 0.4, 0.24, 0.26], 4), bar([[0, 0], [2.0, 0]], [0.3, 0.17], 4), bar([[2.25, 0.27], [1.98, 0], [2.25, -0.27]], 0.12, 3)];
    const g = join(parts.map((o, i) => { const p = plate(o, { z0: 0.76 + i * 0.022, z1: 0.88 + i * 0.022, bevel: 0.015 }); return join([p.top, p.edge]); }));
    const m = mesh(g, mats.silicon, 'pallet lever');
    m.rotation.z = Math.atan2(BALANCE[1] - PALLET[1], BALANCE[0] - PALLET[0]);
    fork.add(m);
  }
  const balance = turning(BALANCE, 'balance');
  {
    const w = balanceWheel(4.87, 4.42, 0.9, 0.3, 1.66, 2.0);
    const staff = plate(ringPts(0.42, 24), { z0: 1.98, z1: 2.5, bevel: 0.05 });
    // at rest its arms stand as on the maker's picture
    for (const g of [w.top, w.edge]) g.rotateZ(65 * DEG);
    balance.add(mesh(join([w.top, w.edge]), mats.rose, 'balance wheel'), mesh(join([staff.top, staff.edge]), M.polished, 'balance staff'));
  }
  const spring = hairspring({ r0: 0.48, r1: 2.5, turns: 12, width: 0.034, height: 0.13, z: 2.3, color: 0x6d7076 });
  spring.geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(spring.geometry.attributes.position.count * 2), 2));
  spring.position.set(BALANCE[0], BALANCE[1], 0);
  spring.rotation.z = S * DEG;          // its outer end stands under the stud
  own.push(spring.material);
  group.add(spring);

  // ---- the motion: everything comes from the clock, so a frozen clock gives a still movement
  const AMPLITUDE = 2.4;                // the balance swings about 137 degrees either side of rest
  const tick = (date) => {
    const b = beat(date, 4), ms = date.getTime(), a = AMPLITUDE * b.swing;
    balance.rotation.z = a;
    spring.userData.wind(a);
    escape.rotation.z = -((b.beats % (TEETH * 2)) - 1 + b.step) * (TAU / (TEETH * 2));
    fork.rotation.z = 9 * DEG * (b.beats % 2 ? 1 : -1) * (2 * b.step - 1);
    train.rotation.z = TAU * (((ms % 60000) + 60000) % 60000) / 60000;
  };
  return { group, tick, dispose() { for (const m of own) { if (m.map) m.map.dispose(); m.dispose(); } } };
}
