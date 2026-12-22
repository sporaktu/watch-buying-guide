// The measurements of the Tudor Royal 36 mm (read off ref. M2836C1A0-0104), mm. The parts made from them are shared by the sizes:
// site/watch3d/families/tudor-royal/. Axes and the meaning of each name are in the 40's dims.js (watches/tudor-royal-gold/).
// Sources: [M] maker, [P] press, [R] read off a picture, [E] estimate. Pictures: the maker's front, pinned at 36.0 mm across the
// bezel (28.04 px a mm, centre 900.4, 1207.1), its straight view of the watch on its bracelet (19.50 px a mm) and its closed clasp
// (28.9 px a mm). What lies lower than the bezel looks up to 2 per cent smaller there; the 40, read in the same way, gives by how much.
// Overall: 36.0 across the bezel and 9.7 thick [M], 42.4 from end to end [P]. Date at 3, no day.
// Heights are the 40's times 9.7 / 11.4 [E]: no picture of this size is sharp enough to split the stack anew.
import { sizeOf } from '../../families/tudor-royal/size.js';

const D = {
  // --- mid-case and crown (case.js) ---
  caseR: 18.1,          // [R] 18.2 in the front picture at 9 o'clock
  flankY: 6.65,         // [R] the straight flank closes by 0.395 a mm: 28.6 wide at 13 from the middle, 23.9 at 19
  caseTop: 4.51,        // [E]
  coneSlope: 0.41,      // [R] as on the 40
  facetY: 18.46,        // [R]
  facetZ: 4.32,         // [E] the cone's height there
  facetSlope: 1.62,     // [E] so that the shorter facet ends in the same round nose
  endY: 21.06,          // [R] 20.7 in the front picture, 20.95 with the 40's correction, 21.2 (or 21.1) published
  endZ: 0.43,           // [E]
  noseY: 20.18,         // [E]
  noseZ: -1.02,         // [E]
  underY: 15.66,        // [R] the back's own edge
  slotX: 3.5,           // [R] the slim rows' own middle
  slotW: 2.32,          // [R]
  slotY: 19.1,          // [R]
  slotUnderY: 18.69,    // [E]
  crownZ: 2.25,         // [E]
  crownR: 3.1,          // [R] the outline of the crown, 0.925 of the 40's
  crownX0: 18.25,       // [R]
  crownX1: 20.9,        // [R]
  crownTeeth: 22,       // [R] the same flutes in view as on the 40
  // --- case back (back.js) ---
  backR: 15.66,         // [R] the back of a 36 is the one photographed; ring of teeth to foot 1 : 1.25
  backCoinR: 12.6,      // [R]
  backCoinR0: 11.97,    // [R]
  backTextR: 10.49,     // [R]
  backZ: -2.38,         // [E]
  // --- bezel, inner steel ring, crystal (bezel.js) ---
  bezelZ0: 4.55,        // [E]
  bezelR: 18.0,         // [M]
  bezelBandZ: 5.62,     // [E]
  bezelFaceR1: 17.8,    // [R]
  bezelFaceZ1: 5.87,    // [E]
  bezelFaceR0: 16.02,   // [R]
  bezelTop: 6.81,       // [E]
  bezelBevelR: 15.33,   // [R]
  bezelFlats: 24,       // [R] counted
  bezelRibs: 5,         // [R] counted
  bezelRibPitch: 1.5,   // [R] degrees, as on the 40
  glassR: 15.25,        // [R]
  glassTop: 7.32,       // [E] 9.7 above the back
  glassEdgeZ: 6.98,     // [E]
  glassUnder: 6.25,     // [E]
  ringR1: 15.2,         // [R]
  ringR0: 14.6,         // [R]
  ringZ: 6.21,          // [E]
  // --- dial, date, rehaut (dial.js): estimates, the 40's times 0.92, until they are read ---
  dialZ: 4.42,          // [E]
  dialR: 13.9,          // [R]
  rehautR: 14.5,        // [R]
  rehautZ: 6.17,        // [E]
  trackR0: 12.95,       // [E]
  trackR1: 13.6,        // [E]
  lumeDotR: 13.38,      // [E]
  lumeDotD: 0.46,       // [E]
  markerR0: 9.3,        // [E]
  markerR1: 12.95,      // [E]
  markerW: 1.03,        // [E]
  marker3R0: 11.6,      // [E]
  markerTop: 4.95,      // [E]
  dateX0: 9.0, dateX1: 10.98, dateH: 1.66,          // [E]
  dateFrameX0: 8.69, dateFrameX1: 11.3, dateFrameH: 2.3, // [E]
  discZ: 4.2,           // [E]
  // --- hands (hands.js) ---
  hourZ: 5.23, minuteZ: 5.52, secondsZ: 5.78, capZ: 5.99,  // [E]
  hourLen: 7.8, hourTail: 2.79, hourW: 1.38,        // [E]
  minuteLen: 13.07, minuteTail: 2.74, minuteW: 1.01, // [E]
  secondsLen: 12.89, secondsTail: 2.9, secondsW: 0.26, // [E]
};

export const size = sizeOf({
  D, over: { across: 36, thick: 9.7, lugToLug: 42.4, band: 21.8 },
  case: {
    TOP_IN_R: 14.75, VALLEY_R: 2.78, TEETH_END: 1.72,                                           // [R] the crown's outline
    DOME: { r: 2.15, z0: 2.19, z1: 2.52 }, TUBE_R: 2.27, SHIELD_H: 3.7,
    COLLAR: [[2.74, 1.66], [2.71, 1.78], [2.66, 1.9], [2.58, 2.04], [2.49, 2.16], [2.41, 2.26], [2.33, 2.29], [2.26, 2.27], [2.2, 2.22]],
  },
  bezel: {
    GROOVE_DEPTH: [0.32, 0.18], CREST_DROP: [0.16, 0.036],   // [E] with the ridges' width, 0.9 of the 40's
    BAND_Z: 5.1, INNER_Z: 6.59, WALL_FOOT: 5.95, UNDER_R: 15.3,
    RING_TONE: [[13.9, 0.4], [14.6, 0.5], [14.68, 0.95], [14.77, 1], [14.9, 0.95], [15.01, 0.6], [15.12, 0.45], [16, 0.45]],
  },
  band: {
    BAND: {
      // the same bracelet as the 40's but for its taper: 6.84 from joint to joint in the straight view, where the 40 has 6.82
      segments: 17, segments6: 13,     // [E] no picture shows the whole bracelet of a 36
      head: 9.0, head6: 24.2, depth: -39,   // [E] the smoothest loop these lengths close, as on the 40
      pin0: [19.45, 0.04],
      widthLug: 21.75, widthClasp: 15.85, taperLength: 27.2,   // [R]
      goldOver: 1.05,                  // [R] gaps of 1.3 between two slim pieces
      goldX: 3.5, goldW: 2.18,         // [R] 9.18 across the two rows, 4.82 between them; the maker says 9
    },
  },
  clasp: {
    CLASP: {   // [R] its end piece, blocks and cover meet without a gap, and the shield is a quarter bigger than on the 40
      y0: -21.8, y1: 14.7, half: 8.98, strip: 4.62, wall: 0.95, endLen: 4.15, tongue: 2.18, tongueFinish: 'polished', under: 2.45,
      bar: [2.32, 5.19], plate: [5.7, 9.62], block: [4.18, 9.88], lip: [9.65, 11.87], cover: 9.98, shieldMid: 8.84, shieldH: 4.6,
    },
  },
  back: { UNREAD: [] },   // CALIBRE stands in the picture of this back
});
