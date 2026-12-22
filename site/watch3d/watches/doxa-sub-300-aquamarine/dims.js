// Doxa Sub 300 Aquamarine, ref. 821.10.241.10: every size two parts share. Pure maths, so it loads in node and can be
// checked without a browser. mm; the dial faces +Z, 12 is +Y, 3 is +X, z = 0 the underside of the mid-case at 3 o'clock.
// Marks: [M] Doxa's own figure, [R] read off a picture (research/watch3d/doxa-sub-300-aquamarine.md says which), [E] estimate.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';

export const D = {
  // mid-case
  width: 42.5,                       // [M]
  lugToLug: 45,                      // [M]
  height: 13.4,                      // [M] case back to the top of the crystal
  flankR: 33.2, flankCX: -11.94,     // [R] each flank is one arc from lug to lug
  tipX: 12.42, tipY: 22.5,           // [R] a lug's outer corner
  slotX: 10.15, slotY: 17.6,         // [R] the gap between the lugs (20 mm [M]) and its inner wall
  deckR: 18.3, deckZ: 4.3, deckFall: 0.42,   // [R] the brushed top is one cone round the dial: 23 degrees
  underDrop: 0.95,                   // [R] the lugs' tips hang this far below the middle of the flank
  boreR: 17.3,                       // [E] inside of the ring, hidden by the bezel and the back
  notchX: 18.5, notchY: 3.42,        // [R] the cut the crown stands in
  // crown
  crownZ: 2.8, crownR: 3.2, crownX0: 18.7, crownX1: 22.75, crownEnd: 23.72,   // [R]
  crownFlutes: 40,                   // [R] 0.5 mm apart on the maker's front picture
  // bezel
  toothR: 19.6, notchR: 19.1, groups: 30, groupPhase: 2,   // [R] 30 toothed lands, 12 degrees apart
  bezelZ1: 8.12, rimZ1: 7.95, toothZ1: 7.72, toothZ0: 7.2, rimZ0: 7.0,       // [R]
  skirtR: 17.6, skirtZ0: 4.72,       // [R]
  grooveR0: 16.15, grooveR1: 16.45, scaleR0: 14.15,        // [R]
  bezelClicks: 120,                  // [E] Doxa says one way only; the count is not published
  // crystal
  glassR: 14.05, glassZ0: 8.0, shoulderR: 13.2, shoulderZ: 9.95, apexZ: 10.6,   // [R] apex [E]
  glassInR: 12.95, glassInZ: 9.45,   // [E]
  // dial: drawn where it is seen, about 1.2 mm above where it must sit, as the crystal here does not bend light
  dialR: 12.4, dialZ: 6.5,           // [R] apparent depth
  hourZ: 6.95, minuteZ: 7.28, secondsZ: 7.6, hubZ: 8.0,    // [E]
  // case back
  backR: 17.6, coneR0: 16.9, medalR: 11.05,                // [R]
};
D.backZ = +(D.apexZ - D.height).toFixed(2);                // -2.8, from the maker's height

export const deckZ = (r) => D.deckZ - D.deckFall * (r - D.deckR);
export const flankX = (y) => D.flankCX + Math.sqrt(D.flankR ** 2 - y * y);
export const underZ = (y) => -D.underDrop * (y / D.tipY) ** 2;
/** Top of the end link, the same all the way across. [R] 29 degrees, a little bowed. */
export const endTop = (y) => 3.9 - 0.5 * (y - 17.7) - 0.012 * (y - 17.7) ** 2;
export const END = { y1: 23.0, stubY: 20.35, underZ: -1.0 };   // [R]

// ---- the bezel's two scales
/** No-decompression limits: [minutes, metres, where the figures stand in degrees]. [R] The ticks stand at the minutes. */
export const DEPTHS = [[5, 60, 28.2], [6, 55, 38.6], [8, 50, 48.5], [10, 45, 60.9], [15, 40, 90], [18, 35, 108], [25, 30, 150], [34, 25, 204.2], [50, 20, 301]];

