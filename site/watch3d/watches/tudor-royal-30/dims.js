// The measurements of the Tudor Royal 30 mm (read off ref. M2830A1A0-0002), mm. The parts made from them are shared by the sizes:
// site/watch3d/families/tudor-royal/. Axes and the meaning of each name are in the 40's dims.js (watches/tudor-royal-gold/).
// Sources: [M] maker, [P] press, [R] read off a picture, [E] estimate. Pictures: the maker's front, pinned at 30.0 mm across the
// bezel (28.99 px a mm, centre 898.0, 1198.7), its straight view of the watch on its bracelet (20.15 px a mm) and its closed clasp
// (30.2 px a mm, by the bracelet's width). What lies lower than the bezel looks up to 2 per cent smaller there; the 40, read in the
// same way, gives by how much.
// Overall: 30.0 across the bezel and 8.7 thick [M], 35.8 from end to end [P]. No day and no date.
// Heights are the 40's times 8.7 / 11.4 [E].
import { DEG } from '../../kit/loop.js';
import { sizeOf } from '../../families/tudor-royal/size.js';

const D = {
  // --- mid-case and crown (case.js) ---
  caseR: 15.12,         // [R] 15.2 in the front picture at 9 o'clock
  flankY: 5.5,          // [R] the straight flank closes by 0.39 a mm
  caseTop: 4.04,        // [E]
  coneSlope: 0.41,      // [R] as on the 40
  facetY: 15.55,        // [R]
  facetZ: 3.81,         // [E] the cone's height there
  facetSlope: 1.5,      // [E] so that the lower case ends in the same round nose
  endY: 18.04,          // [R] 18.08 in both of the maker's pictures; 17.9 published
  endZ: 0.38,           // [E]
  noseY: 17.27,         // [E]
  noseZ: -0.92,         // [E]
  underY: 13.05,        // [E] the back's own edge
  slotX: 2.61,          // [R] the slim rows' own middle
  slotW: 1.77,          // [R]
  slotY: 16.05,         // [R]
  slotUnderY: 15.65,    // [E]
  crownZ: 2.02,         // [E]
  crownR: 2.65,         // [R] the outline of the crown, 0.79 of the 40's
  crownX0: 15.25,       // [R]
  crownX1: 17.6,        // [R]
  crownTeeth: 22,       // [R] the same flutes in view as on the 40
  // --- case back (back.js): no picture of it; the 36's times 30 / 36 ---
  backR: 13.05,         // [E]
  backCoinR: 10.5,      // [E]
  backCoinR0: 9.98,     // [E]
  backTextR: 8.74,      // [E]
  backZ: -2.14,         // [E]
  // --- bezel, inner steel ring, crystal (bezel.js) ---
  bezelZ0: 4.08,        // [E]
  bezelR: 15.0,         // [M]
  bezelBandZ: 5.04,     // [E]
  bezelFaceR1: 14.8,    // [R]
  bezelFaceZ1: 5.27,    // [E]
  bezelFaceR0: 13.34,   // [R]
  bezelTop: 6.11,       // [E]
  bezelBevelR: 12.77,   // [R]
  bezelFlats: 24,       // [R] counted
  bezelRibs: 5,         // [R] counted
  bezelRibPitch: 1.5,   // [R] degrees, as on the 40
  glassR: 12.69,        // [R]
  glassTop: 6.56,       // [E] 8.7 above the back
  glassEdgeZ: 6.26,     // [E]
  glassUnder: 5.61,     // [E]
  ringR1: 12.64,        // [R]
  ringR0: 12.1,         // [R]
  ringZ: 5.57,          // [E]
  // --- dial and rehaut (dial.js): estimates, the 40's times 0.75, until they are read ---
  dialZ: 3.97,          // [E]
  dialR: 11.35,         // [R]
  rehautR: 12.0,        // [R]
  rehautZ: 5.53,        // [E]
  trackR0: 10.63,       // [R]
  trackR1: 11.16,       // [R]
  lumeDotR: 10.9,       // [R]
  lumeDotD: 0.36,       // [E]
  markerR0: 7.6,        // [E]
  markerR1: 10.6,       // [R]
  markerW: 0.86,        // [E]
  markerTop: 4.39,      // [E]
  discZ: 3.75,          // [E] the dial's underside
  // --- hands (hands.js) ---
  hourZ: 4.66, minuteZ: 4.93, secondsZ: 5.16, capZ: 5.37,  // [E]
  hourLen: 6.37, hourTail: 2.28, hourW: 1.13,       // [E]
  minuteLen: 10.67, minuteTail: 2.24, minuteW: 0.83, // [E]
  secondsLen: 10.52, secondsTail: 2.37, secondsW: 0.22, // [E]
};

