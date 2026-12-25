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
  // --- dial [R] WSTA0129-4 laid flat on its hour blocks: raised metal numerals, blocks and lines for the minutes, three cut frames; the hands from the same picture
  dialTop: 3.4, dialT: 0.4, numT: 0.13,
  trackX: 3.77, trackY: 3.785, frameOut: 4.22, frameIn: 3.355, numInX: 4.51, numInY: 4.55, numX: 6.43, numY: 6.42,
  hourL: 3.95, minuteL: 5.74, hourW: 0.53, minuteW: 0.44, hubR: 0.86, pinR: 0.24, hourZ: 3.74, minuteZ: 4.05, handT: 0.18, pinTop: 4.4,
};

/** The bracelet [R] side: ten links a side, each with a round end in the hollow end of the next. Every pad of WSTA0129-5 was fitted to one outline (0.01 to 0.04 off), both
 *  halves of the loop averaged. A pin is the middle of a round end; nose is a pad's outline from its pin, lip the hollow end's from the pin that lies in it, u towards the clasp, v out. */
const BRACELET = {
  pitch: 6.95, last: 7.11, start: [11.35, 0.49], headings: [-27.9, -43.0, -57.7, -77.6, -96.0, -113.2, -131.2, -147.9, -164.7, -174.9],
  width: 14.8, plateW: 10.5, padT: 2.75, endY0: 9.7, pads: 'polished',
  nose: [[-0.04, -1.12], [0.21, -1.1], [0.37, -1.07], [0.51, -1.01], [0.68, -0.89], [0.87, -0.68], [0.98, -0.5], [1.08, -0.24], [1.12, 0.06], [1.05, 0.38], [0.91, 0.63], [0.7, 0.88], [0.46, 1.07], [0.16, 1.22], [-0.33, 1.39], [-0.74, 1.49], [-1.41, 1.6], [-2.24, 1.7], [-3.0, 1.75]],
  lip: [[2.8, 1.75], [2.2, 1.68], [1.93, 1.59], [1.75, 1.45], [1.68, 1.25], [1.7, 1.08], [1.77, 0.88], [1.88, 0.6], [1.95, 0.25], [1.89, -0.21], [1.77, -0.6], [1.78, -0.74], [1.87, -0.86], [2.1, -0.9]],
  lastTop: [[7.1, 1.55], [6.6, 1.59], [5.4, 1.66], [4.2, 1.69], [3.2, 1.67]], sink: { last: -0.1 }, open: 0.17,
  bar: [3.9, 5.65], screw: [3.2, 0.23], firstScrew: [2.98, 0.15], screws: [0, 8, 9], hole: [5.4, -0.47],     // the polished bar [R] front; screws on the links with these numbers from the case
  // the folding clasp [R] side: its middle, how far it leans, its outer face from the middle to the ends (alike to both sides), its hinges; [R] inside, WSTA0129-6: the widths,
  // the T slots and the word on the 12 side [middle, length, height]
  clasp: { y: 0.19, lean: -0.0127, line: [[0, -42.92], [3, -42.89], [5, -42.8], [7.8, -42.45], [9.2, -42.12], [10.8, -41.62], [12.5, -40.98], [14, -40.32], [15.86, -39.27], [17, -38.6]],
    eye: 15.81, eyeR: 1.38, screwR: 0.92, slot: 0.18, slots: true, wide: 10.6, hinge: 4.6, slot0: 1.12, head0: 1.5, head1: 2.58, wide0: 3.25, swell: 1.6, swiss: [8.6, 5.6, 0.75] },
  endTop: [[9.7, 4.1], [10.7, 3.6], [11.5, 3.05], [12.25, 2.55], [13.5, 1.72], [14.55, 0.95]],     // the end piece's outer face [R] side: seen from y 12.2 on, before that it runs under the case's front line
};

export const size = sizeOf({
  francaise: { D: FRANCAISE, over: { across: 21.2, long: 25.7, thick: 6.79 }, bracelet: BRACELET, check: checkFrancaise },
});
