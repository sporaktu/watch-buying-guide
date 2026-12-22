// Shared dimensions of the IWC Portugieser Automatic 42 (IW501702, IW501701), mm.
// Sources: research/watch3d/portugieser-automatic-42.md.
// [M] maker, [P] press, [R] read off a named picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// No three.js here: node loads this file to run checkDims().
//
// THE BACK. Seen from behind with 12 o'clock up, the crown is on the LEFT. Everything behind the dial (back.js, movement.js,
// works.js) is drawn as you look at the back, x to the right and y up, facing +Z, in a group with rotation.y = Math.PI. In that
// group a height h towards the viewer is the world's z = -h. The heights of the calibre are in calibre.js, in that frame.

export const D = {
  // --- mid-case and lugs (case.js) ---
  bandR: 21.2,          // [M] 42.4 across: the brushed case band, a plain cylinder from z = 0 to bandTop
  bandTop: 6.7,         // [R] 6.6 to 7.0 on two side pictures, scaled to the maker's 13.0
  lugX: 11.0,           // [R] the lugs' inner faces, x = +-11: a 22 mm strap
  lugTipY: 26.0,        // [R] 52.0 tip to tip (51.3 on the maker's front, 52.4 on its back; in perspective both mean 52.0 to 52.3)
  barY: 23.0,           // [E] spring bar axis
  barZ: -0.35,          // [E]
  barR: 0.9,            // [E]
  // --- bezel (case.js): a polished ring in two steps ---
  bezelZ0: 6.85,        // [R] a hairline gap over the band, then the wide lower step...
  bezelR: 21.0,         // [R] ...which bulges to this at about z 7.4 and rolls in to
  bezelStepR: 20.72,    // [R] here, z bezelStepZ: the crease from which the second, slightly taller step rises (r 20.71 on the maker's front)
  bezelStepZ: 7.78,     // [R] the lower step is the lower of the two on the side pictures: 0.9 against 0.95
  bezelTop: 8.75,       // [R] top edge of the upper step
  bezelInnerR: 19.95,   // [R] its inner edge, where the glass comes out
  // --- crystal: a box of sapphire with a rounded shoulder (case.js) ---
  glassR: 19.85,        // [R] the upright wall
  glassWallZ: 9.55,     // [E] the wall runs up to here...
  glassShoulderR: 18.7, // [E] ...and rolls over to here
  glassShoulderZ: 10.3, // [E]
  glassTop: 10.6,       // [M] with backZ: 13.0 over all
  glassThick: 1.15,     // [E]
  seatZ: 8.3,           // [E] the glass's lower rim
  // --- crown (case.js), on the 3 o'clock axis ---
  crownZ: 3.6,          // [R]
  crownR: 3.42,         // [R] 6.83 over the teeth on the maker's front
  crownX0: 21.55,       // [R] toothed body from here (a collar joins it to the band)...
  crownX1: 23.7,        // [R] ...to here,
  crownX2: 24.3,        // [R] and the domed end with the emblem to here
  crownTeeth: 26,       // [R] by their spacing on the maker's front, 13.8 degrees
  // --- dial (dial.js) ---
  dialZ: 6.3,           // [E] the dial's face
  dialR: 18.55,         // [R] its edge
  rehautR: 19.5,        // [R] top of the polished ring round it, at seatZ
  railR0: 17.13,        // [R] the minute track's inner line (centre)...
  railR1: 17.86,        // [R] ...and its outer line
  subX: 10.53,          // [R] centres of the two sub-dials: small seconds at -subX (9 o'clock), power reserve at +subX
  subR: 5.95,           // [R] rim of each sunk floor
  subDrop: 0.14,        // [E]
  dateY0: -12.72,       // [R] the date window, top...
  dateY1: -16.39,       // [R] ...and bottom,
  dateHalf0: 1.30,      // [R] half its width at the top
  dateHalf1: 1.60,      // [R] and at the bottom (its sides are radial)
  dateDiscZ: 5.85,      // [E]
  // --- appliques (applied.js) ---
  numeralH: 2.5,        // [R] cap height; every numeral stands upright
  numeralTop: 6.62,     // [E] top face
  markerR: 17.47,       // [R] centre of the twelve small blocks, over the minute track
  markerL: 1.23,        // [R]
  markerW: 0.83,        // [R]
  markerTop: 6.68,      // [E]
  // --- hands (hands.js): height of each hand's highest point ---
  subHandZ: 6.62,       // [E]
  subCapZ: 6.78,        // [E]
  hourZ: 7.35,          // [E] the hub stack is tall: its shadow on the maker's front falls 0.5 away
  minuteZ: 7.95,        // [E]
  capZ: 8.35,           // [E]
  hourLen: 12.75,       // [R]
  minuteLen: 17.65,     // [R]
  hubR: 1.74,           // [R] the hour hand's round foot
  // --- case back (back.js), z below 0 ---
  backR: 21.02,         // [R] the sloped polished ring that carries the engraving, from here at z = 0
  backTextR: 20.57,     // [R] middle of the lettering, on two photographs of steel watches
  backRimR: 19.62,      // [R] the ring's inner edge, just outside the glass
  backGlassR: 19.55,    // [R] the glass's edge
  backOpenR: 19.03,     // [R] what shows of the movement
  backDomeR: 18.9,      // [E] the glass is domed out to here, then falls to its edge
  backRimZ: -1.75,      // [E]
  backZ: -2.4,          // [M] with glassTop: the back's sapphire is domed, its middle the lowest point of the head
  backGlassThick: 1.0,  // [E]
  backScrewX: 12.9,     // [R] the four screws in the ring's ears, at (+-12.9, +-17.2) from the case's centre
  backScrewY: 17.2,     // [R]
  backScrewR: 0.72,     // [R]
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));

