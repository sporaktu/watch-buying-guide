// Calibre FX01 as outlines: where everything lies that shows through the back glass. Plain data and the small tools that
// shape it, no three.js, so the same outlines can be drawn over the photographs to check them.
// Millimetres from the watch's axis as you look at the back with 12 up: x to the right, y up, the crown at the left.
// Traced on three press pictures straightened on the four case-back screws and laid over each other on the bridges'
// tops. Parts lower down were placed by the picture taken square-on, because the others shift them sideways. [E] marks
// what the bridges hide or no picture settles.
import { LETTERS, LOGO } from './logo.js';

export const TAU = Math.PI * 2, DEG = Math.PI / 180;
export const ring = (r, at = [0, 0], n = 48) => Array.from({ length: n }, (_, i) => [at[0] + r * Math.cos(TAU * i / n), at[1] + r * Math.sin(TAU * i / n)]);
/** Points on a circle from one angle to another, degrees anticlockwise from +x. */
export const arcPts = (r, a0, a1, at = [0, 0], step = 3) => {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / step));
  return Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [at[0] + r * Math.cos(a), at[1] + r * Math.sin(a)]; });
};
const area = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
export const ccw = (l) => (area(l) < 0 ? l.slice().reverse() : l);
/** Closed outline whose corners [x, y, r] are rounded by a true arc of radius r; [x, y] stays as it is. */
export function rounded(p, step = 12) {
  const out = [];
  p.forEach((c, i) => {
    const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length];
    if (!c[2]) { out.push([c[0], c[1]]); return; }
    const u = [a[0] - c[0], a[1] - c[1]], v = [b[0] - c[0], b[1] - c[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    const cos = (u[0] * v[0] + u[1] * v[1]) / lu / lv, half = Math.acos(Math.max(-1, Math.min(1, cos))) / 2;
    if (half > 1.54) { out.push([c[0], c[1]]); return; }
    const d = Math.min(c[2] / Math.tan(half), lu * 0.48, lv * 0.48), r = d * Math.tan(half), h = r / Math.sin(half);
    const m = [u[0] / lu + v[0] / lv, u[1] / lu + v[1] / lv], lm = Math.hypot(...m), o = [c[0] + m[0] / lm * h, c[1] + m[1] / lm * h];
    const s0 = Math.atan2(c[1] + u[1] / lu * d - o[1], c[0] + u[0] / lu * d - o[0]);
    let da = Math.atan2(c[1] + v[1] / lv * d - o[1], c[0] + v[0] / lv * d - o[0]) - s0;
    if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU;
    const n = Math.max(2, Math.ceil(Math.abs(da) / DEG / step));
    for (let k = 0; k <= n; k++) out.push([o[0] + r * Math.cos(s0 + da * k / n), o[1] + r * Math.sin(s0 + da * k / n)]);
  });
  return out;
}
/** Two circles as one outline. */
export function twoRings(a, ra, b, rb, step = 6) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = Math.atan2(b[1] - a[1], b[0] - a[0]) / DEG;
  const ha = Math.acos((d * d + ra * ra - rb * rb) / (2 * d * ra)) / DEG, hb = Math.acos((d * d + rb * rb - ra * ra) / (2 * d * rb)) / DEG;
  return [...arcPts(ra, dir + ha, dir + 360 - ha, a, step), ...arcPts(rb, dir - 180 + hb, dir + 180 - hb, b, step).slice(1, -1)];
}

// --- where things are ----------------------------------------------------------------------------------------------------
export const AT = {
  barrel: [-5.15, 7.27], centre: [-5.62, -0.14], third: [-2.65, -3.3], fourth: [0, -6.63], escape: [-1.65, -9.22], pallet: [1.3, -9.45],
  balance: [4.27, -9.87], rotor: [7.82, 1.77], winder: [7.17, 7.32],
};
export const R = {
  edge: 15.25,          // the bridges' rim: 15.25 to 15.4 on the pictures' scale, where the maker gives 30 across
  well: 7.66, rotor: 7.42, pit: 5.17, barrel: 6.3, centre: 3.8, third: 3.77, fourth: 2.88, escape: 2.2, balance: 4.35, winder: 2.22, reverser: 3.57,
};
const E = R.edge, W = (a0, a1) => arcPts(R.well, a0, a1, AT.rotor, 2.5);

