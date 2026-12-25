// Measures of the Cartier Tank 30.5 mm wide, the Tank Française, in mm. Sources: research/watch3d/cartier-tank.md.
// [M] the maker's page; [R] read off one of the maker's own 2048 px pictures; [E] estimate, chosen so that the parts fit.
//   WSTA0067: front 23.18 px a mm, side 23.75, back WSTA0067-8, clasp WSTA0067-5 and -9
// Axes: families/tank/size.js. This case is curved from 12 to 6, so z = 0 is the rear edge of its flanks at the middle of the case, and its heights are tables
// [y, z] of one half, both halves of the picture averaged about the case's own middle.
import { sizeOf, checkFrancaise } from '../../families/tank/size.js';

/** The Tank Française, large, automatic. */
const FRANCAISE = {
  outerX: 15.25, endY: 18.35,          // [M] half of 30.5 and of 36.7
  innerX: 11.1, endIn: 18.0, endOut: 16.8, endBow: 0.25,   // [R] front: the brancards' ends run aslant, a little bowed, from the inner face out to the flank
  bodyY: 13.6, bezelX: 11.05, bezelY: 10.95, bezelR: 0.15, openX: 10.35, openY: 10.2, openR: 0.3, barFinish: 'brushed',
  // --- heights along the case [R] side
  front: [[0, 7.38], [3, 7.33], [5, 7.2], [7, 7.03], [9, 6.78], [10, 6.63], [11, 6.46], [12, 6.24], [13, 5.96], [14, 5.6], [15, 5.2], [16, 4.69], [17, 3.94], [17.7, 3.15], [18.35, 1.95]],
  panelTop: [[0, 6.17], [3, 6.08], [5, 5.96], [7, 5.77], [9, 5.49], [11, 5.18], [12, 4.95], [13, 4.65], [14, 4.27], [15, 3.83], [16, 3.2], [17, 2.67]],
  panelBottom: [[0, 0.15], [5, 0.08], [7, -0.06], [9, -0.29], [11, -0.55], [13.57, -1.1]], panelY: 17,       // from its lower corner at y 13.57 the panel's edge runs straight up to the tip
  glass: [[0, 7.6], [3, 7.54], [5, 7.41], [7, 7.24], [9, 6.99], [10, 6.84], [11, 6.67]], glassTop: 7.6, glassT: 1.0,   // [E] thickness
  backZ: -2.51, backEdgeZ: -1.46, backX: 13.75, backY: 13.2, backR: 1.6, fieldX: 11.3, fieldY: 10.6, fieldR: 1.5, backScrews: [[12.5, 12.05]], backScrewR: 0.7,     // [M] 10.11 over all; [R] WSTA0067-8, flattened by its screws; heights [R] side
  // --- crown [R] side: seven flat sides in a round recess of the flank (opened to the front by a notch, its half width notchIn at its floor and notchOut at the flank), a collar, a domed stone
  crownZ: 2.3, crownSides: 7, crownR: 3.6, recessR: 3.94, notchIn: 2.15, notchOut: 2.56, crownX0: 14.6, crownX1: 16.45, crownX2: 17.06, crownX3: 17.98, collarR: 2.44, collarFlare: true, stoneR: 1.95,
  // --- dial [R] front: raised metal numerals, dashes and dots for the minutes, two engraved frames, a date at 3 beside a short III
  dialTop: 4.85, dialT: 0.4, numT: 0.15,
  trackX: 5.6, trackY: 5.6, frameOut: 6.2, frameIn: 4.9, numInX: 6.7, numInY: 6.75, numX: 9.35, numY: 9.35, dateX: 6.9, dateW: 2.3, dateH: 1.9,
  hourL: 5.3, minuteL: 8.3, secondsL: 8.4, secondsTail: 3.7, hourW: 1.0, minuteW: 0.82, hubR: 1.05, pinR: 0.28, hourZ: 5.22, minuteZ: 5.54, secondsZ: 5.8, handT: 0.2, pinTop: 6.12,
};

/** The bracelet [R] side: nine links a side, the last but one short, each with a round end in the hollow end of the next; both halves of the loop averaged. */
const BRACELET = {
  pitch: 9.97, short: 6.99, last: 7.6, start: [18.31, 0.01], headings: [-36.3, -50.5, -73.5, -95.6, -116.6, -131.4, -154.4, -171.4, -173.5],
  width: 21.5, plateW: 15.4, padL: 9.66, padT: 3.15, endY0: 13.75, endY1: 21.1,
};

export const size = sizeOf({
  francaise: { D: FRANCAISE, over: { across: 30.5, long: 36.7, thick: 10.11 }, bracelet: BRACELET, check: checkFrancaise },
});
