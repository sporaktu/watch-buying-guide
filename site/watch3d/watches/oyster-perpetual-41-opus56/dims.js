// Shared dimensions of the Oyster Perpetual 41 model (ref. 124300, green dial 124300-0005), mm. Where each figure comes
// from, and which are estimates: research/watch3d/oyster-perpetual-41-opus56.md.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Overall: 39.8 across the case at 9 to 3 (measured; the maker's nominal is 41), 11.7 from the back to the top of the
// flat crystal, 47.4 from lug tip to lug tip, 21.0 between the lugs.
//
// Every part file reads its sizes from here, so that parts built separately meet. Each group names the file that owns
// it; where two parts meet, the figure on the seam is here and neither part invents its own.

export const D = {
  // --- mid-case, lugs, crown (case.js) ---
  caseR: 19.9,          // flank at 3 and 9 o'clock; the plan outline is flankX() below
  caseTop: 6.0,         // top of the mid-case, where the bezel sits; the lug tops fall away from it
  lugGap: 21,           // between the lugs' inner faces, x = +-10.5
  wallY: 16.3,          // the flat case wall between the lugs; it stays hidden under the bezel's edge
  lugTipY: 23.7,        // lug tip at its inner corner; 47.4 tip to tip
  lugTipOuterY: 23.25,  // and at its outer corner: the tip is cut slightly slanted
  lugRootY: 14.4,       // the lug top starts to fall from the case top here (the bezel's edge crosses the lug)
  lugDrop: 4.3,         // how far the lug top has fallen at the tip: 1.7 there
  lugTipUnder: -1.6,    // underside of the lug at its tip: the tip is 3.3 thick, a little more than a link (2.85)
  crownZ: 3.1,          // crown axis height; the crown points along +X. No crown guards
  crownR: 2.96,         // 5.92 across the flutes
  crownX0: 20.32,       // fluted body from here (a dark tube closes the gap to the flank)...
  crownX1: 22.53,       // ...to its end face, which carries the coronet and one bar
  crownFlutes: 24,      // counted from the front picture: one every 14.8 degrees
  // --- case back (back.js): everything below z = 0 inside backRingR. Radii measured on one dealer's photographs ---
  backRingR: 18.2,      // the flat brushed ring round the back; it covers the inner ends of the end links
  backR: 15.8,          // the opening in the mid-case's underside, hidden under that ring
  backFluteR1: 14.7,    // fluted ring, outer...
  backFluteR0: 14.0,    // ...and inner edge
  backFlatR: 11.4,      // flat centre
  backZ: -2.6,          // its lowest point (the flat centre)
  // --- bezel, crystal and gasket (bezel.js): everything above the case top ---
  bezelZ0: 6.04,        // its underside, 0.04 above the case top
  bezelBaseR: 19.6,     // at its underside
  bezelR: 19.72,        // widest, at bezelEdgeZ: 39.44 across
  bezelEdgeZ: 6.25,     // the dome springs from here: there is no upright band
  bezelCrestR: 17.95,   // where the dome has reached bezelTop
  bezelTop: 8.0,
  bezelInnerR: 17.32,   // inner wall, beside the crystal
  glassR: 17.25,
  glassTop: 9.1,        // flat; 1.1 proud of the bezel
  glassUnder: 7.62,
  glassChamfer: 0.28,   // the white ring seen from the front, r 16.97 to 17.25
  // --- dial, applied markers, rehaut and the steel ledge under the crystal's edge (dial.js) ---
  dialZ: 5.9,
  dialR: 15.52,         // where the green ends and the rehaut starts
  rehautR: 16.11,       // top of the rehaut, a thin bright line, at rehautZ
  rehautZ: 7.1,
  ledgeR: 17.28,        // bright steel ledge from the rehaut's top out to here, under the crystal's edge...
  ledgeZ: 7.52,         // ...where it has risen to this
  trackR0: 14.38,       // minute marks (printed, slightly raised), none at 29, 30, 31
  trackR1: 15.14,
  pipMid: 14.755,       // middle of the square pips at every hour but 6, 0.80 square
  batonR0: 9.69,        // single batons, 1.28 wide
  batonR1: 13.65,
  doubleR0: 9.39,       // double batons at 3, 6 and 9, 2.58 wide in all
  doubleR1: 13.78,
  markerTop: 6.27,      // top of the applied hour markers
  // --- hands (hands.js): heights of each hand's top face, in the order they are stacked ---
  hourZ: 6.55,
  minuteZ: 6.85,
  secondsZ: 7.07,
  capZ: 7.4,            // top of the centre cap, 0.22 under the crystal
  hourLen: 9.1, hourTail: 2.7,
  minuteLen: 13.97, minuteTail: 2.7,
  secondsLen: 14.65, secondsTail: 3.84,
};

const clamp0 = (v) => Math.max(0, v);
const LUG_POWER = 1.7;

