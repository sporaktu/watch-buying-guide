// Shared dimensions of the Tudor Black Bay One 41 (ref. M79680-0002, blue dial, steel bracelet), mm. Where each figure
// comes from is in research/watch3d/black-bay-one-41.md; the marks are the same: [P] a dealer's or press page,
// [R] measured by us on a picture of this watch, [S] on a picture of its sibling, [E] our estimate. Tudor's own page refused us, so nothing here is marked [M].
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the flat underside of the mid-case.
// Overall: 41 across the bezel, 12.2 from the case back to the crystal, 50.2 lug tip to lug tip, 22 between the lugs.
// No side-on picture of this reference was found. [S] marks a height or a curve read off the side picture of its sibling, the
// Black Bay 41 ref. 7941A1A0 (same case family, dive bezel) at 21.1 px a mm, or the sibling's clasp and bracelet; the
// split of the 12.2 total between back, case and bezel follows it and the 79680's own crown close-up.
//
// Every part file reads its sizes from here, so that parts built separately meet. Each group names the file that owns it.

export const D = {
  // --- mid-case, lugs, crown (case.js) ---
  caseR: 20.3,          // [R] flank at 3 and 9 o'clock, just inside the bezel's edge; the plan outline is flankX()
  caseTop: 6.0,         // [R] 0.91 of the crown's diameter on the 79680's crown close-up; [S] 6.2. Satin top of the mid-case, where the bezel sits; the lug tops fall away from it
  lugGap: 22,           // [P] between the lugs' inner faces, x = +-11
  lugTipY: 25.1,        // [P] 50.2 tip to tip
  lugTipX: 12.9,        // [R] outer corner of the lug at its tip, before the corner is rounded
  lugSplay: 0.354,      // [R] the lug's straight outer edge moves out by this much for each mm back from the tip
  lugRootY: 14.5,       // [E] the lug top starts to fall from the case top here, under the bezel's edge
  lugDrop: 6.3,         // [S] ...and has fallen this far at the tip: late and steeply, so from the side the lug is a quarter
                        //     round that ends in a point (top of the tip at z -0.3)
  lugUnderY: 13,        // [S] the underside leaves z = 0 here
  lugUnderTip: -1.4,    // [S] underside of the lug at its tip: the lug's lowest point
  bevelRoot: 0.12,      // [R] polished bevel between the satin lug top and the polished flank: a bright line at the bezel...
  bevelTip: 0.75,       // [R], [S] ...widening to this round the lug's shoulder and tip
  crownZ: 3.0,          // [S] crown axis height; the crown points along +X. No crown guards
  crownR: 3.25,         // [R] 6.5 over the flutes, which are sharp-topped teeth on the 79680's crown close-up
  crownTubeR: 2.6,      // [R] smooth collar seen between the flank and the crown
  crownX0: 20.75,       // [R] fluted body from here...
  crownX1: 22.55,       // [R] ...to here, then a polished cone in to crownDiscR...
  crownDiscR: 2.0,      // [R] ...and the end disc with the rose in relief
  crownDiscX: 23.35,    // [R] top of the rose
  crownFlutes: 24,      // [R] pitch 0.87 at the middle of the launch photograph; give or take two
  // --- case back (back.js): everything below z = 0 inside backR ---
  backR: 17.3,          // [S] coin-edged ring at z = 0...
  backEdgeR: 16.4,      // [S] ...its foot
  backZ: -2.7,          // [S] 0.23 of the total height: its flat face, the watch's lowest point
  // --- bezel, crystal, gasket (bezel.js): everything above caseTop outside rehautR ---
  bezelZ0: 6.04,        // [E] its underside, 0.04 above the case top
  bezelR: 20.5,         // [P] 41 across
  bezelWallZ: 6.95,     // [E] top of the upright wall, where the edge starts to round over
  bezelEdgeR: 20.0,     // [R] the rounded edge ends and the broad polished slope starts
  bezelEdgeZ: 7.55,     // [E]
  bezelCrestR: 17.8,    // [R] the slope's inner end, beside the crystal
  bezelTop: 9.15,       // [E]
  bezelInnerR: 17.6,    // [R] inner wall
  glassR: 17.45,        // [R] crystal's wall; its broken edge is the bright ring at r 17.0 to 17.5
  glassBevelR: 17.05,   // [R]
  glassTop: 9.5,        // [E] flat top, 0.35 above the bezel. "Flat sapphire crystal" [P]
  glassUnder: 8.05,     // [E]
  // --- dial, rehaut, applied markers (dial.js) ---
  dialZ: 6.2,           // [E] flat dial
  dialR: 15.95,         // [R] where the blue ends and the rehaut starts
  rehautR: 16.95,       // [R] top of the polished rehaut, at rehautZ
  rehautZ: 7.95,        // [E]
  trackR0: 13.6,        // [R] minute marks, from the ring inward to here
  trackR1: 14.97,       // [R] outer edge of the thin white ring...
  trackRing: 0.14,      // [R] ...this wide
  tickW: 0.1,           // [R]
  hourTickW: 0.47,      // [R] at the twelve hours
  dotR: 11.65,          // [R] centres of the eight round markers
  dotOuter: 1.2,        // [R] their radius over the polished surround...
  dotLume: 0.97,        // [R] ...and of the lume
  batonR0: 8.78,        // [R] batons at 3, 6 and 9, over the surround
  batonR1: 12.87,       // [R]
  batonW: 1.28,         // [R]
  triBase: 12.8,        // [R] triangle at 12: flat base out here...
  triTip: 7.72,         // [R] ...point in here
  triHalf: 1.5,         // [R] half its width at the base
  surround: 0.2,        // [R] width of the polished surround of batons and triangle, seen from above
  markerH: 0.35,        // [E] height of the applied markers above the dial
  // --- hands (hands.js): heights of each hand's top face, in the order they are stacked ---
  handThick: 0.14,      // [E]
  hourZ: 6.9,           // [E]
  minuteZ: 7.18,
  secondsZ: 7.44,
  capZ: 7.62,           // top of the centre pin
  hourLen: 9.5,         // [R]
  minuteLen: 14.4,      // [R] the point reaches the minute track
  secondsLen: 14.4,     // [R]
  secondsTail: 5.7,     // [R] to the far side of the round counterweight
  hourHubR: 1.6,        // [R]
  minuteHubR: 1.4,      // [R]
  secondsHubR: 0.95,    // [R]
};

