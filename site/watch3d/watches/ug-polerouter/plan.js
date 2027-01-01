// Calibre UG-110: where everything lies and how high. Numbers only.
//
// Read off Universal Genève's picture of the movement, which is not taken straight on: it is tilted by 18 degrees. Its camera was solved
// together with two frames of the maker's film (NOTES.md), which gives each part its height too. What the rotor covers there is read off four frames
// of Time+Tide's film of real watches, whose rotors stand elsewhere, straightened the same way: those are early pieces with 26 jewels, and agree
// with the maker's picture wherever both show a part. In mm from the movement's middle, x to the
// right and y to 12 as the back is seen, z up toward the glass from the striped bridges' top. [E] marks an estimate.
import { DEG } from '../../kit/geo.js';
import { ringPts } from '../../kit/finishes.js';

// ------------------------------------------------------------------------------------------- heights
export const Z = {
  rotor: 0.84, emblem: 0.83, under: 0.3, rim: -0.36,   // the rotor's face, its emblem, its plate's underside [E], its rim's underside
  bearing: 0.5, bridge: 0, cock: 0.55, cockLow: -0.1,  // the cock's underside [E]
  stone: 0.4, stud: 0.36, studLow: 0.1,
  satin: -0.18, grey: -0.43, greyLow: -0.88,
  winder: -0.6, click: -0.92, deck: -1.1,
  plate: -0.8, seat: -1.17, lid: -1.08, barrel: -1.19, // the circular-grained plate, the sunk seat at its corner, the barrels
  recess: -0.95, step: -1.22,                          // the round recess in the train bridge, and the lower step beside it [E]
  cover: -0.97, train: -1.36, rail: -1.15, low: -1.4, well: -1.95,   // the third wheel, the plate's own rim, its lower floor, the well under the balance [E]
  balance: -0.88, spring: -0.42, crown: -0.42, ledge: -0.62, floor: -2.9,
};

// ------------------------------------------------------------------------------------------- small tools
export const hole = (at, r, n = 28) => ringPts(r, n, at[0], at[1]);
/** Points round `at` from angle a0 to a1 (degrees, anticlockwise from +x), whichever way that runs. */
export function arcD(at, r, a0, a1, step = 3) {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / step)), out = [];
  for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * DEG; out.push([at[0] + r * Math.cos(a), at[1] + r * Math.sin(a)]); }
  return out;
}
export const angleOf = (x, y, at = [0, 0]) => Math.atan2(y - at[1], x - at[0]) / DEG;
/** A smooth run through points (Catmull-Rom), n steps between two. */
export function smooth(pts, n = 5) {
  const out = [], at = i => pts[Math.min(pts.length - 1, Math.max(0, i))];
  for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < n; k++) {
    const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}

// ------------------------------------------------------------------------------------------- places
export const AX = [3.48, 2.84], OPEN = 11.8;              // the rotor's axis, and the opening cut round it in the bridges
// The movement's middle. The maker's picture is taken at a slant and alone cannot tell a middle that lies off from a plate that lies deep; on five
// frames of real watches the window round the movement settles it, and then the maker's picture agrees: bridges at 15.55, plate at 16.0 and 2.7 deep.
export const MID = [0, 0.48];
export const EDGE = 15.95, RIM = 15.55;                    // the plate's edge, and the bridges', about that middle
export const BALANCE = [-7.02, -7.9], BALANCE_R = 4.78;
export const BAR1 = [2.92, 9.45], BAR2 = [9.2, -0.27], LID_R = 5.2, BAR_R = 5.97, BAR_HOLE = 6.22;
export const GREY_R = 7.39, SATIN_R = 5.23;
export const WHEEL3 = [-3.1, 3.93], WINDER = [-0.95, 3.36], CROWN = [-7.0, 7.35];
export const SINK = 0.9, CONE = 0.19, HEAD = 0.77;         // a large screw: its hole, the polished cone round it, its head
// [where, slot's angle in degrees]
export const SCREWS = { top: [[-8.17, 12.05], -60], left: [[-10.85, 9.68], -16], bottom: [[0.45, -13.77], -66], right: [[8.35, -11.05], -38] };
export const COCK_SCREWS = [[[-13.04, -5.16], -80], [[-3.41, -13.4], -4]], COCK_SMALL = [[[-9.48, -6.58], 85], [[-5.39, -10.06], -58]];
export const TAB_L = [-14.25, 4.5], TAB_B = [3.62, -13.92];  // the two screws that hold the movement in its case, each in a recess open to the rim; what they clamp lies under the ring and is left out
export const WELLS = [[-12.7, 6.88], [10.95, -8.65]], WELL_R = 0.85, TUBE = [-14.17, -1.14], PIN = [-11.07, 0.61];
export const STONE_LOW = [-1.72, -9.85];
export const CORNER = { screw: [10.95, 7.72], hole: [11.0, 9.98] };