// --- the bridges -----------------------------------------------------------------------------------------------------------
const boss = (a0, a1) => arcPts(1.25, a0, a1, [-5.62, -0.14], 8);
const wheelHole = (a0, a1) => arcPts(4.12, a0, a1, [-5.55, -0.12], 4);
/** Large bridge, upper left. */
export const BARREL_BRIDGE = ccw(rounded([
  ...arcPts(E, 96, 196.4, [0, 0], 2.5), ...arcPts(1.45, 141, -4, [-13.25, -5.45], 9),
  [-6.2, -5.52], [-6.62, -4.8], [-6.8, -4.12], ...wheelHole(-109, -161), [-9.5, -0.92, 0.45], [-6.85, -0.92, 0.3], ...boss(219, 363),
  [-4.1, 0.2, 0.3], [0.38, 3.92], ...W(164, 121), [4.02, 8.33], ...arcPts(0.6, -52, -225, [2.98, 9.9], 14), [-1.5, 15.18, 0.05],
]));
/** Small bridge, upper right. */
export const WINDING_BRIDGE = ccw(rounded([
  [-1.03, 15.21, 0.15], [4.42, 8.55], ...W(115, 45.5), [13.45, 7.1, 0.12], [13.66, 7.35, 0.15], [11.32, 10.6, 0.18], ...arcPts(0.95, -8, -245, [10.25, 10.6], 9), [10.08, 11.7, 0.08],
  [8.82, 12.72, 0.1], [8.12, 11.6, 0.25], [8.52, 11.05, 0.12], ...arcPts(0.9, 20, -205, [7.75, 10.58], 9), ...arcPts(1.5, 262, 150, [7.1, 12.7], 8), [6.03, 13.9],
  ...arcPts(E + 0.12, 66.8, 93, [0, 0], 2.5),
]));
/** The bridge of the train and the escapement, lower left. */
export const TRAIN_BRIDGE = ccw(rounded([
  [-13.38, -7.27], ...arcPts(E, 210.5, 222, [0, 0], 2.5), ...arcPts(0.95, 157, -80, [-10.2, -10.55], 9), ...arcPts(E, 229.3, 280.6, [0, 0], 2.5),
  ...arcPts(R.pit, 256, 163, [4.28, -9.88], 3), [-0.42, -7.6, 0.5], [0.42, -7.3, 0.35], [0.72, -6.4, 0.5], ...arcPts(R.pit, 130, 99, [4.28, -9.88], 3),
  ...W(238.2, 198), ...arcPts(0.52, -38, -192, [0.02, 0.13], 14), [-0.53, 0.54, 0.03], [-1.02, 0.55, 0.3], [-1.45, 1.05, 0.3], [-1.55, 1.56],
  [-3.78, -0.22, 0.12], [-3.82, -0.72, 0.12], [-4.27, -1.4, 0.05], [-3.6, -2.12, 0.4], [-3.98, -2.95, 0.4], [-3.72, -4.35, 0.5], [-5.86, -6.02, 0.05],
  ...arcPts(1.45, -23, -68, [-13.25, -5.45], 9),
]));
/** The balance's bridge, lower right, open toward its cap. */
const arm = (a0, a1) => arcPts(2.16, a0, a1, AT.balance, 6);
export const BALANCE_BRIDGE = ccw(rounded([
  [7.5, -5.92], ...W(269.5, 329), [15.0, -2.42], ...arcPts(E, -9.5, -22.4, [0, 0], 2.5), [13.55, -5.7, 0.4], ...arcPts(1.53, 88, 228, [12.75, -7.0], 7), [12.62, -8.68],
  ...arcPts(E, -35.4, -39.8, [0, 0], 2.5), ...arcPts(1.2, 65, 203, [11.15, -11.1], 9), ...arcPts(E, -49.8, -55.2, [0, 0], 2.5), [5.12, -12.02], ...arm(-67, -36),
  [6.12, -11.06, 0.05], [8.55, -11.5, 0.45], [9.25, -10.75, 0.5], [9.22, -9.7, 1.5], [8.75, -7.85, 1.5], [8.05, -6.88, 0.5], [5.6, -8.32, 0.05], ...arm(53, 82), [4.42, -7.66],
]));
/** A corner of the lower storey that shows beside the rotor. */
export const TAB = ccw([[0.14, 3.02], [-0.55, 2.42], [-0.45, 2.25], [0.22, 2.0], [0.28, 2.95]]);
export const TAB_LOW = ccw([[-1.4, 1.5], [-0.4, 2.2], [0.35, 1.9], [0.35, 0.3], [-0.6, 0.35], [-1.3, 0.6]]);

