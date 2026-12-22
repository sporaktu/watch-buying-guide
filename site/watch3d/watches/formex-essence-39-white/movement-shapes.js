// The Sellita SW200-2 with Formex's rotor as outlines: where everything lies that shows through the back glass. Plain data
// and the small tools that shape it, no three.js, so the same outlines can be drawn over the photographs to check them.
//
// Millimetres from the movement's axis as you look at the back with 12 up: x to the right, y up, the crown at the LEFT. The
// watch's own x is minus this x. A pixel of rectback.png (36.9 px/mm, middle at (960, 960)) is x = (px - 960) / 36.9,
// y = (960 - py) / 36.9 on the back plate; what lies above or below the plate is shifted there. So each outline was traced on
// three pictures (Monochrome 6, the maker's, Fratello 12) whose cameras were fitted to the back's screws and pins, flattened
// at the part's own height. Heights z are toward the reader, in the back's frame (minus the watch's z): how far a part moves
// between the three pictures gives its height against the rotor's boss to about 0.1. [E] marks what no picture settles.

export const TAU = Math.PI * 2, DEG = Math.PI / 180;
export const ring = (r, at = [0, 0], n = 48, a0 = 0) => Array.from({ length: n }, (_, i) => [at[0] + r * Math.cos(a0 + TAU * i / n), at[1] + r * Math.sin(a0 + TAU * i / n)]);
/** Points on a circle from one angle to another, degrees anticlockwise from +x. */
export const arcPts = (r, a0, a1, at = [0, 0], step = 3) => {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / step));
  return Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [at[0] + r * Math.cos(a), at[1] + r * Math.sin(a)]; });
};
const area = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
export const ccw = (l) => (area(l) < 0 ? l.slice().reverse() : l);
/** A smooth closed curve through a few points (Catmull-Rom). */
export function smooth(p, n = 5) {
  const m = p.length, out = [];
  for (let i = 0; i < m; i++) {
    const [a, b, c, d] = [p[(i + m - 1) % m], p[i], p[(i + 1) % m], p[(i + 2) % m]];
    for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); }
  }
  return out;
}
/** Closed outline whose corners [x, y, r] are rounded with radius r; [x, y] stays as it is. */
export function rounded(p, step = 15) {
  const out = [];
  p.forEach((c, i) => {
    const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length];
    if (!c[2]) { out.push([c[0], c[1]]); return; }
    const u = [a[0] - c[0], a[1] - c[1]], v = [b[0] - c[0], b[1] - c[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    const half = Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / lu / lv))) / 2;
    if (Math.PI / 2 - half < 1e-3) { out.push([c[0], c[1]]); return; }
    const d = Math.min(c[2] / Math.tan(half), lu * 0.49, lv * 0.49), r = d * Math.tan(half), m = [u[0] / lu + v[0] / lv, u[1] / lu + v[1] / lv], ml = Math.hypot(...m);
    const o = [c[0] + m[0] / ml * r / Math.sin(half), c[1] + m[1] / ml * r / Math.sin(half)];
    const a0 = Math.atan2(c[1] + u[1] / lu * d - o[1], c[0] + u[0] / lu * d - o[0]); let da = Math.atan2(c[1] + v[1] / lv * d - o[1], c[0] + v[0] / lv * d - o[0]) - a0;
    while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
    const n = Math.max(1, Math.ceil(Math.abs(da) / DEG / step));
    for (let k = 0; k <= n; k++) out.push([o[0] + r * Math.cos(a0 + da * k / n), o[1] + r * Math.sin(a0 + da * k / n)]);
  });
  return out;
}
/** Points turned by deg about the origin, then moved to `at`. */
export const turned = (p, deg, at = [0, 0]) => p.map(([x, y, ...r]) => { const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG); return [at[0] + x * c - y * s, at[1] + x * s + y * c, ...r]; });
/** The angle (degrees) at which a circle of radius r about the axis crosses the height y, on the right. */
const at = (r, y) => Math.asin(y / r) / DEG;