export const size = sizeOf({
  D, over: { across: 30, thick: 8.7, lugToLug: 35.8, band: 17.9 },
  case: {
    TOP_IN_R: 12.2, VALLEY_R: 2.38, TEETH_END: 1.56, POINT: 0.21, RELIEF: 0.12,                 // [R] the crown's outline
    DOME: { r: 1.83, z0: 1.88, z1: 2.23 }, TUBE_R: 1.95, SHIELD_H: 3.2,
    COLLAR: [[2.36, 1.5], [2.34, 1.6], [2.28, 1.7], [2.2, 1.81], [2.12, 1.9], [2.05, 1.96], [1.98, 1.98], [1.92, 1.96], [1.87, 1.91]],
  },
  bezel: {
    GROOVE_DEPTH: [0.27, 0.15], CREST_DROP: [0.135, 0.03],   // [E] with the ridges' width, 0.75 of the 40's
    BAND_Z: 4.6, INNER_Z: 5.92, WALL_FOOT: 5.3, UNDER_R: 12.74,
    RING_TONE: [[11.5, 0.4], [12.1, 0.5], [12.17, 0.95], [12.25, 1], [12.37, 0.95], [12.47, 0.6], [12.57, 0.45], [13.4, 0.45]],
  },
  band: {
    BAND: {
      pitch: 3.335,                    // [R] half the 6.67 from joint to joint
      segments: 19, segments6: 15,     // [R] 9 and 7 steel links, in the maker's picture of the open watch
      head: 10.5, head6: 21.1, depth: -44,   // [E] the smoothest loop these lengths close, as on the 40
      pin0: [16.45, 0.03],
      heading0: -50 * DEG,             // [E] close to the end facet
      widthLug: 17.85, widthClasp: 11.55, taperLength: 26.4,   // [R]
      steelR: 1.45, steelOver: 0.16,   // [E]
      goldUp: 1.3, goldDown: 1.16, goldOver: 1.0,              // [E], and [R] gaps of 1.35 between two slim pieces
      goldX: 2.61, goldW: 1.64,        // [R] 6.86 across the two rows, 3.58 between them; the maker says 7
    },
  },
  bracelet: { SCREWS: [5, 3] },        // [R] the same picture
  clasp: {
    CLASP: {   // [R] as the 36's: no gap between its parts, and a big shield
      y0: -21.0, y1: 13.9, half: 6.75, bow: 2.49, strip: 3.38, wall: 0.96, endLen: 4.0, tongue: 2.18, tongueFinish: 'polished', under: 2.45,
      bar: [2.3, 4.97], plate: [5.46, 9.07], block: [4.03, 9.42], lip: [9.1, 11.1], cover: 9.52, shieldMid: 8.27, shieldH: 4.14,
    },
    INSIDE: {   // [E] the 40's, narrower with the clasp
      slide: 10.7, hinge: 9.8, pin: 4.3, tip: -17.5, oval: { y: -12.1, l: 4.1, w: 2.4, p: 2 }, fork: { y: 7.0, l: 1.6, w: 2.2, p: 4 },
      wide: [3.65, 0.25, 0.3], narrow: [-8.6, 3.05],
    },
  },
  back: { UNREAD: [] },   // the ring reads as the 36's, where CALIBRE is in the picture
});
