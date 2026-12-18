// Shared dimensions of the Yacht-Master 40 model, mm. Where each figure comes from, and which are estimates:
// research/watch3d/yacht-master-126622.md.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Overall: 40.0 across the bezel's grip, 11.6 from the case back to the top of the flat crystal (12.5 over the date
// lens), 47.1 from lug tip to lug tip, 20.0 between the lugs.
//
// Every part file reads its sizes from here, so that parts built separately meet. Each group below names the file
// that owns it; where two parts meet, the figure on the seam is here and neither part invents its own.

export const D = {
  // --- mid-case, lugs, crown guards, crown (case.js). Polished all over, lug tops included. ---
  caseR: 19.6,          // flank at 3 and 9 o'clock, 0.4 inside the bezel's grip; the plan outline is flankX() below
  caseTop: 5.1,         // top of the mid-case; the bezel sits 0.06 above it
  lugGap: 20,           // between the lugs' inner faces, x = +-10
  lugTipY: 23.55,       // lug tip; 47.1 tip to tip
  lugTipX: 13.2,        // outer corner of the lug at its tip (16.0 at |y| 15)
  lugRootY: 14.5,       // the lug top starts to fall from the case top here
  lugCrown: 0.22,       // how far the middle of a lug top stands above its two edges: polished, so never flat
  crownZ: 2.8,          // crown axis height; the crown points along +X
  crownR: 3.25,         // 6.5 across the flutes
  crownX0: 20.3,        // fluted body from here (0.3 outside the bezel's grip)...
  crownX1: 24.0,        // ...to its end face
  crownFlutes: 24,
  guardX: 22.1,         // how far out the crown guards reach
  guardY: 4.4,          // |y| of their furthest point
  guardInnerY: 3.55,    // their inner faces, 0.3 clear of the crown
  guardFootY: 10.5,     // where they have run back into the plain flank
  // --- case back (back.js): everything below z = 0 inside backR ---
  backR: 17.4,          // outer edge of the back's flat brushed flange
  backZ: -2.1,          // its lowest point, the plateau
  backFluteR1: 13.9,    // ring of fine flutes on the sloping wall, outer edge (at z about -0.9)...
  backFluteR0: 12.9,    // ...and inner edge, at the plateau's height
  backFlutes: 144,
  backPlateauR: 11.8,   // where the smooth ring round the centre starts to rise (back.js: the straight-grained centre disc is 10.0)
  // --- bezel (bezel.js): everything from bezelZ0 up, from bezelInnerR out to the grip. Platinum. ---
  bezelZ0: 5.16,        // its underside
  grips: 60,            // scallops round the edge, one to each minute
  gripR: 20.0,          // crests between the scallops: the widest part of the watch
  gripValleyR: 19.3,    // the deepest point of a scallop
  gripZ0: 5.5,          // the scallops are cut from here...
  gripZ1: 7.75,         // ...up to the shoulder, where they run out at r 19.1
  rimR1: 19.1,          // polished outer rim round the scale, r 18.7 to 19.1...
  rimR0: 18.7,
  rimZ: 8.0,            // ...and its top
  groundR1: 18.7,       // sand-blasted ground of the scale: outer edge, low...
  groundZ1: 7.78,
  groundR0: 15.7,       // ...and inner edge, high: the ground is a shallow cone, 8 degrees (bezel.js carries the ground in to 15.5: see its groundIn)
  groundZ0: 8.2,
  lipR0: 15.3,          // polished inner lip, r 15.3 to 15.7...
  lipZ: 8.42,           // ...and its top, the highest point of the bezel
  reliefH: 0.24,        // numerals, bars and triangle stand this far above the ground, flat-topped and polished
  scaleR0: 15.92,       // the scale's figures run from here...
  scaleR1: 18.5,        // ...to here (2.58 tall); the single-minute bars of the first quarter stop at 17.15
  scaleMinuteR1: 17.15,
  bezelInnerR: 15.3,    // the bezel's inner wall, beside the crystal
  bezelClicks: 120,
  // --- crystal, date lens, crystal seat and gasket (case.js) ---
  glassR: 15.25,
  glassTop: 9.5,        // 1.08 proud of the bezel's inner lip
  glassUnder: 8.35,
  glassChamfer: 0.4,    // the bright ring seen from the front, r 14.85 to 15.25
  lensX: 9.3,           // centre of the date lens, on the 3 o'clock axis
  lensHalfX: 3.5,       // 7.0 across, 9 to 3...
  lensHalfY: 2.9,       // ...by 5.8, 12 to 6; straight top and bottom, rounded ends
  lensRise: 0.9,
  seatR0: 14.8,         // polished steel ring under the crystal's chamfer, r 14.8 to 15.3 at seatZ
  seatZ: 8.3,
  gasketZ: 8.24,        // black ring between the rehaut's top and the seat, r 14.55 to 14.8
  // --- dial, rehaut, date (dial.js) ---
  dialZ: 6.8,
  dialR: 13.5,          // where the slate ends and the rehaut starts
  rehautR: 14.55,       // top of the rehaut, at rehautZ
  rehautZ: 8.2,
  trackR0: 12.7,        // minute marks
  trackR1: 13.35,
  plotR: 11.2,          // centre of the round hour plots
  plotD: 2.55,          // their diameter over the white-gold surround (the lume inside is 2.0)
  barR0: 8.45,          // the bars at 6 and 9 run from here...
  barR1: 12.55,         // ...to here, 1.6 wide
  barW: 1.6,
  triR0: 8.4,           // apex of the triangle at 12...
  triR1: 12.5,          // ...and its base, 3.6 wide
  triW: 3.6,
  markerTop: 7.16,      // top of the applied hour markers
  dateX: 9.1,           // centre of the date window as it is seen through the lens, on the 3 o'clock axis
  // --- hands (hands.js): heights of each hand's top face, in the order they are stacked ---
  hourZ: 7.36,
  minuteZ: 7.6,
  secondsZ: 7.84,
  capZ: 8.04,           // top of the centre cap, 0.31 under the crystal
  hourLen: 8.1,         // the Mercedes ring is centred 5.0 out and 2.25 across
  minuteLen: 12.1,
  secondsLen: 13.0,
  secondsTail: 4.7,     // the centre of the counterweight, a small disc 1.1 across
  secondsDotR: 7.2,     // centre of the lume disc in its blue ring (1.6 across, lume 1.2)
};

