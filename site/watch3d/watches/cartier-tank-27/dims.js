// Measures of the Cartier Tank 27 mm wide, the Tank Française, in mm. Sources: research/watch3d/cartier-tank.md.
// [M] the maker's page; [R] read off one of the maker's own 2048 px pictures; [E] estimate, chosen so that the parts fit.
//   WSTA0105: front 23.33 px a mm, side 25.2, macro WSTA0105-3
// Axes: families/tank/size.js. This case is curved from 12 to 6, so z = 0 is the rear edge of its flanks at the middle of the case, and its heights are tables
// [y, z] of one half, both halves of the picture averaged about the case's own middle.
import { sizeOf, checkFrancaise } from '../../families/tank/size.js';

/** The Tank Française, medium. */
const FRANCAISE = {
  outerX: 13.5, endY: 16,              // [M] half of 27 and of 32
  innerX: 9.6, endIn: 15.75, endOut: 14.6, endBow: 0.25,   // [R] front: the brancards' ends run aslant, a little bowed, from the inner face out to the flank
  bodyY: 11.8, bezelX: 9.55, bezelY: 9.85, bezelR: 0.15, openX: 9.0, openY: 9.3, openR: 0.3, barFinish: 'brushed',
  // --- heights along the case [R] side
  front: [[0, 5.8], [3, 5.73], [5, 5.6], [7, 5.42], [9, 5.15], [10, 4.99], [11, 4.8], [12, 4.5], [13, 4.15], [14, 3.72], [15, 3.1], [15.6, 2.45], [16, 1.7]],
  panelTop: [[0, 4.75], [3, 4.72], [5, 4.6], [7, 4.4], [9, 4.17], [10, 3.97], [11, 3.75], [12, 3.45], [13, 3.05], [14, 2.42], [14.84, 1.15]],
  panelBottom: [[0, 0.1], [5, 0.05], [7, -0.1], [9, -0.32], [11, -0.6], [12.58, -1.03]], panelY: 14.84,     // from its lower corner at y 12.58 the panel's edge runs straight up to the tip
  glass: [[0, 6.03], [3, 5.95], [5, 5.81], [7, 5.63], [9, 5.36], [10, 5.2]], glassTop: 6.03, glassT: 0.9,   // [E] thickness
  backZ: -1.05, backEdgeZ: -0.7, backX: 12, backY: 11.3, backR: 1.4, fieldX: 9.4, fieldY: 8.2, fieldR: 1.4, backScrews: [[10.85, 10.2]], backScrewR: 0.62,     // [M] 7.08 over all; [R] side for y and z; [E] across and the screws: of this line only the large one's back is shown (WSTA0067-8)
  // --- crown [R] side, macro: seven flat sides in a round recess of the flank (opened to the front by a notch, its half width notchIn at its floor and notchOut at the flank), a collar, a domed stone
  crownZ: 1.81, crownSides: 7, crownR: 2.9, recessR: 3.2, notchIn: 1.81, notchOut: 2.15, crownX0: 12.9, crownX1: 14.07, crownX2: 14.77, crownX3: 15.63, collarR: 2.24, stoneR: 1.66,
  // --- dial [R] front and macro: raised metal numerals, dashes and dots for the minutes, two engraved frames
  dialTop: 3.75, dialT: 0.4, numT: 0.15,
  trackX: 5.0, trackY: 5.0, frameOut: 5.55, frameIn: 4.4, numInX: 5.95, numInY: 6.05, numX: 8.2, numY: 8.5,
  hourL: 4.9, minuteL: 7.3, hourW: 0.95, minuteW: 0.78, hubR: 0.95, pinR: 0.26, hourZ: 4.12, minuteZ: 4.44, handT: 0.2, pinTop: 4.8,
};

/** The bracelet [R] side: nine links a side, the last but one short, each with a round end in the hollow end of the next; both halves of the loop averaged. */
const BRACELET = {
  pitch: 8.78, short: 6.38, last: 6.5, start: [15.94, -0.13], headings: [-35.0, -51.0, -72.4, -92.8, -115.5, -135.0, -156.2, -171.4, -174.8],
  width: 18.7, plateW: 13.5, padL: 8.53, padT: 3.0, endY0: 11.9, endY1: 19.0,
};

export const size = sizeOf({
  francaise: { D: FRANCAISE, over: { across: 27, long: 32, thick: 7.08 }, bracelet: BRACELET, check: checkFrancaise },
});
