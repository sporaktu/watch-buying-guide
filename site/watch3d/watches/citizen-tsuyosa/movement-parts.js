// Where everything on the back of the Citizen 8210 lies, in millimetres. Plain data; movement.js gives it heights and finishes.
//
// [R] all of it, unless marked. Four press pictures were straightened onto one frame, fitted on sixteen points of the bridges (they agree
// within 0.1 mm): tbz_4 (its own frame, nearly square on; the back opening's edge is D.backGlassR), abtw_8, 1260_1 and the macro tbz_5.
// Outlines of the bridges come from tbz_5, tbz_4 and abtw_8; the rotor's outline and lettering from tbz_4 and abtw_8, turned upright.
// FRAME of the fixed parts: tbz_4 as photographed (12 down, winding stem at STEM), seen from behind, x right, y up. The rotor has its own
// frame: weight down, lettering upright. Miyota's drawing of the 8215, a sister calibre [M], has the same balance place, casing screws
// and stem, and gives the heights.
export const STEM = 54.1;             // degrees clockwise from up: the stem in FRAME (54.4 on tbz_4; the drawing puts it at 53.9)
export const BALANCE = { at: [-6.28, 2.73], r: 4.62, rim: 0.48, arms: [14.7, 134.7, 254.7] };

// ---- the train bridge. Three turned levels about the movement's middle: a brushed plateau, a slope, a ring, and a lower rim outside it
export const TURN = { plateau: 8.2, slope: 8.67, ring: 10.57 };
export const BRIDGE_LEFT = [[-7.47, -7.73], [-6.84, -5.67], [-6.68, -5.15], [-6.05, -3.2], [-5.87, -2.69], [-5.74, -2.49], [-5, -1.6], [-4.5, -0.91], [-3.72, 0.26], [-3.07, 1.09],
  [-2.11, 2.26], [-1.67, 2.57], [-1.54, 2.78], [-1.52, 3.13], [-1.61, 3.57], [-1.72, 3.96], [-2.03, 4.6], [-2.33, 5.27], [-2.67, 5.77], [-3, 6.2], [-3.19, 6.6], [-3.22, 6.9], [-3.2, 7.2], [-3, 7.6], [-2.73, 7.8]];
export const BRIDGE_TOP = [[-2.43, 8.4], [-1.73, 9.6], [-1.13, 10.6], [-0.87, 11.07], [-0.67, 11.37], [-0.43, 11.5], [-0.13, 11.48], [2.47, 11], [4.73, 10.6], [5.8, 10.13], [7.13, 9.27], [7.5, 8.97], [7.61, 8.73], [7.6, 8.27], [7.5, 7.45]];
export const BRIDGE_LOW = [[-7.74, -8.67], [-7.76, -8.96], [-7.53, -9.31], [-6.74, -9.89], [-6.5, -9.99], [-6.26, -9.78], [-6, -9.54], [-5.68, -9.37], [-5.32, -9.34], [-4.79, -9.44]];
// the opening over the barrel's teeth. Its outer side is seen as far as [-3.84, -8.83]; from there it is closed plainly [E]
export const OPENING = { plateau: [[-0.75, -7.94], [-1.7, -7.79], [-3.1, -7.34], [-3.7, -7.02], [-4, -6.88], [-4.3, -6.93], [-4.52, -7.1], [-4.63, -7.35]],
  ring: [[-4.68, -7.5], [-4.42, -8.1], [-3.84, -8.83], [-3.2, -9.25], [-2.2, -9.4], [-1.2, -9.2], [-0.8, -8.75]] };

