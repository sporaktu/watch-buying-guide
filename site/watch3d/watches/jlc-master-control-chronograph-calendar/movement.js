// Calibre 759 as it shows through the sapphire back: the striped automatic bridge with its gilt engraving, the grained deck round
// it, the column wheel in its well, the balance under its cock, and the openworked pink gold rotor over all of it.
//
// Where things are: read off the maker's straight-on back picture (centre at pixel (4016, 3757), 97.5 px/mm, crown on the LEFT), so
// x is to the right and y is up as you look at the back. What the rotor hides there comes from the maker's angled picture of the bare
// calibre, pulled straight by matching eleven points of the bridge; those places are good to about 0.3 mm. [E] marks a guess.
// Heights are up from the crown's axis towards the back crystal: h = -z of dims.js. Everything is built facing +Z in a group that is
// turned half a turn about Y.
// Wording: only what the research file lists. The number under the balance (a serial) is left out.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, roundPoly, merge, rng } from '../../kit/geo.js';
import { makeFinishes, plate, wheel, jewel, screw, hairspring, beat, rotorSwing, ringPts, gearOutline, domed } from '../../kit/finishes.js';
import { D } from './dims.js';
import { WORD, bendMark, markPath } from './logo.js';

// ---- heights
const BRIDGE = -D.bridgeZ, DECK = -D.deckZ, PLATE = -D.plateZ;
const ROTOR = [-D.rotorZ[1], -D.rotorZ[0]], RIM_LOW = -D.rotorRimZ;
export const H = {
  step: BRIDGE - 0.13,        // [E] the bridge's lower half, under the slanting step
  bridgeFoot: 2.0,            // [E] foot of the automatic bridge's tall wall (maker's angled picture)
  low: 2.25,                  // NOT IN DIMS: [E] the striped plates under the rotor (chronograph bridge, balance cock)
  lowDeck: 1.92,              // NOT IN DIMS: [E] the grained plate round them
  pit: 0.7,                   // NOT IN DIMS: [E] the floor under the balance
};
const EDGE = D.movementR + 0.1;      // the plates run on under the case back's ring
const STRIPED = 9.9;                 // [R] the striped part is a disc of this radius all round
// NOT IN DIMS: the stripes, read off both pictures: edges at x = -7.32, -4.87, -2.45, -0.05, 2.36, 4.78, 7.18; the rotor's are the same
const STRIPE = 2.415, STRIPE_X = -0.05;
// The rotor stands nearer the camera than the bridge and reads 12.62 in radius there; dims.js has 12.45, so its outline is brought in by this
const K = D.rotorR / 12.62;
const RIM_IN = 11.17 * K;            // [R] where the heavy rim meets the striped plate

const BALANCE = [4.95, -5.78], COLUMN = [-7.05, -5.3], THIRD = [3.25, -1.4], ESCAPE = [2.47, -4.98], RECESS = [-2.65, -5.7];

// ------------------------------------------------------------------------------------------------ small helpers

const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; return o; };
const loose = g => (g.index ? g.toNonIndexed() : g);
const join = list => merge(list.map(g => { const q = loose(g); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; }));
const at = (r, deg, c = [0, 0]) => [c[0] + r * Math.cos(deg * DEG), c[1] + r * Math.sin(deg * DEG)];
const circle = (c, r, n = 32) => ringPts(r, n, c[0], c[1]);
const mirror = pts => pts.map(p => [-p[0], p[1], ...p.slice(2)]).reverse();
/** Points on a circle from one angle to another (degrees from +X, anticlockwise when the second is larger). */
function arcTo(r, a0, a1, c = [0, 0], step = 3) {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / step)), out = [];
  for (let i = 0; i <= n; i++) out.push(at(r, a0 + (a1 - a0) * i / n, c));
  return out;
}
/** Round off a closed outline read point by point: corners are cut again and again, but a point marked [x, y, 1] stays sharp. */
function soft(pts, times = 3) {
  for (let k = 0; k < times; k++) {
    const out = [];
    pts.forEach((p, i) => {
      if (p[2]) { out.push(p); return; }
      const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], f = 0.25;
      out.push([p[0] + (a[0] - p[0]) * f, p[1] + (a[1] - p[1]) * f], [p[0] + (b[0] - p[0]) * f, p[1] + (b[1] - p[1]) * f]);
    });
    pts = out;
  }
  // drop points that fall on top of each other: the triangulation does not like them
  return pts.filter((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 2e-3; }).map(p => [p[0], p[1]]);
}
/** Outline of a bar along a run of points, one width or one for each point, with round ends. */
function ribbon(pts, w, cap = 7) {
  const n = pts.length, L = [], R = [], T = [], half = i => (Array.isArray(w) ? w[i] : w) / 2;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    T.push(t); L.push([pts[i][0] - t[1] * half(i), pts[i][1] + t[0] * half(i)]); R.push([pts[i][0] + t[1] * half(i), pts[i][1] - t[0] * half(i)]);
  }
  const end = (c, t, h) => Array.from({ length: cap - 1 }, (_, k) => { const f = Math.PI * (k + 1) / cap; return [c[0] + h * (Math.cos(f) * t[1] + Math.sin(f) * t[0]), c[1] + h * (-Math.cos(f) * t[0] + Math.sin(f) * t[1])]; });
  return [...R, ...end(pts[n - 1], T[n - 1], half(n - 1)), ...L.reverse(), ...end(pts[0], [-T[0][0], -T[0][1]], half(0))];
}
/** Where a ray from the centre at angle a (radians) meets a circle: { near, far }, or null. */
function ray(a, c, r) {
  const d = Math.hypot(c[0], c[1]), off = a - Math.atan2(c[1], c[0]), s = d * Math.sin(off), m = d * Math.cos(off);
  return Math.abs(s) >= r || m < 0 ? null : { near: m - Math.sqrt(r * r - s * s), far: m + Math.sqrt(r * r - s * s) };
}
/** An arc about the centre bitten into by circles: `keep` 'near' cuts an outer edge back, 'far' pushes an inner edge out. */
function bitten(r, a0, a1, bites, keep = 'near') {
  const list = [], n = Math.ceil(Math.abs(a1 - a0) / 1.5), dir = Math.sign(a1 - a0);
  for (let i = 0; i <= n; i++) list.push(a0 + (a1 - a0) * i / n);
  for (const [c, q] of bites) {
    const mid = Math.atan2(c[1], c[0]) / DEG, d = Math.hypot(c[0], c[1]), w = Math.asin(Math.min(1, q / d)) / DEG;
    for (const turn of [-360, 0, 360]) for (let k = -20; k <= 20; k++) { const s = mid + turn + (w - 0.004) * Math.sin(k / 20 * 90 * DEG); if ((s - a0) * dir > 0 && (a1 - s) * dir > 0) list.push(s, ...(Math.abs(k) === 20 ? [s + 0.008 * Math.sign(k)] : [])); }
  }
  list.sort((a, b) => (a - b) * dir);
  return list.map(a => {
    let q = r;
    for (const [c, s] of bites) { const hit = ray(a * DEG, c, s); if (hit) q = keep === 'near' ? Math.min(q, hit.near) : Math.max(q, hit.far); }
    return at(q, a);
  }).filter((p, i, l) => { const b = l[(i + 1) % l.length]; return Math.hypot(p[0] - b[0], p[1] - b[1]) > 4e-3; });
}
/** Outline round several overlapping circles, as seen from a point inside them all. */
const around = (from, circles, n = 120) => Array.from({ length: n }, (_, i) => {
  const a = TAU * i / n, far = Math.max(...circles.map(([c, r]) => { const hit = ray(a, [c[0] - from[0], c[1] - from[1]], r), d = Math.hypot(c[0] - from[0], c[1] - from[1]); if (hit) return hit.far; if (d >= r) return 0; const off = a - Math.atan2(c[1] - from[1], c[0] - from[0]), s = d * Math.sin(off); return d * Math.cos(off) + Math.sqrt(r * r - s * s); }));
  return [from[0] + far * Math.cos(a), from[1] + far * Math.sin(a)];
});
/** A flat face at height h with UVs in mm. */
function face(outline, h, holes = []) { return plate(outline, { holes, z0: h - 0.01, z1: h, bevel: 0 }).top; }
/** A body of revolution about an upright axis at c, facing up and out: profile of [radius, height] from the middle outwards. */
function turned(profile, c = [0, 0], segs = 40) {
  return gridGeo(profile.length, segs, (i, j, o) => { const a = TAU * j / segs; o[0] = c[0] + profile[i][0] * Math.cos(a); o[1] = c[1] + profile[i][0] * Math.sin(a); o[2] = profile[i][1]; },
    (i, j, o) => { const a = TAU * j / segs; o[0] = c[0] + profile[i][0] * Math.cos(a); o[1] = c[1] + profile[i][0] * Math.sin(a); }, { closedJ: true });
}

// ------------------------------------------------------------------------------------------------ the outlines

