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
  hands: {   // [S] the 28's at the length of this size's hands
    HOUR: { hub: 0.83, neck: 0.3, wide: 0.49, at: 1.77, tip: 0.105, point: 0.12, cut: [0.29, 0.056, 0.7, 0.27] },
    MINUTE: { hub: 0.65, neck: 0.245, wide: 0.41, at: 1.77, tip: 0.095, point: 0.13, cut: [0.212, 0.05, 0.615, 0.25] },
    PIN: 0.32,
  },
  back: {    // [R], portrait1 of 131.10.25.60.02.002
    RING: 8.05, SATIN: [7.92, 6.72], K: 0.892, WORD: { r: 8.72, long: 9.2 }, GLOBE: { x: -9.65, y: 0.18, r: 1.23 }, STEEL: { r: 9.42, long: 5.35, at: 90.2 },
  },
  dial: {   // [R], front of 131.10.25.60.02.002
    WORD: { x: 0, y: 2.58, wide: 4.68, high: 0.86, pen: 0.15 }, NAME: { x: 0.01, y: -3.72, long: 5.63 },
    SWISS: { r: 8.5, cap: 0.29, words: [['SWISS', 10, 1.75], ['MADE', -9.04, 1.49]] },
  },
  markers: {
    BATON: { out: 0.31, in: 0.155 }, LOGO: { y: 3.8, high: 1.4, wide: 1.72 }, SIGN: { y: -4.83, r: 0.66 }, GEM: { r: 7.48, holder: 0.71, stone: 0.54 },    // [R]
  },
  band: {
    BAND: {
      depth: -32.75, pin0: [13.37, 0.95],                // searched; [S]
      widths: [15.0, 13.9, 12.8, 12.0, 11.6],            // [R] front and flat pictures: 636 px over all beside the clasp
    },
  },
});
export const checkDims = size.checkDims;
