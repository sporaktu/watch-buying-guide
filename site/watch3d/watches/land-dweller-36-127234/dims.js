// Shared dimensions of the Land-Dweller 36 (ref. 127234-0001), mm. Where each figure comes from: research/watch3d/land-dweller.md.
// Marks: [M] the maker's words, [P] press, [R] read off a named picture, [E] estimate.
// Pictures, all Rolex's own: F the front (the same camera as the 40's, 45.81 px a mm), L the whole watch side-on with its bracelet closed
// (the stone-set 127285TBR, whose case and band are these), U the Everose 36 from beneath.
// The 36 is not a smaller 40: its thickness, its Cyclops and its movement are the 40's own, its links are 0.3 mm flatter, its bezel has 56 flutes, not
// 60, its crown is smaller and its rotor shorter. Axes as in the 40's file.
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
  endJoint: [21.15, -0.44],   // [R] L, from the end's edge and the links' thickness
  // --- bezel (bezel.js) ---
  bezelZ0: 4.39,
  bezelR: 17.8,         // [R] F
  bezelRimZ: 4.74,
  bezelEdgeR: 17.58,    // [R] F
  bezelEdgeZ: 5.39,
  bezelCrestR: 16.05,   // [R] F
  bezelTop: 6.72,
  bezelTipR: 15.79,     // [R] F: the valleys' inner ends; the ridges' at 16.22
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
  lensF: 6.4,           // [R] F: the window shows 1.58 times its size
  lensDeep: 0.35,       // [E]
  // --- dial (dial.js) and hands (hands.js): heights ---
  dialZ: 4.72,
  ringZ: 4.95,
  ringR0: 12.91,        // [R] the bare dial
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
    // 2.81 thick where the 40's are 3.1: both measured against the pitch in the same frames of Rolex's turning watches
    OUTER: [[0, 1.39], [1.4, 1.39], [2.47, 1.39], [2.65, 1.331], [2.87, 1.095], [3.04, 0.632], [3.08, 0.084], [3.02, -0.49], [2.81, -0.999], [2.49, -1.322], [2.19, -1.42], [1.2, -1.42], [0, -1.42]],
    INNER: [[0, 1.52], [0.9, 1.52], [1.55, 1.503], [2.07, 1.383], [2.54, 1.067], [2.87, 0.555], [2.97, 0], [2.83, -0.666], [2.47, -1.175], [2.05, -1.391], [1.85, -1.42], [0.9, -1.42], [0, -1.42]],
  },
  bezel: { TIPS: [15.79, 16.22], LIFT: 0.22 },       // [R] F: where valley and ridge end inside, and how much higher the valleys' inner ends lie
  flutes: { STRIPES: [      // [R] F of the 127234-0001, face by face (flutes.js)
    'yzzzxxsssnn8882244mmmttvvxxxxxvvqqrrrnnqqssttsssqqlliii55xxzzzzz777cc999dddqqzzzzzzoooee777aaaaaabbbaaalllkkk222qqqxxyyywwwrrrnnneeeaa666222111y',
    'zzzwwuuull7773311bbbssvvxxxvvaaddhhjjjnnyyyyyyyzzzzzzzzzyyzzzwwuuukk44422tttzzzvvvuu222222222000000zzzzztttqqqtttwwwxxxuuukkk33388dddfffeeexxuuu',
  ] },
  back: { GLASS_R: 14.9, BEVEL: 0.65 },       // [R] U
  // The clasp's places along the band, in half pitches from 12, read off the Everose 36 dead side-on; and the metals whose plain pin ends do not show.
  bracelet: { FLUSH: ['everose'] },
  clasp: { HINGE_AT: 17.0, RAIL_END: 26.1, TIP: 29.5, TONGUES: [[27.05, 29.58]] },
  // The dial's own honeycomb, print, markers and window, read on Rolex's bare dial of the 36 (30.4 px a mm); the hands' on its front.
  dial: {
    CELL: { dx: 2.782, dy: 1.761, point: 1.505, level: 0.812, high: 0.697 },
    RING: { inner: 12.91, foot: 12.68 },
    FIELD: { upper: [3.07, 4.705, 7.995, 6.787, 4.755], lower: [4.335, -4.577, -6.107], gap: 0.28 },
    MARK: { long: 13.315, short: 13.73, out: 14.3, five: 0.185, thin: 0.078, six: [13.331, 13.742], beside: [13.347, 13.832] },
    NAME: { y: 6.893, cap: 0.846, at: [-2.815, -1.792, -1.558, -0.62, -0.352, 0.475, 0.698, 1.617, 1.783, 2.798] },
    LINES: [
      { text: 'oYSTERPERPETUAL', y: 5.968, cap: 0.559, w: 0.103, at: [-4.5, -4.004, -3.954, -3.464, -3.348, -2.857, -2.731, -2.294, -2.161, -1.73, -1.58, -1.076, -0.701, -0.179, -0.09, 0.335, 0.48, 0.975, 1.092, 1.614, 1.689, 2.13, 2.248, 2.68, 2.799, 3.304, 3.403, 3.966, 4.095, 4.482] },
      { text: 'LAND-DWELLER', y: 5.036, cap: 0.633, w: 0.108, at: [-3.739, -3.315, -3.241, -2.629, -2.554, -1.976, -1.835, -1.298, -1.127, -0.822, -0.643, -0.105, -0.088, 0.763, 0.858, 1.356, 1.468, 1.881, 1.984, 2.391, 2.506, 2.999, 3.098, 3.695] },
      { text: 'SUPERLATIVECHRONOMETER', y: -5.26, cap: 0.494, w: 0.069, at: [-4.078, -3.806, -3.739, -3.441, -3.347, -3.051, -2.953, -2.7, -2.588, -2.302, -2.198, -1.971, -1.905, -1.569, -1.532, -1.271, -1.18, -1.121, -1.04, -0.721, -0.619, -0.377,
        -0.09, 0.18, 0.3, 0.596, 0.698, 0.973, 1.063, 1.352, 1.468, 1.753, 1.87, 2.148, 2.259, 2.605, 2.698, 2.949, 3.051, 3.314, 3.407, 3.66, 3.784, 4.068] },
      { text: 'OFFICIALLYCERTIFIED', y: -6, cap: 0.489, w: 0.069, at: [-3.139, -2.846, -2.75, -2.509, -2.381, -2.145, -2.019, -1.948, -1.863, -1.586, -1.474, -1.408, -1.312, -0.985, -0.892, -0.665, -0.581, -0.351, -0.28, 0.011,
        0.273, 0.555, 0.665, 0.913, 1.032, 1.323, 1.395, 1.645, 1.747, 1.81, 1.919, 2.157, 2.279, 2.346, 2.463, 2.71, 2.835, 3.132] },
    ],
    EDGE: { r: 14.18, foot: 14.285, cap: 0.285, w: 0.06, at: [-2.31, -1.95, -1.9, -1.41, -1.34, -1.27, -1.19, -0.84, -0.75, -0.41, 0.42, 0.86, 0.96, 1.37, 1.49, 1.89, 1.98, 2.31], crest: [14.085, 0.47, 1.27] },
    BATON: { r0: 8.815, r1: 12.49, half: 0.575, facet: 0.21, lume: 0.29 },
    OPEN: { w: 1.633, h: 1.428, end: 1.418, bar: 0.79, left: -0.84, right: 0.852, foot: -0.843, tongue: [-0.557, -0.26, 0.335], metal: 0.205, round: [0.5, 0.17], six: [0.04, -10.86], nine: [-10.66, 0] },
    CREST: { y: 10.53, h: 3.273, wide: 1.042, foot: 0.14 },
    WINDOW: { x: 9.27, out: [1.759, 1.275], open: [1.365, 0.872], bow: [0.066, 0.05] },
  },
  hands: {
    HOUR: { tip: 8.19, half: [0.52, 0.645, 0.48], step: [1.41, 1.03], flat: 0.325, lume: [0.235, 1.4, 7.88], hub: [1.17, 0.97] },
    MINUTE: { tip: 12.57, half: [0.485, 0.585, 0.45], step: [1.23, 0.8], flat: 0.285, lume: [0.175, 1.17, 12.25], hub: [0.95, 0.78] },
    SECONDS: { tip: 13.07, half: [0.06, 0.12], hub: 0.74, bar: 0.12, out: [2.1, 2.43, 0.44, 4.08, 4.52], open: [2.3, 2.5, 0.23, 4.02, 4.25] },
  },
});
