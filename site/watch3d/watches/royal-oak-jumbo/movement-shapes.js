// Calibre 7121 as outlines, mm, seen from behind: x to the right, y up (12 o'clock), the crown on the left.
// All of it read off two straightened pictures at 60 pixels a millimetre: Monochrome's picture of the bare movement of
// the 16202BC (what the rotor leaves open, and the rotor itself) and the maker's pictures of the open case (what lies
// under the rotor; coarser, good to about 0.2). Data and small helpers only.
import { roundPoly, polyArea } from '../../kit/geo.js';
import { octagon, D } from './dims.js';

export const DEG = Math.PI / 180, TAU = Math.PI * 2;
export const polar = (r, deg, c = [0, 0]) => [c[0] + r * Math.cos(deg * DEG), c[1] + r * Math.sin(deg * DEG)];
export const ring = (r, c = [0, 0], n = 48) => Array.from({ length: n }, (_, i) => polar(r, 360 * i / n, c));
/** Points along an arc from a0 to a1 (degrees), one about every `step` degrees, both ends included. */
export function arcPts(r, a0, a1, c = [0, 0], step = 3) {
  const n = Math.max(1, Math.round(Math.abs(a1 - a0) / step));
  return Array.from({ length: n + 1 }, (_, i) => polar(r, a0 + (a1 - a0) * i / n, c));
}
export const ccw = (p) => (polyArea(p) < 0 ? p.slice().reverse() : p);
/** A smooth line through the points, `n` steps to a span. */
export function curve(p, n = 5) {
  const out = [], at = (i) => p[Math.min(p.length - 1, Math.max(0, i))];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < n; k++) {
    const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  out.push(p[p.length - 1].slice());
  return out;
}
/** A strip of a given width along a line of points. */
export function ribbon(p, w, n = 4) {
  const c = curve(p, n), L = [], R = [];
  c.forEach((q, i) => {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / l * w / 2, ny = (b[0] - a[0]) / l * w / 2;
    L.push([q[0] + nx, q[1] + ny]); R.push([q[0] - nx, q[1] - ny]);
  });
  return ccw([...L, ...R.reverse()]);
}
/** The outline round several overlapping circles, seen from a point inside all of them, between two angles. */
function around(circles, [ox, oy], a0, a1, step = 3) {
  const out = [], n = Math.round((a1 - a0) / step);
  for (let i = 0; i <= n; i++) {
    const a = (a0 + (a1 - a0) * i / n) * DEG, c = Math.cos(a), s = Math.sin(a);
    let far = 0;
    for (const [[x, y], r] of circles) {
      const b = (x - ox) * c + (y - oy) * s, q = r * r - (x - ox) ** 2 - (y - oy) ** 2 + b * b;
      if (q > 0) far = Math.max(far, b + Math.sqrt(q));
    }
    out.push([ox + far * c, oy + far * s]);
  }
  return out;
}

// --- where things stand ----------------------------------------------------------------------------------------------------
export const AT = {
  balance: [-3.6, -6.9], barrel: [3.6, 6.95], pallet: [-0.85, -6.5], escape: [0.85, -6.55],
  wind1: [-7.69, 2.09], wind2: [-6.76, 0.15], wind3: [-9.17, -0.72], fourth: [-3.2, 2.85],
};
export const R = { balance: 4.1, barrel: 6.4, ratchet: 3.85 };

/** Jewels of the striped bridge: place, the stone's radius, its countersink's, and the pivot's when it is a big one. */
export const JEWELS = [
  [[-7.24, 9.05], 0.52, 0.72, 0.2], [[-3.48, 7.74], 0.83, 0.98, 0.47], [[-7.22, 5.92], 0.47, 0.64, 0.17],
  [[-9.69, 5.1], 0.42, 0.62, 0], [[-5.62, 3.76], 0.42, 0.62, 0], [[6.47, 0.37], 0.62, 0.75, 0.19],
  [[7.17, -3.08], 0.44, 0.66, 0], [[5.02, -5.92], 0.44, 0.66, 0], [[1.83, -5.62], 0.46, 0.66, 0],
];
export const PINS = [[[-9.8, 3.85], 0.2], [[-11.6, 3.05], 0.2]];

