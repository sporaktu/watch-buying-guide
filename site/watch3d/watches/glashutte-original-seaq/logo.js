// The double-G of Glashütte Original, traced from a sharp photo of the clasp plaque (the plaque straightened to a
// rectangle; the two letters are mirror images and agree to 0.09 mm on a 4.26 mm letter). One outline, used by the
// crown, the clasp, and (merged into the trident) the case back.
// Pure maths, no three.js. Units: the letter is 1 high; the origin is the middle of the pair.

const H = 4.26, MID = 0.14; // mm on the clasp: height of the letters, and their middle in the traced points
const TRACE = [ // the right-hand G, clockwise from the upper end of its spine
  [0.25, 1.54], [1.09, 2.26], [3.86, 2.26], [4.57, 1.56], [4.55, 1.08], [3.97, 0.71], [3.13, 1.29], [1.83, 1.29],
  [1.61, 1.08], [1.61, -0.98], [1.83, -1.18], [3.14, -1.18], [2.58, -0.42], [2.61, 0.0], [3.05, 0.38], [3.48, 0.38],
  [4.54, -0.46], [4.55, -1.38], [3.82, -1.98], [1.06, -1.98], [0.25, -1.41],
];

/** Width of the pair when it is 1 high. */
export const LOGO_ASPECT = (2 * 4.57) / H;

/**
 * Outlines of the two letters as [[x, y], ...] lists, anticlockwise, for a pair `height` tall centred on (0, 0).
 * Index 0 is the left letter (the mirrored one), index 1 the right.
 */
export function doubleG(height = 1) {
  const k = height / H;
  const right = TRACE.map(([x, y]) => [x * k, (y - MID) * k]).reverse();
  const left = TRACE.map(([x, y]) => [-x * k, (y - MID) * k]);
  return [left, right];
}