// The lug's side profile [P]: a camera fitted to SJX's picture of the gold case (band edges, all four lugs, crown; 1.5 px, 0.09 mm).
export const LUG = {
  y0: 11,               // the flank leaves the band's circle, and its top line the band's height, here
  tipOut: 25.09,        // the tip's outer corner
  topEnd: -2.18,        // where the top has turned upright, just over the tip's rounded lower edge
  topA: 2.25, topB: 0.57,        // z falls as (1 - t^A)^B
  underY0: 14, underY1: 24.6, underEnd: -2.36, underPow: 1.75,   // the underside: one S between these
};
/** Height of the lug's polished top along its outer edge, at a distance |y| from the centre. */
export function lugTop(y) {
  const t = clamp01((Math.abs(y) - LUG.y0) / (LUG.tipOut - LUG.y0));
  return LUG.topEnd + (D.bandTop - LUG.topEnd) * Math.pow(Math.max(0, 1 - t ** LUG.topA), LUG.topB);
}
/** Underside of the lug along the same edge: level with the band's underside, then an S down to the tip. */
export function lugUnder(y) {
  const t = clamp01((Math.abs(y) - LUG.underY0) / (LUG.underY1 - LUG.underY0)) ** LUG.underPow;
  return LUG.underEnd * t * t * (3 - 2 * t);
}
// The lug's outer edge from above, [|y|, |x|]: the mean of the maker's front and back pictures (left side, clear of the shadow).
// It leaves the band's circle near |y| 11.
const LUG_EDGE = [[11, 18.13], [12, 17.69], [13, 17.2], [14, 16.75], [15, 16.32], [16, 15.9], [17, 15.52], [18, 15.17], [19, 14.86],
  [20, 14.56], [21, 14.28], [22, 14.02], [23, 13.78], [24, 13.56], [25, 13.4], [26, 13.3]];
/** Outer edge of a lug seen from above, a positive x at |y|. The tip is cut on the slant: tipY(x). */
export function lugOuterX(y) {
  const a = Math.min(26, Math.max(11, Math.abs(y))), i = Math.min(LUG_EDGE.length - 2, Math.floor(a - 11)), f = a - 11 - i;
  const at = (k) => LUG_EDGE[Math.min(LUG_EDGE.length - 1, Math.max(0, k))][1];
  const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
  return p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)));
}
/** How far out the lug's tip reaches at |x|, [R]: 26.0 at its inner corner, 25.1 at the outer one, a slightly bowed line. */
export function tipY(x) {
  const t = clamp01((Math.abs(x) - D.lugX) / 2.4);
  return D.lugTipY - 0.78 * t - 0.12 * t * t;
}