// ---- what is let into it: [R] middle, then the hole's and the part's radius
export const JEWELS = [
  { at: [-2.22, 6.79], R: 0.75, r: 0.39, deep: 0.34 }, { at: [0.31, 5.88], R: 0.75, r: 0.39, deep: 0.34 },
  { at: [0.5, 2.92], R: 0.51, r: 0.4, deep: 0.16 }, { at: [-2.84, -2.38], R: 0.51, r: 0.43, deep: 0.14 }, { at: [-0.79, -5.96], R: 0.5, r: 0.42, deep: 0.14 },
];
export const SCREWS = { top: { at: [2.51, 9.63], R: 1.02, r: 0.66, deg: 2 }, low: { at: [-6.45, -8.52], R: 1.0, r: 0.66, deg: -18 }, cock: { at: [-10.11, -2.52], R: 1.04, r: 0.65, deg: -74 } };
export const GEARHOLE = { at: [-4.89, -4.42], R: 0.88 }, BIGHOLE = { at: [3.67, 7.67], R: 1.14 };
export const POSTS = { steel: { at: [0, 9.47], R: 0.58, r: 0.31 }, tip: { at: [7.87, 5.6], R: 0.47, r: 0.35 }, brass: { at: [3.73, 5.93], R: 0.47, r: 0.4 }, brassTop: { at: [5.79, 8.6], R: 0.55, r: 0.4 } };

// ---- the balance bridge: a foot on the plate, a step across it, a round head round the balance's middle
export const COCK = {
  head: { at: [-6.25, 2.72], r: 2.24 },
  top: [[-10.51, 1.35], [-10.34, 1.39], [-9.73, 1.96], [-8.86, 2.83], [-8.33, 3.34]],
  right: [[-5.82, 0.48], [-6.03, -0.09], [-6.43, -1.04], [-6.86, -2.04], [-7.08, -2.57], [-7.21, -2.85], [-7.47, -3.17], [-8.25, -4.13], [-9.14, -5.18]],
  foot: [[-10.82, 1], [-11.3, 0.57], [-11.71, 0.21], [-11.87, -0.02], [-11.9, -0.3], [-11.88, -0.83], [-11.82, -1.43], [-11.71, -2.3], [-11.58, -2.91], [-11.34, -3.78], [-11.08, -4.48], [-10.86, -4.91],
    [-10.64, -5.3], [-10.47, -5.65], [-10.34, -5.85], [-10.17, -5.96], [-9.99, -5.98], [-9.77, -5.87], [-9.6, -5.7]],
  stepTop: [[-10.43, 0.87], [-10.21, 0], [-9.9, -1.52]], stepLow: [[-9.53, -3.39], [-9.43, -3.74]],
  pins: [{ at: [-10.97, -0.73], R: 0.46, r: 0.32 }, { at: [-8.27, -2.76], R: 0.46, r: 0.32 }],
  dots: [{ at: [-8.87, 1.26], r: 0.15 }, { at: [-8.37, 0.61], r: 0.2 }, { at: [-7.74, 0.16], r: 0.15 }],
  plus: { at: [-9.74, 0.78], deg: 30, l: 1.05, w: 0.23 }, minus: { at: [-8.17, -0.73], deg: -32.6, l: 1.05, w: 0.23 },
};

// ---- the regulator on it: an open ring with two arms, a turned disc, the shock setting, the stud's arm with its window
export const REG = {
  at: [-6.25, 2.72], out: 1.85, in: 1.58, gap: [206, 241], disc: [1.13, 1.54],
  stud: [[-7.38, 4.18], [-7.12, 4.63], [-7.1, 4.87], [-7.21, 5.17], [-7.38, 5.34], [-7.49, 5.57], [-7.6, 6.09], [-7.8, 6.7], [-7.75, 6.77], [-7.56, 6.76], [-7.21, 6.83], [-6.86, 6.86], [-6.64, 6.99], [-6.47, 7.1],
    [-6.43, 6.96], [-6.36, 6.48], [-6.23, 5.83], [-6.3, 5.57], [-6.36, 5.3], [-6.32, 5], [-6.12, 4.8], [-5.82, 4.65], [-5.4, 4.36]],
  window: [[-7.39, 6.2], [-7.3, 6.33], [-6.99, 6.43], [-6.58, 6.36], [-6.53, 6.22], [-6.67, 5.74], [-6.77, 5.54], [-6.9, 5.51], [-6.99, 5.59], [-7.3, 5.96]],
  lower: [[-8.03, 7.11], [-7.64, 7.22], [-7.47, 7.17], [-7.36, 7.35], [-6.82, 7.39], [-6.69, 7.11], [-6.34, 7.11], [-6.38, 6.7], [-6.69, 6.17], [-7.47, 6.13], [-7.86, 6.78]],
  index: [[-5.5, 4.32], [-5.23, 4.4], [-5.03, 4.47], [-4.82, 4.65], [-4.08, 5.43], [-3.84, 5.64], [-3.64, 5.63], [-3.23, 5.17], [-3.2, 5.04], [-3.3, 4.91], [-4.43, 3.91], [-4.55, 3.78], [-4.62, 3.45]],
  pins: [[-4.37, 4.52], [-3.85, 4.98]], pinR: 0.235, studPin: { at: [-7.12, 7.2], r: 0.1 },
  hex: { r: 0.98, deg: 20 }, lugs: [3, 176], stone: 0.62,
  wire: [[-6.27, 6.13], [-6.12, 6.12], [-5.7, 5.55], [-5.3, 5.42], [-4.95, 5.2], [-4.4, 4.5]],          // the spring's last turn, up to its stud
};

