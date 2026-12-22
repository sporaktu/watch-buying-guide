// Shared dimensions of the Datejust 41 model (ref. 126300-0005), mm. Where each figure comes from:
// research/watch3d/datejust-41-126300.md. Marks: [M] the maker's, [P] press, [R] read off a named picture, [E] estimate.
// Pictures: F the maker's front (45.81 px a mm), S the maker's side view (17.3 px a mm in the plane x = 0), N its dial
// without hands (30.17 px a mm).
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case, where the back begins.
// Overall: 39.8 across the case at 9 to 3 (measured; the maker's nominal is 41), 11.8 from the back to the top of the flat
// crystal and 12.9 over the date lens, 47.4 from lug tip to lug tip, 21 between the lugs.
//
// Every part file reads its sizes from here, so that parts built separately meet. Each group names the file that owns
// it; where two parts meet, the figure on the seam is here and neither part invents its own.

export const D = {
  // --- mid-case, lugs, crown (case.js) ---
  caseR: 19.88,         // [R] F: the flank at 3 and 9 o'clock; the plan outline is flankX() below
  caseTop: 5.75,        // [R] S: the top edge of the flank at 3 o'clock, 5.72; the lug tops fall away from it
  seatR: 19.72,         // [E] inside this radius the case top is sunk...
  seatZ: 5.5,           // [R] S: ...to here, and the bezel's skirt sits in it
  lugGap: 21,           // [P] between the lugs' inner faces, x = +-10.5
  wallY: 16.3,          // [E] the flat case wall between the lugs; it stays hidden under the bezel's edge
  lugTipY: 23.7,        // [P] 47.5 tip to tip, [R] F 47.4: the lug's inner corner
  lugTipOuterY: 23.42,  // [R] F: and its outer corner: the tip is cut slightly slanted
  lugRootY: 15,         // [R] S: the lug's inner top edge starts to fall here
  lugDrop: 4.03,        // [R] S: how far that edge has fallen at the tip
  lugLean: 0.75,        // [R] S: the lug's outer top edge lies this much lower than its inner one
  flankLow: 0.62,       // [R] S: the flank's lower edge at 3 o'clock; from it the underside slopes in to z = 0
  lugTipUnder: -1.2,    // [R] S: and at the lug tip
  crownZ: 2.93,         // [R] S: crown axis height; the crown points along +X. No crown guards
  crownR: 2.97,         // [R] F: 5.94 across the teeth
  crownX0: 20.03,       // [R] F: toothed body from here (a dark tube closes the gap to the flank)...
  crownX1: 22.45,       // [R] F: ...to the top of the coronet on its end face, which stands at about 22.25
  // --- case back (back.js): everything below z = 0 inside backRingR ---
  backRingR: 17.9,      // [R] S: the brushed outer ring's edge, at z = 0...
  backRingR1: 15.24,    // [R] S: ...it slopes in to here...
  backRingZ: -1.0,      // [R] S: ...and down to here
  backR: 15.6,          // [E] the opening in the mid-case's underside, hidden under that ring
  backFluteR1: 14.7,    // [R] S: the tool flutes stand on a cone from this radius at backRingZ...
  backFluteR0: 14.1,    // [R] S: ...to this one...
  backFluteZ: -1.8,     // [R] S: ...at this height
  backFlatR: 11.15,     // [R] S: a polished cone runs from the flutes in to the flat brushed disc
  backZ: -2.75,         // [R] S: its lowest point (the flat disc)
  // --- bezel and gasket (bezel.js): everything above the seat ---
  bezelZ0: 5.54,        // [R] S: its underside, 0.04 above the seat
  bezelBaseR: 19.32,    // [R] S: at its underside
  bezelR: 19.66,        // [R] F and S: widest, at bezelEdgeZ: 39.3 across
  bezelEdgeZ: 6.02,     // [R] S: from here it turns over in a tight round...
  bezelTurnR: 19.42,    // [R] F: ...into the broad slope, which starts at this radius...
  bezelTurnZ: 6.58,     // [R] S: ...and this height, and rises almost straight...
  bezelCrestR: 17.0,    // [R] F: ...to its crest here
  bezelTop: 8.1,        // [R] S
  bezelInnerR: 16.6,    // [R] F: inner wall, beside the crystal, below a narrow inward bevel that reads black
  // --- crystal (bezel.js) ---
  glassR: 16.52,        // [R] F
  glassTop: 9.05,       // [R] S: flat; 0.95 proud of the bezel
  glassFlatR: 15.0,     // [R] S: its edge is a wide round from here...
  glassEdgeR: 16.1,     // [R] S: ...to here, at glassEdgeZ
  glassEdgeZ: 8.35,     // [R] S
  glassUnder: 7.6,      // [E]
  // --- the Cyclops (lens.js) ---
  lensX: 10.1,          // [R] F: its centre, on the 3 o'clock axis
  lensHalfX: 3.45,      // [R] F: 6.9 across, 9 to 3, at the middle of the bowed ends...
  lensHalfY: 2.8,       // [R] F and S: ...by 5.6, 12 to 6
  lensStraight: 2.25,   // [R] F: half the length of its straight edges
  lensWall: 0.5,        // [R] S: height of its upright side
  lensRise: 1.1,        // [R] S: its middle above the crystal
  glassIndex: 1.77,     // [E] sapphire's refractive index: the crystal under the lens looks thinner than it is
  lensF: 7.33,          // [R] focal length: makes the foot of the window 1.67 times as large (measured 1.64 and 1.71)
  lensDeep: 0.35,       // [E] seen aslant, the image lies this share of its depth
  // --- dial, applied markers, date, rehaut and the ledge under the crystal's edge (dial.js) ---
  dialZ: 5.85,          // [R] F: from how far the bezel, the hands' cap and the lens stand off it in the tilted picture
  dialR: 14.93,         // [R] F and N: where the white ends and the rehaut starts
  rehautR: 15.62,       // [R] F: top of the rehaut, at rehautZ
  rehautZ: 7.3,         // [E]
  ledgeR: 16.55,        // [R] F: pale ring from the rehaut's top out to here, under the crystal's edge...
  ledgeZ: 7.5,          // [E] ...where it has risen to this
  trackR0: 13.85,       // [R] F: minute marks (printed), and figures at the fives
  trackR1: 14.575,      // [R] F
  batonR0: 9.61,        // [R] F: ten applied batons, at 1, 2 and 4 to 11, all alike
  batonR1: 13.56,       // [R] F
  batonW: 1.3,          // [R] F
  lumeR0: 9.84,         // [R] F: the lume sunk in them
  lumeR1: 13.33,        // [R] F
  lumeW: 0.9,           // [R] F
  markerTop: 6.27,      // [E] top of the applied hour markers and the coronet
  crestY0: 9.33,        // [R] N: the coronet's foot
  crestY1: 13.0,        // [R] N: top of its middle ball
  dateX: 10.14,         // [R] N: centre of the date window
  dateInX: 1.45,        // [R] N: the opening at the foot of its bevel, 2.9...
  dateInY: 0.905,       // [R] N: ...by 1.81
  dateHalfX: 1.83,      // [E] and at the dial's surface, after the soft shadow round it on F
  dateHalfY: 1.29,      // [E]
  dateDepth: 0.37,      // [E] how far the bevel goes down
  dateH: 1.25,          // [R] F: height of the date's figures, 2.12 through the lens
  // --- hands (hands.js): heights of each hand's top (its ridge), in the order they are stacked ---
  hourZ: 6.58,
  minuteZ: 6.86,
  secondsZ: 7.1,
  capZ: 7.36,           // [R] F: top of the centre cap, 0.24 under the crystal
  hourLen: 8.45, hourTail: 2.5, hourW: 1.2,        // [R] F
  hourLume0: 4.46, hourLume1: 7.47,                // [R] F
  minuteLen: 13.35, minuteTail: 2.48, minuteW: 1.2, // [R] F
  minuteLume0: 4.46, minuteLume1: 12.05,           // [R] F
  secondsLen: 14.25, secondsTail: 4.35,            // [R] F
};

