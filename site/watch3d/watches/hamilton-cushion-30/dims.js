// Measures of Hamilton's American Classic Cushion Mechanical, 30 mm, in mm. Read off its own pictures: it is not the 34 mm made smaller.
// The movement is the same one, so the heights are the 34 mm's. Axes and marks as in the 34 mm's dims.js.
import { sizeOf } from '../../families/hamilton-cushion/size.js';

export const D = {
  middle: [15.08, 14.87, 17.0], middleRound: 2.0,   // [M] 30 across; [R]
  line: [14.5, 14.5, 16.05],                        // [R]
  slopeOut: [14.1, 14.12, 15.92], slopeIn: [12.65, 12.75, 14.35],     // [R]
  glass: [12.35, 12.5, 14.15],                      // [R]
  dialOpen: [11.85, 12.05, 13.5],                   // [R]
  trackOut: [11.57, 11.57, 13.11], trackIn: [10.72, 10.72, 12.15],      // [R]
  backPlate: [14.4, 14.35, 15.9], backSeam: [13.75, 13.65, 15.55], backFlat: [13.2, 13.05, 15.25],    // [R]
  backZ: -1.85, middleTop: 2.6, slopeZ: 3.65, ringZ: 5.15,            // [R]
  glassTop: 6.25, glassThick: 1.5, domeR: 98,                        // [R]; [E] thickness
  dialZ: 2.98, dialThick: 0.4, movementThick: 2.5,                   // [R] [S] [S]
  backGlass: 1.0,                                                    // [E]
  secondsZ: 3.2, hourZ: 3.45, minuteZ: 3.7, handThick: 0.12, pinZ: 4.03,        // [R] [E]
  lugTip: 17, lug: { inner: 8.0, base: 10.9, baseY: 12.2, tipOut: 9.47 },       // [M] 34 lug to lug, 16 between them; [R]
  lugTop: [[12.2, 2.45], [13.5, 2.5], [14.9, 2.2], [16.0, 1.35], [16.75, 0.25], [17, -0.8]],    // [R]
  lugUnder: [[12.2, 0.45], [13.4, 0.4], [14.4, -0.05], [15.3, -0.95], [16.1, -1.8], [16.8, -1.6]],      // [R]
  strapW: 16, buckleW: 14, barY: 15.8, barZ: -0.35,                  // [M] [M] [E] [E]
  recess: { at: 14.42, r: 1.85, lean: 1 }, crownR: 2.8, crownX0: 15.35, crownX1: 17.55, crownZ: 1.33,         // [R]; [S]
  minuteLen: 11.0, hourLen: 8.95, subY: -6.6, subR: 3.34,            // [R]
  windowR: 10.15, screwAt: [10.03, 10.03],                             // [R]
};

/** What its strap has of its own (families/hamilton-cushion/band.js): the same wrist, from bars that stand closer together. [R] [E] */
const STRAP = {
  half: 84.9, uP: 78.3, long: 117, first: 47.8,
  shape: [[0, -30], [5, -30], [11, -41], [17, -60], [23, -77], [29, -88], [36, -91], [42, -96], [48, -107], [54, -126], [60, -147], [66, -163], [72, -173], [78, -178], [84.9, -180]],
};

export const size = sizeOf({ D, over: { across: 30, lugToLug: 34, thick: 8.1, gap: 16 }, band: { STRAP } });
export const checkDims = size.checkDims;