/** Winding wheels: centre, tip radius, teeth, radius of the polished cap, its screw (place, slot) and pin hole. */
export const WINDING = [
  { at: AT.wind1, r: 1.36, teeth: 21, cap: 0.98, screw: [-7.7, 1.98], deg: -57, hole: [-8.1, 2.66] },
  { at: AT.wind2, r: 1.3, teeth: 20, cap: 0.82, screw: [-6.76, 0.15], deg: -82, hole: null },
  { at: AT.wind3, r: 1.68, teeth: 28, cap: 1.13, screw: [-9.17, -1.1], deg: 24, hole: [-9.2, -0.18] },
];
const WELL = [[AT.wind1, 1.68], [AT.wind2, 1.56], [AT.wind3, 1.95]], WELL_MID = [-7.9, 0.5];
export const WELL_FLOOR = around(WELL, WELL_MID, 0, 354, 6);

// --- the big striped bridge --------------------------------------------------------------------------------------------------
export const STRIPE = { width: 2.6, deg: 63.8, edge: [8.95, 1.0] };   // an edge between two bands runs through `edge`
export const BRIDGE = ccw([
  [7.25, 3.85], [9, 3.76], [10.3, 3.86], ...arcPts(12.25, 19.5, -72.3),
  ...curve([[3.7, -11.6], [3.1, -10.45], [2.35, -9.2], [1.45, -8.0]], 2), ...curve([[1.2, -7.0], [0.9, -6.2], [0.84, -5.4], [0.86, -4.7], [0.68, -4.1], [0.1, -3.5]], 3),
  [-1, -3.0], [-2.0, -2.4], [-2.7, -1.6], [-3.1, -0.6], [-4.5, -0.42],
  ...around(WELL, WELL_MID, -24, 250), [-8.56, -2.62], [-9.3, -3.64], [-10.6, -3.66],
  ...arcPts(12.7, 197, 140), [-9.35, 8.75], [-6.1, 11.1], [-5.8, 11.2],
  ...curve([[-3.9, 11.75], [-3.5, 10.95], [-2.9, 10.15], [-2.3, 9.45], [-1.65, 8.7], [-1.28, 8.1], [-1.25, 7.4], [-1.15, 6.4], [-0.95, 5.5], [-0.65, 4.85], [-0.2, 4.2], [0.4, 3.6], [1.1, 3.05], [2, 2.6], [3, 2.28], [4, 2.16], [5, 2.35], [5.85, 2.77], [6.65, 3.32]], 2),
]);

// --- plates of the rim, a storey lower ---------------------------------------------------------------------------------------
/** A pocket in the rim that is open outwards, for a case screw's threaded hole: the points that go in and come out again. */
const pocket = (at, r, out) => {
  const dir = Math.atan2(at[1], at[0]) / DEG, side = (s) => { const p = polar(r, dir + 90 * s, at), l = Math.hypot(...p), t = Math.sqrt(out * out - (l * Math.sin(Math.atan2(p[1], p[0]) - dir * DEG)) ** 2) - l * Math.cos(Math.atan2(p[1], p[0]) - dir * DEG); return [p[0] + t * Math.cos(dir * DEG), p[1] + t * Math.sin(dir * DEG)]; };
  return { into: [side(1), ...arcPts(r, dir + 90, dir + 270, at, 12), side(-1)] };
};
export const TAPS = [[13.55, 0.4], [7.73, -11.5], [-12.55, 5.25]];
// the left rim is gone round the other way, so its pocket is taken backwards
const pk = TAPS.map((at, i) => { const p = pocket(at, i === 2 ? 0.55 : 1.0, 14.35).into; return i === 2 ? p.reverse() : p; }), ang = (p) => Math.atan2(p[1], p[0]) / DEG;
export const RIM_RIGHT = ccw([
  ...arcPts(12.36, -72.3, 19.3), polar(14.35, 18.7), ...arcPts(14.35, 17, ang(pk[0][0]) + 0.5), ...pk[0],
  ...arcPts(14.35, ang(pk[0][pk[0].length - 1]) - 0.5, ang(pk[1][0]) + 0.5), ...pk[1], ...arcPts(14.35, ang(pk[1][pk[1].length - 1]) - 0.5, -72.8),
]);
export const RIM_LEFT = [
  ccw([...arcPts(12.86, 117.5, 106.5), ...arcPts(14.35, 105.6, 117)]),   // between these two the rim is open over a gilt wheel
  ccw([...arcPts(12.86, 176, 137.5), ...arcPts(14.35, 138, ang(pk[2][0]) - 0.5), ...pk[2], ...arcPts(14.35, ang(pk[2][pk[2].length - 1]) + 0.5, 176)]),
  ccw([...arcPts(12.86, 184, 196.4), ...arcPts(14.35, 197.6, 184)]),
];
/** Screws of the rim plates: place, radius, slot. */
export const RIM_SCREWS = [[[5.4, -12.45], 0.68, -33], [[13.1, 2.98], 0.65, 62], [[-5.15, 12.32], 0.66, 20], [[-13.2, -3.0], 0.6, 40]];
/** The main plate's edge, stepped out in six places. */
export const EDGE = (() => {
  const wide = [[14, 62], [-7.3, 13], [-37, -14], [-70, -44], [-172, -78], [104, 171], [70, 98], [189, 183]], out = [];
  for (let a = 0; a < 360; a += 1) { const s = a > 180 ? a - 360 : a; out.push(polar(wide.some(([l, h]) => s >= l && s <= h) ? D.moveR : 14.45, a)); }
  return out;
})();
/** The ring's inside; it steps back round the number, so that the grained shelf runs out to the edge there. */
export const EDGE_IN = Array.from({ length: 180 }, (_, i) => polar(i * 2 >= 246 && i * 2 <= 280 ? 14.66 : 14.28, i * 2));
export const SHELF = ccw([[10.3, 7.02], [12.3, 7.45], [11.6, 8.5], [10.8, 9.6], [10.2, 10.2], [9.45, 10.9], [9.75, 9.6], [10.02, 8.6]]);

