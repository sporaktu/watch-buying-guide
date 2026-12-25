// Shared dimensions of the Constellation 25 mm (quartz), mm. Sources: research/watch3d/constellation-small.md.
// [M] maker, [R] read off the maker's front picture of 131.10.25.60.02.002 (33.6 px a mm), [S] the 28's height, scaled to the
// maker's 8.11 [E]. Axes as in ../constellation-28/dims.js. No three.js here: node loads this file.
import { sizeOf } from '../../families/constellation/size.js';

export const D = {
  clawX: 12.5,        // [M] 25 across, at the claws
  endY: 13.75,        // [M] 27.50 from end to end
  flankR: 12.45, flankY: 4.66, edgeIn: 0.5,         // [R] 7.7 half wide at the ends
  coneR: 11.7, caseTop: 4.8, coneSlope: 0.55,      // [S]
  endZ: 2.755, endRound: 0.27, facetSlope: 1.4, footZ: 1.55,     // [S]
  bezelR: 11.88,      // [R]
  bezelIn: 9.62, bezelLipZ: 6.05, bezelEdgeZ: 5.27, bezelFootZ: 4.35,     // [R], heights [S]
  clawY0: 1.28, clawY1: 3.5, clawUp: 0.06, clawFootZ: 0.4,     // [R], heights [S]
  glassR: 9.52, glassEdgeZ: 5.72, glassThick: 0.6, glassTop: 6.62,          // [E]
  rehautTopR: 9.4, rehautTopZ: 5.67,
  dialR: 8.77, dialZ: 3.85,                        // [R], [S]
  markerR0: 6.0, markerR1: 8.2, markerH: 0.28,     // [R]
  gemR: 7.35, gemSeat: 0.55,                       // [R]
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
  bezel: {   // [R] the numerals, front of 131.10.25.60.52.001 (BROAD) and 131.10.25.60.02.002 (FINE)
    BROAD: { r0: 10.02, r1: 11.43, w: 0.31, pitch: 0.575, xw: 0.645, xh: 0.36, xi: 1.08, vw: 0.74, vh: 0.33, va: 0, vi: 1.165 },
    FINE: { r0: 9.92, r1: 11.45, w: 0.285, pitch: 0.535, xw: 0.585, xh: 0.33, xi: 1.02, vw: 0.69, vh: 0.28, va: 0, vi: 1.11, round: 0.04 },
    EIGHT: 2.1,
  },
  dial: {   // [R], front of 131.10.25.60.02.002
    WORD: { x: 0, y: 2.64, wide: 4.5, high: 0.87, pen: 0.15, diamond: { x: 0.02, y: 2.94, wide: 4.82, high: 0.91, pen: 0.185 } }, NAME: { x: 0.01, y: -3.43, long: 5.5 },
    SWISS: { r: 8.13, cap: 0.28, words: [['SWISS', 10, 1.67], ['MADE', -9.04, 1.43]], diamond: { r: 8.42 } },
  },
  markers: {
    BATON: { out: 0.31, in: 0.155 }, LOGO: { y: 3.77, high: 1.38, wide: 1.66, diamond: { y: 4.05 } }, SIGN: { y: -4.6, r: 0.67 }, GEM: { r: 7.35, holder: 0.685, stone: 0.525 },    // [R]
  },
  band: {
    BAND: {
      depth: -37.75, pin0: [13.37, 1.22],                // searched; [E] 0.3 over the 28's scaled height, or the head hangs clear of an open hand
      up: 1.32, down: 0.98, barR: 0.98, headR: 1.08,     // [R3] 131.10.25.60.02.002, picture 4
      widths: [15.9, 14.6, 13.4, 12.3, 11.6],            // [R] front and flat pictures: 636 px over all beside the clasp
    },
  },
});
export const checkDims = size.checkDims;
