// Dimensions of the Oyster Perpetual 41 as it is sold now: ref. 134300, and 134303 in steel and yellow gold, mm. In 2025 it took the place of the
// 124300 (dims.js) with a case of its own: a little narrower and shorter, lugs that are thinner and more pointed, a larger crown.
// Marks: [M] the maker's, [P] press, [R] read off a picture, [E] estimate.
// Pictures: F the maker's fronts of 124300-0005 and 134300-0008, S side views of both, taken by one camera at one scale: so what differs
// was read as a difference and added to the first reference's figure. The heights at the lugs were read against the Datejust 36's fitted
// case (watches/datejust-36-126233/dims.js), which stands in the same camera. Axes and names: dims.js.
import { sizeOf } from '../../families/oyster-perpetual/size.js';
import { D as onDial, tables } from './dial-134300.js';

const D = {
  // --- mid-case, lugs, crown (case.js) ---
  caseR: 19.67,         // [R] F: 0.23 further in than the 124300's flank
  flankBend: 0.4221, flankFrom: 7,   // [R] F, within 0.045 mm
  caseTop: 6.1,         // [R] S
  lugGap: 21,           // [P]
  wallY: 16.15,         // [E] hidden under the bezel's edge
  lugTipY: 23.25,       // [R] F: 46.5 tip to tip; [P] 46 with calipers
  lugTipOuterY: 22.9,   // [R] F
  lugRootY: 14.3, lugPower: 2.2, lugDrop: 3.34,   // [R] S, within 0.05 mm
  lugLean: 0.5,         // [R] S: the lug's outer top edge lies this much lower than its inner one
  flankLow: 0.95,       // [R] S: the flank's lower edge at 3 o'clock; the underside slopes in from it to z = 0
  lugUnderY: 13.5, lugUnderPower: 2.1, lugTipUnder: -0.35,   // [R] S: and at the lug's tip, 1.2 higher than the 124300's is drawn
  crownZ: 3.28,         // [R] S
  crownR: 3.44,         // [R] F: 6.9 across the teeth, against 5.9
  crownX0: 19.95,       // [R] F
  crownX1: 22.68,       // [R] F
  crownFlutes: 24,      // [R] F: 0.91 apart at the middle
  // --- case back (back.js) ---
  backRingR: 17.6,      // [R] S
  backR: 15.8,          // [E]
  backFluteR1: 15.1,    // [R] S
  backFluteR0: 14.4,    // [R] S
  backFlatR: 12.3,      // [R] S
  backZ: -2.4,          // [R] S
  // --- bezel, crystal and gasket (bezel.js) ---
  bezelZ0: 6.14,
  bezelBaseR: 19.41,
  bezelR: 19.5,         // [R] F: 0.16 inside the 124300's, and held inside the flank's top edge
  bezelEdgeZ: 6.19,     // [R] S: the rim is a thin edge
  bezelCrestR: 17.36,   // [R] F, S: a slope up to the crystal's seat
  bezelTop: 8.02,       // [R] S
  bezelInnerR: 17.28,   // [R] F
  glassR: 16.78,        // [R] S 16.6 to 16.7, F 16.88: narrower than the opening, with a white seat between
  glassTop: 9.2,        // [P] 11.6 thick in all
  glassUnder: 7.72,
  glassChamfer: 0.28,
  // --- dial, applied markers, rehaut and ledge (dial.js, rehaut.js) ---
  dialZ: 6.0,
  rehautR: 15.85,       // [R] F
  rehautZ: 7.2,
  ledgeR: 17.25,
  ledgeZ: 7.62,
  markerTop: 6.37,
  // --- hands (hands.js) ---
  hourZ: 6.65, minuteZ: 6.95, secondsZ: 7.17, capZ: 7.5,
};

/** The current 41, for the part files. */
export const size = sizeOf({ D: { ...D, ...onDial }, over: { thick: 11.6, lugToLug: 46.5, across: 39.34, ring: 0.139, dome: 0.0723, link: 2.85 },
  case: {
    NOSE: 2.2, NOSE_UNDER: 0.8, NOSE_Z: 0.1,   // [R] S: the top runs down to a pointed end, close above the underside
    // [R] F: longer teeth, and a hollow shoulder behind the end
    CROWN: { valley: 3.05, back: [19.8, 19.95], front: [21.74, 21.45], backX: 19.72, backR: 2.6, discX: 22.5, discR: 2.42, tubeR: 2.1, emblem: 1.1,
      bevel: [[3.05, 21.74], [2.8, 21.88], [2.66, 22.03], [2.57, 22.2], [2.51, 22.36], [2.43, 22.46]],
      shoulder: [[2.6, 19.72], [2.8, 19.73], [2.95, 19.76], [3.035, 19.83]] },
  },
  back: { BACK: { fluteZ0: -1.6, fluteZ1: -0.6, ringRise: 0.45, rollPower: 1 } },   // [R] S
  bezel: { SKIRT_R: 19.0, GASKET_Z: 7.9, SLOPE: { lean: 54, bow: 4.6, rim: 0.08, rimZ: 6.436, seat: [16.84, 8.16] }, EDGE_TONE: 0.35 },   // [R] S
  // [R] S: the first link leaves the lugs 43 degrees down, a little flatter than the lug's top runs at its tip, so its round stands proud there
  band: { BAND: { pinBaseY: 25.2, pin0: [24.101, -0.11], heading0: -43 * Math.PI / 180, leave: 3.5 * Math.PI / 180, seamInside: [0.3, 0.8] } },
  bracelet: { UNDER_NOSE: true, LINK_W0: 20.7, LINK_TAPER: 0.17,   // [R] F
    LIMITS: { step: 0.07 } },
  ...tables,
});
