// Shared dimensions of the Tudor Ranger 39 model (ref. M79950-0008, "Dune white" dial, steel bracelet), mm. Where each
// figure comes from is in research/watch3d/ranger-79950.md; the marks here are the same: [M] Tudor's own words, [P] a
// named press page, [R] measured by us on a picture, [E] our estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the flat underside of the mid-case.
// Overall: 39 across the case at 9 to 3 o'clock, 12.1 from the lug tips' lowest point to the top of the domed crystal
// (Tudor's 12), 47 from lug tip to lug tip, 20 between the lugs.
//
// Every part file reads its sizes from here, so that parts built separately meet. Each group below names the file
// that owns it; where two parts meet, the figure on the seam is here and neither part invents its own.

export const D = {
  // --- mid-case, lugs, crown (case.js) ---
  caseR: 19.5,          // [M] 39 mm: flank at 3 and 9 o'clock; the plan outline is flankX() below
  caseTop: 5.99,        // [R] top of the mid-case, where the bezel sits; the lug tops fall away from it
  lugGap: 20,           // [M] between the lugs' inner faces, x = +-10
  lugTipY: 23.5,        // [P] lug tip; 47 tip to tip
  lugRootY: 13,         // [R] the lug top starts to fall from here, out of sight under the bezel's edge
  lugTipTop: 1.38,      // [R] height of the tip's top corner: the last 3 mm fall almost straight, see lugTop()
  lugTipUnder: -2.01,   // [R] lowest point of the lug, 0.6 below the case back: the watch rests on its lugs
  lugUnderY: 15,        // [R] the underside leaves z = 0 here
  lugBevel: 0.75,       // [R] widest width of the satin bevel between lug top and flank, at |y| about 20; it narrows to
                        //     nothing by |y| about 8, so the middle of the case has a plain crisp edge
  caseUnderR: 18.5,     // [R] outer edge of the turned satin ring on the underside, inside a fine cut line
  crownZ: 3.0,          // [R] crown axis height; the crown points along +X. No crown guards
  crownR: 3.4,          // [R] 6.8 across the flutes
  crownTubeR: 2.75,     // [R] smooth collar seen between the flank and the crown
  crownX0: 19.58,       // [R] back chamfer starts, screwed down against the flank...
  crownFluteX0: 20.03,  // [R] ...flutes from here...
  crownFluteX1: 21.92,  // [R] ...to here...
  crownX1: 22.25,       // [R] ...front chamfer ends at radius crownChamferR, then a fine black gap line, then the disc
  crownChamferR: 3.06,
  crownDiscR: 3.0,      // [R] matt end disc: a flat rim at crownRimX from here in to crownStepR...
  crownRimX: 22.44,
  crownStepR: 2.88,     // [R] ...a slope up to the raised field, which it reaches at crownFieldR...
  crownFieldR: 2.58,
  crownFieldX: 22.72,   // [R] ...the field...
  crownDiscX: 22.87,    // [R] ...and the top of the rose standing on it
  crownRoseR: 2.4,      // [R] tips of the rose's five barbs
  crownFlutes: 40,      // [R] counted on the crown close-up, give or take two
  // --- case back (back.js): everything below z = 0 inside backR ---
  backR: 14.85,         // [R] coin-edge teeth at z = 0...
  backEdgeR: 14.0,      // [R] ...tapering to this at backZ
  backZ: -1.38,         // [R] the flat face of the back
  backTeeth: 150,       // [E] teeth round the coin edge (pitch about 0.6)
  backTextR0: 11.3,     // [R] feet of the engraved capitals (they read outward, feet toward the centre)...
  backTextR1: 12.9,     // [R] ...and their heads
  backLineR: 11.0,      // [R] thin engraved circle round the plain straight-brushed centre
  // --- bezel, crystal and gasket (bezel.js): everything above the case top ---
  bezelZ0: 6.03,        // [R] its underside, 0.04 above the case top
  bezelNeckR: 18.75,    // [R] the short upright neck under its overhang, z bezelZ0 to bezelNeckZ
  bezelNeckZ: 6.25,
  bezelR: 19.2,         // [R] widest, at bezelBandZ: a polished rounded edge of about three narrow facets
  bezelBandZ: 6.8,
  bezelEdgeR: 18.9,     // [R] where the polished edge meets the satin cone...
  bezelEdgeZ: 7.4,
  bezelCrestR: 17.05,   // [R] ...and where the satin cone (23 degrees, dead straight) ends at the crystal
  bezelTop: 8.2,
  bezelInnerR: 16.95,   // [R] inner wall beside the crystal
  glassR: 16.45,        // [R] crystal wall at bezelTop
  glassShoulderR: 15.3, // [R] where the wall rolls into the dome...
  glassShoulderZ: 9.42,
  glassTop: 10.09,      // [R] top of the dome, 1.9 above the bezel: a tall box crystal
  glassUnder: 8.5,      // [E] underside at the centre...
  glassUnderEdge: 7.8,  // [E] ...and at its foot
  gasketZ: 7.95,        // [R] black ring in the gap between glassR and bezelInnerR
  // --- dial, rehaut, painted markers (dial.js) ---
  dialZ: 6.0,           // [E] centre of the domed dial; dialAt(r) below
  dialSag: 0.2,         // [E] fall of the dome from the centre to dialR
  dialR: 15.25,         // [R] where the beige ends and the rehaut starts
  rehautR: 16.05,       // [R] top of the satin rehaut, at rehautZ
  rehautZ: 7.6,         // [E]
  trackR0: 14.18,       // [R] printed minute marks, 0.17 wide, none at the hours
  trackR1: 15.0,
  tickW: 0.17,
  dotR: 14.64,          // [R] twelve domed lume dots stand on the minute track at the hours...
  dotD: 0.95,           // [R] ...this wide
  batonR0: 10.59,       // [R] eight black batons...
  batonR1: 13.73,
  batonW: 0.95,
  markerH: 0.25,        // [E] height of the thick black paint of batons and numerals above the dial
  // --- hands (hands.js): heights of each hand's top face, in the order they are stacked ---
  hourZ: 6.55,          // [E]
  minuteZ: 6.9,
  secondsZ: 7.2,
  capZ: 7.45,           // top of the pin in the middle, 1.05 under the crystal
  hourLen: 9.45,        // [R]
  minuteLen: 14.4,      // [R] the tip lies on the minute track
  secondsLen: 14.3,     // [R]
  secondsTail: 4.5,     // [R]
  hourHubR: 1.5,        // [R]
  minuteHubR: 1.47,     // [R]
  secondsHubR: 0.87,    // [R]
};

