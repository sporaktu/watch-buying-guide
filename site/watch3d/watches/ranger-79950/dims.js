// Shared dimensions of the Tudor Ranger 39 model (ref. M79950-0008, "Dune white" dial, steel bracelet), mm. Where each
// figure comes from is in research/watch3d/ranger-79950.md; the marks here are the same: [M] Tudor's own words, [P] a
// named press page, [R] measured by us on a picture, [E] our estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the flat underside of the mid-case.
// Overall: 39 across the case at 9 to 3 o'clock, 12.1 from the lug tips' lowest point to the top of the domed crystal
// (Tudor's 12), 47 from lug tip to lug tip, 20 between the lugs.
//
// Every part file reads its sizes from here, so that parts built separately meet. Each group below names the file
// that owns it; where two parts meet, the figure on the seam is here and neither part invents its own.

import { sizeOf } from '../../families/ranger/size.js';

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

/** The Ranger 39 as the family's part files take it; over is what Tudor states, which size.checkDims() holds D to. */
export const size = sizeOf({ D, over: { thick: 12, lugToLug: 47, across: 39, lugGap: 20 } });
