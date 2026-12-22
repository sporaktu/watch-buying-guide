// Shared dimensions of the Datejust 36 model (ref. 126233-0017), mm. Where each figure comes from:
// research/watch3d/datejust-36-126233.md. Marks: [M] the maker's, [P] press, [R] read off a named picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Overall: 36.0 across, 11.7 from the case back to the top of the flat crystal (12.4 over the date lens), 43.4 from lug
// tip to lug tip, 20.0 between the lugs.
//
// Every part file reads its sizes from here, so that parts built separately meet. Each group names the file that owns
// it; where two parts meet, the figure on the seam is here and neither part invents its own.

export const D = {
  // --- mid-case, lugs, crown tube, crystal seat (case.js) ---
  caseR: 18.0,          // [M] 36 mm; the flank at 3 and 9 o'clock. The plan outline is flankX() below
  caseTop: 5.7,         // [R] case-side-crown-profile-5.jpg through its fitted camera: 5.74 beside the crown
  caseHoleR: 15.0,      // [E] the mid-case is an open ring inside this radius from z = 0 to caseTop (dial and rehaut sit in it)
  lugGap: 20,           // [P] between the lugs' inner faces, x = +-10
  lugTipY: 21.7,        // [P] 43.4 tip to tip; the inner corner reaches this...
  lugTipBack: 0.9,      // [R] ...and the outer corner stands this much further in: the tip's edge slopes
  lugTipX: 11.9,        // [R] outer corner of the lug at its tip
  lugRootY: 13.5,       // [R] the lug top starts to fall from the case top here
  lugChamfer: 0.45,     // [R] width of the thin polished line down the lug's outer edge
  // --- winding crown, yellow gold (crown.js): points along +X, axis at y = 0 ---
  crownZ: 3.0,          // [R] axis height: the crown's foot is level with the underside, its top reaches the bezel's foot
  crownR: 2.96,         // [R] 5.93 across the grip
  crownX0: 17.98,       // [R] the grip starts here...
  crownX1: 19.68,       // [R] ...and ends here
  crownDomeX: 20.23,    // [R] top of the polished end, inside the grip's end
  crownMarkX: 20.40,    // [R] top of the raised coronet
  crownFlutes: 24,      // [E] 12 facets show in the front view, half the way round
  crownTubeR: 2.35,     // [E] steel collar with small teeth, from the flank to the grip
  // --- case back (back.js): everything below z = 0 inside backR ---
  backR: 16.2,          // [R] its outer edge, under the mid-case
  backZ: -2.0,          // [R] its lowest point
  backTeeth: 76,        // [E] the fine fluting round it
  // --- bezel, yellow gold (bezel.js): everything from bezelZ0 up, between bezelInnerR and bezelR ---
  bezelZ0: 5.76,        // [E] its underside, a hairline above the case top
  bezelR: 17.68,        // [R] its plain outer rim
  fluteR1: 17.5,        // [R] the flutes' outer, low end...
  fluteZ1: 5.95,        // [R]
  fluteR0: 15.9,        // [R] ...and inner, high end (ridge lines run between the two)
  fluteZ0: 8.25,        // [R]
  flutes: 76,           // [R] counted: 152 facets
  bezelRingZ: 8.45,     // [R] top of the plain ring inside the flutes
  bezelInnerR: 15.45,   // [R] its inner wall, beside the crystal
  // --- crystal (case.js) ---
  glassR: 15.4,         // [R]
  glassTop: 9.7,        // [P] 11.7 thick with backZ; 1.25 proud of the bezel, as in the profile picture
  glassUnder: 8.1,      // [E]
  glassChamfer: 0.45,   // [R] the bright ring seen from the front
  seatR0: 14.95,        // [E] polished ring under the crystal's edge, r 14.95 to 15.45 at seatZ
  seatZ: 8.05,
  // --- the Cyclops (lens.js) ---
  lensX: 9.33,          // [R] its centre, on the 3 o'clock axis
  lensHalfX: 3.66,      // [R] 7.32 across, 9 to 3, at the middle of the bowed ends...
  lensHalfY: 2.9,       // [R] ...by 5.79, 12 to 6
  lensRise: 0.7,        // [E] its middle above the crystal
  glassIndex: 1.77,     // [E] sapphire's refractive index: the crystal under the lens looks thinner than it is
  lensF: 6.9,           // [R] focal length: makes the window 1.57 times and the date 1.71 times as large (measured 1.57, 1.68)
  lensDeep: 0.35,       // [R] cyclops-angle-1.jpg and -2.jpg: 30 to 40 degrees off, the figures are still inside the outline
  // --- dial, rehaut, date (dial.js) ---
  dialZ: 6.5,           // [E]
  dialR: 13.85,         // [R] where the dial ends and the rehaut starts
  rehautR: 14.9,        // [R] top of the rehaut, at rehautZ
  rehautZ: 7.95,        // [E]
  trackR0: 12.98,       // [R] the minute track's two thin rings
  trackR1: 13.36,       // [R]
  dateX: 9.29,          // [R] centre of the date window
  dateHalfX: 1.83,      // [R] window at the dial's surface, 3.66 ...
  dateHalfY: 1.295,     // [R] ... by 2.59
  dateInX: 1.435,       // [R] and at the foot of its bevel, 2.87 ...
  dateInY: 0.91,        // [R] ... by 1.82
  dateDepth: 0.37,      // [R] how far the bevel goes down; from the two magnifications
  // --- diamonds and their settings (gems.js) ---
  gemR: 11.25,          // [R] centres of the ten settings, at 1, 2, 4 to 11 o'clock
  setHalf: 1.265,       // [R] setting 2.53 square, corners cut
  setTableHalf: 1.005,  // [R] its flat top, inside a polished bevel
  setCut: 0.55,         // [R] each corner cut by this much
  setTop: 7.0,          // [E] top of the setting's flat
  stoneR: 0.775,        // [R] girdle radius of the brilliant, 1.55 across
  stoneTop: 7.12,       // [E] its table
  // --- applied coronet at 12 (dial.js) ---
  crestY0: 9.15,        // [R] its foot
  crestY1: 12.57,       // [R] top of the middle ball
  crestHalf: 1.58,      // [R] half its width across the outer balls
  crestTop: 7.0,        // [E] top of the applied piece
  // --- hands (hands.js): heights of each hand's top (its ridge), in the order they are stacked ---
  hourZ: 7.32,
  minuteZ: 7.52,
  secondsZ: 7.7,
  capZ: 7.86,           // top of the centre cap, 0.24 under the crystal
  hourLen: 8.0,         // [R]
  hourW: 0.81,          // [R]
  hourTail: 2.4,        // [R]
  minuteLen: 12.28,     // [R]
  minuteW: 0.62,        // [R]
  minuteTail: 2.43,     // [R]
  secondsLen: 12.74,    // [R]
  secondsTail: 4.3,     // [R]
  hubR: 0.83,           // [R] seconds hub
};

