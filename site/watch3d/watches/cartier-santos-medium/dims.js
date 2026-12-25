// The measurements of the Santos de Cartier medium (read off refs. WSSA0029, WSSA0061 and W2SA0016), mm. The parts made from them are
// shared by the sizes: site/watch3d/families/santos/. Sources: research/watch3d/cartier-santos.md. [M] maker, [R] read off a picture,
// [E] estimate. Axes and the functions these tables become: families/santos/size.js. No three.js: node loads this.
import { sizeOf } from '../../families/santos/size.js';

const D = {
  // --- case (case.js) ---
  // [R] front picture, scaled so that the left side to the guards is 35.1 [M]; lug ends corrected for hanging lower
  out: [[16.7, 0], [16.7, 7], [16.66, 8.6], [16.5, 10], [16.18, 11.1], [15.72, 12.2], [15.1, 13.3], [14.35, 14.3], [13.5, 15.35], [12.85, 16.45], [12.35, 17.55], [11.98, 18.75], [11.5, 19.75], [10.8, 20.5], [10, 20.9], [9.24, 20.97]],
  guard: [[18.4, 3.06], [18.34, 3.7], [18.15, 4.26], [17.75, 4.8], [17.25, 5.6], [16.92, 6.4], [16.74, 7.5]],   // [R]
  bezel: [[14.28, 0], [14.28, 7], [14.24, 9.1], [14.08, 10.26], [13.7, 11.3], [13.1, 12.27], [12.35, 13.06], [11.5, 13.7], [10.65, 14.25], [9.95, 14.95], [9.45, 15.75], [9.2, 16.35], [9.17, 16.52]],   // [R]
  bevelW: 0.8, bevelRise: 0.42, lowW: 0.55,   // [R]
  // [R] heights by |y| off the side picture at 3 o'clock, which is almost level
  flankTopZ: [[0, 5.85], [4, 5.77], [8, 5.58], [10, 5.42], [13, 5.0], [15, 4.6], [16.5, 4.05], [17.5, 3.5], [18.5, 2.75], [19.5, 1.75], [20.3, 0.7], [20.97, -0.45]],
  flankLowZ: [[0, 1.18], [5, 1.14], [10, 1.04], [13, 0.95], [15, 0.75], [16, 0.45], [17, 0.08], [18, -0.34], [19, -0.78], [20, -1.15], [20.97, -1.3]],
  underZ: [[0, 0.75], [10, 0.62], [13, 0.5], [15, 0.2], [17, -0.42], [19, -1.3], [20, -1.68], [20.97, -1.8]],
  lugX: 9.24,           // [R]
  notchX: 16.05, notchY: 3.06,   // [R]
  // --- crown (case.js) ---
  crownZ: 2.54, crownR: 2.88, crownX0: 16.2, crownX1: 19.3, crownStoneX: 19.9, crownStoneR: 1.68,   // [R]
  // --- bezel and crystal (bezel.js) ---
  bezelTopZ: [[0, 7.85], [4, 7.74], [7, 7.53], [10, 7.21], [12.4, 6.75], [13.4, 6.46], [14.4, 6.05], [15.4, 5.45], [16.2, 4.8], [16.52, 4.5]],   // [R]
  bezelLowZ: [[0, 6.52], [4, 6.46], [7, 6.32], [10, 6.08], [12, 5.8], [13.4, 5.5], [15, 5.0], [16.2, 4.4], [16.52, 4.2]],   // [R]
  openX: 11.5, openY: 11.48, openR: 2.9,   // [R]
  screwA: [6.95, 14.35], screwB: [13.25, 6.87], screwR: 0.77,   // [R]
  glassTop: 7.85, glassT: 1.1,   // [E] 8.83 thick in all [M]
  // --- dial and hands (dial.js, hands.js) ---
  dialZ: 4.85, dialX: 11.0, dialY: 11.0, dialR: 2.5,   // [E] height; [R] size
  trackX: 6.75, trackY: 6.81, trackW: 0.6, trackR: 0.5,   // [R]
  markerH: 0.12,        // [E]
  hourZ: 5.1, minuteZ: 5.36, secondsZ: 5.62, handT: 0.14, secondsT: 0.09, capZ: 5.9,   // [E]
  hourLen: 6.85, minuteLen: 9.88, secondsLen: 9.8,   // [R]
  // --- back (back.js) ---
  backX: 15.12, backY: 15.12, backR: 5.3, backHollowR: 0,   // [R] straight, not hollowed
  backPanelX: 11.9, backPanelY: 11.9, backPanelR: 1.6, backZ: -0.98,   // [R]
  backScrewA: [14.0, 8.1], backScrewB: [8.13, 13.95], backScrewR: 0.75,   // [R]
  // --- band (band.js, bracelet.js, clasp.js, strap.js) ---
  bandW: 18.3, claspW: 14.3,   // [R] at the lugs; [E] at the clasp
};