/** Outside of the front crystal: height at radius r, from the dome to the top of its upright wall at glassR. */
export function glassOuter(r) {
  const a = Math.abs(r), rs = D.glassShoulderR, sag = D.glassTop - D.glassShoulderZ;
  if (a <= rs) return D.glassTop - sag * (a / rs) ** 2;
  const u = clamp01((a - rs) / (D.glassR - rs));
  return D.glassWallZ + (D.glassShoulderZ - D.glassWallZ) * Math.sqrt(Math.max(0, 1 - u * u)) - 2 * sag / rs * (a - rs) * (1 - u);
}
/** Its underside, to r 18.4. */
export function glassInner(r) { return glassOuter(Math.min(Math.abs(r), 18.4) * 0.985) - D.glassThick; }
/** Outside of the back's sapphire: world z at radius r (negative), domed, to backDomeR. */
export function backGlass(r) { const t = Math.min(1, Math.abs(r) / D.backDomeR); return D.backZ + 0.45 * t * t; }

/** Returns a list of failures, empty when every check holds. */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs(D.glassTop - D.backZ - 13) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 13.0`);
  need(Math.abs(2 * D.bandR - 42.4) < 0.05, `the case is ${(2 * D.bandR).toFixed(2)} across, not 42.4`);
  need(D.bezelR < D.bandR && D.bezelStepR < D.bezelR && D.bezelInnerR < D.bezelStepR, 'the bezel\'s steps are out of order');
  need(D.bandTop < D.bezelZ0 && D.bezelZ0 < D.bezelStepZ && D.bezelStepZ < D.bezelTop, 'band, gap and bezel are out of order');
  need(D.glassR < D.bezelInnerR && D.seatZ < D.bezelTop, 'the crystal does not sit inside the bezel');
  need(Math.abs(glassOuter(D.glassR) - D.glassWallZ) < 1e-6 && Math.abs(glassOuter(0) - D.glassTop) < 1e-9, 'the crystal\'s line does not close');
  need(D.dialR < D.rehautR && D.rehautR < D.glassR, 'dial, ring and crystal are out of order');
  need(D.railR1 < D.dialR && D.markerR + D.markerL / 2 < D.dialR, 'the minute track runs off the dial');
  need(D.subX + D.subR < D.railR0, 'a sub-dial cuts the minute track');
  need(D.subX - D.subR > D.hubR + 1, 'a sub-dial reaches the hub');
  need(-D.dateY1 < D.railR0, 'the date window cuts the minute track');
  need(D.dateDiscZ < D.dialZ - 0.2, 'the date disc touches the dial');
  need(D.subCapZ <= D.hourZ - 0.35, 'the hour hand does not clear the sub-dials\' hands');
  need(Math.max(D.numeralTop, D.markerTop) <= D.minuteZ - 0.6, 'the minute hand does not clear the appliques');
  need(Math.max(D.numeralTop, D.markerTop) <= D.hourZ - 0.5, 'the hour hand does not clear the numerals');
  need(D.minuteZ - D.hourZ >= 0.3 && D.capZ > D.minuteZ, 'the hour and minute hands are too close');
  need(glassInner(0) - D.capZ >= 0.25, `only ${(glassInner(0) - D.capZ).toFixed(2)} between the hub and the crystal`);
  need(glassInner(D.minuteLen) - D.minuteZ >= 0.25, 'the minute hand touches the crystal');
  need(D.crownZ + D.crownR < D.bezelStepZ && D.crownZ - D.crownR > 0, 'the crown is out of the band');
  need(D.crownX0 > D.bandR && D.crownX1 > D.crownX0 && D.crownX2 > D.crownX1, 'the crown is out of order');
  need(Math.abs(lugOuterX(11) - Math.sqrt(D.bandR ** 2 - 121)) < 0.15, 'the lug does not leave the band\'s circle');
  need(lugTop(D.barY) - D.barZ > D.barR + 0.5 && D.barZ - lugUnder(D.barY) > D.barR - 0.35, 'the spring bar is not in the lug');
  need(lugOuterX(D.barY) - D.lugX > 2, 'the lug is too narrow at the spring bar');
  need(D.backOpenR < D.backGlassR && D.backGlassR < D.backRimR && D.backRimR < D.backTextR && D.backTextR < D.backR && D.backR < D.bandR, 'the back\'s rings are out of order');
  need(D.backZ < D.backRimZ && D.backRimZ < 0, 'the back\'s heights are out of order');
  return bad;
}
