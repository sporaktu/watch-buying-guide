// The NOMOS DUW 4001 as plain numbers for movement.js: where every part lies, what outline it has and how high it stands.
// No three.js, so node can load it and lay it over the pictures (that is how it was checked).
//
// NOT IN DIMS: everything here. Millimetres from the middle, x to the right and y up as the BACK shows it with 12 up (the stem on
// the left). Plan: read off DUW4001_Boden_01_PR.jpg, straight on; its outline is a circle of 761.4 px about (1275.9, 1341.0), so
// 65.36 px a mm of the maker's 23.3. Circles were fitted to their edges (0.02), outlines traced on half-millimetre grids (0.05).
// Heights, from the bridges' face down: DUW4001_Boden_02_bare.jpg, its camera solved from nine points of that face (0.9 px left
// over, 42 px a mm of height), so good to about 0.05 where a height is marked [R]; [E] is an estimate between two of those.
const DEG = Math.PI / 180;
export const R0 = 11.65, THICK = 2.6;                    // the movement these numbers belong to [M]

export const polar = (r, deg, c = [0, 0]) => [c[0] + r * Math.cos(deg * DEG), c[1] + r * Math.sin(deg * DEG)];
/** Points of an arc from a0 to a1 degrees about c, about one every `step` mm. */
export const bow = (r, a0, a1, c = [0, 0], step = 0.16) => {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * DEG * r / step));
  return Array.from({ length: n + 1 }, (_, i) => polar(r, a0 + (a1 - a0) * i / n, c));
};
export const ring = (r, c = [0, 0], n = 48) => Array.from({ length: n }, (_, i) => polar(r, 360 * i / n, c));
/** A smooth line through points (Catmull-Rom), k steps between two. */
export function smooth(p, k = 4) {
  const n = p.length, at = (i) => p[Math.min(n - 1, Math.max(0, i))], out = [];
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < k; j++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], t = j / k;
    const q = (m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t);
    out.push([q(0), q(1)]);
  }
  out.push(p[n - 1]);
  return out;
}
/** Where two circles cross; of the two points the one on the side `up` of the line between their middles. */
function cross([ax, ay], ra, [bx, by], rb, up) {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy), a = (ra * ra - rb * rb + d * d) / (2 * d), h = Math.sqrt(ra * ra - a * a) * up;
  return [ax + (dx * a - dy * h) / d, ay + (dy * a + dx * h) / d];
}
const angle = (p, c) => Math.atan2(p[1] - c[1], p[0] - c[0]) / DEG;

// ---- heights
export const Z = {
  face: 0, cap: 0,                                       // the ribbed face; the stud's cap stands level with it [R]
  disc: -0.02, crown: -0.03, blue: -0.06, steel: -0.05,  // ratchet's disc, crown wheel's, blue and steel screws [R]
  index: -0.04, index2: -0.13, shock: -0.08, block: -0.09, ruby: -0.2,      // stud carrier, regulator, shock ring, gilt block, cap jewel [R]
  jewel: -0.16,                                          // the train's stones in their sinks [R] 0.15 to 0.22
  tooth: -0.12, floor: -0.46, slab: -0.5,                // the wheels' teeth, the wells' floors, the bridges' underside at the wells [E]
  boss: -0.33, foot: -0.55,                              // the cock's sunk seat for the regulator [E]
  mid: -0.89,                                            // the bridges' foot, and the face of the layer under them [R]
  third: -0.6, spring: -0.76,                            // the gilt wheel that passes over the balance; the spring's lower edge [E]
  rim: -0.87, rimFoot: -1.25,                            // the balance's rim [R]
  pallet: -1.42, plate: -1.47, ground: -1.58, made: -1.72,   // pallet cock, plate's rim, the ground under the balance [R]; MADE IN GERMANY's field [R] 1.7 to 2.0
  drum: -2.28, back: -THICK,                             // where the plate's rim ends [R]; the dial side [M]
};
export const BEVEL = 0.17;                               // the bridges' bright edge: as wide on the plan as it is deep on the tilted picture

