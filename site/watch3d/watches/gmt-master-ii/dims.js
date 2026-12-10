// Shared dimensions of the GMT-Master II model, mm. Where each figure comes from, and which are estimates:
// research/watch3d/gmt-master-ii-126710blro.md.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Overall: 40.0 across the bezel's teeth, 12.0 from the case back to the top of the flat crystal (12.9 over the date
// lens), 48.0 from lug tip to lug tip, 20.0 between the lugs.
//
// Every part file reads its sizes from here, so that parts built separately meet. Each group below names the file
// that owns it; where two parts meet, the figure on the seam is here and neither part invents its own.

export const D = {
  // --- mid-case, lugs, crown guards, crown (case.js) ---
  caseR: 19.7,          // flank at 3 and 9 o'clock; the plan outline is flankX() below
  caseTop: 5.3,         // flat brushed top of the mid-case; the bezel sits 0.06 above it
  lugGap: 20,           // between the lugs' inner faces, x = +-10
  lugTipY: 24.0,        // lug tip; 48.0 tip to tip
  lugTipX: 13.0,        // outer corner of the lug at its tip (14.0 at |y| 22, 15.2 at 19, 16.9 at 13.3)
  lugRootY: 14.5,       // the lug top starts to fall from the case top here
  crownZ: 2.9,          // crown axis height; the crown points along +X
  crownR: 3.45,         // 6.9 across the flutes
  crownX0: 20.3,        // fluted body from here (0.3 outside the bezel's teeth)...
  crownX1: 23.9,        // ...to its end face
  crownFlutes: 24,
  guardX: 22.15,        // how far out the crown guards reach
  guardY: 4.5,          // |y| of their furthest point
  guardInnerY: 3.7,     // their inner faces, 0.25 clear of the crown
  guardFootY: 10.5,     // where they have run back into the plain flank
  // --- case back (back.js): everything below z = 0 inside backR ---
  backR: 17.4,
  backZ: -2.1,          // its lowest point
  // --- bezel (bezel.js): everything from bezelZ0 up, from bezelInnerR out to the teeth ---
  bezelZ0: 5.36,        // its underside
  teeth: 60,
  toothR: 20.0,         // tooth tips
  toothValleyR: 19.45,
  toothZ0: 5.5,
  toothZ1: 7.9,
  rimR: 19.3,           // polished lip above the teeth, outside the insert
  rimZ: 8.5,
  insertR1: 18.9,       // insert's outer edge, low...
  insertZ1: 8.48,
  insertR0: 15.35,      // ...and inner edge, high: the insert is a shallow cone
  insertZ0: 8.98,
  bezelInnerR: 15.3,    // the bezel's steel inner wall, beside the crystal
  bezelClicks: 24,
  // --- crystal, date lens, crystal seat and gasket (case.js) ---
  glassR: 15.25,
  glassTop: 9.9,        // 0.92 proud of the insert's inner edge
  glassUnder: 8.75,
  glassChamfer: 0.4,    // the bright ring seen from the front, r 14.85 to 15.25
  lensX: 9.3,           // centre of the date lens, on the 3 o'clock axis
  lensHalfX: 3.5,       // 7.0 across, 9 to 3...
  lensHalfY: 2.8,       // ...by 5.6, 12 to 6; straight top and bottom, rounded ends
  lensRise: 0.9,
  seatR0: 14.8,         // polished steel ring under the crystal's chamfer, r 14.8 to 15.3 at seatZ
  seatZ: 8.7,
  gasketZ: 8.64,        // black ring between the rehaut's top and the seat, r 14.55 to 14.8
  // --- dial, rehaut, date (dial.js) ---
  dialZ: 7.2,
  dialR: 13.4,          // where the black ends and the rehaut starts
  rehautR: 14.55,       // top of the rehaut, at rehautZ
  rehautZ: 8.6,
  trackR0: 12.6,        // minute marks
  trackR1: 13.25,
  markerTop: 7.56,      // top of the applied hour markers
  dateX: 9.1,           // centre of the date window as it is seen through the lens, on the 3 o'clock axis
  // --- hands (hands.js): heights of each hand's top face, in the order they are stacked ---
  hourZ: 7.74,
  gmtZ: 7.94,
  minuteZ: 8.14,
  secondsZ: 8.34,
  capZ: 8.54,           // top of the centre cap, 0.21 under the crystal
  hourLen: 7.4,
  minuteLen: 12.2,
  secondsLen: 12.1,
  gmtLen: 12.5,
};

