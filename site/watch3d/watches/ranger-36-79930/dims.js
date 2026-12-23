// Shared dimensions of the Tudor Ranger 36 (ref. 79930), mm. The part files are the Ranger 39's (../../families/ranger/), so
// every figure here means what it means in ../ranger-79950/dims.js, where each is explained; the notes below only say where the
// 36's own come from. [M] Tudor's own words, [P] a named press page, [R] measured by us on Tudor's upright front pictures,
// always beside the 39 read the same way so that the ratio holds, [S] the same as the 39's, [E] our estimate.
// Overall: 36 across the case at 9 to 3 o'clock, 11.0 from the lug tips' lowest point to the top of the crystal, 44 from lug
// tip to lug tip, 19 between the lugs.
import { sizeOf } from '../../families/ranger/size.js';

export const D = {
  // --- mid-case, lugs, crown ---
  caseR: 18,            // [M]
  caseTop: 5.99,        // [S] a photograph of both side by side shows the two flanks equally high (Fratello)
  lugGap: 19,           // [P]
  lugTipY: 22,          // [P] 44 tip to tip
  lugRootY: 12.1,       // [E] in the 39's proportion to the bezel
  lugTipTop: 1.45,      // [E]
  lugTipUnder: -1.82,   // [E] 0.2 less drop than the 39's: what makes the stack 11.0 with the bezel and glass below
  lugUnderY: 14,        // [E]
  lugBevel: 0.72,       // [R]
  caseUnderR: 17.05,    // [E]
  crownZ: 3.0,          // [S]
  crownR: 3.18,         // [R] 6.35 across the flutes
  crownTubeR: 2.57,     // [E] this and the crown's other radii: the 39's by 6.35 / 6.8
  crownX0: 18.1,        // [R] the crown stands out as far as the 39's, 3.35
  crownFluteX0: 18.53,
  crownFluteX1: 20.42,
  crownX1: 20.75,
  crownChamferR: 2.86,
  crownDiscR: 2.8,
  crownRimX: 20.94,
  crownStepR: 2.69,
  crownFieldR: 2.41,
  crownFieldX: 21.22,
  crownDiscX: 21.37,
  crownRoseR: 2.24,
  crownFlutes: 40,      // [R] as near as they can be counted
  // --- case back: the 39's by 36 / 39, less deep by as much as the lugs ---
  backR: 13.7,          // [E]
  backEdgeR: 12.9,      // [E]
  backZ: -1.22,         // [E]
  backTeeth: 138,       // [E] the same pitch of teeth
  backTextR0: 10.42,    // [E] the same words in the same ring (Fratello's photograph of the 36's back)
  backTextR1: 11.9,     // [E]
  backLineR: 10.15,     // [E]
  // --- bezel, crystal and gasket ---
  bezelZ0: 6.03,        // [S]
  bezelNeckR: 17.45,    // [E]
  bezelNeckZ: 6.22,     // [E]
  bezelR: 17.87,        // [R] nearly as wide as the case
  bezelBandZ: 6.7,      // [E]
  bezelEdgeR: 17.6,     // [R]
  bezelEdgeZ: 7.17,     // [E]
  bezelCrestR: 16.05,   // [R] the satin cone is 1.55 wide against the 39's 1.85, at the same 23 degrees
  bezelTop: 7.83,       // [E]
  bezelInnerR: 15.95,   // [R]
  glassR: 15.47,        // [R]
  glassShoulderR: 14.4, // [R]
  glassShoulderZ: 8.68, // [E]
  glassTop: 9.2,        // [E] 11.0 in all
  glassUnder: 8.0,      // [E]
  glassUnderEdge: 7.44, // [E]
  gasketZ: 7.59,        // [E]
  // --- dial, rehaut, painted markers ---
  dialZ: 5.75,          // [E] a quarter lower than the 39's, under the lower glass
  dialSag: 0.18,        // [E]
  dialR: 14.35,         // [R]
  rehautR: 15.08,       // [R]
  rehautZ: 7.24,        // [E]
  trackR0: 13.32,       // [R]
  trackR1: 14.1,        // [R]
  tickW: 0.17,          // [S]
  dotR: 13.76,          // [R]
  dotD: 0.89,           // [E] by the numerals' ratio, 0.935
  batonR0: 9.93,        // [R]
  batonR1: 12.87,       // [R]
  batonW: 0.91,         // [R]
  markerH: 0.25,        // [S]
  // --- hands ---
  hourZ: 6.3,           // [E] the 39's stack, a quarter lower
  minuteZ: 6.65,
  secondsZ: 6.95,
  capZ: 7.2,
  hourLen: 8.85,        // [R]
  minuteLen: 13.4,      // [R]
  secondsLen: 13.3,     // [R]
  secondsTail: 4.2,     // [R]
  hourHubR: 1.4,        // [R]
  minuteHubR: 1.37,     // [R]
  secondsHubR: 0.81,    // [R]
};

const DEG = Math.PI / 180;
const over = { thick: 11, lugToLug: 44, across: 36, lugGap: 19 };
// What the parts read off the 39 and this size does not share. Each is the 36's own measurement, or the 39's figure moved by a
// measured amount; the rest of a part follows D.
const tables = {
  case: {
    FLANK_IN: 0.372, FLANK_Y: 5.0,                                                                                      // [R] outline of the front picture
    TIP: [[21.27, 2.21], [21.49, 1.55], [21.74, 0.74], [21.91, -0.04], [21.99, -0.78], [D.lugTipY, -1.52]],             // [E] the 39's lug end, 1.5 further in, between this size's lug top and tip
  },
  dial: {
    PRINT: {                                                                                                            // [M] both dials
      shield: { h: 1.65, cx: 0, cy: 7.42 },
      TUDOR: { cy: 5.93, cap: 0.87, v: 0.2, h: 0.116, gaps: [0.167, 0.177, 0.13, 0.047] },
      GENEVE: { cy: 4.97, cap: 0.683, v: 0.164, h: 0.145, gaps: [0.15, 0.168, 0.178, 0.122, 0.14] },
      RANGER: { cy: -6.35, cap: 0.814, v: 0.15, h: 0.136, gaps: [-0.019, 0.084, 0.122, 0.145, 0.178] },
    },
    NUMERALS: 0.935,                                                                                                    // [M] the 39's outlines at this scale
    NUMERAL_AT: { 12: [0.08, 11.08], 3: [11.5, -0.03], 6: [0, -11.05], 9: [-11.47, 0] },                                // [M]
    SWISS_MADE: { r: 12.81, cap: 0.505, v: 0.16, h: 0.14, words: [['SWISS', 191.81, 0.07], ['MADE', 167.63, 0.14]] },   // [M] r, cap; the angles are the 39's
    BLACK_R1: 14.25,                                                                                                    // [M]
    BLACK_PRINT: {},                                                                                                    // both dials alike here; on the 39 RANGER stands higher
  },
  hands: { SCALE: [0.95, 0.934] },                                                                                      // [M] wide, long
  back: { BACK: { cap: 0.88, shieldH: 1.09 } },                                                                         // [P] Fratello's back of this size
  band: {
    BAND: { widthLug: 18.9, widthClasp: 15.5, pin0: [22.8, -0.9], heading0: -35.25 * DEG, maxTurn: 24.5 * DEG },        // [M] widths; the rest searched so the loop closes
    CLASP: { width: 18.3 },                                                                                             // [E]
  },
  strapband: { STRAP: { width: 18.8, barY: 19.24, segments: 62, heading0: -34 * DEG, peak: 0.25, spread: 0.5, base: 0.2 } },
};
export const size = sizeOf({ D, over, ...tables });