/** Openings right through: over the centre wheel, and over the escape wheel. */
export const CENTRE_HOLE = ccw(rounded([...wheelHole(63, 158), [-9.52, 0.56, 0.5], [-6.72, 0.56, 0.3], ...boss(133, 92), [-5.15, 1.24, 0.3], [-3.3, 2.7, 0.3], [-3.2, 3.22, 0.3]]));
export const ESCAPE_HOLE = ccw(rounded([
  ...arcPts(2.52, 97, 254, AT.escape, 5), [-1.55, -11.88, 0.35], [-1.72, -10.1, 0.3], [-2.15, -9.78, 0.2], ...arcPts(0.75, 215, 135, AT.escape, 9), [-1.55, -8.52, 0.3], [-1.17, -6.8, 0.36],
]));

// --- the sunk fields: grained floors a step below the brushed top ------------------------------------------------------------
const PIN = [-9.62, -2.62];     // here on two of the three watches; on the third it stands at -11.95, -2.05
export const FIELD_BARREL = ccw(rounded([
  ...arcPts(14.2, 109.3, 147.6), [-12.02, 7.35, 0.4], [-12.12, 6.95, 0.3], [-12.6, 6.6, 0.4], [-13.18, 5.2, 0.35], [-11.98, 1.4, 0.5], [-12.05, 0.6, 0.5], [-14.08, 0.6, 0.45], [-14.08, -0.98, 0.5],
  [-11.5, -0.98, 0.4], [-10.5, -4.72, 0.35], [-8.05, -4.72, 0.45], ...arcPts(4.85, 230, 218, [-5.55, -0.12], 4), ...arcPts(0.5, 296, 127, PIN, 14), ...arcPts(4.85, 205.2, 60, [-5.55, -0.12], 4), [-1.85, 3.03, 0.3], [-0.35, 4.22, 0.3], [0.05, 5.1, 0.6], [1.05, 6.7, 0.25],
  [0.32, 7.75, 0.6], [0.1, 8.5, 0.7], [0.58, 9.6, 0.3], [-1.55, 12.3, 0.35], [-2.35, 12.12, 0.5], [-3.35, 12.42, 0.8], [-4.08, 13.4, 0.35],
]));
export const FIELD_TRAIN = ccw(rounded([
  [-1.5, 0.2, 0.42], [-0.05, -1.45, 0.8], [0.35, -2.55, 1.5], [1.52, -4.18, 0.22], [0.5, -4.88, 0.5], [-0.6, -6.18, 0.25], ...arcPts(3.2, 86, 212, AT.escape, 4),
  [-2.62, -12.95, 0.2], [-2.8, -13.68, 0.35], [-5.0, -13.15], [-6.0, -12.7], [-7.0, -12.15], [-8.0, -11.52], [-8.82, -10.98, 0.15], [-9.85, -6.87, 0.45], [-5.45, -6.87], [-1.28, -3.55, 0.35], [-3.18, -1.25, 0.32],
]));
export const FIELD_WINDING = ccw(rounded([
  [1.15, 14.3, 0.3], [3.0, 14.02], [4.0, 13.75], [5.2, 13.35, 0.35], [5.3, 12.8, 0.3], [5.3, 12.2, 0.3], [3.75, 10.95, 0.42], [3.05, 11.7, 0.38], [3.68, 12.1, 0.3], ...arcPts(0.87, -35, 112, [3.2, 12.78], 9), [2.03, 12.98, 0.1],
]));