// ---- the ribs: straight, 30.25 degrees up to the right, 2.0 apart, one crisp edge at -0.2 (measured across eight of them).
// Going up across a rib the metal is brightest just over the edge (240) and falls to 186 just under the next.
export const RIBS = { angle: 30.25, pitch: 2.0, at: -0.2, arc: 15 };        // arc: radius of the cutter's scratches, 60 degrees steep at the bright side and along the rib at the other

// ---- wheels
export const RATCHET = { at: [-2.135, 5.695], tip: 4.02, root: 3.6, teeth: 56, disc: 3.6, bowl: 2.48, bore: 1.1, well: 4.2 };       // [R] teeth: 56, between 55 and 57
export const CROWN = { at: [-5.92, 0.01], tip: 3.06, root: 2.64, teeth: 42, disc: 2.57, ring: 2.5, cap: 2.03, well: 3.34 };         // [R] teeth: 42, between 41 and 43
export const BAL = [6.28, -0.87];
export const BALANCE = { r: 4.66, rin: 4.42, arms: [67, 187, 307], arm: [[0.4, 0.22], [2.0, 0.19], [2.9, 0.23], [3.4, 0.32], [3.8, 0.45], [4.1, 0.62], [4.3, 0.8], [4.44, 0.96]] };
export const THIRD = { tip: 3.46, root: 3.29, rin: 2.86, teeth: 112, spoke: -14.5, spokeW: 0.36, from: -64, to: 52 };                    // on the middle; [R] teeth 0.197 apart

const V = RATCHET.at, K = CROWN.at;
const low = cross(V, RATCHET.well, K, CROWN.well, 1), high = cross(V, RATCHET.well, K, CROWN.well, -1);
const right = low[0] > high[0] ? low : high, left = low[0] > high[0] ? high : low;      // the two corners between the wells
const turnTo = (from, to) => { let a = to; while (a > from) a -= 360; return a; };        // clockwise from one angle to another