const clamp0 = (v) => Math.max(0, v), smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const LUG_POWER = 2.2;   // [R] S, within 0.1 mm at six points

/**
 * Height of the lug's inner top edge (x = +-10.5), and of the case top it continues, at a distance |y| from the centre.
 * 1.72 at the tip; past it the line runs on straight, 46 degrees down, as the end link and the first link do on S.
 */
export function lugTop(y) {
  const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return D.caseTop - D.lugDrop * (t <= 1 ? Math.pow(t, LUG_POWER) : 1 + LUG_POWER * (t - 1));
}

/** Slope dz/d|y| of that edge. */
export function lugSlope(y) {
  const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return -(D.lugDrop * LUG_POWER / (D.lugTipY - D.lugRootY)) * Math.pow(Math.min(1, t), LUG_POWER - 1);
}

/**
 * Height of the lug's polished top at any (x, y), x > 0: it leans outward, by lugLean at the flank, a little rounded. The
 * lean dies away under the bezel, so the case top is level at 3 and 9 o'clock.
 */
export function topAt(x, y) {
  const u = Math.min(1, clamp0((Math.abs(x) - D.lugGap / 2) / (flankX(y) - D.lugGap / 2)));
  return lugTop(y) - D.lugLean * smooth((Math.abs(y) - 9.5) / 9) * Math.pow(u, 1.35);
}

/** A point `depth` below the lug-top curve at y (y > 0), measured square to the curve. Returns [y, z]. */
export function underLugTop(y, depth) {
  const s = lugSlope(y), l = Math.hypot(1, s);
  return [y + (s / l) * depth, lugTop(y) - (1 / l) * depth];
}

/** The flank's lower edge: 0.62 to |y| 12, then down to lugTipUnder at the tip. Also the underside of a lug at any x. */
export function lugUnder(y) {
  const u = clamp0((Math.abs(y) - 12) / (D.lugTipY - 12));
  return D.flankLow + (D.lugTipUnder - D.flankLow) * Math.pow(u, 2.1);
}