/** Height of the top of a lug, and of the case top it continues, at a distance |y| from the centre. 1.7 at the tip. */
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

/** Underside of a lug: level with the case's underside to |y| 15.5, then down to lugTipUnder at the tip. */
export function lugUnder(y) {
  const u = clamp0((Math.abs(y) - 15.5) / (D.lugTipY - 15.5));
  return D.lugTipUnder * Math.pow(u, 1.5);
}

/**
 * Outer edge of the case seen from above, as a positive x at y. Fitted to the maker's front picture within 0.03 mm:
 * 19.9 at 3 and 9 o'clock, 18.35 at |y| 8.2, 15.2 at 17.2, 13.5 at 21.8 and 12.9 at the tip.
 */
export function flankX(y) {
  return D.caseR - 0.41557 * Math.pow(Math.hypot(y, 7) - 7, 0.99);
}

/** The bezel's two width ratios to the dial's diameter: the polished dome alone, and everything steel from the dial's edge out. */
export const bezelRatios = () => ({
  dome: (D.bezelR - D.bezelInnerR) / (2 * D.dialR),    // 0.077 measured
  ring: (D.bezelR - D.dialR) / (2 * D.dialR),          // 0.1355 measured
});

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs((D.glassTop - D.backZ) - 11.7) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 11.70`);
  need(Math.abs(2 * D.lugTipY - 47.4) < 0.05, `lug to lug is ${(2 * D.lugTipY).toFixed(2)}, not 47.40`);
  const q = bezelRatios();
  need(Math.abs(q.ring - 0.1355) < 0.004, `the steel ring is ${q.ring.toFixed(4)} of the dial's diameter, not 0.1355`);
  need(Math.abs(q.dome - 0.077) < 0.004, `the bezel's dome is ${q.dome.toFixed(4)} of the dial's diameter, not 0.077`);
  need(D.bezelZ0 >= D.caseTop + 0.02, 'the bezel does not clear the case top');
  need(D.crownX0 >= D.bezelR + 0.2, 'the crown reaches the bezel');
  need(D.crownZ - D.crownR > 0 && D.crownZ + D.crownR < D.caseTop + 0.2, 'the crown is not centred on the mid-case');
  for (let y = 0; y <= D.lugRootY; y += 0.2) {
    if (Math.hypot(flankX(y), y) < D.bezelR - 0.05) { bad.push(`the bezel overhangs the flank at y ${y.toFixed(1)}`); break; }
  }
  need(Math.hypot(D.lugGap / 2, D.wallY) < D.bezelR - 0.2, 'the wall between the lugs shows outside the bezel');
  need(D.bezelBaseR <= D.bezelR && D.bezelCrestR < D.bezelR && D.bezelInnerR < D.bezelCrestR, 'the bezel radii are out of order');
  need(D.bezelZ0 < D.bezelEdgeZ && D.bezelEdgeZ < D.bezelTop, 'the bezel heights are out of order');
  need(D.glassR < D.bezelInnerR, 'the crystal is wider than the bezel opening');
  need(D.glassTop - D.bezelTop >= 0.5, 'the crystal does not stand proud of the bezel');
  need(D.dialZ < D.rehautZ && D.rehautZ < D.ledgeZ && D.ledgeZ <= D.glassUnder - 0.05, 'dial, rehaut, ledge and crystal are out of order');
  need(D.dialR < D.rehautR && D.rehautR < D.ledgeR && D.ledgeR < D.bezelInnerR, 'dial, rehaut, ledge and bezel radii are out of order');
  need(D.trackR1 < D.dialR && D.doubleR1 < D.trackR0 && D.batonR1 < D.trackR0, 'the minute track and the markers overlap or leave the dial');
  need(D.markerTop <= D.hourZ - 0.2, 'the hour hand does not clear the markers');
  const z = [D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
  for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.15, 'two hands are closer than 0.15 mm');
  need(D.glassUnder - D.capZ >= 0.2, 'under 0.2 mm between the hands and the crystal');
  need(D.minuteLen < D.trackR1 && D.secondsLen < D.dialR, 'a hand is longer than the dial');
  need(lugTop(D.lugTipY) - lugUnder(D.lugTipY) >= 2.85, 'the lug tip is thinner than a link');
  need(Math.abs(flankX(0) - D.caseR) < 1e-9 && flankX(D.lugTipY) > D.lugGap / 2 + 1.5, 'the lug is too narrow at its tip');
  for (let y = 0; y < D.backRingR; y += 0.5) need(Math.sqrt(D.backRingR ** 2 - y * y) < flankX(y) - 0.6, `the back's ring is wider than the case at y ${y}`);
  need(D.backR < D.backRingR - 1 && D.backR < flankX(D.backR * 0.7) && D.backR < D.wallY && D.backFluteR0 < D.backFluteR1 && D.backFluteR1 < D.backR && D.backFlatR < D.backFluteR0, 'the case back radii are out of order');
  return bad;
}
