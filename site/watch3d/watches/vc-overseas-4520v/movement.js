// Calibre 5100 as it shows through the sapphire back: four striped bridges with polished edges and dark gaps between
// them, the snailed ratchet wheel, the train in its opening, the balance under its cock, and over all of it the 22k gold
// rotor carved as a compass rose.
//
// Built facing +Z as you look at the back: x to the right, y up, 12 o'clock at the top, the crown on the left; back.js
// turns the group half a turn, so the watch's z is minus the z here. Millimetres.
//
// Where things are: the half above the rotor was read off the maker's picture of the back, flattened to a plan. The half
// the rotor rests on comes from two press photographs (Monochrome's 4500V, Watch Club's 4520V) flattened onto the same
// plan through the screws, pins and jewels they share with it; those figures are good to about 0.3.
// Angles called clock are degrees clockwise from 12.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, merge, rng, polyArea, BRUSH_TILE } from '../../kit/geo.js';
import { makeFinishes, CALIBRE, plate, wheel, jewel, screw, hairspring, beat, rotorSwing, ringPts, gearOutline } from '../../kit/finishes.js';
import { COL } from './finish.js';
import { crossOutline } from './emblem.js';
import { mmCanvas, mmTexture, text, arcText, cross, hallmark } from './engrave.js';

// ---- heights, from the dial side up to the rotor's hub
const Z = {
  floor: -5.35, main: -3.6,          // the closing plate's underside, the perlaged main plate
  pallet: -3.15,                     // the pallet bridge, under the balance
  deck: -2.75,                       // the dark deck the gaps look down on
  balance0: -2.95, balance1: -2.68, spring: -2.62,
  cock0: -2.36, cock: -2.06, cap: -1.95,
  shelf: -2.3, bridge: -2.0,         // the bridges' shoulder and their striped tops
  shade: -1.86,                      // the rotor's shadow, over the tallest screw
  rotor0: -1.72, field: -1.0, raised: -0.93, crest: -0.66, collar: -0.7,
};
const REST = 1 * DEG;                // the picture's pose: the weight at six, its right end a touch high

const OC = [0.3, 0], OR = 13.15;     // the circle the bridges' striped tops end on, as pictured
const SHELF_R = 13.95;               // and the lower shoulder outside it
const STRIPE = 1.93, STRIPE_X = 0.25;   // the stripes' pitch, and where one begins

const BALANCE = [8.93, -4.87], RATCHET = [-4.3, 4.1], REVERSER = [3.9, -7.65], IDLER = [1.65, -6.0];
const TRAIN = [4.0, 5.3], TRAIN2 = [4.4, 2.0];

// screws in the bridges: centre, head radius, slot angle from the x axis
const SCREWS = [
  [[5.45, 10.5], 0.66, 0], [[-9.66, 6.86], 0.64, -32], [[-11.25, 3.7], 0.66, -60], [[7.8, 3.8], 0.68, -4], [[11.6, 0.95], 0.64, 3],
  [[-8.42, -8.0], 0.66, -75],
];
const PINS = [[-8.0, 8.75], [6.95, 6.55], [11.4, 5.5], [12.25, 3.1], [-10.25, 2.0], [12.71, -1.18], [-7.6, -9.02]];
const JEWELS = [[[-0.15, 6.0], 0.46], [[-4.8, 4.2], 0.68], [[-5.08, -4.38], 0.64], [[-5.27, -10.48], 0.5], [[-2.32, -11.26], 0.5],
  [[0.75, -11.56], 0.52], [[4.0, -11.05], 0.5], [[7.65, -10.4], 0.42], [[-10.1, 0.0], 0.38]];
// case screws and the dark wells of the case clamps bite into the bridges' rim: centre, radius of the bite
const CASE_SCREW = [-4.3, 12.6], CASE_SCREW2 = [13.9, 1.05], CLAMP = [11.9, 7.95], CLAMP2 = [-8.2, -10.5], ECCENTRIC = [-12.4, 0.8];

const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; return m; };
const loose = g => (g.index ? g.toNonIndexed() : g);
const clean = g => { const o = loose(g); for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv'].includes(k)) o.deleteAttribute(k); return o; };
const join = list => merge(list.map(clean));
const hole = (at, r, n = 32) => ringPts(r, n, at[0], at[1]);
const shift = (pts, at) => pts.map(p => [p[0] + at[0], p[1] + at[1]]);
const triangles = g => (g.index ? g.index.count : g.attributes.position.count) / 3;

/** A smooth line through points; one marked with a third value of 1 is a corner. The ends are corners. */
function curve(pts, steps = 6) {
  const out = [], n = pts.length;
  for (let i = 0; i + 1 < n; i++) {
    const p1 = pts[i], p2 = pts[i + 1];
    const p0 = i === 0 || p1[2] ? p1 : pts[i - 1], p3 = i + 2 >= n || p2[2] ? p2 : pts[i + 2];
    for (let k = 0; k < steps; k++) {
      const t = k / steps, u = t * t, v = u * t;
      const f = a => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * u + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * v);
      out.push([f(0), f(1)]);
    }
  }
  out.push([pts[n - 1][0], pts[n - 1][1]]);
  return out;
}

/** The angle, about the bridges' centre, at which a point lies. */
const ang = p => Math.atan2(p[1] - OC[1], p[0] - OC[0]);
/** Along the bridges' rim, anticlockwise from the direction of p to that of q, going round inside each bite [centre, radius]. */
function rim(p, q, bites = [], r = OR) {
  const a0 = ang(p); let a1 = ang(q); if (a1 < a0) a1 += TAU;
  const out = [], arcTo = (from, to) => { const n = Math.max(2, Math.ceil((to - from) / (2 * DEG))); for (let i = 0; i <= n; i++) { const a = from + (to - from) * i / n; out.push([OC[0] + r * Math.cos(a), OC[1] + r * Math.sin(a)]); } };
  let at = a0;
  for (const [c, br] of bites) {
    const d = Math.hypot(c[0] - OC[0], c[1] - OC[1]); let mid = ang(c); if (mid < a0) mid += TAU;
    const half = Math.acos((r * r + d * d - br * br) / (2 * r * d));
    arcTo(at, mid - half);
    // round the bite clockwise, by its side nearest the centre
    const end = a => [OC[0] + r * Math.cos(a), OC[1] + r * Math.sin(a)], seen = pt => Math.atan2(pt[1] - c[1], pt[0] - c[0]);
    let b0 = seen(end(mid - half)), b1 = seen(end(mid + half)); while (b1 > b0) b1 -= TAU; while (b0 - b1 > TAU) b1 += TAU;
    const n = Math.max(4, Math.ceil((b0 - b1) / (9 * DEG)));
    for (let i = 1; i < n; i++) { const b = b0 + (b1 - b0) * i / n; out.push([c[0] + br * Math.cos(b), c[1] + br * Math.sin(b)]); }
    at = mid + half;
  }
  arcTo(at, a1);
  return out;
}
/** The point of the bridges' rim nearest p, as a corner. */
const onRim = p => { const a = ang(p); return [OC[0] + OR * Math.cos(a), OC[1] + OR * Math.sin(a), 1]; };
/** Join runs into one closed outline, dropping points that repeat. */
function outline(...runs) {
  const out = [];
  for (const p of runs.flat()) { const l = out[out.length - 1]; if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > 0.03) out.push([p[0], p[1]]); }
  const a = out[0], b = out[out.length - 1];
  if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.03) out.pop();
  return out;
}