// --- the barrel's bridge -----------------------------------------------------------------------------------------------------
const C = AT.barrel, rp = roundPoly;
const kidney = (r0, r1, a0, a1) => rp([...arcPts(r1, a0, a1, C, 9).map(p => [...p, 0]), ...arcPts(r0, a1, a0, C, 14).map(p => [...p, 0])].map((p, i, l) => { const n = Math.round(Math.abs(a1 - a0) / 9); return i === 0 || i === n || i === n + 1 || i === l.length - 1 ? [p[0], p[1], 0.3] : p; }), 0, 4);
export const BARREL_BRIDGE = {
  outline: ccw(rp([
    [6.45, 5.5, 0], [8.6, 4.07, 0], [11.55, 4.33, 0], [10.32, 6.9, 0], [8.7, 6.83, 0], [7.3, 6.93, 0], ...arcPts(2.82, 9, 112, C, 5).map(p => [...p, 0]),
    [2.2, 9.86, 0.2], [1.62, 9.62, 0.15], [0.35, 11.1, 0], [-0.45, 12.35, 0], [-3.35, 12.1, 0], [-2.85, 11.1, 0], [-1.95, 9.45, 0], [1.0, 8.35, 0.1],
    ...around([[C, 2.82], [polar(2.38, 243, C), 0.7]], C, 157, 332, 4).map(p => [...p, 0]),
  ], 0, 4)),
  holes: [
    rp([[-2.25, 11.35], [-1.95, 11.65], [-0.8, 11.7], [-0.45, 11.3], [0.33, 10.15], [0.4, 9.75], [0.08, 9.48], [-1.45, 10.05], [-1.65, 10.35]], 0.2, 4),
    rp([[7.6, 6.05], [7.9, 6.17], [9.8, 6.17], [10.1, 5.95], [10.45, 5.2], [10.32, 4.87], [10.0, 4.82], [8.8, 4.75], [7.62, 5.6]], 0.16, 4),
    kidney(1.3, 2.08, 18, 108), kidney(1.3, 2.08, 160, 228), kidney(1.3, 2.08, 262, 334),
  ],
  jewels: [125, 1, 243].map(a => polar(2.38, a, C)),
  feet: [{ shape: ccw([[-0.45, 12.4], [-0.78, 14.1], [-3.95, 13.45], [-3.3, 12.15]]), screw: [-2.1, 13.1], deg: 78 }, { shape: ccw([[10.42, 6.87], [12.35, 7.38], [13.55, 4.8], [11.63, 4.27]]), screw: [12.05, 5.75], deg: -46 }],
};