const clamp0 = (v) => Math.max(0, v);

/** Height of the top of a lug, and of the case top it continues, at a distance |y| from the centre. 1.2 at the tip. */
export function lugTop(y) {
  const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return D.caseTop - 4.1 * Math.pow(t, 1.7);
}

/** Slope dz/d|y| of the lug top. */
export function lugSlope(y) {
  const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return -(4.1 * 1.7 / (D.lugTipY - D.lugRootY)) * Math.pow(t, 0.7);
}

/** A point `depth` below the lug-top curve at y (y > 0), measured square to the curve. Returns [y, z]. */
export function underLugTop(y, depth) {
  const s = lugSlope(y), l = Math.hypot(1, s);
  return [y + (s / l) * depth, lugTop(y) - (1 / l) * depth];
}

/**
 * Underside of a lug: level with the case's underside to |y| 15, then down to -1.5 at the tip, so the lug is 2.7 thick
 * there and the bracelet's end link (its knuckle reaches z -1.38 at the first pin) does not hang below it.
 */
export function lugUnder(y) {
  const u = clamp0((Math.abs(y) - 15) / (D.lugTipY - 15));
  return -1.5 * Math.pow(u, 1.5);
}

/**
 * Outer edge of the case seen from above, without the crown guards, as a positive x at y: 19.7 at 3 and 9 o'clock,
 * 16.9 at |y| 13.3, 15.2 at 19, 14.0 at 22 and 13.3 at the tip, before the tip's corner is rounded. Smooth everywhere.
 */
export function flankX(y) {
  const s = Math.hypot(y, 3) - 3;
  return D.caseR - 0.1566 * Math.pow(s, 1.22);
}

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs((D.glassTop - D.backZ) - 12.0) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 12.0`);
  need(D.bezelZ0 > D.caseTop + 0.02, 'the bezel does not clear the case top');
  need(D.crownZ + D.crownR < D.bezelZ0 || D.crownX0 >= D.toothR + 0.2, 'the crown reaches the bezel');
  need(D.guardInnerY - D.crownR >= 0.15, 'under 0.15 mm of air between the crown and its guards');
  need(D.insertR1 < D.rimR && D.insertZ1 < D.rimZ, 'the insert does not tuck under the rim');
  need(D.glassR < D.bezelInnerR + 1e-9 && D.glassR < D.insertR0, 'the crystal is wider than the bezel opening');
  need(D.glassTop - D.insertZ0 >= 0.5, 'the crystal does not stand proud of the insert');
  need(D.rehautZ < D.gasketZ && D.gasketZ < D.seatZ && D.seatZ < D.glassUnder, 'rehaut, gasket, seat and crystal are out of order');
  need(D.rehautR <= D.seatR0 && D.seatR0 < D.glassR, 'rehaut, seat and crystal radii are out of order');
  need(D.markerTop <= D.hourZ - 0.15, 'the hour hand does not clear the markers');
  const z = [D.hourZ, D.gmtZ, D.minuteZ, D.secondsZ, D.capZ];
  for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.15, 'two hands are closer than 0.15 mm');
  need(D.glassUnder - D.capZ >= 0.2, 'under 0.2 mm between the hands and the crystal');
  need(D.minuteLen < D.trackR1 && D.gmtLen < D.dialR, 'a hand is longer than the dial');
  need(lugTop(D.lugTipY) - lugUnder(D.lugTipY) >= 1.5, 'the lug tip is thinner than 1.5 mm');
  need(Math.abs(flankX(0) - D.caseR) < 1e-9 && flankX(D.lugTipY) > D.lugGap / 2 + 2.5, 'the lug is too narrow at its tip');
  return bad;
}
