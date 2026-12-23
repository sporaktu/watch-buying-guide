// Dimensions of the Oyster Perpetual 36: ref. 126000, and 126003 in steel and yellow gold, mm.
// Marks: [M] the maker's, [P] press, [R] read off a picture, [E] estimate.
// Pictures: F the maker's fronts of 126000-0014 and of the 41 (45.81 px a mm), S side views of 126000-0014 and of the Datejust 36, all taken by
// one camera at one scale. The case is the Datejust 36's (watches/datejust-36-126233/dims.js) to 0.1 mm wherever both were read, so the figures
// marked DJ are that watch's. The dial is this family's.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Overall: 35.8 across the case at 9 to 3 (measured; the maker's nominal is 36), 11.7 thick, 43.1 from lug tip to lug tip, 20 between the lugs.
import { sizeOf } from '../../families/oyster-perpetual/size.js';
import { D as onDial, tables } from './dial-size.js';

const D = {
  // --- mid-case, lugs, crown (case.js) ---
  caseR: 17.92,         // [R] F, DJ
  flankBend: 0.4141, flankFrom: 7,   // [R] F, within 0.08 mm
  caseTop: 5.94,        // [R] S, DJ
  lugGap: 20,           // [P]
  wallY: 14.2,          // [E] hidden under the bezel's edge
  lugTipY: 21.55,       // [R] F, [P]: 43.1 tip to tip
  lugTipOuterY: 21.3,   // [R] F
  lugRootY: 13.6, lugPower: 2.2, lugDrop: 3.94,   // [R] S, within 0.04 mm
  lugLean: 0.6,         // [R] S
  flankLow: 0.63,       // [R] S, DJ
  lugUnderY: 12, lugUnderPower: 2.1, lugTipUnder: -1.45,   // [R] S, DJ
  crownZ: 3.28,         // [R] S, DJ
  crownR: 2.96,         // [R] F: the first 41's crown, 2.07 nearer the middle
  crownX0: 18.2, crownX1: 20.46,
  crownFlutes: 24,
  // --- case back (back.js) ---
  backRingR: 16.45,     // [R] S, DJ
  backR: 14.1,          // [E] hidden under the ring
  backFluteR1: 14.95,   // [R] S
  backFluteR0: 14.3,    // [R] S
  backFlatR: 11.1,      // [R] S
  backZ: -2.4,          // [R] S, DJ
  // --- bezel, crystal and gasket (bezel.js) ---
  bezelZ0: 5.98,
  bezelBaseR: 17.5,
  bezelR: 17.62,        // [R] F
  bezelEdgeZ: 6.1,      // [R] S: an upright rim, 0.14 tall
  bezelCrestR: 15.72,   // [R] F, S: a slope up to the crystal's seat
  bezelTop: 7.92,       // [R] S
  bezelInnerR: 15.64,   // [R] F
  glassR: 15.22,        // [R] S 15.0 to 15.2, F 15.3: narrower than the opening, with a white seat between
  glassTop: 9.3,        // [P] 11.7 thick in all; [R] S: 0.1 higher than the Datejust's
  glassUnder: 7.72,
  glassChamfer: 0.24,
  // --- dial, applied markers, rehaut and ledge (dial.js, rehaut.js) ---
  dialZ: 6.0,
  rehautR: 14.46,       // [R] F
  rehautZ: 7.2,
  ledgeR: 15.58,
  ledgeZ: 7.62,
  markerTop: 6.37,
  // --- hands (hands.js) ---
  hourZ: 6.65, minuteZ: 6.95, secondsZ: 7.17, capZ: 7.5,
};

/** This size, for the part files. */
export const size = sizeOf({ D: { ...D, ...onDial }, over: { thick: 11.7, lugToLug: 43.1, across: 35.84, ring: 0.1375, dome: 0.0724, link: 2.85 },
  case: { NOSE: 2.2, NOSE_UNDER: 0.8, NOSE_Z: -0.9, OPEN_R: 15.1,   // [R] S
    CROWN_MOVED: -2.07, CROWN: { backX: 20.03, shoulder: [[2.3, 20.03], [2.44, 20.035], [2.55, 20.05], [2.605, 20.1]] } },
  back: { BACK: { fluteZ0: -1.25, fluteZ1: -0.15, ringRise: 0.15, rollPower: 1 } },   // [R] S, DJ
  bezel: { SKIRT_R: 17.2, GASKET_Z: 7.8, SLOPE: { lean: 50, bow: 6, rim: 0.08, rimZ: 6.46, seat: [15.28, 8.1] }, EDGE_TONE: 0.35 },   // [R] S
  // [R] S: the first link leaves the lugs about 40 degrees down, where the lug's top runs 50 down at its tip: its round stands proud there, as on the
  // maker's side view. 42 and 44 are the flattest that close the loop with no joint past its limit.
  band: { BAND: { widthLug: 19.94, pinBaseY: 22.95, pin0: [21.733, -0.608], heading0: -42 * Math.PI / 180, heading0Lower: -44 * Math.PI / 180, minTurn: 6 * Math.PI / 180, leave: 11 * Math.PI / 180, seamInside: [1.1, 1.6] } },
  bracelet: { UNDER_NOSE: true, LINK_W0: 19.65, LINK_TAPER: 0.16, TAPER_TO: 20,   // [R] F
    LIMITS: { ripple: 0.15, step: 0.14 } },
  ...tables,
});