const clamp0 = (v) => Math.max(0, v);
const LUG_POWER = 4.5, LUG_FALL = 5.38, LUG_SOFT = 0.25;

/**
 * Height of the top of a lug, and of the case top it continues, at a distance |y| from the centre: 5.4 at |y| 19.5,
 * 4.0 at 21.4, 2.1 at 22.75, then it eases onto the tip's top corner, lugTipTop. Within 0.12 of nine points read off
 * Tudor's side picture.
 */
export function lugTop(y) {
  const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  const fall = D.caseTop - LUG_FALL * Math.pow(t, LUG_POWER), d = fall - D.lugTipTop;
  return D.lugTipTop + (d + Math.sqrt(d * d + LUG_SOFT * LUG_SOFT)) / 2;
}

/** Slope dz/d|y| of the lug top. */
export function lugSlope(y) {
  const a = Math.abs(y);
  return (lugTop(a + 1e-3) - lugTop(Math.max(0, a - 1e-3))) / (a + 1e-3 - Math.max(0, a - 1e-3));
}

/** Underside of a lug: level with the case's underside to |y| lugUnderY, then down to lugTipUnder at the tip. */
export function lugUnder(y) {
  const u = clamp0((Math.abs(y) - D.lugUnderY) / (D.lugTipY - D.lugUnderY));
  return D.lugTipUnder * Math.pow(u, 1.65);
}

/**
 * Outer edge of the case seen from above, as a positive x at y: 19.5 at 3 and 9 o'clock, 15.3 at |y| 14.6, 13.9 at
 * 18.3 and 12.3 at 21.9 (all measured on Tudor's front picture, both lugs averaged), 11.96 at the tip before the tip's
 * corner is rounded. Smooth everywhere. The bezel (r 19.2) stays inside it all the way round.
 */
