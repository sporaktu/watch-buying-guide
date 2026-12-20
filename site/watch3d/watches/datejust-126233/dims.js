// Shared dimensions of the Datejust 36 model (ref. 126233-0017, 36 mm), mm. Where each figure comes from, and which are
// estimates: research/watch3d/datejust-126233.md.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Overall: 36.0 across the case at 9 to 3 o'clock (35.4 across the bezel), 11.7 from the case back to the top of the
// flat crystal, 44.0 from lug tip to lug tip, 20.0 between the lugs.
//
// Every part file reads its sizes from here, so that parts built separately meet. Each group below names the file
// that owns it; where two parts meet, the figure on the seam is here and neither part invents its own.

export const D = {
  // --- mid-case, lugs, crown (case.js) ---
  caseR: 18.0,          // flank at 3 and 9 o'clock; the plan outline is flankX() below
  caseTop: 5.4,         // top of the mid-case, where the bezel sits; the lug tops fall away from it
  lugGap: 20,           // between the lugs' inner faces, x = +-9.5
  lugTipY: 22.0,        // lug tip; 44.0 tip to tip
  lugRootY: 13.2,       // the lug top starts to fall from the case top here (the bezel's edge crosses the lug)
  lugDrop: 3.9,         // how far the lug top has fallen at the tip: 1.5 there
  lugTipUnder: -1.9,    // underside of the lug at its tip, so the tip is 3.4 thick: a little more than a link (3.2)
  crownZ: 2.75,         // crown axis height; the crown points along +X. No crown guards
  crownR: 3.0,          // 6.0 across the flutes
  crownX0: 18.15,       // fluted body from here, screwed down against the flank...
  crownX1: 20.4,        // ...to its end face, which carries the coronet and one bar
  crownFlutes: 24,
  // --- case back (back.js): everything below z = 0 inside backR ---
  backR: 14.0,          // outer edge of the back, where it meets the mid-case's flat underside
  backFluteR1: 12.0,    // fluted ring, outer...
  backFluteR0: 11.2,    // ...and inner edge
  backFlatR: 8.75,      // flat brushed centre
  backZ: -2.3,         // its lowest point (the flat centre)
  // --- bezel, crystal and gasket (bezel.js): everything above the case top ---
  bezelZ0: 5.44,        // its underside, 0.04 above the case top
  bezelBaseR: 17.5,     // at its underside
  bezelR: 17.6,         // widest, at bezelBandZ: 35.4 across
  bezelBandZ: 6.65,     // top of the upright band; the domed face rises from here
  bezelCrestR: 15.85,   // where the dome has reached bezelTop
  bezelTop: 8.5,
  bezelInnerR: 15.5,    // inner wall, beside the crystal
  glassR: 15.4,
  glassTop: 9.4,        // flat; 0.9 proud of the bezel
  glassUnder: 7.5,
  glassChamfer: 0.3,    // the bright ring seen from the front, r 15.1 to 15.4
  gasketZ: 7.45,        // black ring under the crystal's edge, r rehautR to bezelInnerR
  // --- dial, rehaut, applied markers (dial.js) ---
  dialZ: 6.0,
  dialR: 14.9,          // where the black ends and the rehaut starts
  rehautR: 15.25,       // top of the rehaut, at rehautZ
  rehautZ: 7.4,
  trackR0: 13.75,       // printed minute marks
  trackR1: 14.8,
  markerR1: 13.15,      // outer end of the batons, the numerals and the triangle's base
  markerTop: 6.38,      // top of the applied hour markers
  dateR: 11.0,          // [E] centre of the date window, from the dial centre
  dateW: 3.4,           // [E] width along the dial (tangential)
  dateH: 2.6,           // [E] height (radial)
  dateZ: 6.15,          // [E] top of the date disc, above the dial plate
  // --- hands (hands.js): heights of each hand's top face, in the order they are stacked ---
  hourZ: 6.56,
  minuteZ: 6.84,
  secondsZ: 7.06,
  capZ: 7.28,           // top of the centre cap, 0.22 under the crystal
  hourLen: 8.3,
  minuteLen: 13.0,
  secondsLen: 14.0,
};