/**
 * Outer edge of the case seen from above, as a positive x at y. Fitted to the maker's front picture within 0.03 mm: 19.88 at
 * 3 and 9 o'clock, 18.45 at |y| 8, 16.35 at 14, 14.1 at 20 and 12.8 at the tip.
 */
export function flankX(y) {
  return D.caseR - 0.4178 * (Math.hypot(y, 7.5) - 7.5);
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
  need(Math.abs((D.glassTop - D.backZ) - 11.8) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 11.80`);
  need(Math.abs(2 * D.lugTipY - 47.4) < 0.05, `lug to lug is ${(2 * D.lugTipY).toFixed(2)}, not 47.40`);
  need(Math.abs(2 * flankX(0) - 39.76) < 0.01, `the case is ${(2 * flankX(0)).toFixed(2)} across, not 39.76`);
  need(D.bezelZ0 >= D.seatZ + 0.02 && D.seatZ < D.caseTop, 'the bezel does not clear its seat');
  need(D.bezelR < D.seatR && D.bezelBaseR < D.bezelR, 'the bezel does not fit in its seat');
  for (let y = 0; y <= D.lugRootY; y += 0.2) {
    if (Math.hypot(flankX(y), y) < D.seatR + 0.1) { bad.push(`the case has no rim outside the bezel at y ${y.toFixed(1)}`); break; }
  }
  need(D.crownX0 >= D.caseR + 0.1, 'the crown touches the flank');
  need(D.crownZ - D.crownR >= -0.1 && D.crownZ + D.crownR < D.bezelEdgeZ, 'the crown is not between the back and the bezel');
  need(Math.hypot(D.lugGap / 2, D.wallY) < D.bezelR - 0.2, 'the wall between the lugs shows outside the bezel');
  need(D.bezelInnerR < D.bezelCrestR && D.bezelCrestR < D.bezelTurnR && D.bezelTurnR < D.bezelR, 'the bezel radii are out of order');
  need(D.bezelZ0 < D.bezelEdgeZ && D.bezelEdgeZ < D.bezelTurnZ && D.bezelTurnZ < D.bezelTop, 'the bezel heights are out of order');
  need(D.glassR < D.bezelInnerR && D.glassFlatR < D.glassEdgeR && D.glassEdgeR < D.glassR, 'the crystal is wider than the bezel opening');
  need(D.glassTop - D.bezelTop >= 0.8, 'the crystal does not stand proud of the bezel');
  need(D.dialZ < D.rehautZ && D.rehautZ < D.ledgeZ && D.ledgeZ <= D.glassUnder - 0.05, 'dial, rehaut, ledge and crystal are out of order');
  need(D.dialR < D.rehautR && D.rehautR < D.ledgeR && D.ledgeR <= D.bezelInnerR, 'dial, rehaut, ledge and bezel radii are out of order');
  need(D.lensX + D.lensHalfX < D.glassFlatR, 'the date lens runs over the crystal\'s edge');
  const p = lensPower(D.dialZ - D.dateDepth);
  need(p > 1.63 && p < 1.72, `the date lens makes the window ${p.toFixed(2)} times as large, not 1.67`);
  need(D.dateX + D.dateHalfX < D.trackR0, 'the date window runs into the minute track');
  need(D.trackR0 < D.trackR1 && D.trackR1 < D.dialR && D.batonR1 < D.trackR0 && D.crestY1 < D.trackR0, 'the minute track, the markers and the dial\'s edge are out of order');
  need(D.batonR0 < D.lumeR0 && D.lumeR0 < D.lumeR1 && D.lumeR1 < D.batonR1 && D.lumeW < D.batonW, 'the lume does not lie inside its marker');
  need(D.markerTop <= D.hourZ - 0.25, 'the hour hand does not clear the markers');
  const z = [D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
  for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.2, 'two hands are closer than 0.2 mm, ridge to ridge');
  need(D.glassUnder - D.capZ >= 0.2, 'under 0.2 mm between the hands and the crystal');
  need(D.minuteLen < D.trackR1 && D.secondsLen < D.dialR && D.hourLen < D.batonR0, 'a hand is too long');
  need(D.hourLume1 < D.hourLen && D.minuteLume1 < D.minuteLen, 'the lume runs off a hand');
  need(topAt(flankX(D.lugTipOuterY), D.lugTipOuterY) - lugUnder(D.lugTipOuterY) >= 2, 'the lug tip is thinner than 2 mm');
  need(flankX(D.lugTipY) > D.lugGap / 2 + 1.8, 'the lug is too narrow at its tip');
  for (let y = 0; y < D.backRingR; y += 0.5) if (Math.sqrt(D.backRingR ** 2 - y * y) > flankX(y) - 0.3) { bad.push(`the back's ring is wider than the case at y ${y}`); break; }
  need(D.backFlatR < D.backFluteR0 && D.backFluteR0 < D.backFluteR1 && D.backFluteR1 < D.backRingR1 && D.backRingR1 < D.backR && D.backR < D.backRingR - 1, 'the case back radii are out of order');
  need(D.backZ < D.backFluteZ && D.backFluteZ < D.backRingZ && D.backRingZ < 0, 'the case back heights are out of order');
  return bad;
}