const clamp0 = (v) => Math.max(0, v);
const FALL = 4.0;       // [S] how late the lug top falls: fitted to six points of the sibling's side outline, within 0.3

/** Height of the top of a lug, and of the case top it continues, at a distance |y| from the centre. */
export function lugTop(y) {
  const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return D.caseTop - D.lugDrop * Math.pow(t, FALL);
}

/** Slope dz/d|y| of the lug top. */
export function lugSlope(y) {
  const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return -(D.lugDrop * FALL / (D.lugTipY - D.lugRootY)) * Math.pow(t, FALL - 1);
}

/** A point `depth` below the lug-top curve at y (y > 0), measured square to the curve. Returns [y, z]. */
export function underLugTop(y, depth) {
  const s = lugSlope(y), l = Math.hypot(1, s);
  return [y + (s / l) * depth, lugTop(y) - (1 / l) * depth];
}

/** Underside of a lug: level with the case's underside to |y| lugUnderY, then down to lugUnderTip at the tip. */
export function lugUnder(y) {
  const u = clamp0((Math.abs(y) - D.lugUnderY) / (D.lugTipY - D.lugUnderY));
  return D.lugUnderTip * Math.pow(u, 1.5);
}

const SPLAY_FROM = 4.2;

/**
 * Outer edge of the case seen from above, as a positive x at y: nearly round beside the crown, then a straight line out to
 * lugTipX at the tip (before its corner is rounded), with no shoulder between the two. Measured on the front picture at
 * twelve heights, both ends averaged, and enlarged 3% for the depth of the lugs below the bezel (their gap reads 21.4
 * there and is 22). Within 0.15 of every reading.
 */
