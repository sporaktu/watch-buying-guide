// Measures of Hamilton's American Classic Cushion Mechanical, 34 mm, in mm. x right, y up to 12, z out of the dial, z 0 where the back
// plate meets the middle case. No three.js, so node can load it for checks.
// [M] Hamilton, [S] ETA's sheets for the 7001, [R] read off a picture (research/watch3d/hamilton-cushion.md says which), [E] estimate.
import { sizeOf } from '../../families/hamilton-cushion/size.js';

export const D = {
  // --- closed lines: [at 3 and 9, at 12 and 6, corner on the diagonal]
  middle: [16.93, 16.65, 18.75], middleRound: 2.2,  // [M] 34 across; [R] the middle case at its widest, its corners rounded
  line: [16.25, 16.05, 18.0],                       // [R] the line between middle case and bezel
  slopeOut: [15.85, 15.85, 17.68], slopeIn: [14.4, 14.4, 16.2],     // [R] the bezel's slope, outer and inner edge
  glass: [13.87, 13.87, 15.6],                       // [R] the crystal's edge
  dialOpen: [13.35, 13.35, 15.0],                   // [R] what is seen of the dial
  trackOut: [12.72, 12.73, 14.24], trackIn: [11.83, 11.8, 13.24],     // [R] the middles of the railway track's two lines
  backPlate: [16.15, 15.95, 17.85], backSeam: [15.27, 15.2, 17.05], backFlat: [14.5, 14.25, 16.55],  // [R] the back: its wall at the case, the seam round the plate, the plate's flat face
  // --- heights, held to Hamilton's 8.1 mm
  backZ: -1.85, middleTop: 2.6, slopeZ: 3.65, ringZ: 5.15,            // [R] two side-on photographs: 1.85 + 2.6 + 2.55
  glassTop: 6.25, glassThick: 1.5, domeR: 120,                       // [R] top 1.1 over the ring, its edge 0.2 taller at 3 than at a corner; [E] thickness
  dialZ: 2.98, dialThick: 0.4, movementThick: 2.5,                   // [R] the dial 2.17 under the ring; [S] [S]
  backGlass: 1.0,                                                    // [E]; with it the bridges lie 1.94 under the back, as the picture of the back gives [R]
  secondsZ: 3.2, hourZ: 3.45, minuteZ: 3.7, handThick: 0.12, pinZ: 4.03,        // [R] pin 1.05 over the dial; [E] the rest
  // --- lugs and strap
  lugTip: 19, lug: { inner: 9.1, base: 12.0, baseY: 13.3, tipOut: 10.66 },      // [M] 38 lug to lug, 18 between them; [R]
  lugTop: [[13.3, 2.45], [15, 2.5], [16.7, 2.2], [17.9, 1.35], [18.7, 0.25], [19, -0.8]],       // [R] a lug from the side, its upper edge: y z
  lugUnder: [[13.3, 0.45], [15, 0.4], [16.1, -0.05], [17.1, -0.95], [18.0, -1.8], [18.8, -1.6]],        // [R] its lower edge; the tip stands level with the back
  strapW: 18, buckleW: 16, barY: 17.75, barZ: -0.35,                 // [M] [M] [E] [E]
  // --- crown
  recess: { at: 16.3, r: 1.85, lean: 1 }, crownR: 2.85, crownX0: 17.25, crownX1: 19.15, crownZ: 1.33,         // [R]; [S] the stem runs 1.25 under the dial
  // --- hands and small seconds
  minuteLen: 12.05, hourLen: 9.62, subY: -6.62, subR: 4.1,           // [R]; ETA's sheet has the wheel of the small seconds at 6.45 [S], all six fronts show the round at 6.57 to 6.63
  // --- back
  windowR: 10.15, screwAt: [10.88, 10.91],                           // [R] four screws on the diagonals
};

export const size = sizeOf({ D, over: { across: 34, lugToLug: 38, thick: 8.1, gap: 18 } });
export const checkDims = size.checkDims;
