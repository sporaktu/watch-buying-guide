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
  // --- dial [R] WSTA0067-6 laid flat on its hour blocks: raised metal numerals, blocks and lines for the minutes, three cut frames, a date at 3 beside a short III; the hands from the same picture
  dialTop: 4.85, dialT: 0.4, numT: 0.15,
  trackX: 5.59, trackY: 5.575, frameOut: 6.205, frameIn: 4.935, numInX: 6.65, numInY: 6.59, numX: 9.49, numY: 9.43, dateX: 6.84, dateW: 2.31, dateH: 2.03,
  hourL: 5.6, minuteL: 8.6, secondsL: 8.58, secondsTail: 3.53, hourW: 0.79, minuteW: 0.65, hubR: 1, pinR: 0.28, hourZ: 5.19, minuteZ: 5.51, secondsZ: 5.77, handT: 0.2, pinTop: 6.09,
};

/** The bracelet [R] side: nine links a side, the last but one short, each with a round end in the hollow end of the next. Every pad of WSTA0067-7 was fitted to one outline
 *  (0.01 to 0.05 off), both halves of the loop averaged. A pin is the middle of a round end; nose is a pad's outline from its pin, lip the hollow end's from the pin that lies in it. */
const BRACELET = {
  pitch: 9.83, short: 6.74, last: 9.3, start: [16.96, 0.47], headings: [-34.3, -48.8, -70.5, -91.8, -113.3, -129.6, -151.2, -167.2, -171.4],
  width: 21.5, plateW: 15.4, padT: 3.17, endY0: 13.75,
  nose: [[0.0, -1.33], [0.2, -1.27], [0.49, -1.16], [0.77, -1.0], [0.98, -0.8], [1.15, -0.54], [1.26, -0.1], [1.24, 0.27], [1.16, 0.51], [1.04, 0.73], [0.86, 0.94], [0.63, 1.11], [0.37, 1.25], [-0.01, 1.43], [-0.6, 1.65, 1], [-1.81, 1.82], [-3.0, 1.93]],
  lip: [[2.43, 1.76], [1.82, 1.63], [1.63, 1.56], [1.51, 1.46], [1.47, 1.33], [1.48, 1.17], [1.62, 0.9], [1.76, 0.6], [1.84, 0.15], [1.78, -0.28], [1.67, -0.55], [1.56, -0.75], [1.59, -0.88], [1.69, -0.98], [2.0, -1.01]],
  lastTop: [[9.2, 1.52], [8.4, 1.59], [7.2, 1.68], [6.0, 1.72], [4.8, 1.68], [3.6, 1.6], [3.0, 1.53]], sink: { short: -0.03, last: -0.3 }, open: 0.03,
  bar: [4.8, 7.08], screw: [3.6, 0.48], firstScrew: [3.3, 0], screws: [0, 5, 6, 7, 8], hole: [7.27, -0.77],     // the polished bar [R] front; screws on the links with these numbers from the case
  // the clasp with push pieces [R] side: the same part as the extra-large Must's (families/tank/clasp-push.js); the middle of its block and the block's outer face
  clasp: { y: -0.05, z: -53.42, lean: 0, screws: 2 },
  endTop: [[13.75, 5.6], [15, 5.0], [16, 4.4], [17, 3.7], [17.8, 3.08], [19, 2.13], [20, 1.22]],     // the end piece's outer face [R] side: seen from y 17.8 on, before that it runs under the case's front line
};

export const size = sizeOf({
  francaise: { D: FRANCAISE, over: { across: 30.5, long: 36.7, thick: 10.11 }, bracelet: BRACELET, check: checkFrancaise },
});