export function flankX(y) {
  const a = Math.abs(y), b = SPLAY_FROM;
  return D.caseR - D.lugSplay * (Math.cbrt(a * a * a + b * b * b) - b);
}

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs((D.glassTop - D.backZ) - 12.2) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 12.2`);
  need(2 * D.bezelR === 41, 'the bezel is not 41 across');
  need(Math.abs(2 * D.lugTipY - 50.2) < 0.01 && D.lugGap === 22, 'lug to lug is not 50.2 with 22 between the lugs');
  need(Math.abs(flankX(0) - D.caseR) < 0.01, `the flank is ${flankX(0).toFixed(3)} at 3 o'clock, not ${D.caseR}`);
  need(Math.abs(flankX(D.lugTipY) - D.lugTipX) < 0.05 && D.lugTipX - D.lugGap / 2 >= 1.8, 'the lug is too narrow at its tip');
  for (let y = 0; y <= D.lugTipY; y += 0.25) if (flankX(y + 0.25) > flankX(y) + 1e-6) { bad.push(`the flank's outline swells at y ${y}`); break; }
  need(lugTop(D.lugTipY) - lugUnder(D.lugTipY) >= 0.9 && lugTop(23) - lugUnder(23) >= 3, 'the lug is too thin near its tip');
  need(D.lugUnderTip > D.backZ, 'the lugs reach below the case back');
  need(D.bezelZ0 > D.caseTop + 0.02 && D.bezelZ0 < D.bezelWallZ && D.bezelWallZ < D.bezelEdgeZ && D.bezelEdgeZ < D.bezelTop, 'the bezel heights are out of order');
  need(D.bezelInnerR < D.bezelCrestR && D.bezelCrestR < D.bezelEdgeR && D.bezelEdgeR < D.bezelR, 'the bezel radii are out of order');
  need(D.crownX0 >= D.bezelR + 0.2 && D.crownX0 < D.crownX1 && D.crownX1 < D.crownDiscX && D.crownDiscR < D.crownTubeR && D.crownTubeR < D.crownR, 'the crown is out of order or under the bezel');
  need(D.crownZ - D.crownR > D.backZ && D.crownZ + D.crownR < D.bezelWallZ, 'the crown stands above or below the case');
  need(D.glassBevelR < D.glassR && D.glassR < D.bezelInnerR, 'the crystal is wider than the bezel opening');
  need(D.glassTop - D.bezelTop >= 0.2 && D.glassUnder < D.bezelTop, 'the crystal does not sit in the bezel');
  need(D.dialR < D.rehautR && D.rehautR < D.glassBevelR && D.dialZ < D.rehautZ && D.rehautZ < D.glassUnder, 'dial, rehaut and crystal are out of order');
  need(D.trackR0 < D.trackR1 && D.trackR1 < D.dialR && D.batonR1 < D.trackR0 && D.triBase < D.trackR0 && D.dotR + D.dotOuter < D.trackR0, 'the markers and the minute track overlap');
  need(D.dotLume < D.dotOuter && D.triTip > D.hourHubR + 4, 'a marker is out of shape');
  need(D.hourZ - D.handThick >= D.dialZ + D.markerH + 0.1, 'the hour hand does not clear the markers');
  const z = [D.hourZ, D.minuteZ, D.secondsZ];
  for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= D.handThick + 0.1, 'two hands have less than 0.1 mm of air');
  need(D.capZ > D.secondsZ && D.glassUnder - D.capZ >= 0.2, 'under 0.2 mm between the hands and the crystal');
  need(D.minuteLen < D.trackR1 && D.secondsLen < D.trackR1 && D.hourLen < D.dotR, 'a hand is too long');
  need(D.secondsHubR < D.minuteHubR && D.minuteHubR < D.hourHubR, 'the hubs are out of order');
  need(D.backEdgeR < D.backR && D.backR < D.caseR - 1, 'the case back radii are out of order');
  return bad;
}