// ------------------------------------------------------------------------------------------ the bridges

function bridges() {
  const main = outline(
    rim([7.6, 11.05], [-10.85, 6.85], [[CASE_SCREW, 1.24]]),
    curve([onRim([-10.85, 6.85]), [-10.35, 6.2], [-9.9, 5.65], [-9.5, 5.2], [-9.2, 4.92, 1], [-8.7, 4.76], [-7.7, 4.5], [-7.0, 4.15], [-6.1, 3.5], [-5.1, 2.7],
      [-3.8, 1.9, 1], [-2.0, 1.4], [-0.2, 2.2], [0.5, 4.0, 1], [0.7, 5.55], [1.3, 6.4], [2.0, 7.05], [2.8, 7.65], [3.6, 8.05], [4.4, 8.2], [5.0, 8.15, 1],
      [5.9, 9.0], [6.75, 9.95], onRim([7.6, 11.05])]));
  const right = outline(
    rim([12.45, 5.3], [8.25, 10.5], [[CLAMP, 1.15]]),
    curve([onRim([8.25, 10.5]), [7.95, 9.9], [7.5, 9.3], [6.9, 8.62], [5.86, 7.65, 1], [5.98, 6.9], [5.92, 6.0], [5.55, 5.0], [5.0, 4.32], [4.35, 3.85, 1],
      [3.6, 2.8], [3.1, 1.0], [3.6, -1.0], [4.7, -2.4, 1], [5.75, -2.6, 1], [6.05, -1.5], [6.5, -0.6], [7.1, 0.15], [7.8, 0.68], [8.6, 1.0], [9.3, 1.12], [9.72, 1.02, 1],
      [9.95, 1.8], [10.4, 2.8], [11.0, 3.75], [11.6, 4.5], onRim([12.45, 5.3])]));
  const small = outline(
    rim([13.15, -3.0], [12.8, 4.6], [[CASE_SCREW2, 1.3]]),
    curve([onRim([12.8, 4.6]), [12.0, 3.85], [11.5, 3.2], [10.95, 2.3], [10.6, 1.4], [10.42, 0.8], [10.36, 0.2], [10.45, -1.0, 1], [11.0, -1.12], [11.75, -1.52], [12.4, -2.2], onRim([13.15, -3.0])]));
  const auto = outline(
    rim([-11.45, 5.8], [-1.2, -13.1], [[ECCENTRIC, 0.6], [CLAMP2, 1.0]]),
    curve([onRim([-1.2, -13.1]), [-1.2, -11.0], [-1.4, -9.3], [-1.75, -8.0], [-2.2, -7.0], [-2.75, -5.95, 1], [-2.2, -4.6, 1], [-3.0, -3.0], [-4.2, -1.9], [-5.65, -1.25], [-6.5, -0.65],
      [-7.7, 0.12], [-8.5, 1.15], [-9.05, 2.1], [-9.35, 3.0], [-9.42, 3.85, 1], [-9.65, 3.98], [-10.2, 4.35], [-10.9, 5.05], onRim([-11.45, 5.8])]));
  const bore = (c, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; });
  const swiss = outline(
    rim([-0.3, -13.15], [5.0, -12.3]),
    curve([[5.0, -12.3, 1], [6.2, -12.12, 1], [6.45, -11.92], [7.3, -11.55], [8.35, -11.05, 1], [8.58, -10.75], [8.5, -10.4], [8.72, -9.75, 1]], 3),
    // round the balance's well, then the two wheels of the winding train
    bore(BALANCE, 4.88, 267, 223, 14),
    bore(REVERSER, 1.86, -32, -172, 18), bore(IDLER, 2.12, -78, -188, 14),
    curve([[-0.45, -5.6, 1], [-0.8, -4.7], [-1.35, -4.6, 1], [-1.55, -5.95, 1], [-1.2, -6.9], [-0.75, -8.0], [-0.42, -9.5], [-0.28, -11.0], onRim([-0.3, -13.15])]));
  return { main, right, small, auto, swiss };
}

const inside = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const reach = (p, poly) => { let m = 1e9; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1])); } return m; };

/** The gold-filled engraving, all bridges on one sheet. */
function paintBridges(x) {
  const ink = '#' + COL.fill.toString(16).padStart(6, '0');
  x.fillStyle = ink; x.strokeStyle = ink;
  const type = { round: true, t: 0.105, w: 0.46 };
  const about = (c, fn) => { x.save(); x.translate(c[0], c[1]); fn(); x.restore(); };
  about([3.2, -4.1], () => arcText(x, 'VACHERON', 15.1, -39.3, 1.0, { ...type, span: 19.6 }));
  about([-0.2, -2.2], () => arcText(x, 'CONSTANTIN', 12.3, 6.8, 1.0, { ...type, span: 28.2 }));
  about([2.06, -5.09], () => arcText(x, 'GENEVE', 14, -19, 0.85, { ...type, t: 0.11, span: 11.7 }));
  cross(x, -3.45, 10.35, 1.45, { turn: 6 * DEG, line: 0.075 });
  about([-2.83, 6.18], () => {
    x.rotate(22 * DEG);
    x.lineWidth = 0.075; x.lineJoin = 'miter'; x.strokeRect(-1.65, -0.48, 3.3, 0.96);
    text(x, '5100/1', 0.68, { round: true, t: 0.12, w: 0.5, track: 0.2, fit: 2.75 });
  });
  about([9.25, 6.35], () => { x.rotate(-38 * DEG); hallmark(x, 1.3); });
  // under the rotor's resting place
  const small = { round: true, t: 0.11, w: 0.46 };
  arcText(x, 'ADJUSTED FIVE (5) POSITIONS', 9.85, 229.5, 0.64, { ...small, span: 69 });
  arcText(x, 'THIRTY-SEVEN (37) JEWELS', 8.7, 230.4, 0.64, { ...small, span: 63 });
  arcText(x, 'SWISS', 12.5, 168, 0.62, { ...small, span: 9.6 });
}

// ------------------------------------------------------------------------------------------ the rotor

const ROTOR_R = 14.2, FIELD_R = 12.36, GRAIN_R0 = 5.85, GRAIN_R1 = 9.1, RIB_R = 5.4, COLLAR_R = 3.95;
// spikes: clock angle, tip, base's radius, half width at the base
const SPIKES = [[180, 9.65, 3.85, 0.85], [90, 8.9, 3.8, 0.72], [270, 8.9, 3.85, 0.72], [135, 6.95, 3.75, 0.55], [225, 6.95, 3.75, 0.55],
  [0, 5.62, 3.68, 0.56], [45, 5.05, 3.7, 0.46], [315, 5.05, 3.7, 0.46]];

