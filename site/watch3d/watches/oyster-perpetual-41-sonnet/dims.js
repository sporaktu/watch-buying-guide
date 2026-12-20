// Shared dimensions of the Oyster Perpetual 41 model (ref. 124300, green dial), mm. Where each figure comes from, and which
// are estimates: research/watch3d/oyster-perpetual-41-sonnet.md.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Overall: 41.0 across the case at 9 to 3 o'clock (40.4 across the bezel), 11.7 from the case back to the top of the flat
// crystal, 47.3 from lug tip to lug tip, 21.0 between the lugs.
//
// Every part file reads its sizes from here, so that parts built separately meet. Each group below names the file
// that owns it; where two parts meet, the figure on the seam is here and neither part invents its own.

export const D = {
  // --- mid-case, lugs, crown (case.js) ---
  caseR: 20.5,          // [M] 41 across: the flank at 3 and 9 o'clock; the plan outline is flankX() below
  caseTop: 5.7,         // [E] top of the mid-case, where the bezel sits; the lug tops fall away from it
  lugGap: 21,           // [P] between the lugs' inner faces, x = +-10.5
  lugTipY: 23.65,       // [P] lug tip; 47.3 tip to tip
  lugRootY: 15.0,       // [E] the lug top starts to fall from the case top here (the bezel's edge crosses the lug)
  lugDrop: 4.0,         // [E] how far the lug top has fallen at the tip: 1.7 there
  lugTipUnder: -1.9,    // [E] underside of the lug at its tip, so the tip is 3.6 thick: a little more than a link (3.4)
  crownZ: 2.8,          // [E] crown axis height; the crown points along +X. No crown guards
  crownR: 3.15,         // [R] 6.3 across the flutes
  crownX0: 20.55,       // [R] fluted body from here, screwed down against the flank...
  crownX1: 23.15,       // [R] ...to its end face, which carries the coronet
  crownFlutes: 30,       // [E] about 30 shallow rounded flutes (24 read as a coarse gear); folded in from case.js, round 2
  crownFluteDepth: 0.2,  // [E] folded in from case.js
  coronetH: 2.8,         // [E] height of the applied coronet on the crown's end face (about 0.6 of the face's width)
  wallY: 14.5,           // [E] where the flat case wall between the lugs stands; the bracelet's end link runs into it
  lugEndT: 2.6,          // [E] thickness of the lug's blunt end (the thick rounded horn of the side picture)
  // --- case back (back.js): everything below z = 0 inside backR ---
  backR: 16.0,          // [E] outer edge of the back, where it meets the mid-case's flat underside
  backFluteR1: 14.2,    // [E] fluted ring, outer...
  backFluteR0: 13.2,    // [E] ...and inner edge
  backFlatR: 10.2,      // [E] flat brushed centre
  backZ: -2.05,         // [E] its lowest point (the flat centre)
  backFluteZ1: -0.45,   // [E] height of the flutes' outer foot at backFluteR1 (no picture of the back); folded in from back.js
  backFluteZ0: -1.25,   // [E] height of their inner edge at backFluteR0; folded in from back.js
  // --- bezel, crystal and gasket (bezel.js): everything above the case top ---
  bezelZ0: 5.74,        // [E] its underside, 0.04 above the case top
  bezelBaseR: 20.0,     // [E] at its underside
  bezelR: 20.2,         // [R] widest, at bezelBandZ: 40.4 across
  bezelBandZ: 7.2,      // [E] top of the upright band; the domed face rises from here
  bezelCrestR: 17.7,    // [E] where the dome has reached bezelTop
  bezelTop: 9.8,         // [E] top of the dome's crest
  bezelInnerR: 17.15,   // [R] inner wall, beside the crystal
  bezelInnerTop: 9.45,  // [E] the dome falls from its crest to here at the inner edge
  glassR: 17.0,          // [R] flat sapphire, edge under the bezel's inner wall
  glassTop: 9.65,       // [P] 11.7 thick over all: top of the flat crystal; 0.2 above the bezel's inner edge, 0.15 under its crest
  glassUnder: 7.65,       // [E] underside of the crystal's rim
  glassChamfer: 0.3,    // [E] the bright ring seen from the front
  gasketZ: 7.6,         // [E] black ring under the crystal's edge, r rehautR to bezelInnerR
  // --- dial, rehaut, applied markers (dial.js) ---
  dialZ: 6.1,            // [E] top of the dial plate
  dialR: 15.85,         // [R] 31.7 across: where the green ends and the rehaut starts
  rehautR: 16.8,        // [R] top of the rehaut, at rehautZ
  rehautZ: 7.35,         // [E] height of the rehaut's top edge
  trackR0: 14.5,        // [R] printed minute marks
  trackR1: 15.35,        // [R] outer edge of the minute track
  markerR1: 14.05,      // [R] outer end of the batons (r 13.85, 14.02 for the double bars) and of the coronet
  markerTop: 6.5,       // [E] top of the applied hour markers
  // --- hands (hands.js): heights of each hand's top face, in the order they are stacked ---
  hourZ: 6.7,            // [E]
  minuteZ: 6.95,         // [E]
  secondsZ: 7.2,          // [E]
  capZ: 7.42,           // [E] top of the centre cap, 0.23 under the crystal
  hourLen: 9.7,          // [R] to the tip
  minuteLen: 14.3,       // [R] to the tip
  secondsLen: 15.2,      // [R] to the tip; its tail is 4.0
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

/** Underside of a lug: level with the case's underside to |y| 15, then down to lugTipUnder at the tip. */
export function lugUnder(y) {
  const u = clamp0((Math.abs(y) - 15) / (D.lugTipY - 15));
  return D.lugTipUnder * Math.pow(u, 1.5);
}

/**
 * Outer edge of the case seen from above, as a positive x at y: 20.5 at 3 and 9 o'clock, 17.5 at |y| 11, 14.2 at 20.4,
 * 13.4 at 22.6 and 13.0 at the tip, before the tip's corner is rounded. Smooth everywhere. The bezel (r 20.2) stays
 * inside it all the way round.
 */
export function flankX(y) {
  const s = Math.hypot(y, 3) - 3;
  return D.caseR - 0.31 * Math.pow(s, 1.05);
}

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs((D.glassTop - D.backZ) - 11.7) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 11.7`);
  need(Math.abs(2 * D.lugTipY - 47.3) < 0.05, `lug to lug is ${(2 * D.lugTipY).toFixed(2)}, not 47.3`);
  need(Math.abs(2 * D.caseR - 41) < 0.05, `the case is ${(2 * D.caseR).toFixed(2)} across, not 41`);
  need(D.bezelZ0 > D.caseTop + 0.02, 'the bezel does not clear the case top');
  need(D.crownX0 >= D.bezelR + 0.2 || D.crownZ + D.crownR < D.bezelZ0, 'the crown reaches the bezel');
  for (let y = 0; y <= D.lugRootY; y += 0.2) {
    if (Math.hypot(flankX(y), y) < D.bezelR - 0.05 && Math.abs(y) < D.bezelR) { bad.push(`the bezel overhangs the flank at y ${y.toFixed(1)}`); break; }
  }
  need(D.bezelBaseR <= D.bezelR && D.bezelCrestR < D.bezelR && D.bezelInnerR < D.bezelCrestR, 'the bezel radii are out of order');
  need(D.bezelZ0 < D.bezelBandZ && D.bezelBandZ < D.bezelTop && D.bezelInnerTop < D.bezelTop, 'the bezel heights are out of order');
  need(D.glassR < D.bezelInnerR, 'the crystal is wider than the bezel opening');
  need(D.glassTop - D.bezelInnerTop >= 0.15 && D.bezelTop - D.glassTop >= 0.1, 'the flat crystal is not set between the bezel crest and its inner edge');
  need(D.rehautZ < D.gasketZ && D.gasketZ < D.glassUnder, 'rehaut, gasket and crystal are out of order');
  need(D.dialR < D.rehautR && D.rehautR < D.glassR, 'dial, rehaut and crystal radii are out of order');
  need(D.trackR1 < D.dialR && D.markerR1 < D.trackR0 + 1e-9, 'the minute track and the markers overlap or leave the dial');
  need(D.markerTop <= D.hourZ - 0.15, 'the hour hand does not clear the markers');
  const z = [D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
  for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.15, 'two hands are closer than 0.15 mm');
  need(D.glassUnder - D.capZ >= 0.2, 'under 0.2 mm between the hands and the crystal');
  need(D.minuteLen < D.trackR1 && D.secondsLen < D.dialR, 'a hand is longer than the dial');
  need(lugTop(D.lugTipY) - lugUnder(D.lugTipY) >= 1.5, 'the lug tip is thinner than 1.5 mm');
  need(Math.abs(flankX(0) - D.caseR) < 1e-9 && flankX(D.lugTipY) > D.lugGap / 2 + 1.5, 'the lug is too narrow at its tip');
  need(D.wallY < D.lugRootY && D.lugEndT >= 1.5 && D.lugEndT < lugTop(D.lugTipY) - lugUnder(D.lugTipY), 'the end wall or the lug end is out of range');
  need(D.backR < flankX(D.backR * 0.7) && D.backFluteR0 < D.backFluteR1 && D.backFluteR1 < D.backR && D.backFlatR < D.backFluteR0, 'the case back radii are out of order');
  return bad;
}