const clamp0 = (v) => Math.max(0, v);
const LUG_POWER = 1.7;

/** Height of the top of a lug, and of the case top it continues, at a distance |y| from the centre. 1.5 at the tip. */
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

/** Underside of a lug: level with the case's underside to |y| 14, then down to lugTipUnder at the tip. */
export function lugUnder(y) {
  const u = clamp0((Math.abs(y) - 14) / (D.lugTipY - 14));
  return D.lugTipUnder * Math.pow(u, 1.5);
}

/**
 * Outer edge of the case seen from above, as a positive x at y: 18.0 at 3 and 9 o'clock, 15.4 at |y| 10, 12.1 at 19.4,
 * 11.5 at 20.9 and 11.3 at the tip, before the tip's corner is rounded. Smooth everywhere. The bezel (r 17.7) stays
 * inside it all the way round.
 */
export function flankX(y) {
  const s = Math.hypot(y, 3) - 3;
  return D.caseR - 0.27 * Math.pow(s, 1.05);
}

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs((D.glassTop - D.backZ) - 11.7) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 11.7`);
  need(D.bezelZ0 > D.caseTop + 0.02, 'the bezel does not clear the case top');
  need(D.crownX0 >= D.bezelR + 0.2 || D.crownZ + D.crownR < D.bezelZ0, 'the crown reaches the bezel');
  for (let y = 0; y <= D.lugRootY; y += 0.2) {
    if (Math.hypot(flankX(y), y) < D.bezelR - 0.05 && Math.abs(y) < D.bezelR) { bad.push(`the bezel overhangs the flank at y ${y.toFixed(1)}`); break; }
  }
  need(D.bezelBaseR <= D.bezelR && D.bezelCrestR < D.bezelR && D.bezelInnerR < D.bezelCrestR, 'the bezel radii are out of order');
  need(D.bezelZ0 < D.bezelBandZ && D.bezelBandZ < D.bezelTop, 'the bezel heights are out of order');
  need(D.glassR < D.bezelInnerR, 'the crystal is wider than the bezel opening');
  need(D.glassTop - D.bezelTop >= 0.5, 'the crystal does not stand proud of the bezel');
  need(D.rehautZ < D.gasketZ && D.gasketZ < D.glassUnder, 'rehaut, gasket and crystal are out of order');
  need(D.dialR < D.rehautR && D.rehautR < D.glassR, 'dial, rehaut and crystal radii are out of order');
  need(D.trackR1 < D.dialR && D.markerR1 < D.trackR0 + 1e-9, 'the minute track and the markers overlap or leave the dial');
  need(D.markerTop <= D.hourZ - 0.15, 'the hour hand does not clear the markers');
  const z = [D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
  for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.15, 'two hands are closer than 0.15 mm');
  need(D.glassUnder - D.capZ >= 0.2, 'under 0.2 mm between the hands and the crystal');
  need(D.minuteLen < D.trackR1 && D.secondsLen < D.dialR, 'a hand is longer than the dial');
  need(D.dateR + D.dateH / 2 < D.trackR0 && D.dateR - D.dateH / 2 > 0, 'the date window leaves the dial or reaches the minute track');
  need(D.dateZ > D.dialZ && D.dateZ < D.hourZ, 'the date window is out of order');
  need(lugTop(D.lugTipY) - lugUnder(D.lugTipY) >= 1.5, 'the lug tip is thinner than 1.5 mm');
  need(Math.abs(flankX(0) - D.caseR) < 1e-9 && flankX(D.lugTipY) > D.lugGap / 2 + 1.5, 'the lug is too narrow at its tip');
  need(D.backR < flankX(D.backR * 0.7) && D.backFluteR0 < D.backFluteR1 && D.backFluteR1 < D.backR && D.backFlatR < D.backFluteR0, 'the case back radii are out of order');
  return bad;
}