/** The carved surface of the gold: sandblasting, the granular zone, and the raised name, as slopes, shade and roughness. */
function carve(aniso) {
  const K = 120, X0 = -12.6, Y0 = -12.6, W = Math.round(25.2 * K), H = Math.round(18.6 * K);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  // row 0 is the lowest y, so the rows can go to the texture as they are
  x.setTransform(K, 0, 0, K, -X0 * K, -Y0 * K);
  x.filter = 'blur(2.6px)';
  x.fillStyle = '#fff'; x.strokeStyle = '#fff';
  const type = { t: 0.13, w: 0.5, track: 0.1, round: true, inward: true };
  arcText(x, 'VACHERON', 10.93, 208.3, 1.34, { ...type, span: 41.8 });
  arcText(x, 'CONSTANTIN', 10.9, 149.2, 1.34, { ...type, span: 48 });
  cross(x, 0, -10.92, 1.68);   // its shadow and its foot: the cross itself is cut as facets
  const ink = x.getImageData(0, 0, W, H).data;
  // two layers of smooth noise
  const rnd = rng(5100), layer = (cell) => {
    const nx = Math.ceil(W / cell) + 2, ny = Math.ceil(H / cell) + 2, v = new Float32Array(nx * ny);
    for (let i = 0; i < v.length; i++) v[i] = rnd();
    return (px, py) => {
      const u = px / cell, w = py / cell, i = u | 0, j = w | 0; let f = u - i, g = w - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
      const k = j * nx + i; return (v[k] * (1 - f) + v[k + 1] * f) * (1 - g) + (v[k + nx] * (1 - f) + v[k + nx + 1] * f) * g;
    };
  };
  const fine = layer(0.02 * K);
  // the granular zone: grains scattered evenly, one to a cell, each a small dome of its own height, a little tilted so
  // that every one catches the light differently
  const CELL = 0.115 * K, gx = Math.ceil(W / CELL) + 3, gy = Math.ceil(H / CELL) + 3, G = new Float32Array(gx * gy * 5);
  for (let i = 0; i < G.length; i += 5) { G[i] = 0.12 + 0.76 * rnd(); G[i + 1] = 0.12 + 0.76 * rnd(); G[i + 2] = 0.7 + 0.5 * rnd(); G[i + 3] = 0.7 * (rnd() - 0.5); G[i + 4] = 0.7 * (rnd() - 0.5); }
  const grain = (px, py) => {
    const u = px / CELL + 1, v = py / CELL + 1, i0 = u | 0, j0 = v | 0; let top = 0;
    for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) {
      const k = (j * gx + i) * 5, dx = u - i - G[k], dy = v - j - G[k + 1], d2 = (dx * dx + dy * dy) / 0.55;
      if (d2 < 1) top = Math.max(top, G[k + 2] * (1 - d2) * (1 + G[k + 3] * dx + G[k + 4] * dy));
    }
    return top;
  };
  const inGrain = (X, Y, r) => (Y < 0 && r > GRAIN_R0 && r < GRAIN_R1) || (r > 3.9 && r < 4.12);
  const h = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const X = X0 + i / K, Y = Y0 + j / K, r = Math.hypot(X, Y), k = j * W + i;
    h[k] = 0.0022 * fine(i, j) + (inGrain(X, Y, r) ? 0.032 * grain(i, j) : 0) + 0.1 * ink[k * 4] / 255;
  }
  const N = new Uint8Array(W * H * 4), w2 = W >> 1, h2 = H >> 1, S = new Uint8Array(w2 * h2 * 4), R = new Uint8Array(w2 * h2 * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, dx = (h[i < W - 1 ? k + 1 : k] - h[i ? k - 1 : k]) * K / 2, dy = (h[j < H - 1 ? k + W : k] - h[j ? k - W : k]) * K / 2, l = Math.hypot(dx, dy, 1);
    N[k * 4] = (0.5 - 0.5 * dx / l) * 255; N[k * 4 + 1] = (0.5 - 0.5 * dy / l) * 255; N[k * 4 + 2] = (0.5 + 0.5 / l) * 255; N[k * 4 + 3] = 255;
  }
  // the shade: the blasted ground is a tone browner than the raised letters; between the grains it is dark and their crests
  // are bright and smoother; the ground on the side of a letter away from the light lies in its shadow
  for (let j = 0; j < h2; j++) for (let i = 0; i < w2; i++) {
    const k = 2 * j * W + 2 * i, X = X0 + 2 * i / K, Y = Y0 + 2 * j / K, q = (j * w2 + i) * 4, up = ink[k * 4] / 255;
    let s = 0.97 + 0.05 * (rnd() - 0.5), smooth = 1, pale = up;
    if (inGrain(X, Y, Math.hypot(X, Y))) { const c = Math.min(1, h[k] / 0.03); s = 0.7 + 0.32 * c; pale = c * c; smooth = 1 - 0.5 * c * c; }
    const a = Math.min(H - 1, 2 * j + 7), lf = Math.max(0, 2 * i - 7), cast = ink[(a * W + lf) * 4] / 255 - up;
    if (cast > 0) s *= 1 - 0.42 * cast;
    const ground = [0.94, 0.905, 0.86];
    for (let c = 0; c < 3; c++) { S[q + c] = 255 * Math.min(1, s * (ground[c] + (1 - ground[c]) * pale)); R[q + c] = 255 * smooth; }
    S[q + 3] = R[q + 3] = 255;
  }
  const tex = (d, a, b, srgb) => {
    const t = new THREE.DataTexture(d, a, b, THREE.RGBAFormat);
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.repeat.set(K / W, K / H); t.offset.set(-X0 * K / W, -Y0 * K / H); t.needsUpdate = true;
    return t;
  };
  return { normal: tex(N, W, H, false), shade: tex(S, w2, h2, true), rough: tex(R, w2, h2, false) };
}

/** Flat triangles with their own normals; UVs in mm, or over the brushing's tile. */
function facets(tris, tile = 1) {
  const P = [], N = [], U = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t of tris) {
    a.fromArray(t[0]); b.fromArray(t[1]); c.fromArray(t[2]);
    b.sub(a); c.sub(a); b.cross(c).normalize();
    if (b.z < 0 && Math.abs(b.z) > 1e-6) { t = [t[0], t[2], t[1]]; b.negate(); }
    for (const p of t) { P.push(...p); N.push(b.x, b.y, b.z); U.push(p[0] / tile, p[1] / tile); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
}

/** One point of the compass: a roof on a narrow kite, its ridge falling to the tip, its inner end cut to a slope. */
function spike([clock, tip, base, half]) {
  const a = (90 - clock) * DEG, u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]];
  const p = (r, s, z) => [r * u[0] + s * n[0], r * u[1] + s * n[1], z];
  const foot = Z.field - 0.06, lip = Z.field + 0.03, L = p(base, half, lip), R = p(base, -half, lip), T = p(tip, 0, lip + 0.02), A = p(base + 0.22, 0, Z.crest);
  const L0 = p(base, half, foot), R0 = p(base, -half, foot), T0 = p(tip + 0.02, 0, foot);
  return facets([[L, A, T], [R, T, A], [L, R, A],
    [L0, L, T], [L0, T, T0], [R0, T0, T], [R0, T, R]].map((t, i) => (i < 3 ? t : outward(t, u, base))));
}
/** Turn a wall's triangle so that it looks away from the spike's own axis. */
function outward(t, u, base) {
  const a = new THREE.Vector3(...t[0]), b = new THREE.Vector3(...t[1]).sub(a), c = new THREE.Vector3(...t[2]).sub(a), n = b.cross(c);
  const m = [(t[0][0] + t[1][0] + t[2][0]) / 3 - base * u[0], (t[0][1] + t[1][1] + t[2][1]) / 3 - base * u[1]], s = m[0] * -u[1] + m[1] * u[0];
  return (n.x * -u[1] + n.y * u[0]) * s < 0 ? [t[0], t[2], t[1]] : t;
}

