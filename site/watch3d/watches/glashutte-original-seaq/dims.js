// Shared dimensions of the SeaQ model (ref. 1-39-11-09-81-70, 39.5 mm), mm. Where each figure comes from, and which are
// estimates: research/watch3d/glashutte-original-seaq.md.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the lower edge of the brushed flank.
// Overall: 39.5 across the bezel's teeth, 12.15 from the case back to the top of the box crystal, 47.5 lug to lug,
// 20.0 between the lugs. The bezel overhangs the case all round; only the lugs reach past it.
//
// Every part file reads its sizes from here, so that parts built separately meet. Each group below names the file
// that owns it; where two parts meet, the figure on the seam is here and neither part invents its own.

// Where a builder measured a figure again on a better picture, the part's own file has it, marked NOT IN DIMS, with the
// picture named; the figure here is then the first reading, still good enough for the checks below.

export const D = {
  // --- mid-case, lugs, crown (case.js) ---
  caseR: 18.6,          // flank at 3 and 9 o'clock; the plan outline is flankX() below
  flankTop: 3.3,        // the flank's upper edge at 3 and 9; a polished bevel runs from here up to the case top
  caseTop: 4.55,        // top of the mid-case, under the bezel; the lug tops fall away from it
  bandR0: 18.4,         // polished band under the flank: its radius at z 0...
  bandR1: 18.2,         // ...and at bandZ
  bandZ: -1.35,         // lower edge of the polished band, where the case back starts
  lugGap: 20.2,         // between the lugs' inner faces, x = +-10.1
  lugTipY: 23.75,       // lug tip; 47.5 tip to tip
  lugRootY: 11.0,       // the lug top starts to fall from the case top here (under the bezel)
  lugDrop: 4.15,        // how far the lug top has fallen at the tip: z 0.4 there
  lugTipUnder: -2.1,    // underside of the lug at its tip: the upright end face is 2.5 tall
  barY: 20.9,           // spring bar, along X
  barZ: -0.6,
  crownZ: 1.65,         // crown axis height; the crown points along +X. No crown guards
  crownR: 2.8,          // 5.6 across the flutes
  crownX0: 19.7,        // fluted body from here; a short stem joins it to the flank...
  crownX1: 23.3,        // ...to its end face, which carries the raised double-G
  crownFlutes: 15,
  // --- case back (back.js): everything below bandZ, and inside backR ---
  backR: 18.1,          // outer edge of the brushed ring, at bandZ
  backCrestR: 15.5,     // the ring slopes down to here, then is flat
  backZ: -2.9,          // its lowest point
  medalR: 14.3,         // the sunk medallion's edge
  medalFloorZ: -2.55,   // floor of the medallion; its lettering and trident rise 0.25 from it
  medalReliefZ: -2.8,
  medalRingR: 11.2,     // thin raised ring that divides lettering and picture
  notchR: 15.6,         // inner end of the six half-round key notches, 60 deg apart...
  notchW: 2.6,          // ...this wide...
  notchA0: 7.5,         // ...the first one this many degrees clockwise from 12, as seen from the back

  // --- glass case back (glass-back.js), between the same bandZ, backR and backZ [R, three straightened press pictures] ---
  glassRingR: 14.6,     // the steel ring slopes from here, at backZ, straight down to backR at bandZ
  glassR: 14.05,        // the sapphire; a gasket fills the gap to the ring
  glassZ: 2.78,         // height of its face, measured from the watch's middle toward the back
  glassNotchR: 15.3,    // six key notches as on the closed back, but at other angles and narrower
  glassNotchW: 1.95,
  glassNotchA0: 30,
  glassNotchZ: 1.75,    // height of their floor [E]
  // --- bezel, crystal and gasket (bezel.js): everything above the case top ---
  stepR: 18.9,          // thin polished step ring under the teeth
  stepZ0: 4.58,
  toothZ0: 4.78,        // the teeth, from here...
  toothZ1: 6.4,         // ...to here
  toothR: 19.75,        // tips: 39.5 across
  toothRootR: 19.45,
  bezelTeeth: 120,
  bezelClicks: 120,
  insertR1: 19.2,       // ceramic insert, outer edge, at insertZ1...
  insertZ1: 6.4,
  insertR0: 16.25,      // ...rising to its inner edge
  insertZ0: 7.4,
  glassR: 16.1,         // box crystal: upright wall to glassWallZ, then a rounded shoulder and a low dome
  glassWallZ: 8.45,
  glassTop: 9.25,
  glassUnder: 8.1,      // its underside at the centre
  gasketZ: 7.3,
  // --- dial, rehaut, applied markers, date (dial.js) ---
  dialZ: 4.6,
  dialR: 15.2,          // where the blue ends and the rehaut starts
  rehautR: 15.9,        // top of the grey satin rehaut, at rehautZ
  rehautZ: 7.2,
  trackR0: 13.7,        // minute marks and the luminous five-minute rectangles
  trackR1: 14.6,
  barR0: 9.55,          // applied bars at 1, 5, 7, 9 and 11
  barR1: 13.15,
  barW: 1.0,
  numeralH: 3.7,
  markerTop: 5.15,      // top of the applied numerals and bars
  dateX: 10.4,          // centre of the date window
  dateW: 3.6,           // over its white frame line
  dateH: 3.15,
  dateZ: 4.15,          // the date disc
  // --- hands (hands.js): heights of each hand's top face, in the order they are stacked ---
  hourZ: 5.6,
  minuteZ: 6.05,
  secondsZ: 6.42,
  capZ: 6.75,           // top of the centre cap
  hourLen: 8.0,
  minuteLen: 13.6,
  secondsLen: 14.6,
  secondsTail: 4.7,
  lumeDiscR: 7.3,       // the seconds hand's luminous disc...
  lumeDiscW: 1.6,       // ...and its diameter
};