// ---- the bridges. Outlines are runs of points, each with the width of its bevel: wide where the edge is free, a hair at the wells
const W = BEVEL, HAIR = 0.03, RB = 11.41;
export const OPEN = { at: [6.3, -0.84], r: 4.77 };        // the main bridge's round opening over the balance
const COVERLINE = smooth([[2.13, 9.6], [2.0, 9.55], [1.3, 9.66], [0.75, 9.92], [0.35, 10.3], [0, 10.62], [-0.5, 10.89], [-1.1, 11.01], [-1.8, 11.0], [-2.8, 10.8], [-3.8, 10.47], [-4.7, 10.05], [-5.5, 9.58]], 3);
export const MAIN = [
  [W, bow(RB, 148.4, 212.3)],
  [W, smooth([[-9.55, -6.32], [-9.35, -6.43], [-9.1, -6.4], [-8.8, -6.22], [-8.5, -6.0], [-8.15, -5.91], [-7.8, -6.02], [-7.6, -6.3], [-7.57, -6.65], [-7.7, -6.98], [-8.0, -7.25], [-8.3, -7.43], [-8.5, -7.5]])],
  [W, bow(RB, 221.7, 253.4)],
  [W, smooth([[-3.12, -10.88], [-3.05, -10.7], [-2.97, -10.3], [-2.75, -9.95], [-2.4, -9.7], [-2.0, -9.59], [-1.6, -9.64], [-1.25, -9.9], [-1.02, -10.3], [-0.92, -10.7], [-0.85, -11.1], [-0.74, -11.32]])],
  [W, bow(RB, 267, 323)],
  [W, smooth([[9.16, -6.6], [9.1, -6.2], [8.95, -5.88], [8.65, -5.6], [8.3, -5.44], [7.95, -5.36]])],
  [W, bow(OPEN.r, 287, 129, OPEN.at)],
  [W, smooth([[3.5, 3.2], [3.55, 3.5], [3.53, 4.0], [3.47, 4.6], [3.47, 5.1], [3.56, 5.55], [3.76, 6.0], [4.08, 6.38], [4.5, 6.72], [5.0, 7.03], [5.5, 7.33], [5.88, 7.52]])],
  [W, smooth([[5.97, 7.7], [5.96, 8.0], [6.0, 8.25], [6.15, 8.5], [6.4, 8.75], [6.58, 8.95], [6.63, 9.12]])],
  [W, bow(RB, 54.9, 70)],
  [W, smooth([[3.82, 10.55], [3.75, 10.2], [3.55, 9.87], [3.25, 9.63], [2.85, 9.51], [2.45, 9.52]])],
  [0.012, COVERLINE],
  [HAIR, bow(RATCHET.well, 129.1, turnTo(129.1, angle(right, V)), V)],
  [HAIR, bow(CROWN.well, angle(right, K), -154.5, K)],
  [HAIR, [...bow(0.37, 255, 180, [-8.9, -1.09], 0.06), ...bow(0.37, 180, 105, [-8.9, 1.15], 0.06)]],
  [HAIR, bow(CROWN.well, 153.5, angle(left, K), K)],
  [HAIR, bow(RATCHET.well, angle(left, V) + 360, 171, V).slice(1)],
  [HAIR, smooth([[-6.22, 6.55], [-6.33, 6.7], [-6.5, 6.68], [-6.7, 6.45], [-6.93, 6.05], [-7.1, 5.55], [-7.35, 5.1], [-7.7, 4.75], [-8.1, 4.55], [-8.5, 4.47], [-8.9, 4.58], [-9.25, 4.9], [-9.5, 5.3], [-9.61, 5.7]])],
];
/** The long thin plate along the rim that holds the click's spring: its grain runs another way. */
export const COVER = [
  [0.012, COVERLINE],
  [HAIR, [[-7.35, 8.2], ...smooth([[-7.42, 7.88], [-7.6, 7.5], [-7.9, 7.22], [-8.2, 7.05], [-8.5, 7.0], [-8.72, 7.08]])]],
  [0.08, bow(11.38, 140.6, 83.6)],
  [HAIR, smooth([[1.5, 11.2], [1.55, 10.75], [1.68, 10.2], [1.9, 9.82]])],
];
export const COCK = [
  [HAIR, bow(2.15, 47.8, 146, BAL)],
  [0.13, [[4.42, 0.6], [4.33, 1.0], [4.2, 1.8], [4.08, 2.6], [3.97, 3.3], [3.86, 4.0]]],
  [W, smooth([[3.79, 4.5], [3.76, 5.0], [3.82, 5.45], [4.0, 5.88], [4.4, 6.3], [4.9, 6.65], [5.4, 6.93], [5.85, 7.15], [6.2, 7.32], [6.6, 7.37], [6.95, 7.36], [7.2, 7.52], [7.38, 7.77], [7.6, 8.0], [7.88, 8.1], [8.08, 8.03]])],
  [W, bow(RB, 44.1, 23)],
  [W, smooth([[10.53, 4.15], [10.44, 3.85], [10.25, 3.64], [9.97, 3.54], [9.6, 3.57], [9.2, 3.66], [8.85, 3.66], [8.5, 3.55], [8.12, 3.3], [7.8, 2.97], [7.62, 2.6], [7.55, 2.2], [7.56, 1.8], [7.62, 1.3]])],
];
/** The layer under the bridges, open round the balance; its two ends show at the right. */
export const MID = [
  [0.08, bow(11.52, 19, 327.4)],
  [0.08, [[9.45, -5.96], [9.2, -6.15], [8.95, -6.1], [8.4, -5.75]]],
  [HAIR, bow(4.95, 292, 64, OPEN.at)],
  [HAIR, [[9.1, 3.07]]],
];