/** The raised cross between the two words: each arm a shallow roof. */
function raisedCross(at, span) {
  const o = crossOutline(span), z0 = Z.field - 0.03, lip = Z.field + 0.105, top = Z.field + 0.175, tris = [];
  const p = (q, z) => [at[0] + q[0], at[1] + q[1], z];
  for (let i = 0; i < 4; i++) {
    const [tr, notch, tl, root] = o.slice(i * 4, i * 4 + 4), before = o[(i * 4 + 15) % 16], c = p([0, 0], top), n = p(notch, top - 0.05);
    tris.push([c, p(before, top - 0.03), p(tr, lip)], [c, p(tr, lip), n], [c, n, p(tl, lip)], [c, p(tl, lip), p(root, top - 0.03)]);
    for (const [a, b, za, zb] of [[before, tr, top - 0.03, lip], [tr, notch, lip, top - 0.05], [notch, tl, top - 0.05, lip], [tl, root, lip, top - 0.03]]) {
      tris.push([p(a, z0), p(b, z0), p(b, zb)], [p(a, z0), p(b, zb), p(a, za)]);
    }
  }
  return facets(tris);
}

// The 22k gold as this studio shows it. NOT IN DIMS: finish.js's COL.gold is the colour read off the lit field in the
// picture; as a metal's own colour it is multiplied by the room and comes out a deep orange, so the rotor's copies are paler.
const GOLD = 0xe5b569, GOLD_RIM = 0xeec27a;   // the field and points; the brushed rim and collar, brighter

function buildRotor({ F, K, mats, aniso, own }) {
  const g = new THREE.Group(); g.name = 'rotor';
  const satin = [], polish = [], blast = [];
  const half = { phi0: Math.PI, phiLen: Math.PI, segs: 180 };
  const planar = geo => { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getY(i)); return geo; };
  const tiled = geo => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / BRUSH_TILE, uv.getY(i) / BRUSH_TILE); return geo; };

  // the rim, the groove inside it with its two bevels, the field
  satin.push(lathe([[[ROTOR_R, Z.rotor0], [ROTOR_R, -1.2]], [[14.06, -1.08], [12.8, -1.0]]], half));
  polish.push(lathe([[[ROTOR_R, -1.2], [14.06, -1.08]], [[12.8, -1.0], [12.66, -1.16]], [[12.66, -1.16], [12.58, -1.16]], [[12.58, -1.16], [12.46, Z.raised]], [[12.46, Z.raised], [12.4, Z.raised]], [[12.4, Z.raised], [FIELD_R - 0.04, Z.field - 0.01]]], half));
  blast.push(planar(lathe([[[FIELD_R, Z.field], [9.1, Z.field], [5.7, Z.field]]], half)));
  // the straight edge: a raised band along it, and the cut face under it
  for (const s of [1, -1]) {
    const band = [[s * 5.6, 0], [s * ROTOR_R * 0.9998, 0], [s * 14.17, -0.38], [s * 12.5, -0.38], [s * 5.6, -0.38]];
    const b = plate(band, { z0: Z.field - 0.05, z1: Z.raised, bevel: 0.05 });
    satin.push(tiled(b.top)); polish.push(b.edge);
    const x0 = s * 5.5, x1 = s * ROTOR_R, w = facets([[[x0, 0, Z.rotor0], [x1, 0, Z.field], [x1, 0, Z.rotor0]], [[x0, 0, Z.rotor0], [x0, 0, Z.field], [x1, 0, Z.field]]]);
    const n = w.attributes.normal, p = w.attributes.position, uv = w.attributes.uv;
    // both sides are drawn from +y; the winding is put right by hand
    if (s < 0) for (let i = 0; i < p.count; i += 3) { const a = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]; p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, ...a); }
    for (let i = 0; i < p.count; i++) { n.setXYZ(i, 0, 1, 0); uv.setXY(i, p.getX(i) / BRUSH_TILE, p.getZ(i) / BRUSH_TILE); }
    satin.push(w);
  }
  // the hub's disc: the rib, the fine sandblasted ring, the collar and the cone down to the bearing
  satin.push(lathe([[[5.78, Z.rotor0], [5.78, -1.0]], [[5.7, Z.raised], [RIB_R + 0.05, Z.raised]], [[COLLAR_R - 0.07, Z.collar - 0.03], [2.98, Z.collar]]], { segs: 200 }));
  polish.push(lathe([[[5.78, -1.0], [5.7, Z.raised]], [[RIB_R + 0.05, Z.raised], [RIB_R - 0.02, Z.field - 0.01]], [[COLLAR_R, Z.field - 0.02], [COLLAR_R, Z.collar - 0.1], [COLLAR_R - 0.07, Z.collar - 0.03]], [[2.98, Z.collar], [2.9, Z.collar - 0.05]], [[2.9, Z.collar - 0.05], [2.66, -1.15]], [[2.66, -1.15], [2.5, -1.15]]], { segs: 200 }));
  blast.push(planar(lathe([[[RIB_R, Z.field], [COLLAR_R - 0.05, Z.field]]], { segs: 160 })));

  // the compass points, the thin raised lines between them, the cross
  const spikes = [...SPIKES.map(spike), raisedCross([0, -10.92], 1.62)];
  for (const c of [22.5, 67.5, -22.5, -67.5]) for (const [r0, r1, turn] of [[5.8, 9.12, 180], [3.95, 5.42, 0]]) {
    const a = (90 - c - turn) * DEG, u = [Math.cos(a), Math.sin(a)], w = 0.085;
    const at = (r, s) => [r * u[0] - s * u[1], r * u[1] + s * u[0]];
    const l = plate([at(r0, -w), at(r1, -w), at(r1, w), at(r0, w)], { z0: Z.field - 0.02, z1: Z.field + 0.07, bevel: 0.055, steps: 1 });
    polish.push(l.top, l.edge);
  }

  const gold = (m, rough, color = GOLD) => { const c = own(m.clone()); c.color.set(color); if (rough) c.roughness = rough; return c; };
  const map = carve(aniso);
  const field = gold(F.goldBlast); field.map = map.shade; field.normalMap = map.normal; field.roughnessMap = map.rough; field.normalScale = new THREE.Vector2(1, 1);
  own(map.normal); own(map.shade); own(map.rough);
  const point = gold(F.goldPolish, 0.4);    // the points are satin-polished: they show a tone, not the room
  g.add(mesh(join(satin), gold(F.goldSatin, 0.25, GOLD_RIM), 'rotor-satin'), mesh(join(polish), gold(F.goldPolish, 0.2), 'rotor-polished'), mesh(join(blast), field, 'rotor-field'), mesh(join(spikes), point, 'rotor-spikes'));

  // 22K, cut in the rim at its right-hand end: a small patch of its own so that the rim keeps its grain
  {
    const { c, x } = mmCanvas(512, 1);
    x.clearRect(-1, -1, 2, 2); x.fillStyle = 'rgba(70,40,8,0.85)'; x.strokeStyle = x.fillStyle;
    text(x, '22K', 0.66, { t: 0.12, w: 0.55, round: true, track: 0.16 });
    const t = own(mmTexture(c, true, aniso, 1)), m = own(new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    const q = new THREE.PlaneGeometry(2, 1, 1, 1), uv = q.attributes.uv, p = q.attributes.position;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getY(i));
    const k = mesh(q, m, 'rotor-22K'), a = -8.2 * DEG;
    k.position.set(13.42 * Math.cos(a), 13.42 * Math.sin(a), -0.992); k.rotation.z = a + Math.PI / 2; k.renderOrder = 3;
    g.add(k);
  }

  // the steel bearing: a polished ring, a dark groove, a sunray disc held by three screws, a hole through the middle
  const steel = [], dark = [], heads = [], slots = [];
  const at = [[90, 1.05, 33], [210, 1.15, -45], [330, 1.15, 57]].map(([d, r, s]) => [[r * Math.cos(d * DEG), r * Math.sin(d * DEG)], s]);
  const disc = plate(ringPts(2.1, 96), { holes: [ringPts(0.38, 24), ...at.map(([p]) => hole(p, 0.53, 28))], z0: -1.0, z1: -0.72, bevel: 0.05, holeBevel: 0.035 });
  g.add(mesh(disc.top, own(K.sunburst({ rays: 700, color: 0xc6c8cb, roughness: 0.22, tone: 0.25, anisotropy: 0.95, glare: 1 })), 'rotor-bearing'));
  steel.push(disc.edge, lathe([[[2.6, -1.2], [2.6, -0.86], [2.55, -0.8]], [[2.55, -0.8], [2.42, -0.8]], [[2.42, -0.8], [2.4, -0.76]], [[2.4, -0.76], [2.28, -0.76]], [[2.28, -0.76], [2.24, -1.1]]], { segs: 160 }));
  for (const [p, s] of at) { const q = screw(p, 0.49, -0.95, -0.69, s); heads.push(q.head); slots.push(q.slot); }
  const floor = new THREE.CircleGeometry(2.62, 64); floor.translate(0, 0, -1.02); dark.push(floor);
  // the end of the pivot down the hole: small, domed and dark
  const eye = lathe([[[0.34, -1.02], [0.34, -0.92], [0.28, -0.88], [0.17, -0.87]], [[0.17, -0.87], [0.13, -0.82], [0, -0.8]]], { segs: 32 });
  g.add(mesh(join(steel), K.polished, 'rotor-steel'), mesh(join(heads), mats.screw, 'rotor-screws'), mesh(join(slots), mats.slot, 'rotor-slots'), mesh(join(dark), K.shadow, 'rotor-recesses'), mesh(eye, mats.pivot, 'rotor-pivot'));
  g.rotation.z = REST;
  return g;
}

