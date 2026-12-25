// Shared dimensions of the Constellation 25 mm (quartz), mm. Sources: research/watch3d/constellation-small.md.
// [M] maker, [R] read off the maker's front picture of 131.10.25.60.02.002 (33.6 px a mm), [S] the 28's height, scaled to the
// maker's 8.11 [E]. Axes as in ../constellation-28/dims.js. No three.js here: node loads this file.
import { sizeOf } from '../../families/constellation/size.js';

export const D = {
  clawX: 12.5,        // [M] 25 across, at the claws
  endY: 13.75,        // [M] 27.50 from end to end
  flankR: 12.4, flankY: 4.87, edgeIn: 0.5,         // [R] 7.7 half wide at the ends
  coneR: 11.7, caseTop: 4.8, coneSlope: 0.55,      // [S]
  endZ: 2.88, endRound: 0.27, facetSlope: 1.4, footZ: 1.55,     // [S]
  bezelR: 11.88,      // [R]
  bezelIn: 9.62, bezelLipZ: 6.05, bezelCrestR: 10.3, bezelCrestZ: 6.15,     // [R], heights [S]
  bezelShoulderR: 11.65, bezelShoulderZ: 5.92, bezelEdgeZ: 5.64, bezelFootZ: 4.35,
  clawY0: 1.28, clawY1: 3.5, clawUp: 0.06, clawFootZ: 1.05,     // [R], heights [S]
  glassR: 9.52, glassEdgeZ: 5.72, glassThick: 0.6, glassTop: 6.62,          // [E]
  rehautTopR: 9.4, rehautTopZ: 5.67,
  dialR: 8.77, dialZ: 3.85,                        // [R], [S]
  markerR0: 6.0, markerR1: 8.2, markerH: 0.28,     // [R]
  gemR: 7.45, gemSeat: 0.55,                       // [R]
  hourLen: 5.35, minuteLen: 7.95,                  // [R]
  hourZ: 4.37, minuteZ: 4.6, capZ: 4.79,           // [S]
  crownX0: 12.45, crownX1: 13.75, crownR: 1.85, crownZ: 1.95,               // [R], [S]
  backZ: -1.49,       // [M] 8.11 thick (8.14 on the diamond-marker versions)
  backR: 10.95,       // [R]
};
export const size = sizeOf({ D, over: { across: 25, thick: 8.11, lugToLug: 27.5 },
  // tables the part files look up (size.own)
  band: {
    BAND: {
      depth: -32.75, pin0: [13.37, 0.95],                // searched; [S]
      widths: [15.0, 13.9, 12.8, 12.0, 11.6],            // [R] front and flat pictures: 636 px over all beside the clasp
    },
  },
});
export const checkDims = size.checkDims;