const clamp0 = (v) => Math.max(0, v);
const LUG_DROP = 4.0;   // the lug top falls this far from the case top to the tip: 1.1 at the tip

/** Height of the edges of a lug top, and of the case top it continues, at a distance |y| from the centre. */
export function lugTop(y) {
  const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return D.caseTop - LUG_DROP * Math.pow(t, 1.7);
}

/** Slope dz/d|y| of the lug top. */
export function lugSlope(y) {
  const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return -(LUG_DROP * 1.7 / (D.lugTipY - D.lugRootY)) * Math.pow(t, 0.7);
}

/** A point `depth` below the lug-top curve at y (y > 0), measured square to the curve. Returns [y, z]. */
export function underLugTop(y, depth) {
  const s = lugSlope(y), l = Math.hypot(1, s);
  return [y + (s / l) * depth, lugTop(y) - (1 / l) * depth];
}

/**
 * Underside of a lug: level with the case's underside to |y| 15, then down to -1.5 at the tip, so the lug is 2.6 thick
 * there and the bracelet's end link does not hang below it.
 */
export function lugUnder(y) {
  const u = clamp0((Math.abs(y) - 15) / (D.lugTipY - 15));
  return -1.5 * Math.pow(u, 1.5);
}

/**
 * Outer edge of the case seen from above, without the crown guards, as a positive x at y: 19.6 at 3 and 9 o'clock,
 * 16.8 at |y| 13.3, 15.1 at 19 and 13.3 at the tip, before the tip's corner is rounded. Smooth everywhere.
 */
export function flankX(y) {
  const s = Math.hypot(y, 3) - 3;
  return D.caseR - 0.1566 * Math.pow(s, 1.22);
}

/** Height of the bezel's sand-blasted ground at radius r (a cone between its two edges). */
export function groundZ(r) {
  const t = (r - D.groundR0) / (D.groundR1 - D.groundR0);
  return D.groundZ0 + (D.groundZ1 - D.groundZ0) * t;
}

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs((D.glassTop - D.backZ) - 11.6) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 11.6`);
  need(Math.abs(2 * D.lugTipY - 47.1) < 0.05, 'lug to lug is not 47.1');
  need(Math.abs(2 * D.gripR - 40) < 0.01, 'the bezel is not 40.0 across');
  need(D.bezelZ0 > D.caseTop + 0.02, 'the bezel does not clear the case top');
  need(D.caseR < D.gripR, 'the case flank stands outside the bezel');
  need(D.crownZ + D.crownR < D.bezelZ0 || D.crownX0 >= D.gripR + 0.2, 'the crown reaches the bezel');
  need(D.guardInnerY - D.crownR >= 0.15, 'under 0.15 mm of air between the crown and its guards');
  need(D.gripValleyR < D.gripR && D.rimR1 < D.gripValleyR + 1e-9, 'the scallops cut into the rim');
  need(D.lipR0 < D.groundR0 && D.groundR0 < D.groundR1 && D.groundR1 === D.rimR0 && D.rimR0 < D.rimR1, 'the bezel\'s rings are out of order');
  need(D.rimZ > D.groundZ1 && D.lipZ > D.groundZ0, 'a rim is not above the ground beside it');
  need(D.scaleR0 > D.groundR0 + 0.1 && D.scaleR1 < D.groundR1 - 0.1, 'the scale does not fit on the ground');
  need(D.lipR0 === D.bezelInnerR, 'the lip does not start at the bezel\'s inner wall');
  need(D.glassR < D.bezelInnerR + 1e-9, 'the crystal is wider than the bezel opening');
  need(D.glassTop - D.lipZ >= 0.5, 'the crystal does not stand proud of the bezel');
  need(D.rehautZ < D.gasketZ && D.gasketZ < D.seatZ && D.seatZ < D.glassUnder, 'rehaut, gasket, seat and crystal are out of order');
  need(D.rehautR <= D.seatR0 && D.seatR0 < D.glassR, 'rehaut, seat and crystal radii are out of order');
  need(D.markerTop <= D.hourZ - 0.15, 'the hour hand does not clear the markers');
  const z = [D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
  for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.15, 'two hands are closer than 0.15 mm');
  need(D.glassUnder - D.capZ >= 0.2, 'under 0.2 mm between the hands and the crystal');
  need(D.minuteLen < D.trackR1 && D.secondsLen < D.dialR, 'a hand is longer than the dial');
  need(D.plotR + D.plotD / 2 <= D.trackR0 && D.barR1 <= D.trackR0 && D.triR1 <= D.trackR0, 'an hour marker overlaps the minute track');
  need(lugTop(D.lugTipY) - lugUnder(D.lugTipY) >= 1.5, 'the lug tip is thinner than 1.5 mm');
  need(Math.abs(flankX(0) - D.caseR) < 1e-9 && flankX(D.lugTipY) > D.lugGap / 2 + 2.5, 'the lug is too narrow at its tip');
  need(D.backPlateauR < D.backFluteR0 && D.backFluteR0 < D.backFluteR1 && D.backFluteR1 < D.backR, 'the case back\'s rings are out of order');
  return bad;
}