/** Heights of the tops, toward the reader. The boss stands level with the rotor. */
export const Z = {
  rotor: 0.08, rotorFoot: -0.15, rotorHeavy: -0.85, rotorBevel: 0.42, boss: 0.1,
  bridge: -0.33, flange: -0.98, flangeFoot: -1.1, second: -1.13, ratchet: -1.32, reversers: -1.16,
  cock: -1.48, cockFoot: -1.95, right: -2.03, left: -2.08, rim: -2.2, crown: -1.78, under: -3.0, base: -3.3, back: -3.6,
  index: -1.28, carrier: -1.22, block: -1.3, balance: -2.43, spring: -2.3,
};
export const BALANCE = [-0.32, 6.42];

// ---- the rotor, in its own frame: hanging straight, weight towards -y
export const ROTOR_REST = -0.75;              // degrees: how rectback.png's rotor stands
export const ROTOR_R = 10.97, ROTOR_FLAT = 10.46;   // the rim's sloping edge lies between the two
const TOP = -0.11, LOW = -2.35, DISC = 4.42, OPEN = 8.0;
const dA = at(DISC, TOP), hub = 6.0;   // where the disc meets the arms' upper edge
/** Its outline out to radius R. */
export const rotorOutline = (R) => [
  ...arcPts(R, 180 - at(R, TOP), 360 + at(R, TOP)),
  ...rounded([[R, TOP], [DISC + 0.03, TOP, 0.42], ...arcPts(DISC, dA + hub, 180 - dA - hub), [-DISC - 0.03, TOP, 0.42], [-R, TOP]]).slice(1, -1),
];
export const ROTOR = rotorOutline(ROTOR_R);
export const ROTOR_ENDS = [180 - at(ROTOR_R, TOP), 360 + at(ROTOR_R, TOP)];   // degrees: where the weight begins and ends
export const OPENING_ENDS = [180 - at(OPEN, LOW), 360 + at(OPEN, LOW)], OPENING_R = OPEN;
const oA = -at(OPEN, LOW), iA = -at(DISC, LOW);
export const ROTOR_OPENING = rounded([[-Math.sqrt(OPEN ** 2 - LOW ** 2), LOW, 0.28], ...arcPts(OPEN, 180 + oA + 2, 360 - oA - 2), [Math.sqrt(OPEN ** 2 - LOW ** 2), LOW, 0.28],
  [Math.sqrt(DISC ** 2 - LOW ** 2), LOW, 0.12], ...arcPts(DISC, 360 - iA - 3, 180 + iA + 3), [-Math.sqrt(DISC ** 2 - LOW ** 2), LOW, 0.12]]);
/** The print, in the rotor's frame: text, height of its middle lines, stretch, radius of its middle, clock angle, width. */
export const PRINT = { mark: { at: [0, -9.37], scale: 0.865 }, weight: 0.165, lines: [['SWISS MADE', 0.52, 1.1, 9.5, 233.7, 6.53], ['BIEL / BIENNE', 0.52, 1.1, 9.5, 128.65, 6.93]] };
/** The boss: toothed gap, the bearing's black gap, copper ring, steel bush, blued screw. */
export const BOSS = { toothed: [2.36, 2.44], gap: [1.47, 1.65], copper: [0.96, 1.47], bush: [0.74, 0.96], screw: 0.75, screwDeg: -31, balls: [88, 160, 232, 304, 16].map(a => a + 2) };

// ---- the automatic bridge: a flange with a raised middle, cut straight above, stepped down round it
export const FLANGE_R = 8.18, SHELF = [5.93, 6.58];
const NOTCH = [-2.8, -5.72], NOTCH_R = 1.18, INNER = 6.45;
const nA = (x, y) => Math.atan2(y - NOTCH[1], x - NOTCH[0]) / DEG;
const cockGap = arcPts(2.12, 338, 244, BALANCE);              // it leaves room for the round end of the balance cock
const bottom = [[-3.92, -5.45, 0.12], ...arcPts(NOTCH_R, 168, nA(-1.62, -5.9), NOTCH, 8), ...arcPts(INNER, 256.5, 310), [4.3, -5.45, 0.1]];
const below = -at(FLANGE_R, -5.45);
export const FLANGE = rounded([
  ...arcPts(FLANGE_R, 360 - below, 360 + at(FLANGE_R, 5.88)), [1.75, 5.88, 0.1], ...cockGap, [-1.35, 4.42, 0.15],
  [-Math.sqrt(FLANGE_R ** 2 - 4.42 ** 2) + 0.1, 4.42, 0.25], ...arcPts(FLANGE_R, 180 - at(FLANGE_R, 4.42) + 2.5, 180 + below), ...bottom]);