// --- jewels, screws, holes: [centre, radius of the sink, ...] ------------------------------------------------------------------
export const JEWELS = { barrel: [[AT.centre, 0.61], [[0.42, 11.72], 0.61]], winding: [[[3.2, 12.78], 0.53], [[4.6, 10.58], 0.53]], train: [[[-2.63, -3.3], 0.53], [AT.escape, 0.51], [AT.fourth, 0.44]] };
export const BIG_JEWEL = { ring: 1.62, sink: 1.16 };          // on the barrel's axis: the brushed ring and the hole in it
export const SMALL_BOSS = { at: [-11.55, 4.42], r: 0.53, hole: 0.3 };
export const SCREWS = {                                        // [centre, sink, slot in degrees], from the square-on picture
  barrel: [[[-2.4, 13.97], 0.93, 4], [[2.05, 8.45], 0.96, 80], [[-13.93, -2.55], 0.93, 20]],
  train: [[[-11.75, -7.85], 0.92, 32], [[-0.52, -14.0], 0.92, -30]], balance: [[[10.32, -8.25], 0.87, -38]],
};
export const LOW_SCREWS = [[[7.72, 10.55], 0.66, 2], [[-0.35, 1.22], 0.64, -4]];      // stand in notches of the edge
export const CASE_SCREWS = [[[7.07, 12.7], 0.95, 58], [[-13.12, -5.5], 0.95, 66], [[12.75, -6.95], 0.95, 100], [[10.3, 10.62], 0.72, 30], [[-10.25, -10.45], 0.72, 45]];
export const PINS = [[[-12.65, 7.32], 0.43], [[-14.55, 1.4], 0.4], [[-13.35, 1.6], 0.55], [PIN, 0.36]];
export const SLOT = ccw([...arcPts(0.5, 62, 298, [-13.97, 2.95], 12), ...arcPts(0.48, -118, 118, [-13.4, 2.95], 12)]);

// --- the rotor in its own frame: its axis at 0, 0, its weight toward -y --------------------------------------------------------
export const ROTOR_REST = -5;                                  // degrees, as it hangs on the sharpest picture
const FLAT = -0.1, at = (r) => Math.asin(FLAT / r) / DEG;
export const ROTOR = ccw([...arcPts(R.rotor, 180 - at(R.rotor), 360 + at(R.rotor), [0, 0], 2), ...arcPts(3.3, 360 + at(3.3), 180 - at(3.3), [0, 0], 4)]);
export const ROTOR_DISC = ccw([...arcPts(3.3, 180 - at(3.3), 360 + at(3.3), [0, 0], 4), ...arcPts(1.63, 360 + at(1.63), 180 - at(1.63), [0, 0], 8)]);
export const ROTOR_FIELD = ccw(rounded([
  ...arcPts(6.58, 190.5, 345, [0, 0], 2.5), [6.55, -0.88, 0.4], [3.95, -0.9, 0.7], [3.3, -1.55, 0.5], ...arcPts(3.6, 325, 214, [0, 0], 4), [-3.35, -1.5, 0.6], [-3.95, -0.62, 0.7], [-6.58, -0.62, 0.42],
]));
export const ROTOR_SCREWS = [[-2.18, -1.2], [2.18, -1.2]], ROTOR_SINK = 0.64;
export const ROTOR_LOGO = rounded(LOGO.fine.map(([x, y, r]) => [x * 0.8 - 0.04, y * 0.8 - 5.0, r * 0.8]), 30);