// ------------------------------------------------------------------------------------------- the striped bridges, at z 0
const rotorArc = (a0, a1, step = 2) => arcD(AX, OPEN, a0, a1, step);
export const top = () => [
  ...arcD(MID, RIM, 130.8, 58.7),
  ...rotorArc(67.1, 162.4),
  ...smooth([[-7.76, 6.35], [-7.82, 6.6], [-8.02, 7.5], [-8.25, 8.35], [-8.55, 9.3], [-9.0, 10.25], [-9.5, 11.15], [-10.1, 12.15]], 3),
];
export const left = () => [
  ...arcD(MID, RIM, 133.6, 159.9),
  ...arcD(TAB_L, 1.2, 74.3, -105.7, 9),
  ...arcD(MID, RIM, 168.7, 191.7),
  ...smooth([[-15.2, -2.76], [-14, -2.66], [-13, -2.62], [-12.1, -2.7], [-11, -2.95], [-9.9, -3.2]], 3), ...smooth([[-9.72, -3.02], [-9.0, -2.65], [-8.2, -2.4], [-7.6, -2.33], [-7.05, -2.42]], 3),
  ...rotorArc(206.2, 181.0), [-8.22, 3.4], ...smooth([[-8.2, 4.42], [-8.7, 4.84], [-9.2, 5.36], [-9.6, 5.95], [-9.86, 6.6], [-9.96, 7.25], [-9.93, 7.9], [-9.72, 8.75], [-9.42, 9.3], [-9.17, 9.62]], 3),
  ...smooth([[-9.34, 9.82], [-9.8, 10.68], [-10.3, 11.55]], 3),
];
export const bottom = () => [
  ...rotorArc(-115.4, -81.3),
  ...smooth([[5.33, -8.85], [5.5, -9.3], [5.76, -10], [5.98, -11], [6.14, -12], [6.22, -13]], 3),
  ...arcD(MID, RIM, -66.0, -71.4), ...arcD(TAB_B, 1.22, 14.1, 194.1, 9), ...arcD(MID, RIM, -80.4, -93.0),
  ...smooth([[-0.84, -14.6], [-0.95, -13], [-1.05, -12.3], [-1.17, -11.6], [-1.32, -11.1], [-1.55, -10.78]], 3),
  ...arcD([-1.74, -9.9], 0.82, 265, 142, 10), [-2.08, -8.85], [-1.78, -8.35],
];
export const right = () => [
  ...rotorArc(0.9, -78.0),
  ...smooth([[6.0, -9.05], [6.35, -10], [6.6, -11], [6.78, -12], [6.86, -13]], 3),
  ...arcD(MID, RIM, -63.4, 9.2),
];
// The cock, at z 0.55, in three lengths that share their cut lines: a foot, the middle that carries the balance's jewel, a foot.
const lift = pts => pts.map(([x, y]) => [x, y - 0.18]);   // read at the bridges' level, and it stands higher
const UP1 = lift(smooth([[-12.2, -3.5], [-12.05, -3.75], [-11.7, -4.2], [-11.2, -4.68], [-10.7, -5.03], [-10.05, -5.38]], 3)), DOWN1 = lift(smooth([[-10.72, -6.9], [-11.6, -6.6], [-12.4, -6.43], [-13.0, -6.4], [-13.85, -6.56]], 3));
const UP2 = lift(smooth([[-10.05, -5.38], [-9, -5.74], [-8, -6.04], [-7.2, -6.24], [-6.6, -6.35], [-6.2, -6.52], [-5.87, -6.9], [-5.6, -7.5], [-5.3, -8.2], [-5.0, -8.9], [-4.7, -9.5], [-4.27, -10.18]], 3));
const DOWN2 = lift(smooth([[-5.65, -11.05], [-5.9, -10.6], [-6.2, -10.1], [-6.6, -9.57], [-7.05, -9.2], [-7.6, -8.98], [-8.1, -8.68], [-8.35, -8.3], [-8.62, -7.86], [-9.1, -7.46], [-9.8, -7.16], [-10.72, -6.9]], 3));
const UP3 = lift(smooth([[-4.27, -10.18], [-3.8, -10.8], [-3.4, -11.3], [-2.9, -11.75], [-2.5, -11.96], [-2.15, -12.1]], 3)), DOWN3 = lift(smooth([[-4.82, -14.2], [-4.88, -13.3], [-5.0, -12.6], [-5.2, -12.0], [-5.45, -11.4], [-5.65, -11.05]], 3));
const C1 = lift([[-14.95, -3.72], [-13.5, -3.54]]), C3 = lift([[-2.02, -12.9], [-1.96, -14.95], [-3.5, -14.64]]);
export const cockMiddle = () => [...UP2, ...DOWN2];
export const cockFeet = () => [[...C1, ...UP1, ...DOWN1], [...UP3, ...C3, ...DOWN3]];
export const cockWhole = () => [...C1, ...UP1, ...UP2.slice(1), ...UP3.slice(1), ...C3, ...DOWN3, ...DOWN2.slice(1), ...DOWN1.slice(1)];
// What stands on the plate under each foot, clear of the balance [E].
export const footUnder = [lift([[-14.9, -3.75], [-13.5, -3.6], [-12.4, -3.55], [-12.2, -6.3], [-13.8, -6.5]]), lift([[-2.9, -11.9], [-2.1, -12.2], [-2.0, -14.9], [-3.4, -14.55], [-3.9, -13.2]])];
// the stud's arm under it, open round the spring's outer coil
export const STUD_ARM = lift([[-8.2, -8.2], [-8.42, -8.62], [-8.5, -9.1], [-8.8, -9.35], [-9.3, -9.42], [-9.6, -9.66], [-9.73, -10.1], [-9.6, -10.5], [-9.2, -10.88], [-8.78, -10.98], [-8.3, -10.76], [-8.02, -10.32], [-8.08, -9.85], [-7.9, -9.4], [-7.5, -9.0], [-7.4, -8.4]]), STUD = [-8.84, -10.14], BOLT = [-9.47, -11.0];