// ---- the main plate: its rim, cut flat where the stem goes in; the strip and the field at the right
export const RIM = [
  [0.07, [...bow(R0, 19.4, 176.2), [-11.43, 0.58], [-11.43, -0.62], ...bow(R0, 183.9, 326.4)]],
  [0, bow(11.0, 326.4, 19.4)],
];
const STEP = [[11.2, -0.14], [11.0, -1.2], [10.75, -2.4], [10.45, -3.5], [10.15, -4.4], [10.0, -5.0], [9.75, -5.5], [9.4, -5.9]];
export const STRIP = [[0.05, bow(R0, 326.4, 359.4)], [0.05, smooth(STEP, 3)], [0, [[9.2, -6.2]]]];
export const MADEFIELD = [[0.05, bow(R0, -0.8, 19.2)], [0, [[10.4, 4.3], [8.0, 4.0], ...bow(4.4, 62, 12, BAL), [10.7, -0.3]]]];
export const GROUND = [[0, [...bow(5.0, 66, 288, OPEN.at), [8.4, -6.5], [9.5, -6.55], ...smooth(STEP, 3).reverse(), [10.6, 0.4], [10.3, 1.4], [9.6, 2.5]]]];
export const ESCAPE = { at: [3.0, -3.5], r: 0.68 };      // the opening where the escapement shows
export const LAND = [[0.02, smooth([[7.3, 2.6], [8.2, 2.75], [8.75, 2.3], [9.08, 1.6], [9.05, 0.9], [8.8, 0.3], [8.45, -0.3], [7.9, -0.9], [7, -1], [6.2, 0.5], [6.6, 2], [7.3, 2.6]], 3)]];
export const PLATEPINS = [{ at: [9.375, -0.18], r: 0.36 }, { at: [7.73, -4.83], r: 0.34 }];
export const PALLETCOCK = [[0.03, smooth([[2.6, -2.55], [3.0, -2.05], [3.6, -1.77], [4.4, -1.7], [5.3, -2.0], [6.1, -2.9], [6.3, -4.0], [6.05, -4.62], [5.2, -4.63], [4.6, -4.63], [4.1, -4.5], [3.76, -4.1], [3.68, -3.65], [3.8, -3.2], [3.5, -2.85], [3.0, -2.7], [2.6, -2.55]], 3)]];
export const PALLETJEWEL = { at: [4.54, -3.78], r: 0.29, ring: 0.85 };
export const PALLETS = [[3.08, -3.18], [3.12, -2.75], [3.22, -2.5], [3.45, -2.42], [3.86, -2.58], [3.9, -2.95], [4.0, -3.22], [3.82, -3.36], [3.5, -3.2], [3.3, -3.0]];
export const PALLETSTONE = [[3.4, -2.7], [3.62, -2.76], [3.32, -3.86], [3.08, -3.74]];
export const STUDSCREW = { at: [8.1, -2.72], r: 0.5, deg: -30 };             // the dark blue screw under the stud