const clamp0 = (v) => Math.max(0, v);
const LUG_POWER = 1.7;
const LUG_ANGLE = 23 * Math.PI / 180; // the lugs' outer sides, seen from above, lean in this much toward the tips
const LUG_TIP_X = 12.15;              // half the width over the lugs at their tips

/** Height of the top of a lug, and of the case top it continues, at a distance |y| from the centre. 0.4 at the tip. */
export function lugTop(y) {
  const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return D.caseTop - D.lugDrop * Math.pow(t, LUG_POWER);
}

/** Slope dz/d|y| of the lug top. */
export function lugSlope(y) {
  const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return -(D.lugDrop * LUG_POWER / (D.lugTipY - D.lugRootY)) * Math.pow(t, LUG_POWER - 1);
}

/** A point `depth` below the lug-top curve at y (y > 0), measured square to the curve. Returns [y, z]. */
export function underLugTop(y, depth) {
  const s = lugSlope(y), l = Math.hypot(1, s);
  return [y + (s / l) * depth, lugTop(y) - (1 / l) * depth];
}

/** Underside of a lug: level with the flank's lower edge to |y| 12, then arching down to lugTipUnder at the tip. */
export function lugUnder(y) {
  const u = clamp0((Math.abs(y) - 12) / (D.lugTipY - 12));
  return D.lugTipUnder * Math.pow(u, 1.6);
}

// Flank: a long arc about (FC, 0) that runs without a corner into the lugs' straight outer sides.
const FD = LUG_TIP_X * Math.cos(LUG_ANGLE) + D.lugTipY * Math.sin(LUG_ANGLE);
const FC = (FD - D.caseR) / (Math.cos(LUG_ANGLE) - 1), FR = D.caseR - FC;

/**
 * Outer edge of the case seen from above, as a positive x at y: 18.6 at 3 and 9 o'clock, 17.4 at |y| 10, then the
 * lugs' straight sides from |y| 16.4 to 12.15 at the tip. The bezel (r 19.75) hides it up to about |y| 9.
 */
