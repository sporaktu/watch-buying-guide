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
  // --- dial [R] WSTA0105-3 laid flat on its hour blocks: raised metal numerals, blocks and lines for the minutes, three cut frames; the hands from the same picture
  dialTop: 3.75, dialT: 0.4, numT: 0.15,
  trackX: 5.01, trackY: 5.04, frameOut: 5.57, frameIn: 4.47, numInX: 5.95, numInY: 5.97, numX: 8.41, numY: 8.46,
  hourL: 5.22, minuteL: 7.49, hourW: 0.65, minuteW: 0.61, hubR: 0.9, pinR: 0.26, hourZ: 4.08, minuteZ: 4.4, handT: 0.2, pinTop: 4.76,
};

/** The bracelet [R] side: nine links a side, the last but one short, each with a round end in the hollow end of the next. Every pad of WSTA0105-4 was fitted to one outline
 *  (0.01 to 0.06 off), both halves of the loop averaged. A pin is the middle of a round end; nose is a pad's outline from its pin, lip the hollow end's from the pin that lies in it. */
const BRACELET = {
  pitch: 8.69, short: 6.25, last: 8.07, start: [14.55, 0.3], headings: [-32.5, -48.1, -68.4, -88.4, -112.5, -132.5, -152.5, -169.9, -174.8],
  width: 18.7, plateW: 13.5, padT: 3.05, endY0: 11.9,
  nose: [[-0.08, -1.31], [0.16, -1.22], [0.41, -1.12], [0.73, -0.9], [0.97, -0.62], [1.11, -0.34], [1.17, 0.05], [1.1, 0.39], [0.95, 0.68], [0.7, 0.92], [0.51, 1.06], [0.29, 1.17], [-0.03, 1.3], [-0.78, 1.54, 1], [-1.35, 1.64], [-2.11, 1.74], [-3.0, 1.82]],
  lip: [[2.56, 1.81], [1.83, 1.72], [1.52, 1.65], [1.38, 1.52], [1.33, 1.35], [1.36, 1.12], [1.51, 0.84], [1.64, 0.52], [1.7, 0.1], [1.64, -0.3], [1.54, -0.54], [1.41, -0.78], [1.41, -0.92], [1.5, -1.02], [1.77, -1.06]],
  lastTop: [[8.0, 1.52], [7.2, 1.63], [6.0, 1.74], [4.8, 1.8], [3.6, 1.78], [3.0, 1.74]], sink: { short: -0.3, last: -0.1 }, open: 0.17,
  bar: [3.97, 6.16], screw: [3.33, 0.25], firstScrew: [3.23, 0.05], screws: [0, 5, 6, 7, 8], hole: [6.0, -0.58],     // the polished bar [R] front; screws on the links with these numbers from the case
  // the folding clasp [R] side: its middle, how far it leans, its outer face from the middle to the ends (alike to both sides), its hinges; [R] inside, WSTA0105-6: the widths,
  // the T slots and the word on the 12 side [middle, length, height]. It is narrower than the plates, about as wide as the large Must's.
  clasp: { y: -0.4, lean: 0.0075, line: [[0, -45.6], [3, -45.55], [5, -45.42], [7.4, -45.12], [9, -44.85], [11, -44.37], [13, -43.72], [15.3, -42.8], [17.4, -41.66], [19, -40.72]],
    eye: 17.27, eyeR: 1.5, screwR: 1.0, slot: 0.16, slots: true, wide: 11.5, hinge: 5.0, slot0: 1.23, head0: 1.74, head1: 2.9, wide0: 3.6, swell: 1.6, swiss: [9.75, 6.2, 0.77] },
  endTop: [[11.9, 4.45], [13, 4.0], [14, 3.38], [15, 2.62], [15.85, 1.95], [17, 1.08], [18, 0.36]],     // the end piece's outer face [R] side: seen from y 15.8 on, before that it runs under the case's front line
};

export const size = sizeOf({
  francaise: { D: FRANCAISE, over: { across: 27, long: 32, thick: 7.08 }, bracelet: BRACELET, check: checkFrancaise },
});