// Openings in the deck's outer edge [R]: over three case screws and the small screw at eleven o'clock, and a round bite at two
const CASE_SCREWS = [{ c: [-0.03, 11.6], h: 2.7, deg: -67 }, { c: [10.95, 4.7], h: 2.7, deg: -19 }, { c: [0, -11.6], h: 1.8, deg: 40 }];   // the third is hidden [E]
const DECK_BITES = [[[-0.03, 11.8], 1.24], [[-4.15, 11.2], 1.08], [[8.95, 9.4], 0.88], [[10.98, 4.75], 1.27]];
const WINDOW = [[-5.1, 9.05], 0.73];                               // the hole across the bridge's edge
const deckOutline = () => [
  ...bitten(EDGE, 0.2, 162, DECK_BITES), [-11.95, 4.05], [-11.75, 3.93], [-9.25, 3.93], [-9.05, 4.1],
  ...bitten(9.55, 155, -4.6, [WINDOW], 'far'), [10.05, -0.76], [12.4, -0.08],
];
/** The striped automatic bridge, whole: a disc above, a boss under the rotor's bearing, cut away below for the wheels. */
const bridgeOutline = () => [
  ...bitten(STRIPED, -4, 154.5, [WINDOW]),
  // down the left side: a bay round a small screw, then the wall beside the winding levers
  [-8.8, 4.0], [-8.68, 3.62], [-8.83, 3.3], [-9.03, 2.9], [-9.1, 2.3], [-9.28, 1.4], [-9.4, 0.6], [-9.42, -0.55], [-9.62, -0.92], [-9.95, -1.12], [-9.97, -1.9], [-9.5, -2.7], [-8.9, -3.05],
  [-8.04, -3.2], [-6.97, -3.22], [-4.94, -2.66], [-4.56, -2.39], [-4.24, -1.89], [-3.75, -1.6],
  ...arcTo(3.7, 208, 344), [4.2, -0.8], [4.9, -0.74], [5.6, -0.8], [7.0, -1.2], [7.7, -1.47], [8.1, -1.47],
];
// The step: the upper half of the bridge ends on this line, and a grained slope 0.33 wide falls to the lower half
const STEP = [[-9.06, 2.27], [-8.4, 2.03], [-7.3, 1.72], [-5.5, 1.27], [-4.0, 0.98], [-2, 0.75], [0, 0.68], [2, 0.76], [3.8, 0.97], [5.4, 1.27], [7.2, 1.74], [8.6, 2.16], [9.2, 2.36]];
const upperOutline = () => [...STEP.map(p => [...p]), [9.42, 2.52], [9.44, 2.75], ...bitten(STRIPED - 0.06, 17, 154.5, [WINDOW]), [-8.86, 4.0], [-8.74, 3.62], [-8.89, 3.3], [-9.06, 2.9]];

/** The chronograph bridge: striped, in the lower left quarter, cut out round the column wheel, the lever's bed and the round recess. */
const lowerLeftOutline = () => [
  ...arcTo(STRIPED, 229.6, 282.5), [1.3, -8.5], [0.75, -7.8], [0.42, -7.4],
  ...arcTo(0.6, -30, -318, [-0.3, -6.9], 12), [0.16, -6.0], [0.22, -4.8], [0.3, -4.15], [-0.6, -3.98], [-1.72, -3.62],
  [-0.62, -4.72], [-0.44, -5.05], [-0.4, -5.45], [-0.62, -5.85], [-1.0, -6.02],
  ...arcTo(1.4, -9, -232, RECESS, 6), [-3.99, -3.85], [-4.24, -3.42], [-4.62, -3.31], [-5.0, -3.45],
  ...arcTo(2.42, 38, -70, COLUMN, 5),
];
/** The well the column wheel stands in, which runs on to the left under its lever. */
const wellOutline = () => [...arcTo(2.42, -108, 48, COLUMN, 5), ...soft([[-6.3, -3.0, 1], [-8.2, -2.85], [-9.6, -3.0], [-10.2, -3.6], [-10.25, -4.4], [-9.7, -5.2], [-9.2, -6.0], [-8.7, -7.0], [-8.0, -7.6, 1]], 2)];
/** The grained plate round the chronograph bridge, one level down. */
const lowDeckOutline = () => [...bitten(EDGE, 188.5, 282.8, [[[0, -11.8], 1.24]]), [2.78, -11.0], [2.7, -10.2], [2.12, -9.45], [1.2, -8.3], [0.45, -7.2], [0.2, -5.0], [0.3, -4.05], [-4.2, -2.4], [-9.4, -2.3], [-10.1, -1.75], [-10.9, -2.2]];
/** The balance cock: striped inside 9.9, grained outside it. */
const cockOutline = () => [...arcTo(1.68, 74, 266, BALANCE, 5), [6.08, -7.02], [7.02, -6.95], ...arcTo(STRIPED, -44.5, -7.2), [8.4, -1.78], [7.6, -2.2], [7.1, -2.55], [6.71, -3.06], [6.24, -3.6], [5.7, -3.98]];
const cockDeckOutline = () => [...arcTo(9.7, -7.5, -44.8), [8.5, -7.05], [9.7, -7.3], [10.45, -7.3], [10.85, -6.75], ...bitten(EDGE, -31.8, -2.2, [[[11.75, -5.6], 0.82]]), [12.4, -0.42], [11.2, -0.66]];

// ---- the rotor, weight down, in the picture's mm (brought in by K when it is built). Left halves; the right is the mirror image.
const ROTOR_END = 186.9;           // [R] degrees: the ends of the heavy rim lie on a radius
const rotorOutline = () => {
  const side = [[-10.3, -1.48], [-9.55, -1.7], [-9.2, -1.63], [-8.4, -1.28], [-4.55, 0.42], [-4.12, 0.64], [-3.88, 0.88], [-3.68, 1.24]];
  return [...arcTo(11.17, ROTOR_END, 540 - ROTOR_END, [0, 0], 1.5), ...soft([[11.09, -1.345, 1], ...side.map(p => [-p[0], p[1]]), [3.6, 1.5, 1]], 2).slice(1), ...arcTo(3.9, 24, 156, [0, 0], 3), ...soft([[-3.6, 1.5, 1], ...side.slice().reverse(), [-11.09, -1.345, 1]], 2).slice(1, -1)];
};
// The frosted outline round the openings and the emblem: its outer edge, from the top round the left side to the bottom
const FROST = [[-0.63, -3.45], [-1.58, -3.22], [-2.03, -2.96], [-2.53, -2.52], [-3.17, -1.82], [-3.5, -1.57], [-3.9, -1.49], [-4.3, -1.56], [-5.07, -1.83], [-6.33, -2.19], [-7.28, -2.48], [-8.23, -2.8], [-8.74, -3.13], [-8.99, -3.53], [-9.06, -3.98], [-8.96, -4.36],
  [-8.55, -5.12], [-7.95, -5.95], [-7.25, -6.8], [-6.33, -7.59], [-5.38, -8.25], [-4.6, -8.72], [-3.8, -9.05], [-2.53, -9.45], [-1.27, -9.72]];
const frostOutline = () => soft([[0, -3.47], ...FROST, [0, -9.83], ...mirror(FROST)], 2);
// The two large openings, which the letters' serifs reach into, and the slot under the emblem's foot
const OPEN = [[-3.93, -1.76], [-4.24, -1.83], [-5.07, -2.09], [-6.33, -2.46], [-7.28, -2.74], [-8.04, -3.01], [-8.42, -3.22], [-8.68, -3.47], [-8.8, -3.76], [-8.82, -4.04], [-8.74, -4.36], [-8.4, -4.98], [-7.8, -5.82], [-7.2, -6.55], [-6.65, -7.08], [-5.95, -7.65], [-5.32, -8.02],
  [-4.91, -8.21, 1], [-4.13, -7.14, 1], [-1.38, -7.85], [-1.23, -7.8], [-1.23, -7.6], [-1.23, -4.9], [-1.25, -4.72], [-1.42, -4.69], [-2.41, -4.67, 1], [-1.68, -3.5, 1], [-1.9, -3.18], [-2.22, -2.96], [-2.66, -2.52], [-3.17, -1.95], [-3.42, -1.81], [-3.67, -1.75]];
const SLOT = [[-1.39, -8.81], [-2.53, -8.63], [-3.2, -8.47], [-3.46, -8.5], [-3.62, -8.66], [-3.62, -8.86], [-3.42, -9.0], [-2.91, -9.17], [-1.9, -9.38], [-0.95, -9.49]];
// The J of the emblem, a striped plate inside the frosting; the L is its mirror image
const LETTER = [[-3.99, -7.49], [-1.05, -8.19], [-0.92, -8.06], [-0.92, -4.51], [-1.02, -4.4], [-1.81, -4.39], [-1.43, -3.86], [-0.38, -3.86], [-0.16, -4.1], [-0.16, -8.63], [-1.65, -8.52], [-2.53, -8.35], [-3.42, -8.11], [-3.58, -8.16], [-3.83, -8.51], [-4.47, -8.25]];
const small = pts => pts.map(p => [p[0] * K, p[1] * K, ...p.slice(2)]);