// --- the balance's bridge ----------------------------------------------------------------------------------------------------
const B = AT.balance;
export const BALANCE_BRIDGE = {
  outline: ccw(rp([
    ...arcPts(1.24, -28, 118, B, 8).map(p => [...p, 0]), [-4.72, -6.12, 0.25], [-5.2, -6.02, 0.2], [-9.0, -3.75, 0], [-12.05, -4.05, 0], [-10.65, -6.65, 0], ...curve([[-10.6, -6.65], [-8.5, -6.42], [-6.5, -6.72], [-4.85, -7.42]], 3).map(p => [...p, 0]),
    ...arcPts(1.24, 208, 268, B, 8).map(p => [...p, 0]), [-3.3, -8.18, 0.1], ...curve([[-2.9, -8.45], [-1.7, -9.45], [-1.1, -10.15], [-0.3, -10.9], [0.62, -12.3]], 3).map(p => [...p, 0]),
    [3.42, -11.88, 0], [2.7, -10.55, 0], [1.9, -9.2, 0], [0.08, -8.6, 0], [-1.62, -7.9, 0], [-2.26, -7.6, 0.1],
  ], 0, 4)),
  holes: [
    rp([[-0.2, -9.62], [0.0, -9.28], [1.45, -9.72], [2.2, -10.95], [2.12, -11.32], [1.1, -11.62], [0.75, -11.4], [-0.05, -9.97]], 0.18, 4),
    rp([[-10.95, -4.7], [-10.65, -4.4], [-9.15, -4.4], [-7.95, -5.2], [-8.05, -5.82], [-9.95, -5.85], [-10.45, -5.5]], 0.18, 4),
  ],
  feet: [{ shape: ccw([[0.68, -12.4], [3.46, -11.95], [4.12, -14.05], [1.32, -14.62]]), screw: [2.47, -13.4], deg: -62 }, { shape: ccw([[-12.1, -4.05], [-13.65, -4.8], [-12.2, -7.45], [-10.62, -6.75]]), screw: [-12.1, -5.8], deg: 28 }],
};

/** The balance in its own frame, an arm towards +x: three arms, six weights in round lobes of the rim. */
export const BALANCE_TURN = 53, WEIGHTS = [30, 90, 150, 210, 270, 330].map(a => polar(3.62, a));
export const BALANCE_HOLES = [0, 120, 240].map(a0 => {
  const out = [], inner = 3.52, lobe = 0.56, arm = 0.27;
  const edge = (a) => { let r = inner; for (const w of WEIGHTS) { const c = polar(1, a), b = w[0] * c[0] + w[1] * c[1], q = lobe * lobe - 3.62 ** 2 + b * b; if (b > 0 && q > 0) r = Math.min(r, b - Math.sqrt(q)); } return r; };
  const s = Math.asin(arm / inner) / DEG, t = Math.asin(arm / 0.95) / DEG;
  for (let i = 0; i <= 60; i++) { const a = a0 + s + (120 - 2 * s) * i / 60; out.push(polar(edge(a), a)); }
  for (let i = 0; i <= 8; i++) out.push(polar(0.95, a0 + 120 - t - (120 - 2 * t) * i / 8));
  return out;
});

// --- steel parts round the balance -------------------------------------------------------------------------------------------
export const LEVER = {
  outline: ccw(curve([[-8.45, -6.75], [-8.38, -7.7], [-8.17, -8.6], [-7.64, -9.6], [-6.88, -10.5], [-5.9, -11.3], [-5.2, -11.68], [-4.15, -11.83], [-3.28, -11.86], [-3.0, -12.3], [-3.4, -12.8], [-4.08, -13.08], [-4.45, -13.4], [-4.7, -13.68], [-6.0, -13.35], [-7.55, -12.62], [-8.45, -11.75], [-9.2, -10.5], [-9.55, -9.4], [-9.75, -8.2], [-9.65, -6.75]], 3)),
  hole: curve([[-8.98, -9.8], [-8.72, -9.75], [-8.3, -10.12], [-7.8, -10.75], [-7.1, -11.38], [-6.4, -11.85], [-6.7, -12.05], [-7.45, -11.7], [-8.15, -11.05], [-8.72, -10.35], [-8.98, -9.8]], 2).slice(0, -1),
  pins: [[-7.64, -10.6], [-3.88, -12.35]], screws: [[[-5.15, -12.6], 0.62, 22], [[-9.05, -7.2], 0.46, 80]],
};
export const STUD = {
  plate: ccw([[-4.4, -0.75], [-5.75, -1.1], [-6.84, -1.54], [-7.6, -2.0], [-8.35, -2.75], [-7.75, -3.35], [-6.9, -2.95], [-6.0, -2.75], [-5.6, -2.5], [-5.3, -2.15], [-4.4, -1.9], [-4.05, -1.4]]),
  finger: [[-6.35, -2.85], [-5.5, -3.2], [-4.8, -3.75], [-4.35, -4.5]], screw: [[-6.6, -2.1], 0.58, -48], pin: [-5.0, -1.55],
};
export const ESCAPE_BRIDGE = ccw(curve([[-1.35, -4.5], [-0.95, -4.55], [-0.55, -5.35], [-0.15, -6.0], [0.0, -6.6], [-0.4, -7.35], [-0.6, -8.1], [-0.9, -8.6], [-1.6, -8.4], [-1.55, -7.55], [-1.85, -6.95], [-1.85, -6.25], [-2.1, -5.7], [-1.35, -4.5]], 3).slice(0, -1));
export const PALLETS = [[[-1.02, -4.98], -18], [[-0.28, -7.85], 32]];   // the two ruby stones: place, turn