const FALL = 4.2, POWER = 1.7;   // [R] the lug's tip is about 2.7 tall and its top 1.5 above the case's underside
const clamp0 = (v) => Math.max(0, v);

/** Height of the top of a lug, and of the case top it continues, at a distance |y| from the centre. 1.5 at the tip. */
export function lugTop(y) {
  const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return D.caseTop - FALL * Math.pow(t, POWER);
}

/** Slope dz/d|y| of the lug top. */
export function lugSlope(y) {
  const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return -(FALL * POWER / (D.lugTipY - D.lugRootY)) * Math.pow(t, POWER - 1);
}

/** A point `depth` below the lug-top curve at y (y > 0), measured square to the curve. Returns [y, z]. */
export function underLugTop(y, depth) {
  const s = lugSlope(y), l = Math.hypot(1, s);
  return [y + (s / l) * depth, lugTop(y) - (1 / l) * depth];
}

/** Underside of a lug: level with the case's underside to |y| 13, then down to -1.2 at the tip (2.7 thick there). */
export function lugUnder(y) {
  const u = clamp0((Math.abs(y) - 13) / (D.lugTipY - 13));
  return -1.2 * Math.pow(u, 1.5);
}

/**
 * Outer edge of the case seen from above, as a positive x at y: 18.0 at 3 and 9 o'clock, 16.5 at |y| 8.2, 14.9 at 12.5,
 * 13.2 at 16.9 and 11.9 at the tip's outer corner [R]. Smooth everywhere.
 */
export function flankX(y) {
  const s = Math.hypot(y, 3) - 3;
  return D.caseR - 0.195 * Math.pow(s, 1.2);
}

