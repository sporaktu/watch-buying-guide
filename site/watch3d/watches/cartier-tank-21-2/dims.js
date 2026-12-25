// Measures of the Cartier Tank 21.2 mm wide, the Tank Française, in mm. Sources: research/watch3d/cartier-tank.md.
// [M] the maker's page; [R] read off one of the maker's own 2048 px pictures; [E] estimate, chosen so that the parts fit.
//   WSTA0129: front 23.58 px a mm, side 24.6, macro WSTA0129-4; the yellow gold WGTA0344 is the same shape in every picture
// Axes: families/tank/size.js. This case is curved from 12 to 6, so z = 0 is the rear edge of its flanks at the middle of the case, and its heights are tables
// [y, z] of one half, both halves of the picture averaged about the case's own middle.
import { sizeOf, checkFrancaise } from '../../families/tank/size.js';

/** The Tank Française, small. */
const FRANCAISE = {
  outerX: 10.6, endY: 12.85,           // [M] half of 21.2 and of 25.7
  innerX: 7.55, endIn: 12.6, endOut: 11.6, endBow: 0.2,    // [R] front: the brancards' ends run aslant, a little bowed, from the inner face out to the flank
  bodyY: 9.6, bezelX: 7.5, bezelY: 7.7, bezelR: 0.15, openX: 7.05, openY: 7.25, openR: 0.3, barFinish: 'polished',
  // --- heights along the case [R] side
  front: [[0, 5.42], [3, 5.3], [5, 5.13], [6, 5.0], [7, 4.86], [8, 4.63], [9, 4.39], [10, 4.07], [11, 3.58], [12, 2.8], [12.5, 2.15], [12.85, 1.3]],
  panelTop: [[0, 4.12], [3, 3.98], [5, 3.82], [6, 3.7], [7, 3.54], [8, 3.35], [9, 3.09], [10, 2.78], [11, 2.3], [11.96, 1.26]],
  panelBottom: [[0, 0.22], [3, 0.18], [5, 0.08], [7, -0.04], [8, -0.12], [9.85, -0.49]], panelY: 11.96,     // from its lower corner at y 9.85 the panel's edge runs straight up to the tip
  glass: [[0, 5.61], [3, 5.49], [5, 5.33], [6, 5.2], [7, 5.06], [8, 4.88]], glassTop: 5.61, glassT: 0.85,   // [E] thickness
  backZ: -1.18, backEdgeZ: -0.73, backX: 9.25, backY: 9.3, backR: 1.2, fieldX: 7.2, fieldY: 7.05, fieldR: 1.2, backScrews: [[8.2, 8.3]], backScrewR: 0.55,     // [M] 6.79 over all; [R] side for y and z; [E] across and the screws: of this line only the large one's back is shown (WSTA0067-8)
  // --- crown [R] side, macro: seven flat sides in a round recess of the flank (opened to the front by a notch, its half width notchIn at its floor and notchOut at the flank), a collar, a domed stone
  crownZ: 1.75, crownSides: 7, crownR: 2.42, recessR: 2.75, notchIn: 1.44, notchOut: 1.72, crownX0: 10.1, crownX1: 11.05, crownX2: 11.64, crownX3: 12.55, collarR: 1.9, stoneR: 1.38,
  // --- dial [R] front and macro: raised metal numerals, dashes and dots for the minutes, two engraved frames
  dialTop: 3.4, dialT: 0.4, numT: 0.13,
  trackX: 3.78, trackY: 3.8, frameOut: 4.2, frameIn: 3.35, numInX: 4.5, numInY: 4.65, numX: 6.4, numY: 6.55,
  hourL: 3.75, minuteL: 5.6, hourW: 0.8, minuteW: 0.66, hubR: 0.85, pinR: 0.24, hourZ: 3.74, minuteZ: 4.05, handT: 0.18, pinTop: 4.4,
};

/** The bracelet [R] side: ten links a side, each with a round end in the hollow end of the next; both halves of the loop averaged. */
const BRACELET = {
  pitch: 7.03, last: 5.6, start: [13.54, 0.03], headings: [-33.5, -46.5, -62.4, -82.4, -101.3, -119.3, -136.2, -154.2, -170.6, -174.7],
  width: 14.8, plateW: 10.5, padL: 6.32, padT: 2.75, endY0: 9.7, endY1: 15.3,
};

export const size = sizeOf({
  francaise: { D: FRANCAISE, over: { across: 21.2, long: 25.7, thick: 6.79 }, bracelet: BRACELET, check: checkFrancaise },
});