// --- engraving -----------------------------------------------------------------------------------------------------------------
export const WORDS = {
  bridge: { r: 11.25, a0: -54.3, a1: 1.3, cap: 1.27 },                       // AUDEMARS PIGUET, feet outwards
  jewels: { text: 'THIRTY-THREE (33) JEWELS', r: 13.4, a0: -50.2, a1: -3.6, cap: 0.5 },
  swiss: { text: 'SWISS MADE', r: 14.2, a0: -36.2, a1: -16.7, cap: 0.48 },
  number: { text: '7121', at: [-1.15, -14.2], deg: -4, cap: 0.68, w: 2.0 },
};

// --- the rotor --------------------------------------------------------------------------------------------------------------------
// Drawn hanging: its weight towards -y, the letters upright. The picture's slight slant was taken out first (the circle of
// the rim and its true centre, the bearing, fix it), then both halves were averaged. A point is [radius, degrees from the
// middle of the weight].
const half = (l, s) => l.map(([r, a]) => [s * r * Math.sin(a * DEG), -r * Math.cos(a * DEG)]);
const line = (l, s) => half(curve(l, 4), s);
const T = {
  armOut: [[12.72, 90], [11.3, 90.4], [10, 91], [8.4, 92.2], [7.5, 94.2], [6.4, 98], [5.4, 102.8], [4.75, 107.5], [4.4, 112]],
  armIn: [[4.4, 69], [5.2, 68.3], [6.1, 68.1], [7.1, 68.4], [9.2, 71], [11.0, 74]],
  winOut: [[4.35, 98.8], [5.0, 93.5], [6.0, 88.9], [8.0, 85.7], [9.5, 85], [11.05, 85]],
  winIn: [[11.05, 78.2], [9.0, 77.5], [7.5, 77], [6.0, 77.1], [4.4, 79.4]],
};
const hub = octagon(4.43, 4.32, 6), hubFrom = (a0, a1) => hub.filter(p => { const a = Math.atan2(p[1], p[0]) / DEG; return a > a0 && a < a1; }).sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]));
export const ROTOR = {
  bore: 3.3, bearing: 2.72, r: 14.55, rimIn: 13.12, bodyR: 12.72,
  rimEnd: (r) => 90 - (r - 12.7) * 3.03,                    // degrees from the middle at which the heavy rim is cut off
  outline: ccw([...line(T.armOut, 1), ...hubFrom(23.5, 156.5), ...line(T.armOut, -1).reverse(), ...arcPts(12.72, 182.5, 357.5)]),
  opening: ccw([...line(T.armIn, 1), ...arcPts(11.0, -18.5, -64.3), ...half([[10.33, 26.9]], 1), ...half([[10.33, 26.9]], -1), ...arcPts(11.0, -115.7, -161.5), ...line(T.armIn, -1).reverse(), ...hubFrom(-156, -24)]),
  windows: [1, -1].map(s => ccw([...line(T.winOut, s), ...line(T.winIn, s)])),
  chord: 9.21,
  // the AP, from ap-letters.js: its unit x mapped knot by knot, because the rotor's strokes are thicker than the logo's
  monoX: [[-0.546, -3.45], [-0.47, -3.07], [-0.095, -1.2], [0.046, -0.5], [0.16, 0.17], [0.302, 0.79], [0.399, 1.4], [0.546, 2.1]],
  monoY: (y, x) => (y <= 0 ? -9.55 : y < 0.05 ? -9.32 : y >= 1 && x < 0.4 ? -4.0 : -9.33 + 5.1 * y),   // foot and top run on under the rim and the hub
  word: { x: -0.35, foot: -11.0, cap: 1.2 },
};
/** Screws and holes of the bearing's middle, which stands still. */
export const BEARING = { r: 2.07, screws: [[[-1.12, 0.38], -32], [[1.02, -0.68], -55]], holes: [[0.58, 1.04], [-0.54, -1.08]] };
/** The monogram's loops, [outline, hole, hole, hole], corners rounded as they are on the rotor. */
export function monogram(loops) {
  const k = ROTOR.monoX, x = (v) => { let i = 0; while (i < k.length - 2 && v > k[i + 1][0]) i++; const [a, b] = [k[i], k[i + 1]]; return a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]); };
  return loops.map((l, i) => { const p = []; for (let j = 0; j < l.length; j += 2) p.push([x(l[j]), ROTOR.monoY(l[j + 1], l[j])]); return ccw(roundPoly(ccw(p), i === 3 ? 0.08 : i ? 0.2 : 0.16, 4)); });
}