export function flankX(y) {
  return D.caseR - 0.385 * (Math.hypot(y, 4.3) - 4.3);
}

/** Height of the domed dial's surface at radius r. */
export function dialAt(r) {
  return D.dialZ - D.dialSag * (r / D.dialR) ** 2;
}

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs((D.glassTop - D.lugTipUnder) - 12) < 0.15, `thickness is ${(D.glassTop - D.lugTipUnder).toFixed(2)}, not 12`);
  need(2 * D.lugTipY === 47, 'lug to lug is not 47');
  need(2 * D.caseR === 39 && D.lugGap === 20, 'the case is not 39 across with 20 between the lugs');
  need(D.bezelZ0 > D.caseTop + 0.02, 'the bezel does not clear the case top');
  need(D.crownX0 >= D.bezelR + 0.2 || D.crownZ + D.crownR < D.bezelZ0, 'the crown reaches the bezel');
  need(D.crownX0 < D.crownFluteX0 && D.crownFluteX0 < D.crownFluteX1 && D.crownFluteX1 < D.crownX1 && D.crownX1 < D.crownRimX && D.crownRimX < D.crownFieldX && D.crownFieldX < D.crownDiscX && D.crownRoseR < D.crownFieldR && D.crownFieldR < D.crownStepR && D.crownStepR < D.crownDiscR && D.crownDiscR < D.crownChamferR && D.crownChamferR < D.crownR, 'the crown is out of order');
  need(D.crownZ - D.crownR > D.backZ, 'the crown hangs below the case back');
  for (let y = 0; y <= D.bezelR; y += 0.2) {
    if (Math.hypot(flankX(y), y) < D.bezelR + 0.05) { bad.push(`the bezel overhangs the flank at y ${y.toFixed(1)}`); break; }
  }
  need(D.bezelNeckR < D.bezelR && D.bezelEdgeR < D.bezelR && D.bezelCrestR < D.bezelEdgeR && D.bezelInnerR < D.bezelCrestR, 'the bezel radii are out of order');
  need(D.bezelZ0 < D.bezelNeckZ && D.bezelNeckZ < D.bezelBandZ && D.bezelBandZ < D.bezelEdgeZ && D.bezelEdgeZ < D.bezelTop, 'the bezel heights are out of order');
  need(D.glassR < D.bezelInnerR && D.glassShoulderR < D.glassR, 'the crystal is wider than the bezel opening');
  need(D.glassTop - D.bezelTop >= 0.5 && D.glassShoulderZ > D.bezelTop, 'the crystal does not stand proud of the bezel');
  need(D.rehautZ < D.glassUnderEdge && D.glassUnderEdge < D.gasketZ && D.gasketZ < D.bezelTop, 'rehaut, crystal foot and gasket are out of order');
  need(D.dialR < D.rehautR && D.rehautR < D.glassR, 'dial, rehaut and crystal radii are out of order');
  need(D.trackR1 < D.dialR && D.batonR1 < D.trackR0 && D.batonR1 < D.dotR - D.dotD / 2, 'the minute track, dots and batons overlap or leave the dial');
  need(D.dialZ + D.markerH <= D.hourZ - 0.25, 'the hour hand does not clear the markers');
  const z = [D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
  for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.15, 'two hands are closer than 0.15 mm');
  need(D.glassUnder - D.capZ >= 0.2, 'under 0.2 mm between the hands and the crystal');
  need(D.minuteLen < D.dialR && D.secondsLen < D.dialR && D.hourLen < D.batonR0, 'a hand is longer than it should be');
  need(lugTop(D.lugTipY) - lugUnder(D.lugTipY) >= 1.5, 'the lug tip is thinner than 1.5 mm');
  need(Math.abs(flankX(0) - D.caseR) < 1e-9 && flankX(D.lugTipY) > D.lugGap / 2 + 1.5, 'the lug is too narrow at its tip');
  need(D.backLineR < D.backTextR0 && D.backTextR0 < D.backTextR1 && D.backTextR1 < D.backEdgeR && D.backEdgeR < D.backR && D.backR < D.caseUnderR, 'the case back radii are out of order');
  need(D.lugTipUnder < D.backZ, 'the lugs do not reach below the case back');
  return bad;
}