// ---- under the balance: the pallet bridge with its window, the fork, the brake wire
export const PALLET = [[-6.36, 9.71], [-6.19, 9.85], [-5.98, 9.9], [-5.69, 9.88], [-5.45, 9.71], [-5.17, 9.38], [-4.88, 9.05], [-4.68, 8.79], [-4.17, 8.05], [-3.81, 7.71], [-3.68, 7.38], [-3.64, 6.76], [-3.5, 6.14], [-3.47, 5.4],
  [-3.38, 4.09], [-4.95, 3.65], [-7.12, 3.65], [-7.99, 4.3], [-8.51, 4.77], [-8.77, 4.79], [-9.34, 5.22], [-9.67, 5.52], [-10.17, 6.17], [-9.17, 6.87], [-8.51, 7.26], [-8.17, 7.74], [-7.55, 8.71]];
export const PALLET_WINDOW = [[-6.07, 6.54], [-5.82, 6.78], [-5.43, 6.97], [-4.82, 6.86], [-4.17, 6.48], [-4.21, 6.39], [-5.38, 5.61], [-5.73, 5.74], [-5.98, 6.04]];
export const PALLET_DARK = [[[-9.25, 5.22], [-8.86, 5.43], [-8.43, 5.83], [-8.12, 6.26], [-7.99, 6.74], [-7.6, 6.7], [-7.6, 6.09], [-7.82, 5.57], [-8.25, 5.17], [-8.69, 5.0], [-8.95, 5.0]],
  [[-7.8, 8.4], [-7.55, 8.66], [-7.4, 8.36], [-7.17, 8.31], [-6.79, 8.1], [-6.45, 7.71], [-6.69, 7.81], [-6.98, 8.1], [-7.45, 8.17], [-7.71, 8.1]]];
export const PALLET_BAR = [[-9.67, 5.54], [-9.21, 5.96], [-8.64, 6.3], [-8.06, 6.8], [-7.99, 6.52], [-8.08, 6.39], [-8.51, 6.09], [-9.36, 5.37]];
export const PALLET_PIN = { at: [-5.9, 9.05], R: 0.49, r: 0.31 }, PALLET_JEWEL = { at: [-4.53, 5.3], R: 0.5, r: 0.36 }, PALLET_BOSS = { at: [-7.4, 7.76], r: 0.46 };
export const FORK = [[-5.8, 6.75], [-5.3, 7.1], [-4.8, 7.0], [-4.95, 6.72], [-5.45, 6.68], [-4.95, 6.5], [-4.75, 6.05], [-5.08, 5.8], [-5.25, 6.17], [-5.73, 6.39]];
export const WIRE = [[-10.14, 6.67], [-9.74, 7.05], [-6.31, 9.64], [-5.29, 9.45], [-3.45, 6.81], [-3.26, 6.6]];
export const FLOOR = { r: 2.95, screws: [{ at: [-3.95, 2.0], r: 0.22 }, { at: [-5.22, 0.46], r: 0.2 }] };   // the round of steel under the balance