// ---- let into the bridges
export const BLUE = [{ at: [3.852, 8.265], deg: 1 }, { at: [7.21, 5.456], deg: 9 }, { at: [-8.689, 3.33], deg: 37 }, { at: [-8.166, -3.685], deg: -3 }, { at: [6.745, -6.832], deg: 12 }];
export const BLUESCREW = { r: 0.7, sink: 0.826 };
export const JEWELS = [{ at: [0, 0.01], r: 0.64, sink: 0.72 }, { at: [-1.673, -3.48], r: 0.575, sink: 0.72 }, { at: [0.01, -6.335], r: 0.578, sink: 0.72 }, { at: [3.06, -6.39], r: 0.585, sink: 0.72 }];
export const STEMSCREW = { at: [-9.98, -1.45], r: 0.47, sink: 0.67, deg: -55 };
export const SCREWS = [{ at: [0.76, 10.76], r: 0.51, deg: 103 }, { at: [-8.13, 6.03], r: 0.56, deg: -43 }];          // steel, on the cover and the click
export const LOWSCREWS = [{ at: [6.6, 7.98], r: 0.47, deg: -17 }, { at: [-8.15, -6.55], r: 0.48, deg: -31 }];         // steel, deep in the pockets of the rim
/** The two screws that hold the movement in the case: not on the bare movement, but on 237's back picture (59.9 px a mm). Their heads reach 0.17 past the plate. */
export const CASESCREWS = [{ at: [2.72, 10.5], r: 0.97, deg: -29 }, { at: [-1.87, -10.62], r: 0.935, deg: -80 }];
export const CAPSCREWS = [{ at: [-5.92, 1.09], deg: -17 }, { at: [-5.92, -1.0], deg: 84 }];
export const CAPSCREW = { r: 0.5, sink: 0.54 };
export const RATCHETSCREW = { r: 1.03, deg: -54 };
export const CLICK = [
  [0.03, [[-5.16, 7.72], [-5.6, 8.2], [-5.74, 8.29], [-6.85, 8.22], [-7.0, 8.13], ...smooth([[-7.45, 7.6], [-7.9, 7.15], [-8.4, 6.8], [-8.9, 6.5], [-9.28, 6.15], [-9.48, 5.75], [-9.46, 5.4], [-9.25, 5.0], [-8.85, 4.66], [-8.4, 4.57], [-8.0, 4.66], [-7.7, 4.95], [-7.45, 5.4], [-7.2, 5.85], [-6.9, 6.5], [-6.6, 7.1], [-6.2, 7.65], [-5.95, 7.83], [-5.75, 7.86]]), [-5.3, 7.76]]],
];
/** The click's slot: two half circles and the lines between them. */
export const CLICKSLOT = (() => { const a = [-8.6, 5.48], b = SCREWS[1].at, t = angle(b, a), r = 0.6; return [...bow(r, t + 90, t + 270, a, 0.08), ...bow(r, t - 90, t + 90, b, 0.08)]; })();
/** What lies open under the wheels: dark, with gilt train wheels in it. */
export const GAPS = [[...bow(4.24, -112, -27, V), ...bow(3.3, -27, -112, V)], [...bow(3.38, -36, 34, K), ...bow(2.4, 34, -36, K)]];
/** Where a gilt wheel shows through between the teeth: [from, to] degrees about the ratchet's middle, read off the picture. */
export const GLINTS = [[-104, -91], [-82, -72], [-46, -34]];
export const SLOTPINION = { x0: -9.07, x1: -8.58, y: -0.07, half: 1.12, r: 4, pitch: 0.2 };       // [R] ridges 0.2 apart

