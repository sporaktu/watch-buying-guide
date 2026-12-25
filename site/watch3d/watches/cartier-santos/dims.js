// The measurements of the Santos de Cartier large (read off ref. WSSA0018), mm. The parts made from them are shared by the sizes:
// site/watch3d/families/santos/. Sources: research/watch3d/cartier-santos.md. [M] maker, [R] read off a picture, [E] estimate.
// Axes and the functions these tables become: families/santos/size.js. No three.js: node loads this.
import { sizeOf } from '../../families/santos/size.js';

const D = {
  // --- case (case.js) ---
  // [R] front picture, scaled so that the left side to the guards is 39.8 [M]; lug ends corrected for hanging lower
  out: [[18.88, 0], [18.88, 8], [18.83, 10], [18.68, 11.5], [18.35, 12.82], [17.8, 14.08], [17.13, 15.15], [16.23, 16.2], [15.24, 17.4], [14.53, 18.6], [13.97, 19.95], [13.55, 21.2], [13.07, 22.35], [12.3, 23.15], [11.35, 23.6], [10.45, 23.66]],
  guard: [[20.92, 3.55], [20.84, 4.18], [20.58, 4.79], [20.1, 5.4], [19.48, 6.35], [19.1, 7.25], [18.9, 8.52]],   // [R]
  bezel: [[16.5, 0], [16.5, 8], [16.47, 10.2], [16.26, 11.6], [15.78, 12.79], [15.08, 13.89], [14.19, 14.78], [13.18, 15.47], [12.29, 15.98], [11.44, 16.75], [10.82, 17.64], [10.42, 18.46], [10.36, 18.68]],   // [R]
  bevelW: 0.88,         // [R] the polished bevel along the top edge, seen from above...
  bevelRise: 0.45,      // [R] ...and how far it climbs
  lowW: 0.6,            // [E] the polished lower edge, seen from below
  // [R] heights by |y| off the side picture at 9 o'clock, less its 1.4 degrees of tilt
  flankTopZ: [[0, 6.2], [4, 6.1], [8, 5.87], [12, 5.42], [14, 5.08], [16, 4.7], [18, 4.12], [19.5, 3.45], [21, 2.4], [22, 1.5], [22.9, 0.5], [23.66, -0.8]],
  flankLowZ: [[0, 1.02], [4, 0.95], [7, 0.84], [10, 0.65], [12, 0.45], [14, 0.18], [16, -0.15], [17, -0.47], [18, -0.86], [20, -1.68], [22, -2.45], [23, -2.7], [23.66, -2.6]],
  underZ: [[0, 0.62], [10, 0.25], [14, -0.2], [16, -0.6], [18, -1.35], [20, -2.15], [22, -2.95], [23, -3.2], [23.66, -3.1]],
  lugX: 10.45,          // [R] inside of the lugs
  notchX: 18.15, notchY: 3.55,   // [R] the crown sits in a square notch between the guards: its floor and half its width
  // --- crown (case.js) ---
  crownZ: 2.45,         // [R]
  crownR: 3.2,          // [R] to a corner of the seven-sided body
  crownX0: 18.3, crownX1: 22.0, crownStoneX: 22.75,   // [R] body, and the top of the stone
  crownStoneR: 1.85,    // [R]
  // --- bezel and crystal (bezel.js) ---
  bezelTopZ: [[0, 8.05], [4, 7.97], [7, 7.72], [10, 7.38], [12, 7.06], [14, 6.55], [15, 6.18], [16, 5.74], [17, 5.22], [18.15, 4.6], [18.68, 4.28]],   // [R]
  bezelLowZ: [[0, 6.72], [4, 6.64], [7, 6.46], [10, 6.2], [12, 5.95], [14, 5.58], [16, 5.05], [17, 4.72], [18.15, 4.28], [18.68, 4.02]],   // [R]
  openX: 13.28, openY: 13.38, openR: 3.4,   // [R]
  screwA: [7.65, 16.35], screwB: [15.1, 7.65], screwR: 0.81,   // [R] eight slotted screws: these two and their mirror images
  glassTop: 8.1, glassT: 1.2,   // [E] the crystal stands a hair proud: 9.38 thick in all [M]
  // --- dial and hands (dial.js, hands.js) ---
  dialZ: 4.75, dialX: 12.75, dialY: 12.95, dialR: 2.9,   // [E] height; [R] size
  trackX: 7.925, trackY: 8.1, trackW: 0.68, trackR: 0.55,   // [R] outer edge of the minute track, its width and corner
  markerH: 0.12,        // [E] the raised numerals
  hourZ: 5.0, minuteZ: 5.26, secondsZ: 5.52, handT: 0.14, secondsT: 0.09, capZ: 5.8,   // [E]
  hourLen: 7.95, minuteLen: 11.5, secondsLen: 11.6,   // [R]
  // --- back (back.js) ---
  backX: 17.1, backY: 17.1, backR: 6, backHollowR: 128,   // [R]
  backPanelX: 12.9, backPanelY: 12.9, backPanelR: 1.8, backZ: -1.28,   // [R] the raised panel
  backScrewA: [15.85, 9.17], backScrewB: [9.2, 15.78], backScrewR: 0.82,   // [R]
  // --- band (band.js, bracelet.js, clasp.js, strap.js) ---
  bandW: 20.7, claspW: 16,   // [R] at the lugs and at the clasp
};

export const size = sizeOf({ D, over: { across: 39.8, thick: 9.38, lugToLug: 47.5 },
  band: { chain: {
    pitch: 6.7, segments: 11, head: 7.25,   // [R] the pins of the SmartLink dots in the side picture are 6.7 apart; eleven links a side
    pin0: [22.45, -0.6],                    // [R] the end link's pin
    headings: [-36.7, -48.1, -59.6, -75.5, -93, -107.4, -125.1, -138.3, -149, -158.7, -169.1],   // [R] each link's own slope there, degrees
    thickness: 2.95, over: 1.8,             // [R] the link, and how much of it is outside the pin
  } },
  // the second strap, on its folding buckle (strapline.js, 'fold'); [R] off the side picture of WSSA0039 at 16.5 px a mm where marked
  strap: { line: {
    kind: 'fold', bar: [19.9, 0.8], heading0: -34 * Math.PI / 180, lugX: 10.45,   // [R] the bar lies under the bezel's end
    width: 20.7, end: 17.6, top: 1.45, under: 1.4, endTop: 1.05, endUnder: 1.05,   // [R] 2.8 thick at the lugs, about 2.1 at the buckle
    at: 80, cover: 14.8, hinge: 26, tail: 20,     // [E] the cover's bar; [R] the cover along the strap, bar to hinge, bar to the tip of the tail
    holes: [57.6, 64.1, 70.6, 77.1, 83.6], inUse: 3,   // [R] 6.5 apart; [E] which
  } } });
export const { checkDims } = size;