// ------------------------------------------------------------------------------------------ shadows

/** A soft shadow: shapes filled dark on a clear sheet and blurred. */
function dusk(shapes, aniso, { half = 15, blur = 0.4, dark = 0.6, size = 1024 } = {}) {
  const { c, x, k } = mmCanvas(size, half);
  x.filter = `blur(${(blur * k).toFixed(1)}px)`;
  x.fillStyle = `rgba(5,5,7,${dark})`;
  for (const s of shapes) { x.beginPath(); s.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); }
  return new THREE.MeshBasicMaterial({ map: mmTexture(c, true, aniso, half), transparent: true, depthWrite: false, toneMapped: false });
}
const sheet = (r, z, n = 96) => { const g = new THREE.CircleGeometry(r, n), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getY(i)); g.translate(0, 0, z); return g; };

// ------------------------------------------------------------------------------------------ the movement

/**
 * The stripes in the maker's picture are lit from their left edge and fall away steadily to the next one. The kit's trough
 * gives the edge; the studio's lamps are narrower than the photographer's, so the fall is helped along with a slope of tone.
 */
function sawtooth(m) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = shader => {
    before(shader);
    const line = 'diffuseColor.rgb *= finTone;';
    if (!shader.fragmentShader.includes(line)) console.warn('movement: the stripes have lost their slope of tone');
    shader.fragmentShader = shader.fragmentShader.replace(line,
      `${line}\ndiffuseColor.rgb *= mix( 1.2, 0.86, fract( ( vFinP.x - ${STRIPE_X.toFixed(3)} ) / ${STRIPE.toFixed(3)} ) );`);
  };
  m.customProgramCacheKey = () => `${key}-sawtooth`;
  return m;
}