// ---- the beads-of-rice bracelet. Seven columns: a brushed edge, five polished beads, a brushed edge. The edges and
// beads 2 and 4 are one rigid row (A), beads 1, 3 and 5 the next (B), half a pitch on; every overlap is a joint.
// The chain therefore has a joint every half pitch, and piece j runs from joint j to joint j + 1 and a quarter pitch past each.
export const BAND = {
  link: 7.5,                         // [R] one edge link to the next, four readings from 7.2 to 8.0
  rows: 9,                           // [R] edge links on each half, counted on Doxa's picture of the whole bracelet
  pitch: 3.75, segments: 18,
  head: 15.0,                        // [R] half the closed clasp, joint to seam
  pin0: [22.1, -0.45], heading0: -36 * DEG,   // [R]
  up: 1.55, down: 1.55,              // [R] edge links 3.1 thick
  bead: 2.45, beadLen: 7.12, beadUp: 1.62, beadDown: 1.3,   // [R] width and length; heights [E]
  edgeLen: 7.36,                     // [R]
  beadsX: 6.13,                      // [R] outer side of the five beads
  peak: 0.42, spread: 0.24, second: 0.35, peak2: 1, spread2: 0.12, base: 0.35,   // [E] the drape
  maxTurn: 15 * DEG,
};
/** Outer side of the edge links, s mm along from joint 0. [R] The first two links do all the tapering. */
export function edgeX(s) {
  const P = [[-9, 11.42], [2.0, 11.42], [9.2, 10.85], [9.6, 10.78], [16.8, 10.12], [17.2, 9.96], [999, 9.92]];
  for (let i = 1; i < P.length; i++) if (s <= P[i][0]) { const [a, x] = P[i - 1], [b, y] = P[i]; return x + (y - x) * (s - a) / (b - a); }
  return 9.92;
}
/** Pieces: { j, row: 'A' | 'B' }. Piece 0 is the first row of three beads, held by the end link. */
export const pieces = () => Array.from({ length: BAND.segments }, (_, j) => ({ j, row: j % 2 ? 'A' : 'B' }));

export const CLASP = { width: 21.5, half: 15.4, lock: 9.2, up: 2.5, bowR: 62 };   // [R], height and bow [E]

let solved = null;
export function solveBand() {
  if (solved) return solved;
  const L = solveLoop(BAND), failures = checkLoop(L);
  L.pins.forEach((p, k) => { if (p[1] + BAND.up > D.backZ && Math.abs(p[0]) < 21.5) failures.push(`joint ${k} sits inside the case`); });
  if (BAND.beadsX > edgeX(999) - 3) failures.push('no room for the edge links');
  return (solved = { L, failures });
}

/** Everything that must fit. Returns the failures, one line each. */
export function checkDims() {
  const bad = [], near = (a, b, tol, what) => { if (Math.abs(a - b) > tol) bad.push(`${what}: ${a.toFixed(3)}, wanted ${b}`); };
  near(2 * flankX(0), D.width, 0.05, 'width over the flanks');
  near(2 * D.tipY, D.lugToLug, 0.05, 'lug to lug');
  near(flankX(D.tipY), D.tipX, 0.08, 'the flank meets the lug tip');
  near(D.apexZ - D.backZ, D.height, 0.001, 'height');
  if (2 * D.slotX < 20.05) bad.push('the lug gap is under 20 mm');
  if (D.skirtZ0 < deckZ(D.skirtR) + 0.05) bad.push('the bezel rubs on the case');
  if (D.skirtR >= D.notchR) bad.push('the bezel has no overhang');
  if (D.crownX0 < D.skirtR + 0.5) bad.push('the crown stands in the bezel');
  if (D.crownZ + D.crownR > D.rimZ0 - 0.2) bad.push('the crown touches the bezel');
  if (D.hourZ < D.dialZ + 0.3 || D.minuteZ < D.hourZ + 0.28 || D.secondsZ < D.minuteZ + 0.25) bad.push('two hands touch');
  if (D.hubZ + 0.2 > D.glassInZ) bad.push('the hands touch the crystal');
  if (D.dialR > D.glassInR) bad.push('the dial is wider than the crystal');
  if (D.coneR0 > D.backR || D.medalR > D.coneR0) bad.push('the case back is out of order');
  bad.push(...solveBand().failures);
  return bad;
}