const p0 = SHELF[0];
/** Reach of the raised middle at angle a: it swells round the two crescents. */
const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const middle = (a) => p0 + 0.92 * step(24, 29, a) + 0.7 * step(-31, -27, a) * (1 - step(4, 12, a));
const middleArc = (a0, a1, d = 2) => { const n = Math.ceil((a1 - a0) / d); return Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n, r = middle(a); return [r * Math.cos(a * DEG), r * Math.sin(a * DEG)]; }); };
export const PLATFORM = rounded([
  ...middleArc(-103.5, 59), [1.75, 5.8, 0.1], ...cockGap, [-1.35, 4.42, 0.15], [-Math.sqrt(p0 ** 2 - 4.42 ** 2), 4.42, 0.05],
  ...arcPts(p0, 180 - at(p0, 4.42) + 2, 180 + 50), ...arcPts(NOTCH_R, nA(-3.7, -4.95), nA(-1.75, -5.4), NOTCH, 8)]);
/** Where the step round the middle runs, degrees. */
export const SHELF_ARCS = [[-103.5, -31], [180 - at(SHELF[1], 4.42) + 0.5, 231]];
export const CRESCENTS = [
  smooth([[2.3, 5.12], [2.62, 5.47], [3.35, 5.46], [4.15, 5.12], [4.85, 4.42], [5.22, 3.6], [5.3, 2.92], [5.1, 2.66], [4.82, 2.82], [4.2, 3.7], [3.42, 4.38], [2.62, 4.86]]),
  smooth([[5.58, 0.88], [5.82, 0.78], [6.16, 0.3], [6.4, -0.4], [6.32, -1.2], [5.98, -2.0], [5.5, -2.6], [5.1, -2.84], [5.12, -2.5], [5.42, -1.7], [5.52, -0.9], [5.48, 0.1]])];

/** The two reversing wheels, seen through the crescents; the second wheel and the ratchet wheel under the opening. */
export const WHEELS = {
  reverser1: { at: [3.0, 3.2], r: 2.14, teeth: 38, depth: 0.4 }, reverser2: { at: [4.15, -0.78], r: 2.13, teeth: 38, depth: 0.4 },
  second: { at: [1.06, -5.22], r: 2.72, teeth: 84, depth: 0.17 }, ratchet: { at: [-2.83, -5.75], r: 3.36, teeth: 92, depth: 0.2 },
  crown: { at: [-6.9, -0.35], r: 3.28, teeth: 40, depth: 0.55 }, small: { at: [-8.12, 2.25], r: 0.98, teeth: 12, depth: 0.32 },
};
/** Blued screws: place, head radius, hole radius, height of the head's rim, the slot's angle. */
export const BLUED = {
  A: [[-7.77, 6.42], 0.6, 0.68, -1.36, 10], B: [[-7.44, 4.34], 0.6, 0.7, -1.93, -20], C: [[-4.36, 3.25], 0.62, 0.72, -0.52, 66], D: [[-6.9, -0.38], 0.8, 0.88, -0.72, 8],
  E: [[8.02, 4.26], 0.58, 0.78, -1.98, 74], F: [[7.24, 0.78], 0.64, 0.71, -0.88, 19], G: [[-2.83, -5.75], 0.7, 0, -1.1, 17], H: [[-9.3, -3.25], 0.72, 0.8, -1.95, 0],
};
/** Rubies: place, radius, height. */
export const RUBIES = { bridge: [[3.71, -3.51], 0.36, -0.32], reverser1: [[3.0, 3.24], 0.33, -0.32], third: [[4.12, -5.96], 0.56, -1.36], reverser2: [[4.12, -0.75], 0.33, -0.32] };
/** Steel pins let in flush: place, radius, height. */
export const PINS = [[[1.06, -5.22], 0.19, -0.33], [[6.2, 4.06], 0.28, -0.98], [[6.26, 1.96], 0.36, -0.98], [[6.88, -2.8], 0.29, -0.98]];
/** Dark holes: place, radius, height of the face they are in. */
export const HOLES = [[[7.15, -0.85], 0.27, -0.98], [[-4.0, 2.16], 0.2, -0.33], [[-6.8, -4.75], 0.3, -2.08]];

