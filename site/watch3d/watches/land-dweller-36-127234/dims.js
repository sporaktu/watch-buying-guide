// Shared dimensions of the Land-Dweller 36 (ref. 127234-0001), mm. Where each figure comes from: research/watch3d/land-dweller.md.
// Marks: [M] the maker's words, [P] press, [R] read off a named picture, [E] estimate.
// Pictures, all Rolex's own: F the front (the same camera as the 40's, 45.81 px a mm), L the whole watch side-on with its bracelet closed
// (the stone-set 127285TBR, whose case and band are these), U the Everose 36 from beneath.
// The 36 is not a smaller 40: its thickness, its links' height, its Cyclops and its movement are the 40's own, its bezel has 56 flutes, not 60, its
// crown is smaller and its rotor shorter. Axes as in the 40's file.
import { sizeOf } from '../../families/land-dweller/size.js';

const D = {
  // --- the case (case.js) ---
  plan: [[0, 17.96], [2, 17.86], [3.8, 17.56], [6, 16.96], [8.2, 16.27], [10.45, 15.48], [12.7, 14.65], [14.9, 13.85], [17.1, 13.1], [19.3, 12.36], [21.5, 11.6], [22.1, 11.4]],   // [R] F: outer face, half width at |y|
  caseTop: 4.35,        // [P] both sizes 9.7 thick; [R] L: the same heights
  breakY: 17.85,        // [R] F
  endSlope: 41.7,       // [R] L
  endY: 21.65,          // [R] F; tip to tip 43.3 (the press gives 43.5)
  chamferWide: (y) => 0.56 + 0.06 * Math.min(1, Math.max(0, (y - 15) / 5)),   // [R] F
  chamferDeep: 0.5,     // [R] L
  under: [[0, 0], [14, 0], [16, -0.02], [16.7, -0.1], [17.6, -0.34], [18.5, -0.67], [19.3, -1.14], [20, -1.6]],   // [R] L: the flank's lower edge
  notchX: 4.5,          // [R] F
  openR: 15.6,          // [E]
  endJoint: [20.98, -0.63],   // [R] L
  // --- bezel (bezel.js) ---
  bezelZ0: 4.39,
  bezelR: 17.8,         // [R] F
  bezelRimZ: 4.74,
  bezelEdgeR: 17.58,    // [R] F
  bezelEdgeZ: 5.39,
  bezelCrestR: 16.05,   // [R] F
  bezelTop: 6.72,
  bezelTipR: 15.62,     // [R] F: the valleys' inner ends; the ridges' at 15.95
  flutes: 56,           // [R] F, counted
  // --- crystal (crystal.js) and the Cyclops (lens.js) ---
  glassR: 15.3,         // [R] F
  glassEdgeZ: 6.83,
  glassFlatR: 15.05,
  glassTop: 7.5,
  glassUnder: 6.4,      // [E]
  lensX: 9.1,           // [R] F: the 40's own lens, set 1.3 nearer the middle
  lensHalfX: 3.69,
  lensHalfY: 2.87,
  lensWall: 0.3,
  lensRise: 0.85,
  glassIndex: 1.77,     // [E]
  lensF: 5.9,           // [E]
  lensDeep: 0.35,       // [E]
  // --- dial (dial.js) and hands (hands.js): heights ---
  dialZ: 4.72,
  ringZ: 4.95,
  ringR0: 12.75,        // [R] F
  ringR1: 14.75,        // [R] F
  rehautR: 15.25,       // [R] F
  rehautZ: 6.3,         // [E]
  markerTop: 5.12,      // [E]
  hourZ: 5.36, minuteZ: 5.62, secondsZ: 5.88, capZ: 6.14,     // [E]
  // --- back (back.js) ---
  backR: 17.2,          // [E] from U: the ring of teeth takes up more of this back than of the 40's
  backStepZ: -1.17,
  backR1: 16.85,        // [E]
  backR1Z: -1.48,
  backToothR1: 16.4,    // [R] U, against the case's length
  backToothR0: 15.05,   // [R] U
  backToothZ: -2.09,
  backZ: -2.2,          // [R] L
  backGlassR: 14.2,     // [R] U
  backGlassZ: -2.12,    // [E]
  backGlassIn: -1.35,   // [E]
  // --- the movement (movement.js): the 40's own, calibre 7135, under a shorter rotor ---
  moveR: 13.75,         // [R] U: the rotor's outer edge, from the wheels' size against it
  moveZ0: -1.15,        // [E]
  moveZ1: 3.5,          // [E]
  // --- crown (crown.js) ---
  crownZ: 1.92,         // [R] L
  crownR: 2.6,          // [R] F
  crownCapR: 2.18,      // [R] F and L
  crownX0: 18.06,       // [R] F
  crownX1: 20.25,       // [R] F
  // --- the band (band.js, bracelet.js, clasp.js) ---
  links: 23,            // [R] L, counted
  pitch: 6.25,          // [R] L: the mean of 23
  bandHalf: { case: 11.52, clasp: 8.1, over: 26.6 },    // [R] F
  innerHalf: { case: 4.4, clasp: 4.15, over: 40 },      // [R] F
  middleShare: 0.342,   // [R] F
  rowGap: 0.05,         // [E]
};

/** This size, for the part files. over: what it measures over all. band: its own drape and its shorter links, read off L. */
export const size = sizeOf({
  D, over: { thick: 9.7, across: 35.92, lugToLug: 43.3 },
  band: {
    HEADINGS: [-48.1, -57.5, -67.2, -82.6, -93.4, -111.6, -124.6, -139.7, -153.3, -166.1, -173.7, -178.3, 173, 160.3, 155.2, 140.7, 121.7, 105.8, 95.3, 82, 71.7, 55.1, 43.8],
    OUTER: [[0, 1.65], [1.4, 1.65], [2.47, 1.65], [2.65, 1.58], [2.87, 1.3], [3.04, 0.75], [3.08, 0.1], [3.02, -0.5], [2.81, -1.02], [2.49, -1.35], [2.19, -1.45], [1.2, -1.45], [0, -1.45]],
    INNER: [[0, 1.78], [0.9, 1.78], [1.55, 1.76], [2.07, 1.62], [2.54, 1.25], [2.87, 0.65], [2.97, 0], [2.83, -0.68], [2.47, -1.2], [2.05, -1.42], [1.85, -1.45], [0.9, -1.45], [0, -1.45]],
  },
});