/** All outlines by name, for the node check. */
export const OUTLINES = { deckOutline, bridgeOutline, upperOutline, lowerLeftOutline, wellOutline, lowDeckOutline, cockOutline, cockDeckOutline, rotorOutline, frostOutline };

// ------------------------------------------------------------------------------------------------ canvases

// Drawn by the processor (willReadFrequently): the graphics card's canvas came back blank after stroked arcs on this machine.
function canvas(size, half, mid = [0, 0]) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true }), k = size / (2 * half);
  x.setTransform(k, 0, 0, -k, size / 2 - mid[0] * k, size / 2 + mid[1] * k);
  return { c, x, k };
}
function picture(c, half, mid, aniso) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  t.repeat.set(1 / (2 * half), 1 / (2 * half)); t.offset.set(0.5 - mid[0] / (2 * half), 0.5 - mid[1] / (2 * half));
  return t;
}
const ENG = { half: 8.2, mid: [0, 5.2] };
const GILT = '#f4c083', GILT_DARK = '#83452f', GILT_PALE = '#fff0d2';   // the floor, the wall in shade above it, the lit lip below [P]

// The small lettering is an engraver's gothic: one round cutter 0.1 mm wide run along each stroke, so the letters are drawn that way,
// as the cutter's path in a box one cap high (centre line to centre line). No font to wait for.
const bow = (cx, cy, rx, ry, a0, a1) => Array.from({ length: 17 }, (_, i) => { const a = (a0 + (a1 - a0) * i / 16) * DEG; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const CUT = {
  T: [0.68, [[0, 1], [0.68, 1]], [[0.34, 1], [0.34, 0]]],
  H: [0.62, [[0, 1], [0, 0]], [[0.62, 1], [0.62, 0]], [[0, 0.5], [0.62, 0.5]]],
  I: [0, [[0, 1], [0, 0]]],
  R: [0.6, [[0, 0], [0, 1], ...bow(0.33, 0.74, 0.27, 0.26, 90, -90), [0, 0.48]], [[0.32, 0.48], [0.6, 0]]],
  Y: [0.62, [[0, 1], [0.31, 0.46], [0.31, 0]], [[0.62, 1], [0.31, 0.46]]],
  '-': [0.22, [[0, 0.48], [0.22, 0.48]]],
  S: [0.64, [...bow(0.33, 0.745, 0.29, 0.255, 32, 235), ...bow(0.32, 0.25, 0.32, 0.25, 55, -148)]],
  E: [0.55, [[0.55, 1], [0, 1], [0, 0], [0.55, 0]], [[0, 0.52], [0.46, 0.52]]],
  V: [0.7, [[0, 1], [0.35, 0], [0.7, 1]]],
  N: [0.62, [[0, 0], [0, 1], [0.62, 0], [0.62, 1]]],
  J: [0.48, [[0.48, 1], ...bow(0.24, 0.24, 0.24, 0.24, 0, -160)]],
  W: [1, [[0, 1], [0.25, 0], [0.5, 0.96], [0.75, 0], [1, 1]]],
  L: [0.5, [[0, 1], [0, 0], [0.5, 0]]],
  7: [0.62, [[0, 1], [0.62, 1], [0.42, 0.7], [0.26, 0.4], [0.17, 0.17], [0.14, 0]]],
  5: [0.7, [[0.62, 1], [0.15, 1], [0.06, 0.53], ...bow(0.34, 0.33, 0.36, 0.33, 128, -152)]],
  9: [0.7, bow(0.35, 0.68, 0.35, 0.32, 0, 360), [[0.7, 0.68], ...bow(0.35, 0.33, 0.35, 0.33, 0, -150)]],
  ' ': [0.3],
};
/** The cutter's paths for a word `wide` mm long and `cap` high over all, about its middle; bent round the centre when `r` (the letters' feet) is given. */
function cutter(text, cap, wide, r = 0) {
  const w = 0.1, k = cap - w, glyphs = [...text].map(c => CUT[c]), gap = (wide - w - k * glyphs.reduce((t, g) => t + g[0], 0)) / (glyphs.length - 1), out = [];
  let u = (w - wide) / 2;
  for (const [adv, ...strokes] of glyphs) {
    const mid = u + k * adv / 2, a = r ? mid / (r + cap / 2) : 0;
    for (const l of strokes) out.push(l.map(([x, y]) => { const q = u + k * x - mid, v = w / 2 + k * y; return r ? [q * Math.cos(a) + (r + v) * Math.sin(a), (r + v) * Math.cos(a) - q * Math.sin(a)] : [mid + q, v - cap / 2]; }));
    u += k * adv + gap;
  }
  return out;
}

/** The bridge's gilt engraving, letters' places read off the back picture. */
function engraving(aniso) {
  const { c, x } = canvas(4096, ENG.half, ENG.mid);
  x.fillStyle = '#ffffff'; x.fillRect(-20, -20, 40, 40);
  x.lineJoin = x.lineCap = 'round';
  // everything three times: the shaded wall a hair up, the lit lip a hair down, then the gilt floor
  const PASS = [[0.016, GILT_DARK, 0.012], [-0.016, GILT_PALE, 0], [0, GILT, -0.012]];
  // the mark, bent: its feet lie on a circle of radius 8.15 about a point 0.6 under the centre
  const mark = bendMark(WORD, 9.72, 8.15, -0.35).map(p => ({ outer: p.outer.map(([u, v]) => [u, v - 0.6]), holes: p.holes.map(h => h.map(([u, v]) => [u, v - 0.6])) }));
  for (const [up, tone] of PASS) { x.save(); x.translate(up * 0.5, up); markPath(x, mark); x.fillStyle = tone; x.fill('evenodd'); x.restore(); }
  const cut = (lines, w) => { for (const [up, tone, more] of PASS) { x.save(); x.translate(up * 0.5, up); x.strokeStyle = tone; x.lineWidth = w + more; for (const l of lines) { x.beginPath(); l.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.stroke(); } x.restore(); } };
  const turn = ([px, py], deg, lines) => lines.map(l => l.map(([u, v]) => [px + u * Math.cos(deg * DEG) - v * Math.sin(deg * DEG), py + u * Math.sin(deg * DEG) + v * Math.cos(deg * DEG)]));
  cut(turn([0, -0.2], 0.75, cutter('THIRTY-SEVEN JEWELS', 0.5, 8.26, 5.73)), 0.1);
  cut(turn([6.42, 2.55], 14.6, cutter('SWISS', 0.66, 2.72)), 0.1);
  cut(turn([-6.8, 2.62], -14.2, cutter('759', 0.7, 1.6)), 0.095);
  cut(turn([-6.8, 2.62], -14.2, [[[-1, -0.5], [1, -0.5], [1, 0.5], [-1, 0.5], [-1, -0.5]]]), 0.075);
  return picture(c, ENG.half, ENG.mid, aniso);
}

/** Soft shade that the parts above throw on a face: the lamps cast none this deep, and without it the plates seem to float. */
function dusk(shapes, aniso, { blur = 0.32, dark = 0.6 } = {}) {
  const half = 13.2, { c, x, k } = canvas(1024, half);
  x.filter = `blur(${(blur * k).toFixed(1)}px)`;
  x.fillStyle = `rgba(8,8,11,${dark})`;
  // a shape is an outline, or { outline, open } with the openings the light comes through
  for (const s of shapes) { x.beginPath(); for (const l of s.open ? [s.outline, ...s.open] : [s]) { l.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); } x.fill('evenodd'); }
  return new THREE.MeshBasicMaterial({ map: picture(c, half, [0, 0], aniso), transparent: true, depthWrite: false, toneMapped: false });
}

/** Fine frosting as a normal map, for the emblem's outline: a tile of 0.8 mm. */
function frosting() {
  const n = 128, h = new Float32Array(n * n), d = new Uint8Array(n * n * 4), r = rng(759);
  for (let i = 0; i < n * n; i++) h[i] = r();
  const g = (x, y) => { let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += h[((y + j + n) % n) * n + (x + i + n) % n] * (i || j ? 0.5 : 1); return s; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (g(x - 1, y) - g(x + 1, y)) * 0.55, v = (g(x, y - 1) - g(x, y + 1)) * 0.55, l = Math.hypot(u, v, 1), k = (y * n + x) * 4;
    d[k] = 127.5 + 127.5 * u / l; d[k + 1] = 127.5 + 127.5 * v / l; d[k + 2] = 127.5 + 127.5 / l; d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 0.8, 1 / 0.8);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

// ------------------------------------------------------------------------------------------------ this calibre's finishes

/** Change lines of a kit finish's shader. A line that is no longer there is a fault worth hearing about. */
function recut(m, key, swaps, report) {
  const before = m.onBeforeCompile, name = m.customProgramCacheKey;
  m.onBeforeCompile = (shader, r) => {
    before.call(m, shader, r);
    for (const [from, to] of swaps) {
      if (!shader.fragmentShader.includes(from)) { report.warnings.push(`movement: the kit's finish has changed, "${key}" cannot be cut`); continue; }
      shader.fragmentShader = shader.fragmentShader.replace(from, to);
    }
  };
  m.customProgramCacheKey = () => `${name.call(m)}-${key}`;
  return m;
}
/**
 * These plates lie flat behind the glass and mirror one small patch of whatever room they are in, which shows them a third darker than
 * the maker's pictures and nearly black in the display case. So each keeps a share of an even pale room under what it mirrors: `day` in
 * the classic light, `shown` in the case; on the wrist there is real daylight and it is left out. Night fades it with the room.
 */
const CASE_DAY = 1 / 8, CASE_CALM = 0.07;      // the strength the case gives sharp and brushed metal by day (kit/display.js)
function lift(m, day, shown) {
  const own = m.envMap, strength = m.envMapIntensity || 1, fill = { value: 0 }, before = m.onBeforeCompile, name = m.customProgramCacheKey;
  m.onBeforeRender = (_, scene) => {
    fill.value = scene.children.some(o => o.name === 'wrist') ? 0
      : m.envMap !== own ? shown * Math.min(1, m.envMapIntensity / (m.roughness < 0.2 ? CASE_DAY : CASE_CALM))
        : day * Math.min(1, own ? m.envMapIntensity / strength : scene.environmentIntensity);
  };
  m.onBeforeCompile = (shader, r) => {
    before.call(m, shader, r);
    shader.uniforms.liftFill = fill;
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float liftFill;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 lifted = liftFill * diffuseColor.rgb; reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + lifted * lifted ); }`);
  };
  m.customProgramCacheKey = () => `${name.call(m)}-lift`;
  return m;
}
/**
 * Geneva stripes as this maker cuts them [R]: in every band the scratches are arcs that start steep at its left edge and flatten to
 * the right, and the band goes from dark to light the same way, so the edges between bands stand out hard. from, to: how far the
 * scratches lean (sine) at the two edges. dark: what is left of the metal's red, green and blue at the dark edge.
 * ends: the dark sides deepen towards the left and right of the calibre [R]. rib: regular grooves of this pitch (the rotor's), else fine scratches.
 */
function geneva(kit, { from, to, dark, rib = 0, ends = false, report, ...o }) {
  const m = kit.stripes({ width: STRIPE, angle: -90 * DEG, centre: [STRIPE_X, 0], arc: 1 / (from - to), ...o });
  const lines = rib
    ? `g = vec2( 0.5 * cos( 6.2831853 * along / ${rib.toFixed(4)} ), - 1.5 * sin( 6.2831853 * along / ${rib.toFixed(4)} ) ) * ( 1.0 - smoothstep( 0.2, 0.5, px / ${rib.toFixed(4)} ) );`
    : 'g = finGrooves( along, w / 64.0, px );';
  return recut(m, `jlc-${from}-${to}-${dark}-${rib}-${ends}`, [
    ['#include <common>', '#include <common>\nfloat bandLight = 1.0;'],
    ['float sn = clamp( f * w / rho, -0.96, 0.96 )', `float sn = clamp( ${(-(from + to) / 2).toFixed(4)} + f * w / rho, -0.97, 0.97 )`],
    ['float along = v - rho * cs + finHash( k ) * 7.0;', 'float along = v - rho * cs;'],
    ['else g = finGrooves( along, w / 26.0, px );', `else ${lines}`],
    ['tone = 1.0 + g.x * uFinG.y;', 'tone = 1.0 + g.x * uFinG.y; bandLight = smoothstep( -0.65, 0.3, f );'],
    ['diffuseColor.rgb *= finTone;', `float bandEnd = ${ends ? 'smoothstep( 2.5, 7.3, abs( vFinP.x ) )' : '0.0'};
        diffuseColor.rgb *= finTone * mix( mix( vec3( ${dark.map(v => v.toFixed(3)).join(', ')} ) * ( 1.0 - 0.45 * bandEnd ), vec3( 1.0 ), pow( bandLight, 1.0 + 0.6 * bandEnd ) ), vec3( 1.0 ), finInk );`],
  ], report);
}
/** Graining that winds out from the middle at a steady lean to the radius (45 to 50 degrees on deck and rim [R]): `lines` grooves round.
 *  shade: a colour in GLSL for the slow light and dark round the calibre, from vec2 at (mm) and float far (mm from the middle); turn: a uniform
 *  with the angle the part has turned by, so the shade stays where the light is. */
function winding(kit, { lines, r, lean, even = false, shade, turn = { value: 0 }, report, ...o }) {
  const m = kit.snail({ arms: lines, twist: lines * Math.tan(lean * DEG) / (TAU * r), ...o });
  const cut = recut(m, `jlc-winding-${even}-${shade}`, [
    ['#include <common>', '#include <common>\nuniform float shadeTurn;'],
    ['diffuseColor.rgb *= finTone;', `{ float c = cos( shadeTurn ), s = sin( shadeTurn ), far = length( vFinP ); vec2 at = vec2( c * vFinP.x - s * vFinP.y, s * vFinP.x + c * vFinP.y );
      diffuseColor.rgb *= finTone * ( ${shade} ); }`],
    ['vec2 g = finGrooves( r, bandW / 14.0, px );', even ? 'vec2 g = vec2( cos( 6.2831853 * ph ) * 0.5, 0.0 );' : 'vec2 g = finNoiseRound( ph, arms ) + 0.8 * finNoiseRound( ph / 4.0, floor( arms / 4.0 ), 31.0 );'],
    ['er * g.y * uFinG.x', 'gn * g.y * uFinG.x'],
  ], report);
  const before = cut.onBeforeCompile;
  cut.onBeforeCompile = (shader, q) => { before.call(cut, shader, q); shader.uniforms.shadeTurn = turn; };
  return cut;
}

// ------------------------------------------------------------------------------------------------ the movement

export function buildMovement({ M, F, renderer, frozen, report }) {
  const aniso = renderer.capabilities.getMaxAnisotropy(), kit = makeFinishes(M);
  const group = new THREE.Group(), back = new THREE.Group();
  back.name = 'calibre 759'; back.rotation.y = Math.PI; group.add(back);

  // ---- materials
  const RHODIUM = 0xf3f4f5, ROSE = 0xf2ceb0;       // paler than they show: the picture's colour divided by the light that falls on them
  const mats = {
    stripes: lift(geneva(kit, { from: 0.86, to: 0.68, dark: [0.26, 0.26, 0.27], ends: true, dish: 0.05, relief: 0.05, tone: 0.16, color: RHODIUM, roughness: 0.3, anisotropy: 0.7, map: engraving(aniso), engrave: 0, report }), 0.5, 0.65),
    // light at the top and upper right, mid grey at both ends [R]
    deck: lift(winding(kit, { lines: 1500, r: 11.2, lean: 49, dish: 0.02, relief: 0.06, tone: 0.2, color: 0xfbfcfc, roughness: 0.32, anisotropy: 0.7, report,
      shade: 'vec3( mix( 0.3, 1.0, smoothstep( 0.15, 1.02, dot( at, vec2( 0.242, 0.970 ) ) / far ) ) )' }), 0.27, 0.4),
    perlage: lift(kit.perlage({ pitch: 0.62, spot: 0.52, dish: 0.03, color: 0x7d7f84, roughness: 0.38, anisotropy: 0.6 }), 0.25, 0.4),
    brushed: lift(kit.brushed({ angle: 72 * DEG, fine: 0.05, color: 0xdcdee0, roughness: 0.3 }), 0.4, 0.55),
    lever: lift(kit.brushed({ angle: -48 * DEG, fine: 0.045, color: 0xcfd1d4, roughness: 0.32 }), 0.45, 0.6),
    sunray: lift(kit.sunburst({ rays: 700, color: 0xdadcde, roughness: 0.3 }), 0.4, 0.5),
    gilt: lift(kit.grain({ color: 0xd9a55c, roughness: 0.3, fine: 0.05 }), 0.5, 0.6),
    grained: lift(F.blasted.clone(), 0.45, 0.55), white: lift(F.bright.clone(), 0.3, 0.72), polished: F.polished, shadow: F.shadow,
    gold: lift(new THREE.MeshPhysicalMaterial({ color: 0xeec07a, metalness: 1, roughness: 0.14 }), 0.3, 0.4),
    rose: lift(new THREE.MeshPhysicalMaterial({ color: 0xf0c8a6, metalness: 1, roughness: 0.13 }), 0.35, 0.45),
    blued: lift(new THREE.MeshPhysicalMaterial({ color: 0x5279a8, metalness: 1, roughness: 0.2, clearcoat: 0.4, clearcoatRoughness: 0.1 }), 0.5, 0.65),
    // the plates down between the levers, the drum the column wheel's pillars stand on, the round recess, the gap in the rotor's bearing
    depth: lift(F.blasted.clone(), 0.25, 0.4),
    drum: lift(kit.brushed({ angle: 20 * DEG, fine: 0.04, color: 0xa3a5a9, roughness: 0.34 }), 0.35, 0.5),
    dish: lift(new THREE.MeshPhysicalMaterial({ color: 0xdadcde, metalness: 1, roughness: 0.3 }), 0.35, 0.5),
    gap: lift(new THREE.MeshPhysicalMaterial({ color: 0x3c4452, metalness: 1, roughness: 0.36 }), 0.3, 0.45),
    ruby: kit.ruby,
  };
  mats.white.color.setHex(0xe9ebec); mats.depth.color.setHex(0x54565b);
  mats.ruby.color.setHex(0x5d3f55); mats.ruby.emissive.setHex(0x4c2d47);     // the stones are plum, not red [P]
  const rotorStripes = lift(geneva(kit, { from: 0.9, to: 0.38, dark: [0.28, 0.13, 0.13], rib: 0.092, dish: 0.05, relief: 0.1, tone: 0.3, color: ROSE, roughness: 0.27, anisotropy: 0.7, report }), 0.5, 0.65);
  // the rim: light at the lower left, dark towards the right end and along its outer edge, a thin bright line at its inner step [R]
  const rimTurn = { value: 0 }, RIM_SHADE = `mix( vec3( 0.48, 0.31, 0.24 ), vec3( 1.0 ), smoothstep( 0.0, 0.75, dot( at, vec2( -0.574, -0.819 ) ) / far ) )
    * mix( vec3( 1.0 ), vec3( 0.66, 0.5, 0.42 ), smoothstep( ${(D.rotorR - 0.34).toFixed(2)}, ${(D.rotorR - 0.07).toFixed(2)}, far ) )
    * mix( mix( 1.5, 0.6, smoothstep( ${(RIM_IN + 0.14).toFixed(3)}, ${(RIM_IN + 0.16).toFixed(3)}, far ) ), 1.0, smoothstep( ${(RIM_IN + 0.19).toFixed(3)}, ${(RIM_IN + 0.23).toFixed(3)}, far ) )`;
  const rotorRim = lift(winding(kit, { lines: 560, r: 11.8, lean: 45, even: true, shade: RIM_SHADE, turn: rimTurn, dish: 0.07, relief: 0, tone: 0.16, color: 0xf8d4b4, roughness: 0.3, anisotropy: 0.65, report }), 0.7, 0.75);
  const frost = lift(new THREE.MeshPhysicalMaterial({ color: 0xf0d7bd, metalness: 1, roughness: 0.46, normalMap: frosting() }), 0.45, 0.65);

  // ---- collecting the still parts by material
  const still = Object.fromEntries(Object.keys(mats).map(k => [k, []]));
  const put = (part, top, edge = 'polished') => { still[top].push(part.top); still[edge].push(part.edge); return part; };
  const fix = (c, r, z0, z1, deg, mat = 'polished', opt) => { const s = screw(c, r, z0, z1, deg, opt); still[mat].push(s.head);
    // the slot's floor is lit metal, dark only along its two walls [R]
    still[mat === 'blued' ? 'blued' : 'lever'].push(s.slot);
    const floor = z1 - Math.min(0.14, r * 0.32, (z1 - z0) * 0.8), half = r * (opt?.slot ?? 0.17), wall = Math.min(0.035, half * 0.4), long = Math.sqrt(r * r - half * half) * 0.97;
    for (const v of [half - wall, -half]) { const g = face([[-long, v], [long, v], [long, v + wall], [-long, v + wall]], floor + 0.012); g.rotateZ(deg * DEG); g.translate(c[0], c[1], 0); still.shadow.push(g); }
  };
  const stone = (c, r, z, opt) => { const j = jewel(c, r, z, { segs: 28, ...opt }); still.ruby.push(j.stone); if (j.pivot) still.polished.push(j.pivot); if (j.chaton) still.gold.push(j.chaton); };
  const pin = (c, r, z, depth = 0.3) => { const p = plate(circle(c, r, 24), { z0: z - depth, z1: z, bevel: 0.03 }); still.white.push(domed(p.top, c, r, 0.12)); still.polished.push(p.edge); };

  // ---- the floors: the mainplate, and the pit under the balance and the wheel beside it
  const pit = around([4.3, -4.2], [[BALANCE, 4.5], [THIRD, 3.05]]);
  const floor = face(circle([0, 0], EDGE, 120), H.pit);
  still.perlage.push(floor);
  const main = put(plate(circle([0, 0], EDGE, 120), { holes: [pit], z0: H.pit, z1: PLATE, bevel: 0, holeBevel: 0.06 }), 'perlage', 'depth');
  // a plain ring outside the plates, so a slanting look past the window's edge ends on metal [E]
  still.grained.push(turned([[EDGE - 0.02, H.pit - 0.05], [EDGE - 0.02, 2.53]], [0, 0], 96));
  still.grained.push(turned([[EDGE - 0.15, 2.5], [EDGE + 0.05, 2.55], [16.8, 2.55], [16.9, 1.2]], [0, 0], 96));

  // ---- the automatic bridge: grained deck, striped disc on two levels, the slope between them
  const PINS = [[-9.75, 6.75], [11.95, 0.63]], DARK_SCREW = [-7.55, 8.62], BIG_BLUE = [9.02, 5.72];
  put(plate(deckOutline(), { holes: [...PINS.map(c => circle(c, 0.31, 24)), circle(DARK_SCREW, 0.68), circle(BIG_BLUE, 0.69)], z0: 1.9, z1: DECK, bevel: 0.07, holeBevel: 0.035 }), 'deck', 'white');     // its cut-outs have a bright turned edge [R]
  for (const c of PINS) pin(c, 0.27, DECK + 0.01);
  for (const [c, r, deg, mat] of [[DARK_SCREW, 0.58, -76, 'grained'], [BIG_BLUE, 0.58, 72, 'blued']]) { still.grained.push(face(circle(c, 0.72), DECK - 0.13)); fix(c, r, DECK - 0.14, DECK + 0.02, deg, mat); }

  const JEWELS = [[-7.02, 0.02], [6.98, 0.02]], THROUGH = [[[-1.35, 8.8], 0.6], [[-2.35, 3.7], 0.6]];
  const BLUES = [[[-7.65, 4.8], 80], [[-4.57, 1.72], 78], [[1.65, 8.97], 58], [[7.53, 4.52], 90]], STUDS = [[-6.87, 3.98], [5.68, 5.97]], STONES = [[-2.2, 6.3], [3.52, 3.65]];
  const through = THROUGH.map(([c, r]) => circle(c, r));
  const bridge = bridgeOutline(), upper = upperOutline();
  put(plate(bridge, { holes: [...through, ...JEWELS.map(c => circle(c, 0.77, 40))], z0: H.bridgeFoot, z1: H.step, bevel: 0.06, holeBevel: 0.03 }), 'stripes');
  put(plate(upper, { holes: [...through, ...BLUES.map(([c]) => circle(c, 0.53)), ...STUDS.map(c => circle(c, 0.31, 24)), ...STONES.map(c => circle(c, 0.36, 24))], z0: H.step - 0.03, z1: BRIDGE, bevel: 0.045, holeBevel: 0.03 }), 'stripes');
  { // the slope of the step, grained
    const run = [...STEP, [9.52, 2.48]], n = run.length;
    still.grained.push(gridGeo(n, 4, (i, j, o) => {
      const a = run[Math.max(0, i - 1)], b = run[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [-0.02, 0.05, 0.29, 0.35][j];
      o[0] = run[i][0] + (b[1] - a[1]) / l * t; o[1] = run[i][1] - (b[0] - a[0]) / l * t; o[2] = [BRIDGE - 0.05, BRIDGE - 0.06, H.step + 0.02, H.step - 0.02][j];
    }, (i, j, o) => { o[0] = run[i][0]; o[1] = run[i][1] - j * 0.1; }, { flip: true }));
  }
  for (const [c, deg] of BLUES) fix(c, 0.49, H.step - 0.02, BRIDGE + 0.03, deg, 'blued');
  for (const c of STUDS) pin(c, 0.27, BRIDGE + 0.01, 0.2);
  for (const c of STONES) { stone(c, 0.34, BRIDGE - 0.01, { pivot: false }); still.white.push(turned([[0, BRIDGE - 0.03], [0.08, BRIDGE - 0.04], [0.13, BRIDGE - 0.08], [0.135, BRIDGE - 0.14]], c, 20)); }
  for (const c of JEWELS) {   // each deep in a dished seat
    still.grained.push(turned([[0, H.step - 0.4], [0.5, H.step - 0.4], [0.56, H.step - 0.38], [0.74, H.step - 0.06], [0.79, H.step - 0.05]], c));
    stone([c[0], c[1] - 0.1], 0.5, H.step - 0.2);
  }
  // what the two round holes and the one on the edge show: polished ends of levers and a screw, in the dark [R]
  fix(THROUGH[1][0], 0.66, 2.1, 2.45, -4, 'white', { slot: 0.13 });
  put(plate(circle([-1.12, 8.75], 0.42, 28), { z0: 1.9, z1: 2.3, bevel: 0.05 }), 'white');
  put(plate(soft([[-1.95, 8.9], [-1.4, 8.62], [-0.7, 8.3], [-0.8, 8.0], [-1.9, 8.0]], 2), { z0: 1.7, z1: 2.0, bevel: 0.04 }), 'white');
  put(plate(soft([[-5.9, 9.0], [-5.3, 9.0], [-4.85, 9.6], [-5.0, 9.95], [-6.0, 9.8]], 2), { z0: 1.7, z1: 2.1, bevel: 0.05 }), 'white');
  put(plate(soft([[-5.3, 8.65], [-4.75, 8.5], [-4.5, 8.95], [-5.0, 9.15]], 1), { z0: 1.6, z1: 1.9, bevel: 0.05 }), 'lever');

  // ---- case screws and the small screw at eleven, sunk in the deck's edge
  for (const { c, h, deg } of CASE_SCREWS) { fix(c, 0.96, h - 0.35, h, deg, 'white', { slot: 0.15, bevel: 0.09 }); still.polished.push(turned([[0.6, h - 0.34], [0.72, h - 0.36], [0.72, PLATE]], c, 28)); }
  fix([-4.32, 10.62], 0.45, 2.0, 2.42, -74, 'white'); pin([-3.5, 10.95], 0.2, 2.35);
  put(plate(circle([-4.1, 11.2], 1.5, 32), { z0: PLATE, z1: 1.75, bevel: 0.05 }), 'depth');

  // ---- left: the winding levers beside the bridge, with the gilt wheel's teeth between them [R]
  const LEV = [2.0, 2.18];
  put(plate(soft([[-11.86, 3.8, 1], [-10.92, 3.72, 1], [-11.16, 3.23], [-11.3, 2.44], [-11.28, 1.9], [-11.13, 1.22], [-11.38, 0.55], [-11.43, -0.16], [-11.43, -1.95, 1], [-12.05, -1.95, 1], [-12.22, -1.0], [-12.46, -0.1], [-12.62, 0.82], [-12.63, 1.14], [-12.4, 1.9], [-12.08, 3.09]], 2), { z0: LEV[0], z1: LEV[1], bevel: 0.05 }), 'white');
  put(plate(soft([[-10.29, 3.82, 1], [-9.21, 3.82, 1], [-8.8, 3.34], [-9.02, 2.44], [-9.26, 1.47], [-9.43, 0.71, 1], [-9.89, 1.11], [-10.12, 1.3], [-10.5, 1.9], [-10.62, 2.8]], 2), { z0: LEV[0], z1: LEV[1], bevel: 0.05 }), 'white');
  put(plate(soft([[-9.89, 0.76, 1], [-10.2, -0.16], [-10.26, -0.86], [-10.16, -1.5], [-9.75, -1.5], [-9.6, -1.1], [-9.9, -0.6], [-9.92, 0.1]], 2), { z0: LEV[0] - 0.1, z1: LEV[1] - 0.1, bevel: 0.04 }), 'white');
  fix([-11.87, 0.98], 0.66, LEV[1] - 0.05, LEV[1] + 0.16, 60, 'white', { slot: 0.09 });
  const bar = [2.3, 2.46], barAt = [-9.9, 2.93];
  put(plate([...arcTo(0.54, -17.6, 162.4, barAt, 10), [-11.38, 0.06], [-10.3, 0.06]], { holes: [circle(barAt, 0.3, 24)], z0: bar[0], z1: bar[1], bevel: 0.045 }), 'brushed');
  pin(barAt, 0.23, bar[1] - 0.02);
  { // the bar's end turns down and runs on under the rotor as a polished blade
    const path = [[0.1, 2.445], [-0.06, 2.44], [-0.2, 2.39], [-0.31, 2.29], [-0.37, 2.17], [-0.43, 2.07], [-0.55, 2.0], [-0.75, 1.97], [-1.2, 1.96], [-1.95, 1.96]];
    still.white.push(gridGeo(path.length, 5, (i, j, o) => { o[0] = [-11.4, -11.36, -10.84, -10.32, -10.28][j]; o[1] = path[i][0]; o[2] = path[i][1] - (j % 4 ? 0 : 0.04); }, (i, j, o) => { o[0] = j / 4; o[1] = path[i][0]; }, {}));
  }
  pin([-11.02, 2.9], 0.27, 1.95); pin([-11.0, 1.75], 0.45, 1.85); fix([-8.98, 3.6], 0.24, 2.2, 2.42, 20);
  put(plate(soft([[-12.8, 4.3], [-8.9, 4.3], [-8.9, -1.4], [-12.8, -1.4]], 1), { z0: PLATE, z1: 1.6, bevel: 0.05 }), 'depth');

  // ---- lower left: grained plate, striped chronograph bridge, the lever's bed and the round recess
  const well = wellOutline(), lowBlue = [-7.2, -9.05], lowDeck = lowDeckOutline(), lowLeft = lowerLeftOutline();
  const lowTop = put(plate(lowDeck, { holes: [well, circle(RECESS, 1.4, 48), circle(lowBlue, 0.69)], z0: PLATE, z1: H.lowDeck, bevel: 0.06, holeBevel: 0.05 }), 'deck').top;
  const leftTop = put(plate(lowLeft, { z0: H.lowDeck - 0.03, z1: H.low, bevel: 0.05 }), 'stripes').top;
  still.grained.push(face(circle(lowBlue, 0.72), H.lowDeck - 0.13)); fix(lowBlue, 0.58, H.lowDeck - 0.14, H.lowDeck + 0.02, 48, 'blued');
  still.grained.push(turned([[0, 1.42], [0.74, 1.42]], RECESS, 56)); still.dish.push(turned([[0.72, 1.415], [0.78, 1.44], [1.3, H.lowDeck - 0.09], [1.38, H.lowDeck - 0.045], [1.43, H.lowDeck - 0.03]], RECESS, 56));
  // the lever that reads the column wheel: a brushed plate on a big screw, and its long polished arm
  const YOKE = [1.95, 2.12], yoke = soft([[-4.36, -3.05], [-4.36, -2.3], [-4.12, -1.88], [-3.65, -1.78], [-3.22, -2.1], [-2.85, -2.7], [-2.2, -3.27], [-0.85, -4.72], [-0.52, -5.2], [-0.62, -5.7], [-1.05, -5.93], [-1.5, -5.86], [-2.22, -5.48], [-2.91, -4.96], [-3.5, -4.42], [-3.92, -3.85]], 2);
  put(plate(yoke, { holes: [circle([-3.77, -2.38], 0.25, 20), circle([-1.15, -5.3], 0.25, 20)], z0: YOKE[0], z1: YOKE[1], bevel: 0.045 }), 'lever');
  pin([-3.77, -2.38], 0.19, YOKE[1] - 0.03, 0.15); pin([-1.15, -5.3], 0.19, YOKE[1] - 0.03, 0.15);
  fix([-3.0, -3.42], 0.73, YOKE[1] - 0.02, YOKE[1] + 0.22, -5, 'white', { slot: 0.14, bevel: 0.07 });
  const arm = ribbon([[-4.1, -2.78], [-6.4, -3.42], [-8.9, -4.13], [-9.35, -4.15], [-9.62, -3.85]], [0.5, 0.36, 0.28, 0.24, 0.2]);
  put(plate(arm, { z0: 1.98, z1: 2.16, bevel: 0.035 }), 'white');
  pin([-9.28, -3.78], 0.22, 2.2, 0.8);
  // the column wheel: a ratchet of twelve, six pillars, a broad slotted screw
  {
    const [cx, cy] = COLUMN, move = g => { g.translate(cx, cy, 0); return g; };
    const parts = [plate(gearOutline(2.0, 12, 0.42, { club: true, phase: 0.1 }).map(p => [p[0], -p[1]]), { z0: 1.36, z1: 1.52, bevel: 0.03 })];
    for (let i = 0; i < 6; i++) {
      const a = 90 + 60 * i;
      parts.push(plate([...arcTo(1.58, a - 17, a + 17, [0, 0], 6), ...arcTo(0.98, a + 12, a - 12, [0, 0], 8)], { z0: 1.5, z1: 2.0, bevel: 0.05 }));
    }
    const drum = plate(circle([0, 0], 1.55, 48), { z0: 1.5, z1: 1.68, bevel: 0.03 }); still.drum.push(move(drum.top)); still.polished.push(move(drum.edge));
    for (const p of parts) { still.white.push(move(p.top)); still.polished.push(move(p.edge)); }
    still.shadow.push(face(circle(COLUMN, 0.96), 1.97));
    fix(COLUMN, 0.88, 1.96, 2.14, 14, 'white', { slot: 0.16, bevel: 0.06 });
    // the click that holds it, and the jumper's spring behind [R]
    put(plate(soft([[-5.75, -4.5, 1], [-5.2, -4.2], [-4.75, -4.35], [-4.85, -4.75], [-5.3, -4.8]], 1), { z0: 1.6, z1: 1.8, bevel: 0.03 }), 'white');
    put(plate(ribbon([[-8.6, -3.5], [-7.6, -3.35], [-6.3, -3.6], [-5.1, -4.25]], [0.12, 0.1, 0.1, 0.12]), { z0: 1.5, z1: 1.75, bevel: 0.02 }), 'polished');
  }

  // ---- lower right: the balance cock and its grained foot
  const cock = cockOutline(), cockDeck = cockDeckOutline(), SINKS = [[11.72, -1.4], [10.0, -6.35]], cockBlue = [10.2, -3.85];
  const cockTop = put(plate(cock, { z0: 1.9, z1: H.low, bevel: 0.05 }), 'stripes').top;
  const footTop = put(plate(cockDeck, { holes: [...SINKS.map(c => circle(c, 0.5)), circle(cockBlue, 0.7)], z0: 1.72, z1: H.lowDeck, bevel: 0.05, holeBevel: 0.04 }), 'deck').top;
  for (const c of SINKS) { still.grained.push(turned([[0.29, 1.5], [0.32, 1.56], [0.47, H.lowDeck - 0.1], [0.52, H.lowDeck - 0.06]], c)); still.shadow.push(face(circle(c, 0.33, 20), 1.48)); }
  still.grained.push(face(circle(cockBlue, 0.73), 1.76)); fix(cockBlue, 0.58, 1.76, H.lowDeck, -32, 'blued');
  put(plate([...arcTo(EDGE, -22, -12), ...arcTo(11.3, -12, -22)], { z0: PLATE, z1: 1.74, bevel: 0 }), 'grained', 'grained');
  // the dark grained block between the cock and the automatic bridge, over the third wheel
  put(plate(soft([[3.8, -0.6, 1], [3.95, -1.85], [4.6, -2.05], [5.6, -2.05], [6.9, -2.5], [8.0, -2.0], [8.4, -0.8, 1]], 2), { z0: PLATE, z1: 1.74, bevel: 0.05 }), 'grained', 'grained');
  // the seat, the index with its arm, and the shock setting: gilt cup, ruby, three-lobed spring
  const CK = [H.low + 0.02, H.low + 0.15];
  put(plate(circle(BALANCE, 1.64, 64), { holes: [circle(BALANCE, 0.9, 40)], z0: H.low - 0.1, z1: CK[0], bevel: 0.04 }), 'grained');
  {
    // the ring and its arm in one outline: the ring's far side, then out along the arm to its round end
    const dir = 233, tip = at(2.55, dir, BALANCE), side = Math.asin(0.6 / 1.28) / DEG;
    const o = [...arcTo(1.28, dir + side, dir + 360 - side, BALANCE, 5), ...arcTo(0.56, dir - 90, dir + 90, tip, 15)];
    put(plate(o, { holes: [circle(BALANCE, 0.95, 48)], z0: CK[0], z1: CK[1], bevel: 0.045 }), 'lever');
    fix(tip, 0.3, CK[1] - 0.02, CK[1] + 0.09, 55, 'white');
  }
  still.gold.push(turned([[0.5, H.low - 0.02], [0.56, H.low], [0.62, H.low + 0.07], [0.72, H.low + 0.07], [0.76, H.low + 0.02], [0.84, H.low + 0.04], [0.9, H.low + 0.12], [0.96, H.low + 0.12]], BALANCE, 48));
  stone(BALANCE, 0.55, H.low + 0.13, { pivot: false });
  {
    const lobe = (w) => Array.from({ length: 72 }, (_, i) => { const a = TAU * i / 72, r = 0.6 + 0.13 * Math.cos(3 * (a - 0.5)) + w; return [BALANCE[0] + r * Math.cos(a), BALANCE[1] + r * Math.sin(a)]; });
    put(plate(lobe(0.035), { holes: [lobe(-0.035)], z0: H.low + 0.12, z1: H.low + 0.17, bevel: 0.012 }), 'white');
    for (const k of [0, 1, 2]) put(plate(ribbon([at(0.68, 29 + 120 * k, BALANCE), at(0.88, 29 + 120 * k, BALANCE)], 0.15, 3), { z0: H.low + 0.08, z1: H.low + 0.2, bevel: 0.02 }), 'gold', 'gold');
  }
  // the polished blade that curves round the balance, with its screw
  put(plate([...arcTo(3.55, 106, 216, BALANCE), ...arcTo(4.35, 216, 106, BALANCE)], { z0: 1.55, z1: 1.85, bevel: 0.05 }), 'white');
  fix(at(3.95, 209, BALANCE), 0.36, 1.83, 1.96, 48, 'white');
  // the bridge over the escape wheel, brushed, with its jewel
  put(plate(soft([[2.0, -4.95], [2.2, -4.6], [2.9, -4.5], [4.2, -4.45], [6.2, -5.0], [6.4, -6.8], [4.6, -7.9], [3.4, -7.7], [3.28, -6.9], [3.05, -6.3], [2.75, -5.95], [2.35, -5.65]], 2), { holes: [circle(ESCAPE, 0.24, 20)], z0: 1.05, z1: 1.2, bevel: 0.05 }), 'brushed');
  stone(ESCAPE, 0.23, 1.19);
  put(plate(soft([[2.3, -8.6], [4.4, -8.3], [7.4, -8.9], [6.2, -10.1], [3.0, -10.1]], 2), { z0: H.pit, z1: 1.0, bevel: 0.05 }), 'depth');

  // ---- wheels that turn
  const turning = (c, name) => { const g = new THREE.Group(); g.position.set(c[0], c[1], 0); g.name = name; back.add(g); return g; };
  const third = turning(THIRD, 'third wheel'), escape = turning(ESCAPE, 'escape wheel'), winder = turning([-7.95, -0.1], 'winding wheel');
  { const w = wheel({ r: 2.82, teeth: 78, depth: 0.19, rim: 0.42, hub: 0.55, spokes: 5, spokeW: 0.3, z0: 0.93, z1: 1.03, bevel: 0.02 }); third.add(mesh(join([w.top, w.edge]), mats.gilt, 'third wheel')); }
  const ESCAPE_TEETH = 20;
  { const w = wheel({ r: 1.3, teeth: ESCAPE_TEETH, depth: 0.26, club: true, spokes: 4, rim: 0.12, hub: 0.3, spokeW: 0.13, z0: 0.8, z1: 0.88 }); escape.add(mesh(join([w.top, w.edge]), mats.drum, 'escape wheel')); }
  { // rounded teeth, about 0.52 apart where they show
    const n = 22, o = []; for (let i = 0; i < n * 10; i++) { const a = TAU * i / (n * 10), t = Math.cos(a * n); o.push([(1.7 + 0.22 * Math.sign(t) * Math.sqrt(Math.abs(t))) * Math.cos(a), (1.7 + 0.22 * Math.sign(t) * Math.sqrt(Math.abs(t))) * Math.sin(a)]); }
    const w = plate(o, { z0: 1.68, z1: 1.86, bevel: 0.03 }); winder.add(mesh(join([w.top, w.edge]), mats.gilt, 'winding wheel'));
  }

  // ---- the balance: two flared arms, a gilt rim, four little weights screwed through it, and its spring
  const balance = turning(BALANCE, 'balance');
  {
    const Z = [1.32, 1.6], rim = plate(circle([0, 0], 3.4, 120), { holes: [circle([0, 0], 3.12, 120)], z0: Z[0], z1: Z[1], bevel: 0.045 }), gold = [rim.top, rim.edge], dull = [], rose = [];
    for (const a of [70, 250]) {
      const t = at(1, a), n = [-t[1], t[0]], p = (u, v) => [t[0] * u + n[0] * v, t[1] * u + n[1] * v];
      const o = plate(soft([p(0.1, 0.24), p(1.3, 0.2), p(2.3, 0.24), p(2.8, 0.42), p(3.2, 0.75), p(3.2, -0.75), p(2.8, -0.42), p(2.3, -0.24), p(1.3, -0.2), p(0.1, -0.24)], 2), { z0: 1.4, z1: 1.52, bevel: 0.03 });
      dull.push(o.top); gold.push(o.edge);
      const stud = plate(circle(p(2.72, 0), 0.09, 16), { z0: 1.5, z1: 1.55, bevel: 0.015 }); gold.push(stud.top, stud.edge);
    }
    const hub = plate(circle([0, 0], 0.42, 28), { z0: 1.4, z1: 1.66, bevel: 0.03 }); gold.push(hub.top, hub.edge);
    for (let k = 0; k < 4; k++) {
      const a = (118 + 90 * k) * DEG, box = new THREE.BoxGeometry(0.26, 0.3, 0.2), cone = new THREE.ConeGeometry(0.09, 0.42, 12);
      box.translate(3.52, 0, 1.46); box.rotateZ(a); cone.rotateZ(Math.PI / 2); cone.translate(2.92, 0, 1.46); cone.rotateZ(a); rose.push(box, cone);
    }
    balance.add(mesh(join(gold), mats.gold, 'balance rim'), mesh(join(dull), mats.gilt, 'balance arms'), mesh(join(rose), mats.rose, 'balance weights'));
  }
  const spring = hairspring({ r0: 0.46, r1: 1.98, turns: 11, width: 0.03, height: 0.11, z: 1.7, color: 0x9ea3ab, segs: 32 });
  spring.position.set(BALANCE[0], BALANCE[1], 0); spring.rotation.z = 233 * DEG;
  spring.geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(spring.geometry.attributes.position.count * 2), 2));
  back.add(spring);

  // ---- the bearing's middle: it is fixed to the bridge, and only the rotor's ring turns round it
  {
    const spots = [90, 210, 330].map(a => at(1.16, a)), z = ROTOR[1];      // 0.2 of air under the glass
    const disc = plate(circle([0, 0], 2.33, 96), { holes: [circle([0, 0], 0.55, 36), ...spots.map(c => circle(c, 0.555, 32))], z0: ROTOR[0], z1: z, bevel: 0.06, holeBevel: 0.035 });
    put(disc, 'sunray');
    spots.forEach((c, i) => fix(c, 0.505, z - 0.2, z - 0.01, [-26, 64, 27][i], 'white', { slot: 0.13 }));
    still.gap.push(face(circle([0, 0], 2.3, 64), z - 0.24));
    stone([0, 0], 0.44, z - 0.16);
    still.grained.push(turned([[2.2, BRIDGE - 0.1], [2.2, ROTOR[0] + 0.1]].reverse(), [0, 0], 64));
  }

  // ---- the still meshes
  const fixed = new THREE.Group(); fixed.name = 'plates and bridges'; back.add(fixed);
  for (const [k, list] of Object.entries(still)) if (list.length) fixed.add(mesh(join(list), mats[k], `movement ${k}`));

  // ---- shade
  const lay = (tops, shapes, name, o, parent = back) => { const g = join(tops.map(t => t.clone())); g.translate(0, 0, 0.014); const m = mesh(g, dusk(shapes, aniso, o), name); m.castShadow = m.receiveShadow = false; m.renderOrder = 2; parent.add(m); return m; };
  const deckShape = deckOutline();
  // the floors lie in the dark, darker still along whatever stands over them, so the wheels and screws stand out [R]
  const all = circle([0, 0], EDGE, 96);
  lay([floor], [all, bridge, cock, lowDeck, cockDeck, circle(THIRD, 2.8, 48), circle(ESCAPE, 1.3), deckShape], 'shade in the pit', { dark: 0.42, blur: 0.3 });
  lay([main.top], [all, bridge, deckShape, lowLeft, circle(COLUMN, 1.9)], 'shade on the mainplate', { dark: 0.44, blur: 0.25 });
  lay([lowTop, leftTop], [bridge, yoke, arm], 'shade on the lower left', { dark: 0.55, blur: 0.13 });
  lay([cockTop, footTop], [bridge, deckShape, circle(BALANCE, 1.62, 40)], 'shade on the cock', { dark: 0.5, blur: 0.13 });

  // ---- the rotor
  const rotor = new THREE.Group(); rotor.name = 'rotor'; back.add(rotor);
  {
    const [z0, z1] = ROTOR, edge = [], striped = [], body = small(rotorOutline()), frostO = small(frostOutline());
    const bore = 2.98 * K;
    const main_ = plate(body, { holes: [circle([0, 0], bore, 96), frostO], z0, z1, bevel: 0.075, holeBevel: 0.025 });
    striped.push(main_.top); edge.push(main_.edge);
    const open = small(soft(OPEN, 2)), slot = small(soft([...SLOT, ...mirror(SLOT)], 2));
    const band = plate(small(frostOutline()).map(p => [p[0] * 1.004, p[1] * 1.004]), { holes: [open, mirror(open), slot], z0, z1: z1 - 0.05, bevel: 0, holeBevel: 0.035 });
    edge.push(band.edge);
    const letter = small(roundPoly(LETTER.map(p => [p[0], p[1], 0.03]), 0.03, 2));
    for (const o of [letter, mirror(letter)]) { const p = plate(o, { z0: z1 - 0.15, z1, bevel: 0.022 }); striped.push(p.top); edge.push(p.edge); }
    // the heavy rim: thicker, its top leaning outwards a little, a polished line where it meets the plate
    const a0 = ROTOR_END * DEG, a1 = (540 - ROTOR_END) * DEG, n = 200, R = D.rotorR;
    const sweep = (prof) => gridGeo(prof.length, n + 1, (i, j, o) => { const a = a0 + (a1 - a0) * j / n; o[0] = prof[i][0] * Math.cos(a); o[1] = prof[i][0] * Math.sin(a); o[2] = prof[i][1]; }, (i, j, o) => { const a = a0 + (a1 - a0) * j / n; o[0] = prof[i][0] * Math.cos(a); o[1] = prof[i][0] * Math.sin(a); });
    const top = [[RIM_IN + 0.09, z1 - 0.03], [R - 0.07, z1 - 0.08]];
    rotor.add(mesh(sweep(top), rotorRim, 'rotor rim'));
    for (const run of [[[RIM_IN - 0.02, z1 - 0.1], [RIM_IN + 0.03, z1 - 0.06], [RIM_IN + 0.09, z1 - 0.03]], [[R - 0.07, z1 - 0.08], [R - 0.02, z1 - 0.11], [R, z1 - 0.17]], [[R, z1 - 0.17], [R, RIM_LOW]], [[RIM_IN - 0.02, RIM_LOW], [RIM_IN - 0.02, z1 - 0.1]]]) edge.push(sweep(run));
    // its two ends
    const cap = [[RIM_IN - 0.02, RIM_LOW], [R, RIM_LOW], [R, z1 - 0.17], [R - 0.07, z1 - 0.08], [RIM_IN + 0.09, z1 - 0.03], [RIM_IN - 0.02, z1 - 0.1]];
    for (const [a, out] of [[a0, 1], [a1, -1]]) {
      const P = [], N = [], U = [], v = q => { P.push(q[0] * Math.cos(a), q[0] * Math.sin(a), q[1]); N.push(out * Math.sin(a), -out * Math.cos(a), 0); U.push(q[0], q[1]); };
      for (let i = 1; i + 1 < cap.length; i++) for (const q of out > 0 ? [cap[0], cap[i], cap[i + 1]] : [cap[0], cap[i + 1], cap[i]]) v(q);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); edge.push(g);
    }
    // the bearing's outer ring: a gold lip, a crenellated steel ring, seven balls in the dark between it and the middle [R]
    edge.push(turned([[2.78, z1 - 0.12], [2.84, z1 - 0.03], [2.9, z1 - 0.02], [2.97, z1 - 0.06]], [0, 0], 96));
    const teeth = 14, race = []; for (let i = 0; i < teeth; i++) { const a = 360 / teeth * i; race.push(...arcTo(2.8, a, a + 17, [0, 0], 4), ...arcTo(2.72, a + 18, a + 24.5, [0, 0], 4)); }
    const ring = plate(race, { holes: [circle([0, 0], 2.6, 96)], z0: z0 - 0.05, z1: z1 - 0.02, bevel: 0.03, holeBevel: 0.04 });
    const balls = [], dark = [face(circle([0, 0], 2.8, 72), z0 + 0.12, [circle([0, 0], 2.3, 72)])];
    for (let i = 0; i < 7; i++) { const b = new THREE.SphereGeometry(0.115, 14, 10), c = at(2.465, 5 + 360 / 7 * i); b.translate(c[0], c[1], z1 - 0.18); balls.push(b); }
    rotor.add(mesh(join(striped), rotorStripes, 'rotor stripes'), mesh(join(edge), mats.rose, 'rotor edges'), mesh(band.top, frost, 'rotor frosting'), mesh(join([ring.top, ring.edge, ...balls]), F.polished, 'rotor bearing'), mesh(join(dark), mats.gap, 'rotor bearing gap'));
    // its own shade just under it, inside the rim: a soft edge along the metal, the openings clear
    const under = plate(circle([0, 0], RIM_IN - 0.1, 96), { z0: 3.2, z1: 3.21, bevel: 0 }).top;
    lay([under], [{ outline: body, open: [open, mirror(open), slot] }], 'rotor shade', { dark: 0.5, blur: 0.16 }, rotor);
  }

  // ---- motion
  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: 0, pull: 34, drag: 1.5, rotor, clear: 220, bare: [] });
  const AMPLITUDE = 2.4;            // [E] the balance swings about 140 degrees either side
  const tick = (date, dt, camera) => {
    const b = beat(date, 4), ms = date.getTime();      // 28,800 beats an hour [M]
    balance.rotation.z = AMPLITUDE * b.swing;
    spring.userData.wind(AMPLITUDE * b.swing);
    escape.rotation.z = -((b.beats % (ESCAPE_TEETH * 2)) - 1 + b.step) * (TAU / (ESCAPE_TEETH * 2));
    third.rotation.z = TAU * (((ms % 450000) + 450000) % 450000) / 450000;
    const a = hang.step(dt, camera, back, frozen);
    rotor.rotation.z = rimTurn.value = a;
    winder.rotation.z = 0.02 - 1.6 * a;
  };
  return { group, tick, spin: (v) => hang.kick(v), dispose() { for (const m of [kit.gold, kit.rose, kit.blued, kit.shadow]) m.dispose(); } };
}