// ---- the regulator: two open rings, one for the stud, one for the spring's gilt block
const B = BAL, cap = (p, r, a, way = 1) => bow(r, a, a + 180 * way, p, 0.05);
/** An arc whose radius changes evenly on its way. */
const swell = (r0, r1, a0, a1) => { const n = Math.ceil((a1 - a0) / 4); return Array.from({ length: n + 1 }, (_, i) => polar(r0 + (r1 - r0) * i / n, a0 + (a1 - a0) * i / n, B)); };
export const INDEX = [                                   // the stud's carrier, on top
  ...swell(1.82, 1.95, 163, 297),
  ...smooth([[7.3, -2.71], [7.5, -2.84], [7.9, -3.26], [8.15, -3.46], [8.5, -3.42], [8.85, -3.1], [8.98, -2.78], [8.9, -2.58], [8.55, -2.28], [8.27, -2.0], [8.24, -1.75]], 3),
  ...swell(1.99, 1.82, 337, 472), ...cap(polar(1.7, 472, B), 0.12, 472).slice(1, -1),
  ...bow(1.58, 472, 163, B), ...cap(polar(1.7, 163, B), 0.12, 343).slice(1, -1),
];
export const INDEXHOLE = [[7.74, -2.52], [8.05, -2.23], [8.36, -2.5], [8.02, -2.86]];
export const FORK = [                                    // the regulator itself, under it, with two prongs
  ...bow(2.09, 143, 238, B),
  [5.22, -2.88], [5.13, -3.1], [4.98, -3.4], [4.88, -3.75], [4.73, -4.04], [4.74, -4.2], [4.83, -4.3], [4.94, -4.33], [5.05, -4.29], [5.16, -4.08],
  [5.4, -3.3], [5.47, -3.0], [5.56, -2.9], [5.69, -2.89], [5.79, -2.98], [5.77, -3.12], [5.62, -3.75], [5.44, -4.32], [5.49, -4.47], [5.6, -4.53], [5.74, -4.52], [5.85, -4.42], [5.98, -4.1], [6.07, -3.7], [6.03, -3.25], [6.1, -3.05], [6.25, -2.97],
  ...bow(2.09, 275, 398, B), ...cap(polar(1.97, 398, B), 0.12, 398).slice(1, -1), ...bow(1.85, 398, 143, B), ...cap(polar(1.97, 143, B), 0.12, 323).slice(1, -1),
];
/** A round button with two flat sides: the stud's cap and the gilt block. */
const button = ({ at, r, half, deg }) => { const t = Math.asin(half / r) / DEG; return [...bow(r, deg - t, deg + t, at, 0.07), ...bow(r, deg + 180 - t, deg + 180 + t, at, 0.07)]; };
export const STUDCAP = { at: [8.42, -2.92], r: 0.52, half: 0.36, deg: 43 };
export const GILTBLOCK = { at: [5.49, -3.64], r: 0.54, half: 0.35, deg: 16 };
export const STUDLOOP = button(STUDCAP), BLOCKLOOP = button(GILTBLOCK);
export const SHOCK = { r: 1.56, land: 1.4, bore: 0.92, setting: 0.66, stone: 0.55, slot: 0.27, tilt: -97 };
/** The shock spring as flat bent strips: centre lines, about 0.12 wide. */
export const LYRE = [
  [[6.42, -0.02], [6.02, -0.06], [5.7, -0.32], [5.9, -0.5], [5.98, -0.75], [5.88, -1.0], [5.53, -1.22], [5.74, -1.48], [5.97, -1.67], [5.93, -1.9]],
  [[6.42, -0.02], [6.76, -0.12], [7.02, -0.44], [6.82, -0.58], [6.67, -0.8], [6.7, -1.05], [6.88, -1.4], [6.6, -1.6], [6.34, -1.7], [6.3, -1.92]],
];
export const LYRETAB = [[6.17, 0.26], [6.67, 0.26], [6.68, -0.06], [6.16, -0.06]];

// ---- the balance spring: outward against the clock to a kink at 211 degrees, then its last bow at r 2.9 to the stud
export const SPRING = { r0: 0.42, r1: 2.31, turns: 12, kink: 211, out: 2.9, stud: 313 };

// ---- words, one entry a word, since the gaps between words are narrower than an even spacing gives: [text, left edge, width, height's
// middle], outline to outline. Outlines are 0.65 high with strokes of 0.1. The number is the one in 237's picture, not the bare movement's
export const WORDS = { cap: 0.55, weight: 0.18, stretch: 1.12, list: [
  ['DUW', -5.9, 1.92, -5.125], ['4001', -3.69, 1.88, -5.125], ['N\u00ba', -5.9, 0.93, -6.17], ['17394', -4.56, 2.4, -6.17],
  ['NOMOS', -5.9, 3.1, -7.72], ['GLASH\u00dcTTE', -2.4, 5.16, -7.72], ['DEUTSCHE', -5.9, 4.63, -8.77], ['UHRENWERKE', -0.9, 6.27, -8.77]] };
/** 17 RUBINE round the middle, tops inward: [text, clock angle of its middle, degrees from end to end]. */
export const RUBIES = { r: 10.63, cap: 0.56, weight: 0.18, stretch: 1.08, list: [['17', 291.9, 4.6], ['RUBINE', 278.6, 17.8]] };
export const MADE = { cap: 0.355, weight: 0.15, deg: 101, list: [['MADE IN', [10.46, 1.92], 2.28], ['GERMANY', [10.93, 1.93], 2.65]] };
