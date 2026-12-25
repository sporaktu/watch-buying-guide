// Shared dimensions of the Constellation 29 mm (Co-Axial, calibre 8700), mm. Sources: research/watch3d/constellation-small.md.
// [M] maker, [R] read off the maker's front picture of 131.20.29.20.02.002 (33.05 px a mm), [E] estimate: no side view of this size
// was found, so how the maker's 12.00 divides into crystal, case and back is set from the 28's and from Monochrome's photographs.
// Axes as in ../constellation-28/dims.js. No three.js here: node loads this file.
import { sizeOf } from '../../families/constellation/size.js';

export const D = {
  clawX: 14.5,        // [M] 29 across, at the claws
  endY: 15.6,         // [M] 31.20 from end to end
  flankR: 14.44, flankY: 5.49, edgeIn: 0.6,         // [R] 8.9 half wide at the ends
  coneR: 13.7, caseTop: 6.35, coneSlope: 0.55,     // [E] a deeper case than the 28's, its top at the same slope
  endZ: 4.198, endRound: 0.3, facetSlope: 1.4, footZ: 1.9,        // [E]
  bezelR: 14.02,      // [R]
  bezelIn: 11.05, bezelLipZ: 7.75, bezelEdgeZ: 6.82, bezelFootZ: 5.95,    // [R], heights [E]
  clawY0: 1.5, clawY1: 4.1, clawUp: 0.06, clawFootZ: 0.7,      // [R], heights [E]
  glassR: 10.95, glassEdgeZ: 7.4, glassThick: 0.7, glassTop: 8.75,          // [E]
  rehautTopR: 10.8, rehautTopZ: 7.35,
  dialR: 10.36, dialZ: 5.2,                        // [R], [E]
  markerR0: 7.1, markerR1: 9.85, markerH: 0.32,    // [R]
  gemR: 8.86, gemSeat: 0.6,                        // [R]
  hourLen: 6.3, minuteLen: 9.35, secondsLen: 9.95, // [R]
  hourZ: 5.78, minuteZ: 6.05, secondsZ: 6.32, capZ: 6.42,       // [E]
  dateY: -8.0, dateR: 1.02, dateFrameR: 1.28, discZ: 4.97,      // [R] middle, opening and ring of the round date window
  crownX0: 14.35, crownX1: 16.7, crownR: 2.35, crownZ: 2.9,     // [R], height [E]
  backZ: -3.25,       // [M] 12.00 thick over all
  backR: 12.75,       // [R]
};
// the maker gives 11.67 for two Sedna versions and 12.20 for the aventurine one; the case drawn is the 12.00 one (NOTES.md)
export const size = sizeOf({
  D, over: { across: 29, thick: 12.0, lugToLug: 31.2 },
  // tables the part files look up (size.own)
  hands: {   // [R], front of 131.20.29.20.02.002
    HOUR: { hub: 1.07, neck: 0.36, wide: 0.53, at: 2.1, tip: 0.115, point: 0.13, cut: [0.31, 0.062, 0.7, 0.4] },
    MINUTE: { hub: 0.8, neck: 0.29, wide: 0.45, at: 2.1, tip: 0.1, point: 0.14, cut: [0.23, 0.056, 0.615, 0.36] },
  },
  back: {    // [R], portrait1 of 131.20.29.20.02.002
    RING: 10.82, WORD: { r: 11.3, long: 8.6 }, DOME: 2, OPEN: { r: 10.6, pins: { r: 11.78, size: 0.54 } },
  },
  bezel: {   // [R] the numerals, front of 131.20.29.20.02.002
    BROAD: { r0: 11.6, r1: 13.5, w: 0.37, pitch: 0.625, xw: 0.755, xh: 0.4, xi: 1.19, vw: 0.885, vh: 0.37, va: 0, vi: 1.32 },
    EIGHT: 1.2,
  },
  dial: {   // [R], fronts of 131.20.29.20.02.002 and 131.10.29.20.52.001
    WORD: { x: 0.05, y: 3.9, wide: 4.87, high: 0.92, pen: 0.2 }, NAME: { x: 0.03, y: 2.74, long: 5.7 },
    LINES: [['CO-AXIAL', -3.37, 0.43, 3.28], ['MASTER CHRONOMETER', -4.11, 0.43, 6.84]],
    SWISS: { r: 9.88, cap: 0.33, words: [['SWISS', 6.2, 1.76], ['MADE', -5.8, 1.55]] },
    TONES: { 'aventurine-diamonds': { top: [7, 1, 24], foot: [8, 2, 27] } },     // [R] nearly black, where the 25's is a clear dark blue
    TRACK: { r0: 9.3, r1: 9.98, wide: 0.05, short: [9.72, 10.02] },
  },
  markers: {
    LOGO: { y: 5.05, high: 1.41, wide: 1.74 }, SIGN: { y: -5.36, r: 0.685 }, GEM: { r: 8.86, holder: 0.8, stone: 0.605 },    // [R]
  },
  band: {
    BAND: {
      pitch: 7.03, short: 4.65, endPiece: 4.9, plate: 11.15,     // [R] 386, 255, 269 and 612 px of the flat picture at 54.9 px a mm
      depth: -36, pin0: [16.6, 2.2],                    // searched; [R], height [E]
      up: 1.7, down: 1.08, barR: 0.56, headR: 1.06,      // [R3] 131.20.29.20.02.002, picture 3
      widths: [17.5, 16.2, 14.95, 13.8, 13.2],           // [R]
      bar: 'pill', slot: 0.73,                           // [R] steel bars at the sides, a gold or steel capsule in the middle...
      pillLong: [9.55, 0.128], pillWide: 1.56, pillSlot: 2.17,   // [R] ...so long beside the clasp, and more by this for each mm the band is wider; its width along the band, and the notch it lies in
    },
  },
});
export const checkDims = size.checkDims;