// --- balance, pallets, small parts -----------------------------------------------------------------------------------------------
/** One of the balance's four arms, along +x, and the bar across its end. */
export const ARM = ccw([[0.3, -0.34], [2.4, -0.32], [3.75, -0.5], [3.75, 0.5], [2.4, 0.32], [0.3, 0.34]]);
export const ARM_HOLE = ring(0.31, [3.28, 0], 20);
export const ARM_BAR = ccw([...arcPts(3.92, -17, 17, [0, 0], 5), ...arcPts(3.62, 17, -17, [0, 0], 5)]);
export const RIM_PART = ccw([...arcPts(4.35, 7, 83, [0, 0], 3), ...arcPts(4.12, 83, 73.5, [0, 0], 3), ...arcPts(3.92, 73, 72, [0, 0], 3), ...arcPts(4.12, 71.5, 18.5, [0, 0], 3), ...arcPts(3.92, 18, 17, [0, 0], 3), ...arcPts(4.12, 16.5, 7, [0, 0], 3)]);
export const STUD = ccw(rounded([[2.55, -10.95], [2.2, -10.55, 0.1], [1.98, -11.0, 0.1], [1.5, -11.35, 0.12], [2.05, -12.08, 0.12], [2.62, -11.82, 0.12], [3.3, -11.78, 0.1], [3.5, -11.5]]));
export const STUD_HOLES = [[2.42, -11.0], [2.86, -11.42]];
export const PALLET_COCK = ccw(rounded([[0.35, -9.55, 0.3], [1.3, -8.85, 0.5], [2.3, -9.1, 0.3], [2.2, -10.0, 0.3], [1.5, -10.5, 0.5], [0.6, -10.3, 0.3]]));      // [E]
export const PIT_PLATE = ccw(rounded([[2.38, -11.9, 0.2], [4.0, -11.7, 0.3], [3.75, -12.7, 0.4], [3.25, -13.55, 0.15], [2.55, -13.05, 0.3]]));
/** The silicon pallet fork about its own axis, its lever toward the balance. [E]: two glints of it show. */
export const FORK = ccw(rounded([[0.35, 0.3, 0.2], [2.0, 0.1], [2.25, 0.32], [2.4, 0.3], [2.3, 0], [2.4, -0.3], [2.25, -0.32], [2.0, -0.1], [0.35, -0.3, 0.2], [-0.35, -1.55, 0.1], [-0.85, -1.4, 0.1], [-0.45, 0, 0.3], [-0.85, 1.4, 0.1], [-0.35, 1.55, 0.1]]));
/** Rounded three-sided opening of the balance jewel's gold setting. */
export const TRILOBE = Array.from({ length: 60 }, (_, i) => { const a = TAU * i / 60, r = 0.43 + 0.17 * Math.pow(Math.max(0, Math.cos(1.5 * (((a / DEG + 30) % 120) - 60) * DEG)), 1.4); return [r * Math.cos(a), r * Math.sin(a)]; });

