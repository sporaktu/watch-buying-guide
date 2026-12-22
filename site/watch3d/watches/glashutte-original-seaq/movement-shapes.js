// Calibre 39-11 as outlines: where everything lies that shows through the sapphire back. Plain data and the small tools
// that shape it, no three.js, so that the same outlines can be drawn over the photographs to check them.
// Millimetres from the watch's axis, as you look at the back with 12 up: x to the right, y up, the crown at 9 o'clock.
// Read off three press pictures of the sapphire back, straightened on the rotor's own screws and put into one plan
// (NOTES.md, "How the movement was measured"). The scale is the rotor's radius, 12.75 [E]; everything else is in
// proportion to it. The rotor has a frame of its own: its weight toward +x.

export const TAU = Math.PI * 2, DEG = Math.PI / 180;
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const ring = (r, at = [0, 0], n = 48) => Array.from({ length: n }, (_, i) => [at[0] + r * Math.cos(TAU * i / n), at[1] + r * Math.sin(TAU * i / n)]);
/** Points on a circle from one angle to another, degrees anticlockwise from +x. */
export const arcPts = (r, a0, a1, at = [0, 0], step = 3) => {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / step));
  return Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [at[0] + r * Math.cos(a), at[1] + r * Math.sin(a)]; });
};
/** A smooth curve through points, `n` steps from one to the next. Open: the ends are points of the curve. */
export function curve(p, n = 6) {
  const out = [], at = (i) => p[Math.min(p.length - 1, Math.max(0, i))];
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
    }
  }
  out.push(p[p.length - 1].slice(0, 2));
  return out;
}
/** Corners [x, y, r] rounded by r; [x, y] left sharp. */
export function rounded(p, n = 5) {
  const out = [];
  p.forEach((c, i) => {
    const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length], r = c[2] || 0;
    if (!r) { out.push([c[0], c[1]]); return; }
    const u = [a[0] - c[0], a[1] - c[1]], v = [b[0] - c[0], b[1] - c[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    const half = Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / lu / lv))) / 2, d = Math.min(r / Math.tan(half), lu * 0.49, lv * 0.49);
    const s = [c[0] + u[0] / lu * d, c[1] + u[1] / lu * d], e = [c[0] + v[0] / lv * d, c[1] + v[1] / lv * d];
    for (let k = 0; k <= n; k++) { const t = k / n; out.push([0, 1].map(j => (1 - t) * (1 - t) * s[j] + 2 * t * (1 - t) * c[j] + t * t * e[j])); }
  });
  return out;
}
const area = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
export const ccw = (l) => (area(l) < 0 ? l.slice().reverse() : l);
/** The outline with a circle taken out of its edge (`out` false) or added to it (`out` true). */
export function bite(poly, c, r, out = false) {
  const l = [], p = ccw(poly);
  p.forEach((a, i) => { const b = p[(i + 1) % p.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05)); for (let k = 0; k < n; k++) l.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });
  const within = l.map(q => Math.hypot(q[0] - c[0], q[1] - c[1]) < r), n = l.length;
  let s = within.findIndex((w, i) => w && !within[(i + n - 1) % n]);
  if (s < 0) return poly;
  let e = s; while (within[(e + 1) % n]) e++;
  const A = l[(s + n - 1) % n], B = l[(e + 1) % n], ang = (q) => Math.atan2(q[1] - c[1], q[0] - c[0]) / DEG;
  let a0 = ang(A), a1 = ang(B);
  if (out) { while (a1 < a0) a1 += 360; } else { while (a1 > a0) a1 -= 360; }
  const keep = []; for (let i = e + 1; i <= s + n - 1; i++) keep.push(l[i % n]);
  // thin the points that lie on straight stretches again
  const slim = keep.filter((q, i) => { const u = keep[i - 1], v = keep[i + 1]; return !u || !v || Math.abs((q[0] - u[0]) * (v[1] - u[1]) - (q[1] - u[1]) * (v[0] - u[0])) > 1e-7; });
  return [...slim, ...arcPts(r, a0, a1, c, 9).slice(1, -1)];
}
/** A bar along a line of points, `w` wide (one figure, or one for each point), with round ends. */
export function ribbon(p, w, cap = 6) {
  const L = [], R = [], h = (i) => (Array.isArray(w) ? w[i] : w) / 2, dir = p.map((_, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  p.forEach((q, i) => { const t = dir[i]; L.push([q[0] - t[1] * h(i), q[1] + t[0] * h(i)]); R.push([q[0] + t[1] * h(i), q[1] - t[0] * h(i)]); });
  const end = (q, t, r) => Array.from({ length: cap - 1 }, (_, k) => { const f = Math.PI * (k + 1) / cap; return [q[0] + r * (Math.cos(f) * t[1] + Math.sin(f) * t[0]), q[1] + r * (-Math.cos(f) * t[0] + Math.sin(f) * t[1])]; });
  const n = p.length - 1;
  return [...R, ...end(p[n], dir[n], h(n)), ...L.reverse(), ...end(p[0], [-dir[0][0], -dir[0][1]], h(0))];
}

// --- where things are ----------------------------------------------------------------------------------------------------
export const AT = {
  balance: [0.87, 7.22],
  ratchet: [-8.1, 0.06],          // the big screw with three slots, and the wheel under the plate that shows past its edge
  hole: [-5.95, 1.87],
  screwB: [-4.64, -3.57], screwA: [-6.11, -7.06], screwE: [-8.21, 4.62], screwF: [8.26, -3.16], screwW: [7.14, 5.9],
  screwS: [-7.13, 7.87],          // stands in the cock's edge
  winder: [5.0, -0.52],           // the automatic's wheel, in its gold chaton
  pinion: [7.65, 0.85],
  jewels: [[4.6, -4.47], [2.1, -6.24]],
  pallet: [-0.73, 4.72], escape: [-1.75, 3.1],
  fourth: [3.3, 3.2],             // the gilt wheel seen between cock and plate
  barrel: [-1.55, -6.95],
  snail: [-12.6, 8.2],            // what the fine rings on the rim plates are centred on
};
export const R = { rotor: 12.75, weight: 11.12, hub: 3.2, plate: 10.05, rimIn: 10.8, rimOut: 13.15, barrel: 5.95, balance: 5.2, ratchet: 2.85, winder: 3.05, inside: 13.35 };
export const STRIPE = { width: 1.82, plate: 19.5 };   // mm; degrees from +x on the plates. On the rotor they run along its axis.

// --- three-quarter plate and balance cock --------------------------------------------------------------------------------
const lug = (c, a0, a1) => arcPts(1.02, a0, a1, c, 8);
const CUT = [[-7.2, 4.78], [-6.5, 4.22], [-5.5, 3.8], [-4.5, 3.55], [-3.5, 3.4], [-2.5, 3.33], [-1.2, 3.31], [0, 3.3], [1, 3.3], [2.1, 3.38], [3, 3.72], [4, 4.28], [4.9, 4.92], [5.6, 5.45], [6.15, 5.7]];
export const PLATE = ccw([...lug(AT.screwE, 212, 12), ...curve(CUT, 5), ...lug(AT.screwW, 186, -10), ...arcPts(R.plate, 32.5, -200.5, [-0.05, 0.05])]);
/** The plate's upper storey: the three screws at its edge stand in round bites, on the lower one. */
export const PLATE_UPPER = [AT.screwE, AT.screwW, AT.screwA].reduce((p, c) => bite(p, c, c === AT.screwA ? 0.98 : 1.04), PLATE);
export const WINDER_WELL = bite(ring(3.25, AT.winder, 96), AT.pinion, 0.62, true);
export const COCK = ccw(bite([
  ...curve([[-8.72, 5.98], [-8.15, 6.6], [-7.5, 7.22], [-6.5, 8.12], [-5.6, 8.72], [-4.8, 9.2], [-4.15, 9.55]], 4),
  ...curve([[-3.98, 9.12], [-3.5, 8.82], [-2.9, 8.66], [-2.2, 8.62], [-1.4, 8.8], [-0.85, 9.12], [-0.2, 9.38], [0.6, 9.5], [1.4, 9.38], [2.05, 9.02], [2.45, 8.4], [2.55, 7.4], [2.3, 6.5], [1.7, 5.85], [0.9, 5.52], [0.1, 5.44], [-0.8, 5.5],
    [-2, 5.32], [-3.5, 5.07], [-4.9, 4.82], [-5.8, 4.8], [-6.5, 5.06], [-7, 5.44], [-7.5, 5.76]], 4),
], AT.screwS, 0.84));

// --- regulator, on the cock ----------------------------------------------------------------------------------------------
export const INDEX_ANGLE = 187;     // the index arm, from the balance's centre
const polar = (r, a, c = AT.balance) => [c[0] + r * Math.cos(a * DEG), c[1] + r * Math.sin(a * DEG)];
export const INDEX = [...arcPts(1.75, INDEX_ANGLE + 14, INDEX_ANGLE + 346, AT.balance, 6), polar(2.0, INDEX_ANGLE - 7), polar(5.45, INDEX_ANGLE - 1), polar(5.45, INDEX_ANGLE + 1), polar(2.0, INDEX_ANGLE + 7)];
export const STUD_ANGLE = -25.6;
export const STUD = [...arcPts(1.86, STUD_ANGLE + 14, STUD_ANGLE - 14, AT.balance, 7).reverse(), ...arcPts(0.43, STUD_ANGLE + 90, STUD_ANGLE - 90, polar(3.2, STUD_ANGLE), 15)];
export const STUD_PINS = [polar(2.45, STUD_ANGLE - 1), polar(3.1, STUD_ANGLE - 1)];
/** The swan neck: a block under two screws that runs out into the bent spring; the spring's end leans on the index. */
const NECK = curve([[-4.45, 8.12], [-5.2, 8.0], [-6.0, 7.55], [-6.6, 6.95], [-6.81, 6.3], [-6.55, 5.65], [-5.95, 5.25], [-5.2, 5.2], [-4.45, 5.6], [-3.6, 6.15], [-2.85, 6.4], [-2.2, 6.25], [-1.72, 5.88], [-1.45, 5.45]], 5);
export const SWAN = ribbon(NECK, NECK.map((_, i) => { const t = i / (NECK.length - 1); return t < 0.7 ? 0.52 - 0.1 * t : 0.45 - 1.05 * (t - 0.7); }));
export const SWAN_BLOCK = rounded([[-4.75, 8.45], [-3.6, 8.62, 0.4], [-1.75, 8.62], [-1.0, 8.95, 0.1], [-1.12, 8.3], [-1.3, 7.78, 0.15], [-3.3, 7.62, 0.5], [-4.4, 7.85, 0.4]]);
export const SWAN_SCREWS = [[-3.72, 8.2], [-1.95, 8.25]];
export const SCALE = { r0: 4.95, r1: 5.65, a0: 157, a1: 204, ticks: 10, slant: 3.2 };   // two gilt arcs with strokes between
export const SCALE_LETTERS = [['N', [-4.98, 7.25]], ['V', [-4.98, 5.9]]];                // their tops point away from the balance

// --- the plates round the rim, a storey lower ------------------------------------------------------------------------------
export const RIM_LEFT = ccw([...arcPts(R.rimOut, 134, 151.5), ...curve([[-11.45, 6.35], [-11.25, 5.9], [-10.8, 5.55], [-10.2, 5.4], [-9.55, 5.6], [-9.05, 6.05]], 4), ...curve([[-8.4, 6.75], [-7.4, 7.7], [-6.4, 8.42], [-5.2, 9.12], [-4.3, 9.62], [-3.98, 10.1], [-3.92, 10.7], [-4.1, 11.25], [-4.6, 11.7], [-5.3, 11.86], [-6.2, 11.58]], 4), ...arcPts(R.rimOut, 118, 134)]);
export const RIM_LOW = ccw([...arcPts(R.rimOut, 167, 212), ...curve([[-10.65, -7.7], [-10.2, -8.12], [-9.65, -8.24], [-9.12, -8.05], [-8.7, -7.72], [-8.3, -7.5], [-7.95, -7.36]], 4), ...arcPts(R.rimIn, 221, 165.5), ...curve([[-10.75, 3.02], [-11.3, 3.2], [-12.2, 3.18]], 4)]);
export const RIM_RIGHT = ccw([...arcPts(1.28, 210, 60, [8.1, 9.1], 10), ...arcPts(R.rimOut, 40, -66), ...arcPts(R.rimIn, -66, 41)]);
export const PINS = [[-4.97, 10.26], [-9.91, 6.43], [-11.82, 1.55], [-10.33, -7.09], [10.0, 5.4]];
export const RIM_SCREWS = [[[-12.12, -3.72], 0.74, 17], [[-11.08, -5.5], 0.6, -63], [[8.1, 9.1], 0.66, -40], [[11.5, 4.1], 0.72, 14]];   // centre, radius, slot
export const EIGHT = bite(ring(0.72, [-11.3, 4.42], 40), [-12.1, 3.78], 0.66, true);

// --- rotor, weight toward +x -----------------------------------------------------------------------------------------------
export const ROTOR_REST = -97;      // degrees: how it hangs in the maker's own picture
const both = (half) => [...half, ...half.map(p => [p[0], -p[1], p[2]]).reverse()];
const EDGE = [[2.0, 11.0], [1.55, 10.9], [1.12, 10.5], [1.02, 10.08], [1.18, 9.52], [1.36, 8.9], [1.46, 8.2], [1.47, 7.5], [1.4, 6.65], [1.2, 5.92], [0.88, 5.15], [0.32, 4.32], [-0.42, 3.55], [-1.28, 2.93]];
/** The skeletonised plate: its rim, the two lobes and the round hub. */
export const ROTOR = ccw([...curve(EDGE, 4), ...arcPts(R.hub, 113.5, 246.5), ...curve(EDGE.map(p => [p[0], -p[1]]).reverse(), 4), ...arcPts(R.weight, -79.7, 79.7)]);
export const WEIGHT = ccw([...arcPts(R.rotor, -80.8, 80.8, [0, 0], 2), ...arcPts(R.weight + 0.02, 79.6, -79.6, [0, 0], 2)]);
export const ROTOR_SCREWS = [71.7, 23.6, -23.6, -71.7].map(a => [10.35 * Math.cos(a * DEG), 10.35 * Math.sin(a * DEG)]);
export const ROTOR_SLOTS = [6.5, -10.5, 7, -2];   // how each one's slot lies, degrees in the rotor's frame [R, the maker's picture]
const G = [   // the upper letter, in the rotor's frame, from the outer end of its left arm
  [3.9, 6.02], [4.05, 6.02], [4.42, 5.42, 0.15], [4.3, 5.02, 0.2], [3.86, 4.5, 0.15], [3.74, 4.2], [3.74, 2.42, 0.22], [3.98, 2.24, 0.15], [6.4, 2.24, 0.22], [6.7, 2.5, 0.15], [6.68, 4.0, 0.1],
  [6.52, 4.3, 0.12], [6.28, 4.22, 0.2], [5.85, 3.74, 0.2], [5.45, 3.7, 0.2], [5.05, 4.25, 0.2], [4.98, 4.66, 0.2], [5.78, 5.82, 0.1], [5.9, 6.05], [6.78, 6.05], [7.48, 5.24], [7.5, 1.78], [6.77, 0.84], [3.63, 0.84], [2.93, 1.78], [2.92, 5.1],
];
const DOWN = (l) => l.map(p => [p[0], -p[1], p[2]]).reverse();
export const LETTERS = [ccw(rounded(G)), ccw(rounded(DOWN(G)))];
/** Its openings: over each letter and into it, beside it to the hub, beside it to the rim, and the one between the two. */
const OVER = [[2.62, 6.72, 0.12], [2.64, 8.3, 0.1], [2.8, 8.72, 0.3], [3.4, 8.9, 0.35], [4.2, 8.62], [5.2, 8.08], [6.15, 7.36], [7.0, 6.42, 0.12], [6.95, 6.12, 0.1], [6.78, 6.05], [5.9, 6.05], [5.78, 5.82, 0.1], [4.98, 4.66, 0.2], [5.05, 4.25, 0.2], [5.45, 3.7, 0.2], [5.85, 3.74, 0.2], [6.28, 4.22, 0.2], [6.52, 4.3, 0.12], [6.68, 4.0, 0.1], [6.7, 2.5, 0.15], [6.4, 2.24, 0.22], [3.98, 2.24, 0.15], [3.74, 2.42, 0.22], [3.74, 4.2], [3.86, 4.5, 0.15], [4.3, 5.02, 0.2], [4.42, 5.42, 0.15], [4.05, 6.02], [3.5, 6.28], [2.9, 6.5]];
const HUBSIDE = [[2.2, 5.32, 0.15], [2.5, 5.48, 0.1], [2.76, 5.38, 0.1], [2.92, 5.1], [2.93, 1.78], [2.66, 1.42, 0.05], [2.25, 1.8], [1.72, 2.28], [1.3, 2.54], [0.9, 2.8, 0.05], [0.96, 3.1, 0.08], [1.52, 3.78], [1.95, 4.7]];
const RIMSIDE = [[7.48, 5.14], [7.68, 5.36, 0.1], [7.92, 5.36, 0.15], [8.12, 5.06], [8.55, 4.2], [8.96, 3.2], [9.26, 2.2], [9.4, 1.62, 0.2], [9.24, 1.18, 0.2], [8.62, 1.2, 0.3], [7.9, 1.5, 0.1], [7.5, 1.78]];
const MIDDLE = both([[3.02, 0.02], [3.12, 0.34], [3.38, 0.6, 0.05], [3.63, 0.84], [6.77, 0.84], [7.05, 0.72, 0.1], [7.45, 0.52, 0.1], [8.05, 0.22, 0.12]]);
export const OPENINGS = [OVER, HUBSIDE, RIMSIDE].flatMap(l => [rounded(l), rounded(DOWN(l))]).concat([rounded(MIDDLE)]);

/** The polished flats between a letter's four corners and the plate: outline, and which way each leans. */
export const CHAMFERS = [
  [[[2.92, 5.1], [3.9, 6.02], [3.5, 6.28], [2.62, 5.44]], [-0.3, 0.32]], [[[6.78, 6.05], [7.48, 5.24], [7.7, 5.42], [6.98, 6.2]], [0.32, 0.3]],
  [[[2.93, 1.78], [2.66, 1.42], [3.38, 0.6], [3.63, 0.84]], [-0.32, -0.3]], [[[6.77, 0.84], [7.05, 0.7], [7.86, 1.5], [7.5, 1.78]], [0.32, -0.3]],
];

// --- the engraving on the plate --------------------------------------------------------------------------------------------
// A line of letters: along a straight line from `at` at `deg`, or round a circle about `c` of radius r from clock angle a0 to a1.
export const WORDS = {
  number: { text: '№108486', cap: 0.62, along: curve([[-7.3, 3.9], [-6.5, 3.32], [-5.6, 2.94], [-4.6, 2.66], [-3.4, 2.44]], 8) },
  jewels: { text: '25 JEWELS', cap: 0.6, along: curve([[2.54, 2.28], [3.56, 2.84], [4.66, 3.62], [5.7, 4.52], [6.4, 5.14]], 8) },
  origin: { text: 'MADE IN GERMANY', cap: 0.55, along: arcPts(8.62, 33, -14.5, [0, 0], 2) },
  script: { at: [-2.12, -6.92], deg: 160.8, k: 0.97 },
  original: { at: [-1.88, -5.38], deg: 162.6, k: 1.06 },
};