// ---- the main plate, where it shows between the bridges and the case
export const WELL = [[-2.3, 9.62], [-2.98, 9.95], [-3.4, 9.95], [-3.85, 9.71], [-4.26, 9.26], [-4.5, 9.35], [-4.64, 9.57], [-5.2, 10.1], [-5.95, 10.42], [-6.88, 10.08], [-7.26, 9.77], [-7.53, 9.58], [-7.72, 9.23], [-8.05, 8.98], [-8.2, 9.2], [-8.9, 8.75], [-9.7, 7.85], [-10.18, 6.7], [-10.2, 5.5],
  [-10.6, 5.12], [-10.83, 4.8], [-11.09, 4.2], [-11.2, 3.35], [-11.17, 2.4], [-11.2, 1.8], [-10.9, 0.6], [-10.2, -0.5], [-9, -1.5], [-7.6, -2.05], [-6.2, -2.12], [-5.2, -2.1], [-5.55, -3], [-6, -4.4], [-5.8, -5.6], [-5.2, -6.8], [-4.9, -7.8], [-4.1, -9.0], [-2.5, -9.6], [0, -9.7], [4, -8.8], [8, -5],
  [9.2, -1], [9, 3], [7.3, 5], [5.1, 7.3], [4.95, 8.4], [4, 9], [2.6, 8.6], [0, 8.8], [-1.9, 8.6]];
export const CRESCENT = [[-2.24, 9.76], [-2.45, 9.92], [-2.88, 10.03], [-3.36, 9.97], [-3.83, 9.73], [-4.26, 9.26], [-4.4, 9.24], [-4.29, 8.75], [-3.88, 9.02], [-3.45, 9.31], [-2.98, 9.52], [-2.4, 9.61]];
export const LEVER = [[-4.13, 8.17], [-3.88, 8.31], [-3.36, 8.64], [-2.69, 9.05], [-2.33, 9.45], [-2.1, 9.9], [-1.64, 10.24], [-1.17, 10.52], [-1.02, 10.4], [-1.5, 9.95], [-1.79, 9.38], [-2.21, 8.81], [-2.6, 8.48], [-3.17, 8.33], [-3.64, 8.05], [-4, 7.83]];
export const HOLES = [{ at: [-8.61, -6.81], r: 1.34 }, { at: [3.13, 11.7], r: 1.05 }, { at: [-12.05, 1.35], r: 0.6 }, { at: [-0.05, 11.75], r: 0.5 }];
export const SLOT = [[-5.1, 10.66], [-4.0, 11.25], 0.31];
// [R] tbz_4 and abtw_8: the plate is a casting on two levels. PADS stand over the rest, their faces coarse and pale; DOME is the polished
// head in the first hole; PIN sits in a small round hole beside the balance, SLOTPIN in the slot's end; GILT is the strip of gilt seen outside
// the grey plate, as [from, to] in degrees.
export const PADS = {
  slot: [[-5.95, 10.4], [-5.86, 10.76], [-5.5, 11.06], [-4.9, 11.36], [-4.2, 11.68], [-3.72, 11.88], [-3.24, 11.72], [-3.3, 11.4], [-3.24, 11.0], [-3.0, 10.6], [-2.6, 10.3], [-2.2, 10.18], [-2.2, 10.02], [-2.45, 10.02], [-2.88, 10.12], [-3.4, 10.05],
    [-3.9, 9.8], [-4.3, 9.32], [-4.48, 9.4], [-4.68, 9.66], [-5.22, 10.16]],
  neck: [[-8.4, -3.85], [-7.88, -3.73], [-7.33, -3.77], [-6.83, -3.98], [-6.45, -4.23], [-5.95, -4.6], [-5.6, -4.0], [-5.4, -2.9], [-5.35, -2.3], [-6.2, -2.3], [-7.6, -2.24], [-8.4, -2.6]],
  // the band outside the balance bridge's foot and round the dome: from the ragged step to the casing screw
  band: [[-11.93, -3.62], [-11.84, -3.46], [-11.7, -3.42], [-11.62, -3.2], [-11.2, -3.25], [-10.6, -5], [-10.1, -5.5]], bandEnd: [[-7.3, -8.2], [-7.2, -8.9], [-6.75, -9.6], [-6.42, -10.15], [-6.5, -10.75]], bandArc: [238.8, 196.9],
};
export const DOME = { at: [-8.63, -6.78], r: 1.27, light: [0.8, -0.35] }, PIN = { at: [-10.56, 5.97], R: 0.31, r: 0.17 }, SLOTPIN = { at: [-5.1, 10.68], r: 0.25 };
export const GILTS = [[189.5, 193], [196, 213.5], [216, 236], [134, 140], [149, 154]];
export const CASING = [{ at: [-2.1, 11.4], R: 1.15, r: 0.66, deg: -8 }, { at: [-5.26, -10.7], R: 1.2, r: 0.64, deg: -20 }];   // the two casing screws; the drawing has them within 0.2 mm
export const BUSH = { at: [7.97, 8.23], R: 0.5, r: 0.24 }, KNOB = { at: [-7.8, -5.35], r: 0.42 };