// --- lettering: raised in the fields ------------------------------------------------------------------------------------------------
const C = 0.16;    // cut corner, in widths and heights
const CAPS = {     // middle lines of the strokes in a box one wide and one high; a line that closes on itself is a ring
  C: [[[1, 0.76], [1, 1 - C], [1 - C, 1], [0, 1], [0, C], [C, 0], [1, 0], [1, 0.24]]], H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]],
  R: [[[0, 0], [0, 1]], [[0, 1], [1 - C, 1], [1, 1 - C], [1, 0.46], [0, 0.46]], [[0.42, 0.46], [1, 0]]], O: [[[C, 0], [1, 0], [1, 1 - C], [1 - C, 1], [0, 1], [0, C], [C, 0]]],
  N: [[[0, 0], [0, 1]], [[0, 1], [1, 0]], [[1, 0], [1, 1]]], M: [[[0, 0], [0, 1]], [[0, 1], [0.5, 0.25], [1, 1]], [[1, 1], [1, 0]]],
  E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.5], [0.72, 0.5]]], T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]], I: [[[0, 0], [0, 1]]], L: [[[0, 1], [0, 0], [1, 0]]],
  S: [[[1, 0.83], [1, 1 - C], [1 - C, 1], [0, 1], [0, 0.52]], [[0, 0.52], [1, 0.52]], [[1, 0.52], [1, 0], [0, 0], [0, 0.13]]],
};
/** A stroke w wide with square ends that reach half a width past the line's ends: [outline] or, closed, [outer, inner]. */
export function stroke(line, w) {
  const shut = Math.hypot(line[0][0] - line[line.length - 1][0], line[0][1] - line[line.length - 1][1]) < 1e-6, p = shut ? line.slice(0, -1) : line.map(q => q.slice()), n = p.length, h = w / 2;
  const unit = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  if (!shut) { const a = unit(p[1], p[0]), b = unit(p[n - 2], p[n - 1]); p[0] = [p[0][0] + a[0] * h, p[0][1] + a[1] * h]; p[n - 1] = [p[n - 1][0] + b[0] * h, p[n - 1][1] + b[1] * h]; }
  const side = (s) => p.map((c, i) => {
    const u = i || shut ? unit(p[(i + n - 1) % n], c) : unit(c, p[1]), v = i < n - 1 || shut ? unit(c, p[(i + 1) % n]) : u, k = s * h / Math.max(0.5, 1 + u[0] * v[0] + u[1] * v[1]);
    return [c[0] - (u[1] + v[1]) * k, c[1] + (u[0] + v[0]) * k];
  });
  if (shut) { const a = side(1), b = side(-1); return Math.abs(area(a)) > Math.abs(area(b)) ? [ccw(a), ccw(b)] : [ccw(b), ccw(a)]; }
  return [ccw([...side(1), ...side(-1).reverse()])];
}
/** One letter in the box x0..x1, y0..y1, its strokes w wide. */
const inBox = (lines, [x0, x1, y0, y1], w) => lines.map(l => stroke(l.map(([x, y]) => [x0 + w / 2 + x * (x1 - x0 - w), y0 + w / 2 + y * (y1 - y0 - w)]), w));
const word = (text, boxes, y0, y1, w, tall) => [...text].flatMap((ch, i) => inBox(CAPS[ch], [...boxes[i], y0, i ? y1 : tall], w));
// the name is set in the maker's own letters: their middle lines, stretched to a box one wide and one high
const NAME = Object.fromEntries(Object.entries(LETTERS).map(([ch, [, list]]) => {
  const all = list.flat(), x = all.map(p => p[0]), y = all.map(p => p[1]), a = Math.min(...x), b = Math.max(...x), c = Math.min(...y), d = Math.max(...y);
  return [ch, list.map(l => l.map(p => [(p[0] - a) / (b - a), (p[1] - c) / (d - c)]))];
}));
{ const [a, leg] = [NAME.R[0].slice(0, -3), NAME.R[0].slice(-2)]; NAME.R = [a, [[leg[0][0], a[a.length - 1][1]], leg[1]]]; }
/** Every raised stroke, each [outline, hole?]. */
export const LETTERING = [
  ...[['F', -9.36, -8.2], ['O', -7.98, -6.66], ['R', -6.36, -5.2], ['M', -4.82, -3.52], ['E', -3.14, -2.0], ['X', -1.74, -0.45]].flatMap(([ch, a, b]) => inBox(NAME[ch], [a, b, 9.08, 10.42], 0.19)),
  ...word('CHRONOMETER', [[-9.18, -8.46], [-8.3, -7.6], [-7.44, -6.78], [-6.68, -5.98], [-5.84, -5.12], [-4.98, -4.26], [-4.12, -3.38], [-3.2, -2.62], [-2.5, -1.9], [-1.82, -1.22], [-1.1, -0.44]], 4.86, 5.46, 0.13, 5.6),
  ...word('SILICON', [[-9.05, -8.42], [-8.25, -8.12], [-7.95, -7.48], [-7.4, -7.27], [-7.1, -6.56], [-6.45, -5.84], [-5.72, -5.1]], -8.0, -7.45, 0.12, -7.36),
  ...word('TECH', [[-8.8, -8.12], [-8.05, -7.52], [-7.46, -6.9], [-6.78, -6.16]], -8.95, -8.42, 0.12, -8.33),
];
/** The number on the well's floor: four noughts, read from the right-hand edge. */
export const NUMBER = [[13.42, 4.2], [13.68, 3.53], [13.82, 2.87], [13.88, 2.2]].map((c, i) => {
  const t = (8 - 5 * i) * DEG, o = (rx, ry) => Array.from({ length: 24 }, (_, k) => { const a = TAU * k / 24, x = rx * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8, y = ry * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.8; return [c[0] + x * Math.cos(t) - y * Math.sin(t), c[1] + x * Math.sin(t) + y * Math.cos(t)]; });
  return [o(0.38, 0.24), o(0.31, 0.17)];
});

/** The bridges with everything cut in them, as movement.js builds them and as the check reads them. */
export const BRIDGES = [
  { name: 'barrel', outline: BARREL_BRIDGE, field: FIELD_BARREL, through: [CENTRE_HOLE], cuts: [SLOT] },
  { name: 'winding', outline: WINDING_BRIDGE, field: FIELD_WINDING, through: [], cuts: [] },
  { name: 'train', outline: TRAIN_BRIDGE, field: FIELD_TRAIN, through: [ESCAPE_HOLE], cuts: [] },
  { name: 'balance', outline: BALANCE_BRIDGE, field: null, through: [], cuts: [] },
].map(b => ({ ...b, sinks: [...(JEWELS[b.name] || []), ...(SCREWS[b.name] || []), ...(b.name === 'barrel' ? PINS : [])].map(([c, r]) => ring(r, c, 36)) }));