// ------------------------------------------------------------------------------------------- the works under the rotor
/** The grey bridge, z -0.43: a ring round the rotor's axis that ends in a scallop round the collar jewel; its inner edge lies under the brushed plate. */
export const grey = () => [
  ...arcD(AX, GREY_R, 139.5, -20), ...Array.from({ length: 19 }, (_, i) => { const a = -23 - 3 * i, r = GREY_R + 0.3 * Math.min(1, (-20 - a) / 50); return [AX[0] + r * Math.cos(a * DEG), AX[1] + r * Math.sin(a * DEG)]; }),
  ...smooth([[5.15, -4.72], [4.93, -4.58], [4.66, -4.2], [4.3, -3.96], [3.9, -3.9], [3.5, -3.98], [3.22, -4.1]], 3), [3.18, -3.2], [3.14, -2.5], [2.9, -1.4],
  [1.5, -0.3], [0.2, 1.4], [-0.9, 3.4], [-1.05, 4.4], [-1.25, 5.38], ...smooth([[-2.0, 5.1], [-2.45, 5.2], [-2.9, 5.3], [-3.25, 5.28], [-3.38, 5.42], [-3.3, 5.72], [-3.1, 6.16], [-2.7, 6.46], [-2.6, 6.7], [-2.36, 7.25]], 3),
];
export const STONES = { grey: [[2.9, 9.46], [9.6, -0.35]], satin: [[-0.95, 3.42]], sunk: [-0.02, 0.47], plate: [-3.37, 6.96], lobe: [0.33, -3.35], collar: [3.95, -5.08], low: [0.07, -7.12] };
export const SATIN = { screws: [[[7.07, 5.15], 63], [[2.4, -1.37], 50]], pins: [[3.12, 7.08], [3.88, -1.5]] };
/** The click: a pale plate on its deck with a long thin arm that ends in the winding wheel's teeth. z -0.92 */
export const CLICK = [...smooth([[-7.6, 4.8], [-7.0, 5.25], [-6.6, 5.8], [-5.9, 5.75], [-4.4, 5.35], [-3.0, 4.9], [-2.4, 4.65], [-2.24, 4.45]], 3), ...smooth([[-2.36, 4.38], [-3.0, 4.75], [-4.5, 5.15], [-5.7, 5.54], [-6.05, 5.52], [-6.38, 5.33], [-6.58, 5.0], [-6.6, 4.64], [-6.45, 4.3], [-6.1, 4.0], [-5.83, 3.5], [-5.66, 2.9], [-5.64, 2.3], [-5.9, 1.75], [-6.25, 1.22], [-6.75, 0.84], [-7.4, 0.74]], 3), [-7.55, 1.2]];
export const CLICK_PINS = [[-7.0, 3.95], [-6.95, 1.4]], CLICK_SCREW = [-6.66, 2.69];
/** The deck under it, and beside it the small bridge over the third wheel, z -1.1 and -0.97. */
export const DECK = [[-8.3, 6.34], [-7.7, 6.2], [-4.3, 5.42], [-3.2, 5.9], [-2.2, 5.2], [-2.0, 3.4], [-3.0, 2.9], ...smooth([[-4.05, 2.62], [-4.24, 2.46], [-4.45, 2.34], [-4.62, 2.42], [-4.8, 2.55], [-5.1, 2.44], [-5.45, 2.18], [-5.8, 1.65], [-6.12, 1.1], [-6.75, 0.65], [-7.45, 0.48]], 3), [-8.4, 0.6]];
export const COVER3 = [...smooth([[-3.9, 4.76], [-4.1, 4.66], [-4.15, 4.0], [-4.13, 3.2], [-4.07, 2.78], [-3.85, 2.69], [-3.6, 2.64], [-3.25, 2.5], [-2.92, 2.48], [-2.6, 2.2], [-2.2, 1.77], [-1.85, 1.52]], 3), [-1.3, 1.5], [-1.4, 3.2], [-2.3, 4.6], [-2.9, 4.8]];
/** The circular-grained plate, z -0.8: its upper part, and the train bridge below it, whose upper edge is a long arc. They meet unseen under the grey bridge. */
const WELL = 5.6, ARC = smooth([[-6.35, -2.35], [-5.6, -1.35], [-4.7, -0.45], [-3.8, 0.2], [-2.9, 0.65], [-2.2, 0.9], [-1.45, 1.08]], 4);
export const PLATE = [...arcD(MID, EDGE, 11, 131), [-8.3, 6.62], [-7.72, 6.48], [-4.35, 5.62], [-3.4, 5.5], [-2.6, 4.7], [0.5, 2.0], [6, -1], [9.2, -0.5], [13, 2]];
export const TRAIN = [...ARC, [0, 1.0], [2, 0.8], [6, -0.5], [9.2, 0], [13, 2.4], ...arcD(AX, 12, 0, -113.5), ...arcD(BALANCE, WELL, -2.3, 83)];
/** The opening in the train bridge over the fourth wheel: a kidney that runs out into the groove between two striped bridges. */
export const KIDNEY = [[-0.25, -0.6], ...smooth([[-0.05, -1.1], [0.08, -1.6], [0.25, -1.96], [0.75, -2.18], [1.2, -2.55], [1.48, -3.0], [1.53, -3.5], [1.4, -4.1], [1.25, -4.7], [1.25, -5.3], [1.5, -6.0], [2.0, -6.8], [2.7, -7.35], [3.5, -7.64], [4.3, -7.62], [4.72, -7.57]], 3), ...smooth([[4.78, -7.62], [5.05, -8.0], [5.45, -8.8], [5.75, -9.5]], 2), ...smooth([[6.25, -9.4], [5.85, -8.6], [5.5, -7.9], [5.15, -7.2], [4.85, -6.6], [4.5, -6.15], [4.0, -6.0], [3.45, -5.85], [3.1, -5.45], [2.98, -4.95], [3.08, -4.4], [3.2, -3.9]], 3), [3.2, -2.8], [3.1, -1.6], [2, -0.2]];
export const RECESS_R = 7.68, LOBE_R = 1.2, TRAIN_SCREW = [[-4.15, -1.85], -25], WHEEL4_R = 3.65;
/** The step between the click's deck and the train bridge, z -1.22: it lies over the lower part of the third wheel. */
export const STEP = [[-8.4, 3.4], [-8.4, -2.4], [-7.2, -2.5], ...smooth([[-6.65, -2.15], [-5.86, -1.12], [-4.92, -0.18], [-3.98, 0.5], [-3.02, 0.97], [-2.28, 1.22], [-1.5, 1.4]], 3), [0, 1.7], [-0.4, 4.2], [-2.5, 5.0], [-6, 4.2]];
export const SEAT = [...smooth([[11.3, 11.6], [10.35, 10.98], [10.06, 10.4], [10.14, 9.85], [10.55, 9.42], [11.05, 9.3], [11.6, 9.44], [12.9, 10.3]], 4), [12.9, 11.6]];
/** The grey ledge beside the cock's first foot, z -0.62. */
export const LEDGE_L = [[-15.45, -2.4], [-9.6, -2.9], ...smooth([[-9.75, -3.3], [-10.4, -3.75], [-11.0, -4.35], [-11.45, -5.0]], 3), [-11.9, -6.0], [-14.3, -6.0]];

// ------------------------------------------------------------------------------------------- the rotor about its own axis, heavy side to -y
export const R = {
  outer: 11.43, flat: 10.88, hub: 3.35, bore: 2.65, race: 1.96, flutes: 9.08, band: [9.4, 10.68], count: 188,
  square: [0, -5.94], half: 1.92, name: { r: 10.05, cap: 0.72, wide: 11.95 },
  // its upper edge, from the rim's end to the hub, on the right
  edge: smooth([[10.88, -0.22], [8.5, -0.24], [7.4, -0.29], [6.5, -0.4], [5.5, -0.69], [4.5, -1.13], [3.95, -1.39], [3.68, -1.47], [3.42, -1.38], [3.17, -1.09]], 4),
};