// ---- the wheels: middles are their jewels', radii read at the teeth that show; tooth counts from the pitch seen (0.36, 0.29, 0.52)
export const WHEELS = [{ at: [-2.84, -2.38], r: 2.72, teeth: 47, depth: 0.3 }, { at: [0.5, 2.92], r: 2.63, teeth: 57, depth: 0.26 }, { at: [-0.79, -5.96], r: 3.73, teeth: 45, depth: 0.34 }];

// ---- the rotor, in its own frame. Face radius read (11.65 on the 8215 [M]); drop and rim from Miyota's drawing [M]
export const ROTOR = {
  face: 11.35, rim: 12.65, drop: 0.47, chord: -0.05, hub: 2.53, bite: { x: 5.85, y: -0.1, r: 3.08 }, corner: 9.1,
  screw: { r: 1.27, deg: 124 }, circle: 1.63,
  lines: [{ text: 'JAPAN', y: -7.02, cap: 0.97, w: 4.27, t: 0.2 }, { text: 'WATCH CO.', y: -10.43, cap: 0.97, w: 6.93, t: 0.19 }],
  name: { y: -9.02, cap: 1.31 },
  // along the rim, feet outward: the middle radius of the letters, the angle of the first and the last (degrees anticlockwise from +x)
  arcs: [{ text: '8210', r: 10.24, a0: 228.7, a1: 239.1, cap: 0.72, t: 0.18 }, { text: 'TWENTY-ONE', r: 10.15, a0: -62.6, a1: -33.6, cap: 0.74, t: 0.17 }, { text: '21', r: 10.15, a0: -28.6, a1: -25.4, cap: 0.74, t: 0.17 },
    { text: 'JEWELS', r: 10.15, a0: -20.2, a1: -4, cap: 0.74, t: 0.17 }],
  arrow: [[-10.26, -0.58], [-9.8, -0.56], [-9.73, -1.5], [-9.5, -2.4], [-9.13, -3.33], [-8.6, -4.42], [-7.93, -5.47], [-7.22, -6.42], [-8.3, -5.98], [-9.25, -5.42], [-8.72, -5.42], [-9.13, -4.5], [-9.62, -3.5], [-10.02, -2.43], [-10.2, -1.43]],
};

/**
 * The plain capitals and figures of the rotor as strokes, one capital tall. w: width. draw(x, i): the pen's path on a 2D context, i being half
 * the pen's width, so that the letter fills its box. Shapes read off 1260_1.
 */