/** How far below the lens plane the height z looks to be: the sapphire counts for its thickness over its index. */
export function lensDepth(z) {
  const d = D.glassTop - z, g = D.glassTop - D.glassUnder;
  return d < g ? d / D.glassIndex : d - g + g / D.glassIndex;
}

/** How many times as large the Cyclops makes what lies at the height z. */
export const lensPower = (z) => 1 / (1 - lensDepth(z) / D.lensF);

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs((D.glassTop - D.backZ) - 11.7) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 11.7`);
  need(Math.abs(2 * D.lugTipY - 43.4) < 0.05, `lug to lug is ${(2 * D.lugTipY).toFixed(1)}, not 43.4`);
  need(Math.abs(2 * flankX(0) - 36) < 1e-9, `the case is ${(2 * flankX(0)).toFixed(2)} across, not 36`);
  need(Math.abs(flankX(D.lugTipY - D.lugTipBack) - D.lugTipX) < 0.35, `the flank reaches the lug tip at x ${flankX(D.lugTipY - D.lugTipBack).toFixed(2)}, not ${D.lugTipX}`);
  need(D.lugTipX - D.lugGap / 2 > 1.5, 'the lug is too narrow at its tip');
  need(lugTop(D.lugTipY) - lugUnder(D.lugTipY) >= 2.4, 'the lug tip is thinner than 2.4 mm');
  need(D.bezelZ0 > D.caseTop + 0.02, 'the bezel does not clear the case top');
  need(D.bezelR < D.caseR, 'the bezel is wider than the case');
  need(D.crownX0 >= D.bezelR + 0.2, 'the crown reaches the bezel');
  need(D.crownX0 < D.crownX1 && D.crownX1 < D.crownDomeX && D.crownDomeX < D.crownMarkX, 'the crown\'s parts are out of order');
  need(D.crownZ - D.crownR >= 0, 'the crown hangs below the mid-case');
  need(D.bezelZ0 < D.fluteZ1 && D.fluteZ1 < D.fluteZ0 && D.fluteZ0 < D.bezelRingZ, 'the bezel\'s heights are out of order');
  need(D.bezelInnerR < D.fluteR0 && D.fluteR0 < D.fluteR1 && D.fluteR1 < D.bezelR, 'the bezel\'s radii are out of order');
  need(D.glassR < D.bezelInnerR, 'the crystal is wider than the bezel opening');
  need(D.glassTop - D.bezelRingZ >= 0.8, 'the crystal does not stand proud of the bezel');
  need(D.rehautZ < D.seatZ && D.seatZ < D.glassUnder, 'rehaut, seat and crystal are out of order');
  need(D.dialR < D.rehautR && D.rehautR < D.seatR0 + 1e-9 && D.seatR0 < D.glassR, 'dial, rehaut, seat and crystal radii are out of order');
  need(D.caseHoleR >= D.rehautR + 0.05 && D.caseHoleR < D.bezelInnerR, 'the case\'s opening does not hold the rehaut');
  need(Math.hypot(D.lensX + D.lensHalfX, 0) < D.glassR - D.glassChamfer, 'the date lens runs over the crystal\'s edge');
  need(lensPower(D.dialZ - D.dateDepth) > 1.6 && lensPower(D.dialZ - D.dateDepth) < 1.8, 'the date lens does not magnify the date 1.6 to 1.8 times');
  need(D.dateX + D.dateHalfX < D.trackR0, 'the date window runs into the minute track');
  need(D.gemR + D.setHalf < D.trackR0, 'the diamond settings run into the minute track');
  need(D.crestY1 < D.trackR0, 'the coronet runs into the minute track');
  need(D.trackR0 < D.trackR1 && D.trackR1 < D.dialR, 'the minute track is off the dial');
  need(D.hourLen < D.gemR - D.setHalf, 'the hour hand reaches the diamonds');
  need(D.minuteZ - 0.2 - D.stoneTop >= 0.15, 'the minute hand does not clear the diamonds');
  need(D.hourZ - 0.25 > D.dialZ + 0.3, 'the hour hand does not clear the dial');
  const z = [D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
  for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.15, 'two hands are closer than 0.15 mm');
  need(D.glassUnder - D.capZ >= 0.2, 'under 0.2 mm between the hands and the crystal');
  need(D.secondsLen < D.dialR && D.minuteLen < D.trackR1, 'a hand is longer than the dial');
  return bad;
}