export const size = sizeOf({ D, over: { across: 35.1, thick: 8.83, lugToLug: 42 },
  band: { chain: {
    pitch: 5.76, segments: 12, head: 7.4,   // [R] twelve links a side
    pin0: [19.9, 0.1],                      // [R]
    headings: [-40, -51, -62, -73, -85, -97, -107.1, -122.3, -132.5, -150, -157.5, -167.5],   // [R] the last six; [E] the first
    thickness: 2.75, over: 1.65,            // [R]
  } },
  dial: {
    SET: 'medium', BLOCK: 0.53, SECRET: { x: -4.885, y: -9.2, w: 1.59, deg: 52.7 },
    SWISS: { cap: 0.3, y: -10.87, at: [[-1.97, -0.25], [0.35, 1.95]] }, THIN: [[-4.18, -8.42], [-5.36, -9.95]],
  },      // [R]
  hands: { SHAPES: {
    hour: { out: [0.25, 1.0, 0.43, 5.95, 6.85] }, minute: { out: [0.35, 0.7, 0.47, 9.0, 9.88] },
    hourSteel: { out: [0.25, 1.0, 0.43, 5.95, 6.85] }, minuteSteel: { out: [0.35, 0.7, 0.47, 9.0, 9.88] },
    hourLume: { out: [0.5, 0.95, 0.78, 5.85, 7.0], win: [0.19, 1.55, 0.41, 5.85, 6.45] },
    minuteLume: { out: [0.47, 0.7, 0.68, 8.7, 9.9], win: [0.125, 1.28, 0.4, 8.68, 9.4] },
    seconds: { len: 9.8, tip: 0.09, root: 0.13, tail0: 0.13, tail1: 0.19, tailY: -3.0 },
    secondsSteel: { len: 9.8, tip: 0.1, root: 0.14, tail0: 0.17, tail1: 0.21, tailY: -3.0 },
  } },      // [R]
  case: { GUARD_DROP: 1.05 },                   // [R]
  bracelet: { screwAt: 0.68, endScrew: 2.4 },   // [R] WSSA0029's front: the screws nearer to the middle than the large's
  clasp: { plaqueX: 5.03, plaqueY: 3.1, markHigh: 8.3, markWide: 4.2 },   // [R]
  // the second strap, on its folding buckle (strapline.js, 'double')
  strap: { line: {
    kind: 'double', bar: [17.8, 1.2], heading0: -34 * Math.PI / 180, lugX: 9.24, segments: 65,
    width: 18.3, end: 14.6, top: 1.4, under: 1.35, endTop: 1.0, endUnder: 0.95,   // [E] by the large's
    at: 79, between: 12, hinge: 25, tail: 21,     // [E] the bar of the half at 12; from it to the other half's; [R] to the hinge; the tails
    holes: [66, 72.5], holes12: [58, 64.5],       // [E]
  } } });
export const { checkDims } = size;