const pen = (...ls) => (x, i) => { for (const l of ls) l(x, i); };
const line = (...p) => (x, i) => p.forEach(([a, b], k) => x[k ? 'lineTo' : 'moveTo'](typeof a === 'function' ? a(i) : a, typeof b === 'function' ? b(i) : b));
const lo = (i) => i, hi = (i) => 1 - i, R = (w) => (i) => w - i;
const oval = (w, a0, a1) => (x, i) => { x.moveTo(w / 2 + (w / 2 - i) * Math.cos(a0), 0.5 + (0.5 - i) * Math.sin(a0)); x.ellipse(w / 2, 0.5, w / 2 - i, 0.5 - i, 0, a0, a1); };
export const GLYPHS = {
  J: { w: 0.52, draw: (x, i) => { x.moveTo(0.52 - i, 1 - i); x.lineTo(0.52 - i, 0.28); x.bezierCurveTo(0.52 - i, i - 0.04, i, i - 0.04, i, 0.3); } },
  A: { w: 0.8, draw: pen(line([lo, lo], [0.4, hi], [R(0.8), lo]), line([0.24, 0.31], [0.56, 0.31])) },
  P: { w: 0.68, draw: (x, i) => { x.moveTo(i, i); x.lineTo(i, 1 - i); x.lineTo(0.4, 1 - i); x.bezierCurveTo(0.76 - i, 1 - i, 0.76 - i, 0.42, 0.4, 0.42); x.lineTo(i, 0.42); } },
  N: { w: 0.74, draw: line([lo, lo], [lo, hi], [R(0.74), lo], [R(0.74), hi]) },
  W: { w: 0.96, draw: line([lo, hi], [0.27, lo], [0.48, hi], [0.69, lo], [R(0.96), hi]) },
  T: { w: 0.7, draw: pen(line([lo, hi], [R(0.7), hi]), line([0.35, hi], [0.35, lo])) },
  C: { w: 0.72, draw: oval(0.72, 0.75, 5.53) },
  H: { w: 0.68, draw: pen(line([lo, lo], [lo, hi]), line([R(0.68), lo], [R(0.68), hi]), line([lo, 0.52], [R(0.68), 0.52])) },
  O: { w: 0.74, draw: oval(0.74, 0, 6.2832) },
  '.': { w: 0.2, draw: line([lo, lo], [0.101, lo]) },
  Y: { w: 0.7, draw: pen(line([lo, hi], [0.35, 0.46], [R(0.7), hi]), line([0.35, 0.46], [0.35, lo])) },
  '-': { w: 0.36, draw: line([lo, 0.46], [R(0.36), 0.46]) },
  E: { w: 0.6, draw: pen(line([R(0.6), hi], [lo, hi], [lo, lo], [R(0.6), lo]), line([lo, 0.52], [0.46, 0.52])) },
  L: { w: 0.58, draw: line([lo, hi], [lo, lo], [R(0.58), lo]) },
  S: { w: 0.62, draw: (x, i) => { const w = 0.62; x.moveTo(w - i, 0.74); x.bezierCurveTo(w - i, 1.05 - i, i, 1.05 - i, i, 0.73); x.bezierCurveTo(i, 0.46, w - i, 0.56, w - i, 0.27); x.bezierCurveTo(w - i, i - 0.05, i, i - 0.05, i, 0.27); } },
  2: { w: 0.6, draw: (x, i) => { const w = 0.6; x.moveTo(i, 0.7); x.bezierCurveTo(i, 1.06 - i, w - i, 1.06 - i, w - i, 0.7); x.bezierCurveTo(w - i, 0.46, i, 0.36, i, i); x.lineTo(w - i, i); } },
  1: { w: 0.36, draw: line([lo, 0.78], [R(0.36), hi], [R(0.36), lo]) },
  8: { w: 0.62, draw: (x, i) => { const w = 0.62; x.moveTo(w - i - 0.03, 0.75); x.ellipse(w / 2, 0.75, w / 2 - i - 0.03, 0.25 - i / 2, 0, 0, 6.2832); x.moveTo(w - i, 0.27); x.ellipse(w / 2, 0.27, w / 2 - i, 0.27 - i / 2, 0, 0, 6.2832); } },
  0: { w: 0.6, draw: oval(0.6, 0, 6.2832) },
};