/** Build calibre 5100, facing +Z. tick(date, dt, camera, parent): parent is the turned group the movement hangs in. */
export async function buildMovement({ M, F, frozen, report }) {
  const aniso = M.maxAniso, K = makeFinishes(M), bin = [];
  const own = o => { bin.push(o); return o; };
  const warn = t => report && report.warnings && report.warnings.push(`movement: ${t}`);
  const group = new THREE.Group(); group.name = 'calibre 5100';

  // ---- the metals
  const sheetHalf = 13.6, eng = mmCanvas(4096, sheetHalf);
  eng.x.fillStyle = '#ffffff'; eng.x.fillRect(-sheetHalf, -sheetHalf, 2 * sheetHalf, 2 * sheetHalf);
  paintBridges(eng.x);
  const mats = {
    stripes: sawtooth(K.stripes({ width: STRIPE, angle: 90 * DEG, centre: [STRIPE_X, 0], dish: 0.16, color: 0xd3d5d8, roughness: 0.36, map: own(mmTexture(eng.c, true, aniso, sheetHalf)), engrave: 0.003 })),
    shelf: K.grain({ color: 0x9b9da1, roughness: 0.38, centre: OC }),
    deck: K.grain({ color: 0x5d5f63, roughness: 0.46, centre: OC }),
    perlage: K.perlage({ pitch: 0.75, spot: 0.62, dish: 0.012, color: 0x9a9ca0, roughness: 0.36 }),
    cock: K.brushed({ angle: -28 * DEG, color: 0xb9bbbf, roughness: 0.3 }),
    screw: new THREE.MeshPhysicalMaterial({ color: 0xc9cbce, metalness: 1, roughness: 0.3 }),
    slot: new THREE.MeshPhysicalMaterial({ color: 0x77797d, metalness: 1, roughness: 0.4, envMapIntensity: 0.7 }),
    steel: K.grain({ color: 0xbfc1c5 }),
    gilt: K.grain({ color: CALIBRE.gilt, roughness: 0.26 }),
    black: new THREE.MeshPhysicalMaterial({ color: 0x3c3e43, metalness: 1, roughness: 0.05 }),
    ring: new THREE.MeshPhysicalMaterial({ color: 0x55585d, metalness: 1, roughness: 0.32, envMapIntensity: 0.6 }),
    pivot: new THREE.MeshPhysicalMaterial({ color: 0x2c2e32, metalness: 1, roughness: 0.16 }),
    polished: K.polished, ruby: K.ruby, gold: K.gold, shadow: K.shadow,
  };
  mats.ruby.color.set(0x6d0632); mats.ruby.emissive.set(0x3c0320);
  for (const [k, m] of Object.entries(mats)) if (k !== 'polished') own(m);
  own(K.rose); own(K.blued);

  const still = Object.fromEntries(Object.keys(mats).map(k => [k, []]));
  const put = (part, top) => { still[top].push(part.top); still.polished.push(part.edge); };
  const fix = (at, r, z0, z1, deg) => { const s = screw(at, r, z0, z1, deg, { slot: 0.13 }); still.screw.push(s.head); still.slot.push(s.slot); };
  const stone = (at, r, z, opts) => { const j = jewel(at, r, z, { segs: 28, ...opts }); still.ruby.push(j.stone); if (j.pivot) still.polished.push(j.pivot); if (j.chaton) still.gold.push(j.chaton); };
  const turned = (runs, at, opts) => { const g = lathe(runs, { segs: 40, ...opts }); g.translate(at[0], at[1], 0); return g; };
  const pin = (at, r, z) => still.polished.push(turned([[[r, z - 0.3], [r, z - 0.04], [r * 0.9, z + r * 0.18], [r * 0.6, z + r * 0.42], [r * 0.25, z + r * 0.54], [0, z + r * 0.56]]], at, { segs: 24 }));
  const well = (at, r, z) => { const g = new THREE.CircleGeometry(r, 32); g.translate(at[0], at[1], z); still.shadow.push(g); };

  // ---- the plates below: a dark plate that closes the dial side, the perlaged main plate, the ring the movement sits in
  still.shadow.push(lathe([[[15.05, Z.floor], [15.05, Z.floor + 0.3], [0, Z.floor + 0.3]]], { segs: 96 }));
  still.shadow.push((() => { const g = new THREE.CircleGeometry(15.05, 96); g.rotateX(Math.PI); g.translate(0, 0, Z.floor); return g; })());
  still.perlage.push(sheet(15.0, Z.main));
  still.ring.push(lathe([[[15.12, -0.66], [14.98, -0.66]], [[14.98, -0.66], [14.86, -1.0], [14.5, -1.9]], [[14.5, -1.9], [14.2, -2.0]], [[14.2, -2.0], [14.12, -2.45], [14.1, Z.main]]], { segs: 240 }));

  // dark behind the shoulder all round, but for the stretch by the balance where the perlage shows
  still.shadow.push(lathe([[[14.2, -2.62], [13.0, -2.62]]], { segs: 200, phi0: -10 * DEG, phiLen: 320 * DEG }));

  // ---- the bridges
  const B = bridges(), tops = [];
  for (const [name, o] of Object.entries(B)) {
    const mine = at => inside(at, o), cut = [];
    for (const [at, r] of SCREWS) if (mine(at)) cut.push([at, r + 0.08]);
    for (const at of PINS) if (mine(at)) cut.push([at, 0.27]);
    for (const [at, r] of JEWELS) if (mine(at)) cut.push([at, r + 0.06]);
    cut.forEach(([at, r], i) => {
      if (reach(at, o) < r + 0.23) warn(`a sink at ${at} is too near the edge of the ${name} bridge`);
      cut.forEach(([b, q], j) => { if (j > i && Math.hypot(at[0] - b[0], at[1] - b[1]) < r + q + 0.18) warn(`sinks at ${at} and ${b} meet`); });
    });
    const p = plate(o, { holes: cut.map(([at, r]) => hole(at, r, r > 0.4 ? 40 : 24)), z0: Z.deck - 0.02, z1: Z.bridge, bevel: 0.14, holeBevel: 0.085, steps: 3 });
    // a fold in the inset would show as a hole in the top, or as metal counted twice
    let area = 0; const v = p.top.attributes.position;
    for (let i = 0; i < v.count; i += 3) area += Math.abs((v.getX(i + 1) - v.getX(i)) * (v.getY(i + 2) - v.getY(i)) - (v.getX(i + 2) - v.getX(i)) * (v.getY(i + 1) - v.getY(i))) / 2;
    let round = 0; for (let i = 0; i < o.length; i++) round += Math.hypot(o[i][0] - o[(i + 1) % o.length][0], o[i][1] - o[(i + 1) % o.length][1]);
    const want = Math.abs(polyArea(o)) - 0.14 * round - cut.reduce((s, c) => s + Math.PI * (c[1] + 0.085) ** 2, 0);
    if (Math.abs(area - want) > 0.02 * want + 0.3) warn(`the ${name} bridge's top is ${area.toFixed(1)} mm2, not ${want.toFixed(1)}`);
    put(p, 'stripes'); tops.push(o);
    for (const [at, r] of cut) well(at, r, Z.bridge - 0.42);
  }
  for (const [list, what] of [[SCREWS.map(s => s[0]), 'screw'], [PINS, 'pin'], [JEWELS.map(s => s[0]), 'jewel']]) for (const at of list) if (!tops.some(o => inside(at, o))) warn(`the ${what} at ${at} is in no bridge`);
  for (const [at, r, deg] of SCREWS) fix(at, r, Z.bridge - 0.35, Z.bridge - 0.02, deg);
  for (const at of PINS) pin(at, 0.2, Z.bridge - 0.06);
  for (const [at, r] of JEWELS) stone(at, r, Z.bridge - 0.1);

  // their shoulder, a step lower, out to the ring
  for (const [p, q] of [[[8.4, 11.3], [-11.2, 7.55]], [[13.15, 5.55], [8.95, 10.95]], [[14.0, -2.85], [13.45, 4.85]], [[-11.75, 6.65], [-1.3, -14]], [[-0.35, -14], [9.3, -10.6]]]) {
    const o = [...rim(p, q, [], SHELF_R), ...rim(p, q, [], 12.7).reverse()];
    put(plate(o, { z0: Z.deck - 0.3, z1: Z.shelf, bevel: 0.05 }), 'shelf');
  }

  // the dark deck the gaps look down on, with its openings over the train, the ratchet wheel, the balance and the winding train
  const eye = curve([[2.3, 4.6, 1], [1.9, 5.5], [2.2, 6.2], [2.95, 7.0], [3.9, 7.55], [5.0, 7.8], [5.7, 7.72], [6.1, 7.0], [6.1, 6.0], [5.8, 4.8], [4.9, 3.9], [3.6, 3.2], [2.3, 3.4]], 4);
  const ratchetWell = [[-8.8, 5.3], [-3.2, 5.3], [-2.4, 3.0], [-2.6, 0.2], [-5.0, -1.75], [-6.6, -1.1], [-8.0, -0.2], [-9.15, 1.6], [-9.62, 3.0], [-9.62, 3.62], [-8.8, 3.75]];
  const barrelSlot = [[-3.2, -6.4], [-0.6, -6.4], [0.3, -9.0], [0.4, -12.2], [-1.9, -12.2], [-2.0, -9.0]];
  const windWell = hole([2.85, -6.95], 2.75, 40);
  const deckPlate = outline([[13.35, 0.9], [13.3, 4.0]], rim([12.6, 4.6], [9.0, -10.0], [], 13.2), curve([[9.0, -9.85, 1], [7.3, -9.5], [5.9, -8.8], [5.72, -7.2, 1], [4.7, -4.9], [5.0, -2.6], [6.2, -0.7], [7.6, 0.55], [9.4, 0.95], [10.4, 0.2], [10.75, -0.9, 1], [11.6, -1.3], [12.5, -2.0], [13.25, -2.8]]));
  put(plate(deckPlate, { holes: [eye, ratchetWell, barrelSlot, windWell], z0: Z.main - 0.02, z1: Z.deck, bevel: 0.05 }), 'deck');

  // case screws, clamps, the eccentric on the left edge, the two studs on the lower shoulder
  for (const [at, r, deg, seat] of [[CASE_SCREW, 1.05, 93, 1.2], [CASE_SCREW2, 0.98, 40, 1.26], [[9.5, -10.42], 0.72, 40, 0.86]]) { well(at, seat, Z.shelf + 0.02); fix(at, r, Z.shelf - 0.2, Z.bridge - 0.06, deg); }
  for (const [at, r] of [[CLAMP, 1.1], [CLAMP2, 0.95]]) { well(at, r, Z.shelf + 0.02); still.black.push(turned([[[r * 0.72, Z.shelf], [r * 0.72, -2.14], [r * 0.6, -2.08]], [[r * 0.6, -2.08], [0, -2.08]]], at)); }
  well(ECCENTRIC, 0.56, Z.shelf + 0.02);
  still.polished.push(turned([[[0.38, Z.shelf], [0.38, -2.06], [0.33, -2.0]], [[0.33, -2.0], [0.24, -2.0], [0.2, -2.12]], [[0.17, -2.12], [0.14, -2.05], [0, -2.03]]], ECCENTRIC));
  for (const [at, r] of [[[6.85, -12.45], 0.32], [[8.55, -11.6], 0.25]]) { well(at, r + 0.07, Z.shelf + 0.012); pin(at, r * 0.8, Z.shelf + 0.1); }
  // the stud that shows in the gap at the upper left
  still.polished.push(turned([[[0.24, Z.deck], [0.24, -2.35]], [[0.24, -2.35], [0, -2.35]]], [-10.72, 5.85], { segs: 20 }));

  // ---- wheels that turn
  const turning = (at, name) => { const g = new THREE.Group(); g.position.set(at[0], at[1], 0); g.name = name; group.add(g); return g; };
  const gear = (opts, mat, name = 'wheel') => { const w = wheel(opts); return mesh(join([w.top, w.edge]), mat, name); };

  const ratchet = turning(RATCHET, 'ratchet wheel');
  {
    const w = plate(gearOutline(4.55, 118, 0.16), { z0: -3.15, z1: -2.84, bevel: 0 });
    const top = own(K.sunburst({ rays: 900, color: 0xb4b6ba, roughness: 0.34, tone: 0.2, anisotropy: 0.95, glare: 1 }));
    ratchet.add(mesh(join([w.top, w.edge]), top, 'ratchet wheel'));
  }
  // the train in its opening: a gilt wheel on a jewel in a polished setting, and the rim of the next crossing over it
  const third = turning(TRAIN, 'third wheel');
  third.add(gear({ r: 2.55, teeth: 80, depth: 0.13, rim: 0.26, hub: 0.55, spokes: 3, spokeW: 0.42, phase: 63 * DEG, z0: -3.32, z1: -3.18, bevel: 0.03 }, mats.gilt));
  const centre = turning(TRAIN2, 'centre wheel');
  centre.add(gear({ r: 3.15, teeth: 90, depth: 0.15, rim: 0.36, hub: 0.6, spokes: 4, spokeW: 0.4, phase: 48 * DEG, z0: -2.98, z1: -2.84, bevel: 0.03 }, mats.gilt));
  { // seen past them: a steel wheel, a pale piece of plate with a dark bore, the setting round the jewel
    const s = plate(shift(gearOutline(1.5, 44, 0.12), [4.6, 3.0]), { z0: -3.5, z1: -3.4, bevel: 0 }); still.steel.push(s.top, s.edge);
    put(plate(curve([[4.05, 7.0, 1], [5.0, 7.35], [5.9, 6.9, 1], [5.9, 5.0, 1], [4.6, 5.4], [4.05, 7.0]], 3), { z0: Z.main, z1: -3.44, bevel: 0.03 }), 'cock');
    well([4.78, 6.35], 0.28, -3.42);
    still.polished.push(turned([[[0.92, -3.2], [0.92, -3.05], [0.84, -2.99]], [[0.84, -2.99], [0.64, -2.99]], [[0.64, -2.99], [0.52, -3.12]]], TRAIN));
    well(TRAIN, 0.6, -3.14); stone(TRAIN, 0.42, -3.03, { pivot: false });
    stone([2.12, 5.6], 0.2, -2.95, { chaton: 0.12, pivot: false });
  }
  // the barrel's wheel at the bottom of the gap by six o'clock
  const barrel = turning([-0.9, -9.7], 'barrel wheel');
  barrel.add(gear({ r: 2.75, teeth: 84, depth: 0.16, rim: 0.7, hub: 0.8, spokes: 5, spokeW: 0.5, z0: -3.4, z1: -3.2 }, mats.gilt));
  // the winding train: the gilt reversing wheel and the steel wheel beside it
  const reverser = turning(REVERSER, 'reversing wheel'), idler = turning(IDLER, 'winding wheel');
  reverser.add(gear({ r: 1.6, teeth: 30, depth: 0.22, rim: 0.42, spokes: 3, hub: 0.36, spokeW: 0.42, z0: -2.42, z1: -2.16, bevel: 0.05 }, mats.gilt));
  still.black.push(turned([[[1.12, -2.5], [0, -2.5]]], REVERSER)); still.polished.push(turned([[[0.24, -2.5], [0.24, -2.1], [0.18, -2.05]], [[0.18, -2.05], [0, -2.09]]], REVERSER));
  {
    const w = plate(gearOutline(1.98, 40, 0.2), { z0: -2.72, z1: -2.5, bevel: 0 }), c = plate(ringPts(1.25, 48), { holes: [ringPts(0.9, 40)], z0: -2.52, z1: -2.42, bevel: 0.04 }), d = plate(ringPts(0.8, 40), { z0: -2.52, z1: -2.4, bevel: 0.04 });
    idler.add(mesh(join([w.top, w.edge, c.top, c.edge, d.top, d.edge]), mats.steel, 'winding wheel'));
  }

  // ---- the balance: a gilt wheel of three arms with its spring, under the cock
  const balance = turning(BALANCE, 'balance');
  {
    const w = plate(ringPts(4.08, 128), { holes: crossingsOf(3.72, 0.62), z0: Z.balance0, z1: Z.balance1, bevel: 0.05, holeBevel: 0.04 });
    balance.add(mesh(join([w.top, w.edge]), mats.gilt, 'balance wheel'));
    const staff = plate(ringPts(0.34, 24), { z0: -3.2, z1: -2.4, bevel: 0.03 });
    balance.add(mesh(join([staff.top, staff.edge]), K.polished, 'balance staff'));
  }
  const spring = hairspring({ r0: 0.5, r1: 2.72, turns: 12, width: 0.032, height: 0.1, z: Z.spring, segs: 32 });
  spring.position.set(BALANCE[0], BALANCE[1], 0); spring.rotation.z = -78 * DEG; own(spring.material);
  group.add(spring);
  // the pallet bridge and its jewel, below the balance
  const pallet = curve([[8.65, -1.75, 1], [7.2, -1.78], [6.45, -2.1], [6.3, -2.8], [6.42, -3.6], [6.35, -4.5, 1], [7.0, -4.3, 1], [7.5, -3.4], [8.65, -2.9, 1], [8.65, -1.75]], 5);
  put(plate(pallet, { holes: [hole([7.1, -2.5], 0.48)], z0: Z.main, z1: Z.pallet, bevel: 0.05 }), 'cock'); stone([7.1, -2.5], 0.44, Z.pallet - 0.02);

  // the cock: its foot, the black-polished disc over the staff, the regulator's arm and the stud's holder
  const foot = curve([[10.4, -1.17, 1], [11.0, -1.3], [11.65, -1.7], [12.25, -2.32], [12.7, -3.1, 1], [11.95, -3.55], [11.25, -4.2], [10.6, -5.2, 1], [9.4, -5.6, 1], [8.8, -3.4, 1], [9.12, -2.7, 1], [9.35, -2.4], [9.95, -1.55], [10.4, -1.17]], 5);
  const footScrews = [[[10.68, -1.98], 0.4, 78], [[11.79, -3.07], 0.4, 78]];
  put(plate(foot, { holes: footScrews.map(([p, r]) => hole(p, r + 0.05)), z0: Z.cock0, z1: Z.cock, bevel: 0.07, holeBevel: 0.04 }), 'cock');
  const holder = curve([[7.8, -5.6, 1], [7.62, -6.4], [6.95, -6.75], [6.55, -7.3], [6.75, -7.85], [7.6, -8.25], [8.45, -8.5], [8.9, -8.1], [8.76, -7.3], [8.85, -6.6], [9.0, -5.6, 1], [7.8, -5.6]], 5);
  const holderScrews = [[[7.02, -7.35], 0.36, 5], [[8.42, -7.98], 0.36, 30]];
  put(plate(holder, { holes: holderScrews.map(([p, r]) => hole(p, r + 0.05)), z0: Z.cock0 - 0.1, z1: Z.cock - 0.06, bevel: 0.05, holeBevel: 0.03 }), 'cock');
  const arm = curve([[7.9, -4.4, 1], [7.0, -4.62], [5.4, -4.5], [5.0, -4.65], [4.85, -4.97], [5.0, -5.28], [5.4, -5.42], [7.0, -5.3], [7.9, -5.5, 1], [7.9, -4.4]], 5);
  put(plate(arm, { z0: Z.cock0 + 0.08, z1: Z.cock + 0.03, bevel: 0.05 }), 'cock');
  for (const [p, r, d] of [...footScrews, ...holderScrews]) { well(p, r + 0.04, Z.cock - 0.26); fix(p, r, Z.cock - 0.24, Z.cock - 0.03, d); }
  for (const p of [[5.32, -4.97], [5.92, -4.97]]) still.gold.push(turned([[[0.18, Z.cock], [0.18, Z.cock + 0.05], [0.13, Z.cock + 0.08]], [[0.13, Z.cock + 0.08], [0, Z.cock + 0.05]]], p, { segs: 20 }));
  still.polished.push(turned([[[1.82, Z.cock0], [1.82, Z.cap - 0.05], [1.76, Z.cap]], [[1.76, Z.cap], [1.66, Z.cap]], [[0.92, Z.cap - 0.02], [0.82, Z.cap + 0.03], [0.7, Z.cap + 0.01], [0.62, Z.cap - 0.12]]], BALANCE, { segs: 72 }));
  still.black.push(turned([[[1.66, Z.cap], [0.92, Z.cap - 0.02]]], BALANCE, { segs: 72 }));
  well(BALANCE, 0.64, Z.cap - 0.14); stone(BALANCE, 0.42, Z.cap - 0.04, { pivot: false });
  for (const a of [80, 200, 320]) { // the shock spring: three gilt bows round the cap jewel
    const p = plate(shift([...bow(0.6, a, 100), ...bow(0.5, a, 100).reverse()], BALANCE), { z0: Z.cap - 0.12, z1: Z.cap - 0.02, bevel: 0.02 }); still.gold.push(p.top, p.edge);
    const q = plate(shift([...bow(0.52, a + 50, 12), ...bow(0.24, a + 50, 24).reverse()], BALANCE), { z0: Z.cap - 0.1, z1: Z.cap - 0.01, bevel: 0.015 }); still.gold.push(q.top, q.edge);
  }

  // ---- the still parts, one mesh to a metal
  const fixed = new THREE.Group(); fixed.name = 'plates and bridges';
  for (const [k, list] of Object.entries(still)) if (list.length) fixed.add(mesh(join(list), mats[k], `movement-${k}`));
  group.add(fixed);

  // ---- shadows: on the main plate, down in the gaps, and under the rotor (which carries its own round with it)
  const lay = (g, mat, name, order) => { const m = mesh(g, own(mat), name); own(mat.map); m.renderOrder = order; group.add(m); return m; };
  lay(sheet(14.05, Z.main + 0.02), dusk([...tops, deckPlate, hole(BALANCE, 4.1, 48)], aniso, { dark: 0.7, blur: 0.35 }), 'shade on the main plate', 1);
  lay(plate(deckPlate, { holes: [eye, ratchetWell, barrelSlot, windWell], z0: 0, z1: Z.deck + 0.015, bevel: 0 }).top, dusk(tops, aniso, { dark: 0.75, blur: 0.22 }), 'shade in the gaps', 1);
  const plan = [...ringArc(ROTOR_R, 180, 360, 90), ...ringArc(5.78, 0, 180, 60)];
  const shade = lay(sheet(14.1, Z.shade), dusk([plan], aniso, { dark: 0.8, blur: 0.33 }), "the rotor's shadow", 2);
  shade.position.set(0.3, -0.05, 0);

  const rotor = buildRotor({ F, K, mats, aniso, own });
  group.add(rotor);

  // ---- the motion
  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: REST, pull: 34, drag: 1.5 });
  const SWING = 2.4, turn = (ms, period) => TAU * (((ms % period) + period) % period) / period;
  const tick = (date, dt, camera, parent) => {
    const b = beat(date, 4), ms = date.getTime();
    balance.rotation.z = SWING * b.swing; spring.userData.wind(SWING * b.swing);
    third.rotation.z = -turn(ms, 450000); centre.rotation.z = turn(ms, 3600000);
    const a = hang.step(dt, camera, parent || group.parent || group, frozen);
    rotor.rotation.z = a; shade.rotation.z = a;
    // the rotor winds through the reversing wheel, and the ratchet creeps on
    reverser.rotation.z = -3.2 * (a - REST); idler.rotation.z = 2.4 * (a - REST);
    ratchet.rotation.z = 0.02 * (a - REST);
  };
  tick(new Date(0), 0, null, group);

  let count = 0, calls = 0;
  group.traverse(o => {
    if (!o.isMesh) return;
    count += triangles(o.geometry); calls++;
    const p = o.geometry.attributes.position.array; for (let i = 0; i < p.length; i++) if (!Number.isFinite(p[i])) { warn(`${o.name} has a point that is not a number`); break; }
  });
  if (report) report.movement = { triangles: Math.round(count), meshes: calls };
  if (count > 250000 || calls > 90) warn(`${count} triangles in ${calls} meshes is over budget`);
  const dispose = () => { group.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); for (const o of bin) o.dispose(); };
  return { group, tick, dispose };
}

const ringArc = (r, d0, d1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (d0 + (d1 - d0) * i / n) * DEG; return [r * Math.cos(a), r * Math.sin(a)]; });
const bow = (r, mid, span) => ringArc(r, mid - span / 2, mid + span / 2, 10);
/** The three openings of the balance wheel: arms that flare where they meet the rim. The first arm points up. */
function crossingsOf(r1, r0) {
  return [0, 1, 2].map(k => {
    const a0 = 90 + 120 * k, side = (s) => curve([[r1 * Math.cos(16 * DEG), s * r1 * Math.sin(16 * DEG), 1], [3.3, s * 0.42], [2.7, s * 0.24], [1.6, s * 0.22], [0.9, s * 0.3, 1]], 5);
    const spin = (p, d) => { const c = Math.cos(d * DEG), s = Math.sin(d * DEG); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
    void r0;
    return outline(ringArc(r1, a0 + 16, a0 + 104, 26), side(-1).map(p => spin(p, a0 + 120)), side(1).reverse().map(p => spin(p, a0)));
  });
}