export function flankX(y) {
  const a = Math.abs(y), yT = FR * Math.sin(LUG_ANGLE);
  if (a <= yT) return FC + Math.sqrt(FR * FR - a * a);
  return LUG_TIP_X + Math.tan(LUG_ANGLE) * (D.lugTipY - a);
}

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  const near = (a, b, e) => Math.abs(a - b) <= e;
  need(near(D.glassTop - D.backZ, 12.15, 0.01), `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 12.15`);
  need(near(2 * D.toothR, 39.5, 0.01), `the bezel is ${(2 * D.toothR).toFixed(2)} across, not 39.5`);
  need(near(2 * D.lugTipY, 47.5, 0.01), `lug to lug is ${(2 * D.lugTipY).toFixed(2)}, not 47.5`);
  need(near(flankX(0), D.caseR, 1e-9) && near(flankX(D.lugTipY), LUG_TIP_X, 1e-9), 'the flank misses its own end points');
  const yT = FR * Math.sin(LUG_ANGLE);
  need(near(flankX(yT - 1e-6), flankX(yT + 1e-6), 1e-4), 'the flank has a step where the arc meets the lug');
  need(D.caseR < D.toothRootR, 'the bezel does not overhang the flank at 3 o\'clock');
  // the tightest seam: the crown's flutes under the overhanging teeth, and under the step ring where it passes it
  need(D.toothZ0 - (D.crownZ + D.crownR) >= 0.2, `the crown is ${(D.toothZ0 - D.crownZ - D.crownR).toFixed(2)} under the bezel's teeth, needs 0.2`);
  need(D.stepZ0 >= D.crownZ + D.crownR + 0.05 || D.stepR < D.crownX0, 'the crown reaches the step ring');
  need(D.crownX0 > D.caseR && D.crownX0 < D.caseR + 1.5, 'the crown stands in the flank, or too far off it for its stem');
  need(D.flankTop < D.caseTop && D.caseTop < D.stepZ0 && D.stepZ0 < D.toothZ0 && D.toothZ0 < D.toothZ1, 'case and bezel heights are out of order');
  need(D.insertZ1 <= D.toothZ1 + 0.05 && D.insertZ1 < D.insertZ0, 'the insert does not rise inward from the teeth');
  need(D.glassR < D.insertR0 && D.insertR0 < D.insertR1 && D.insertR1 < D.toothRootR && D.toothRootR < D.toothR, 'the bezel radii are out of order');
  need(D.glassWallZ - D.insertZ0 >= 0.6 && D.glassWallZ < D.glassTop, 'the box crystal does not stand proud of the insert');
  need(D.rehautZ < D.gasketZ && D.gasketZ < D.glassUnder && D.glassUnder < D.glassTop - 0.5, 'rehaut, gasket and crystal are out of order');
  need(D.dialR < D.rehautR && D.rehautR < D.glassR, 'dial, rehaut and crystal radii are out of order');
  need(D.dateZ < D.dialZ - 0.2 && D.dialZ > D.bandZ, 'the date disc is not under the dial');
  need(D.trackR1 < D.dialR && D.barR1 < D.trackR0, 'the minute track and the bars overlap or leave the dial');
  need(D.dateX + D.dateW / 2 < D.trackR0, 'the date window runs into the minute track');
  need(D.markerTop - D.dialZ >= 0.3 && D.markerTop <= D.hourZ - 0.3, 'the hour hand does not clear the markers');
  const z = [D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
  for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.3, 'two hands are closer than 0.3 mm, top to top');
  need(D.glassUnder - D.capZ >= 0.3, 'under 0.3 mm between the hands and the crystal');
  need(D.minuteLen < D.trackR1 && D.secondsLen < D.dialR, 'a hand is longer than the dial');
  need(near(lugTop(D.lugTipY) - lugUnder(D.lugTipY), 2.5, 0.15), 'the lug tip is not about 2.5 thick');
  need(flankX(D.lugTipY) - D.lugGap / 2 >= 1.9, 'the lug is too narrow at its tip');
  need(lugTop(D.barY) > D.barZ + 1 && lugUnder(D.barY) < D.barZ - 0.5, 'the spring bar is not inside the lug');
  need(D.bandR1 <= D.bandR0 && D.bandR0 <= D.caseR && D.backR <= D.bandR1, 'the case steps outward toward the back');
  need(D.medalRingR < D.medalR && D.medalR < D.backCrestR && D.backCrestR <= D.notchR && D.notchR < D.backR, 'the case back radii are out of order');
  need(D.glassR < D.glassRingR && D.glassRingR < D.glassNotchR && D.glassNotchR + D.glassNotchW < D.backR, 'the glass back radii are out of order');
  need(-D.bandZ < D.glassNotchZ && D.glassNotchZ < D.glassZ && D.glassZ < -D.backZ, 'the glass back heights are out of order');
  need(D.backZ < D.medalReliefZ && D.medalReliefZ < D.medalFloorZ && D.medalFloorZ < D.bandZ, 'the case back heights are out of order');
  return bad;
}