// ---- the balance cock, its index and the shock setting
const EDGE = 10.0;                            // the cock ends on this circle, the bridge opposite a hair further out
export const COCK = rounded([
  ...arcPts(1.8, 262, 420, BALANCE, 8), [0.28, 8.3, 0.1], [0.0, 8.62, 0.25], [-0.75, 8.55, 0.4], [-1.7, 8.24, 0.5], [-4.62, 8.2, 0.55], [-5.0, 8.66, 0.12],
  ...arcPts(EDGE, 120, 156), [-9.17, 3.96, 0.08], [-8.5, 3.96, 0.4], ...arcPts(0.98, 168, 20, [-7.44, 4.34], 12), [-6.2, 4.5, 0.12], [-1.9, 4.47, 0.2]]);
/** The dark gap between the index's ring and the cock. */
export const COCK_GAP = [...arcPts(1.97, 197, 262, BALANCE), ...arcPts(1.8, 262, 197, BALANCE)];
const tail = [[-1.95, 5.93], [-2.9, 5.92, 0.8], [-3.5, 5.72, 1.5], [-4.35, 5.44, 0.7], [-4.88, 5.62, 0.12], [-4.78, 5.85, 0.1]];
/** The index: a ring round the shock setting with a forked tail that an eccentric screw moves. */
export const INDEX = rounded([...arcPts(1.86, -162, 162, BALANCE, 6), ...tail.map(([x, y, r]) => [x, 12.8 - y, r]), ...arcPts(0.6, 100, -100, [-4.4, 6.4], 12), ...tail.slice().reverse()]);
export const INDEX_SCREW = [[-4.91, 6.38], 0.55, -1.22, 0];
export const INDEX_ROOM = rounded([...arcPts(1.95, 194, 166, BALANCE, 5), [-3.1, 7.28, 0.8], [-4.55, 7.66, 0.5], [-4.95, 7.28, 0.1], ...arcPts(0.78, 95, 265, [-4.9, 6.38], 12), [-4.95, 5.5, 0.1], [-4.5, 5.12, 0.5], [-3.1, 5.55, 0.8]]);
/** Scale of the index: strokes cut in the cock, with the plus and minus signs. */
export const SCALE = [[[-5.95, 7.62], [-5.88, 7.25]], [[-5.42, 7.42], [-5.24, 7.16]], [[-5.8, 6.95], [-5.58, 6.78]], [[-5.93, 6.35], [-5.68, 6.36]], [[-5.8, 5.78], [-5.6, 5.92]], [[-5.38, 5.32], [-5.24, 5.52]],
  [[-6.12, 5.26], [-5.78, 5.18]], [[-5.98, 5.05], [-5.92, 5.38]]];
/** The stud's arm with the gold stud in its fork. */
export const STUD_ARM = rounded([...arcPts(1.5, -8, 34, BALANCE, 7), [1.6, 7.3, 0.2], [2.1, 7.6, 0.4], [2.7, 7.76, 0.2], [2.97, 7.42, 0.08], [2.68, 7.27, 0.06], [2.6, 7.32], [1.75, 6.88], [1.85, 6.7], [2.75, 7.05, 0.05], [3.02, 7.0, 0.12], [3.0, 6.62, 0.15], [2.3, 6.4, 0.5], [1.65, 6.52, 0.3]]);
export const STUD = rounded(turned([[-0.5, -0.3, 0.05], [0.42, -0.3, 0.12], [0.5, 0, 0.3], [0.42, 0.3, 0.12], [-0.5, 0.3, 0.05]], 27, [2.17, 6.98]));
export const STUD_PIN = [2.12, 6.97];
/** The gold spring that holds the jewel: a ring with three lobes inward and a tab left and right, about the balance's axis. */
export const LYRE = Array.from({ length: 96 }, (_, i) => { const a = TAU * i / 96, l = Math.max(0, Math.cos(3 * (a - 75 * DEG))); return [(0.95 - 0.17 * l ** 3) * Math.cos(a), (0.95 - 0.17 * l ** 3) * Math.sin(a)]; });
export const LYRE_HOLE = Array.from({ length: 96 }, (_, i) => { const a = TAU * i / 96, l = Math.max(0, Math.cos(3 * (a - 75 * DEG))); return [(0.77 - 0.22 * l ** 3) * Math.cos(a), (0.77 - 0.22 * l ** 3) * Math.sin(a)]; });
export const LYRE_TABS = [[[-1.22, -0.05], [-0.85, -0.05], [-0.85, 0.5], [-1.22, 0.5]], turned([[0.75, -0.06], [1.24, -0.06], [1.24, 0.06], [0.75, 0.06]], -3), turned([[0.7, -0.06], [1.2, -0.06], [1.2, 0.06], [0.7, 0.06]], -24)];
export const JEWEL_R = 0.62;

// ---- the balance: r outer and inner of its rim, the angle of the arm that shows, arms [E] three
export const RIM = [4.38, 3.93], ARM = 84, ARMS = 3;

// ---- the lower storey
const WELL = 5.8;                             // the round opening for the balance
/** The bridge at the right: its inner edge is the balance's well. Its upper part, a pad round the screw, stands a little higher. */
export const RIGHT_PAD = [...arcPts(EDGE + 0.05, 19.5, 60.5), ...arcPts(WELL, 25, -20, BALANCE), [7.6, 3.1], [8.3, 3.05], [9.2, 3.2]];
export const RIGHT = [...arcPts(9.8, -54, 19), ...arcPts(WELL, -18, -60, BALANCE), [3.2, -1.0], [3.2, -8.2]];
export const LEFT_UPPER = rounded([...arcPts(EDGE, 157.5, 169, [0, 0], 3), [-9.4, 1.8, 0.2], [-9.1, 2.6, 0.3], [-8.4, 3.25, 0.4], [-7.3, 3.2], [-6.4, 3.4], [-6.6, 4.0], [-8.2, 3.95, 0.1]]);
export const LEFT_LOWER = rounded([[-8.72, -4.35, 0.15], [-7.0, -3.95, 0.1], [-4.6, -4.0], [-3.2, -8.9], [-5.2, -8.9, 0.2], [-7.1, -6.95, 3]]);
/** Under the balance: the pallet cock and the plate beside it, in two pieces. Outlines partly hidden [E]. */
export const PALLET = [rounded([[-2.55, 7.6], [-2.35, 8.7, 0.6], [-1.42, 9.33, 0.3], [-1.32, 8.7, 0.6], [-1.15, 7.6]]), rounded([[-1.07, 7.6], [-1.24, 8.7, 0.6], [-1.32, 9.38, 0.2], [0.2, 9.62, 1.5], [1.7, 9.42, 1.2], [3.1, 8.3, 1], [3.45, 6.9, 1], [2.6, 6.1, 0.4], [1.0, 5.6], [-0.9, 5.9]])];
export const BASE_HOLES = [[[-3.95, 8.42], 0.88]];      // a dark hole in the main plate
/** The main plate's rim outside the bridges: it stands higher than the plate, but for the balance's well at 12. */
export const RIM_PLATE = [EDGE + 0.12, 11.75, 118.5, 422];                // radii, from, to (degrees)
/** The dark slit that shows at the right of the rim. */
export const RIM_SLIT = [[9.58, 5.8], [9.54, 5.45], [9.62, 5.1], [9.85, 4.73], [10.23, 4.47], [10.1, 4.85], [9.85, 5.28]];
export const RIM_HOLES = [[[-7.1, 8.62], 0.24], [[-10.95, 3.8], 0.36], [[-10.75, 2.9], 0.3]];
