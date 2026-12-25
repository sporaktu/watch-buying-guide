// Dimensions of the Lady-Datejust 28 (first built as ref. 279174-0001), mm. Where each figure comes from:
// research/watch3d/lady-datejust-28-279174.md. Marks: [M] the maker's, [P] press, [R] read off a named picture, [E] estimate.
// Pictures: F the maker's fronts of 279160-0002, 279173-0001 and 279174-0006 (45.81 px a mm), S a side view of 279160-0013
// (17.2 px a mm in the plane x = 0, 390 mm away; the 36's known heights, read the same way, come out within 0.07), N the dials
// without hands (44.8 px a mm), K dealer photographs of a 279160, a 279174, a 279173 and two 279178.
// Fronts and side view are taken by the camera that took the 36's, at the same scale, so every figure was read beside the 36's.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case, where the back begins.
// Overall: 28.1 across the case at 9 to 3, 10.85 from the back to the top of the flat crystal (11.65 over the date lens),
// 33.55 from lug tip to lug tip, 14 between the lugs.
//
// The part files (site/watch3d/families/datejust/) are the family's; this file and the size tables beside it hold all that is this size's own.
import { sizeOf } from '../../families/datejust/size.js';
import { dial, D as onDial } from './dial-size.js';
import { oyster } from './oyster-size.js';
import { jubilee } from './jubilee-size.js';
import { president } from './president-size.js';

const D = {
  // --- mid-case, lugs, crown (case.js) ---
  caseR: 14.07,         // [R] F: the flank at 3 and 9 o'clock
  flankBend: 0.616, flankFrom: 7.75,  // [R] F, within 0.03 mm at twelve heights, with case.FLARE: the plan outline, caseR - bend * (hypot(y, from) - from)
  caseTop: 5.62,        // [R] S: the top edge of the flank at 3 o'clock; the lug tops fall away from it
  seatR: 13.8,          // [E] inside this radius the case top is sunk...
  seatZ: 5.37,          // [E] ...to here, and the bezel's skirt sits in it
  lugGap: 14,           // [P], [R] F: between the lugs' inner faces, x = +-7
  wallY: 11.4,          // [E] the flat case wall between the lugs; it stays hidden under the bezel's edge
  lugTipY: 16.78,       // [R] F and S: 33.55 tip to tip: the lug's inner corner
  lugTipOuterY: 16.56,  // [R] F: and its outer corner: the tip is cut slightly slanted
  lugRootY: 10.1,       // [R] S: the lug's inner top edge starts to fall here
  lugDrop: 4.8,         // [R] S: how far that edge has fallen at the tip (fitted to 16 points, 0.09 off at worst)
  lugLean: 0.6,         // [R] S: the lug's outer top edge lies this much lower than its inner one
  flankLow: 0.58,       // [R] S: the flank's lower edge at 3 o'clock; from it the underside slopes in to z = 0
  lugTipUnder: -1.85,   // [R] S: and at the lug tip
  crownZ: 2.86,         // [R] S: crown axis height; the crown points along +X. No crown guards
  crownR: 2.615,        // [R] F: 5.23 across the teeth
  crownX0: 14.17,       // [E] clear of the flank. F has the toothed body from 14.02, in a hollow of the flank that is not built...
  crownX1: 16.55,       // [R] F: ...to the top of the coronet on its end face
  // --- case back (back.js): everything below z = 0 inside backRingR ---
  backRingR: 13.1,      // [R] K, S: the outer ring's edge, at z = 0...
  backRingR1: 11.78,    // [R] S: ...it slopes in to here...
  backRingZ: -0.26,     // [R] S: ...and down to here
  backR: 11.2,          // [E] the opening in the mid-case's underside, inside the wall between the lugs and hidden by the back
  backFluteR1: 11.3,    // [R] S: the tool flutes stand on a cone from this radius at backRingZ...
  backFluteR0: 10.3,    // [R] S: ...to this one...
  backFluteZ: -1.37,    // [R] S: ...at this height
  backFlatR: 8.87,      // [R] S: a polished cone runs from the flutes in to the flat brushed disc
  backZ: -2.3,          // [R] S: its lowest point (the flat disc)
  // --- bezel and gasket (bezel.js): everything above the seat ---
  bezelZ0: 5.41,        // [R] S: its underside, 0.04 above the seat
  bezelBaseR: 13.38,    // [E] at its underside
  bezelR: 13.72,        // [R] F and S: widest, at bezelEdgeZ: 27.4 across
  bezelEdgeZ: 6.07,     // [R] S: from here it turns over in a tight round...
  bezelTurnR: 13.55,    // [R] S: ...into the broad slope, which starts at this radius...
  bezelTurnZ: 6.45,     // [R] S: ...and this height, and rises in an arc flatter than the 36's
  bezelCrestR: 11.67,   // [R] F: ...to its crest here
  bezelTop: 7.68,       // [R] S
  bezelInnerR: 11.58,   // [R] F: inner wall, beside the crystal, below a narrow inward bevel that reads black
  // --- crystal (bezel.js) ---
  glassR: 11.4,         // [R] F
  glassTop: 8.55,       // [R] S: flat; 0.87 proud of the bezel
  glassFlatR: 10.1,     // [R] S: its edge is a wide round from here...
  glassEdgeR: 11.08,    // [R] S: ...to here, at glassEdgeZ
  glassEdgeZ: 7.95,     // [R] S
  glassUnder: 7.52,     // [E]
  // --- the Cyclops (lens.js) ---
  lensX: 7.35,          // [R] F: its centre, on the 3 o'clock axis (its edges at 4.45 and 10.5, 1.02 times too far out: it stands nearer the camera)
  lensHalfX: 2.97,      // [R] F: a round lens of this radius, 5.9 across...
  lensHalfY: 2.29,      // [R] F: ...cut off flat toward 12 and 6, 4.6 apart
  lensWall: 0.4,        // [R] S: height of its upright side
  lensRise: 0.82,       // [R] S: its middle above the crystal
  glassIndex: 1.77,     // [E] sapphire's refractive index: the crystal under the lens looks thinner than it is
  lensF: 7.24,          // [R] focal length: makes the foot of the window 1.5 times as large (3.30 by 2.24 on F, 2.23 by 1.49 on N)
  lensDeep: 0.35,       // [E] seen aslant, the image lies this share of its depth
  // --- dial, applied markers, date, rehaut and the ledge under the crystal's edge (dial.js) ---
  dialZ: 6.0,           // [R] F: from how far the crown and the lens stand off it in the tilted picture
  dialR: 10.04,         // [R] F: where the dial ends and the rehaut starts
  rehautR: 10.5,        // [R] F: top of the rehaut, at rehautZ
  rehautZ: 7.22,        // [E]
  ledgeR: 11.41,        // [R] F: pale ring from the rehaut's top out to here, under the crystal's edge...
  ledgeZ: 7.44,         // [E] ...where it has risen to this
  trackR0: 9.23,        // [R] N: minute marks (printed)
  trackR1: 9.73,        // [R] N
  batonR0: 6.4,         // the markers, the coronet and the hands: dial-size.js has them as measured
  batonR1: 9.0,
  batonW: 0.85,
  lumeR0: 6.58,
  lumeR1: 8.82,
  lumeW: 0.64,
  markerTop: 6.36,      // [E] top of the applied hour markers and the coronet
  crestY0: 6.44,
  crestY1: 8.94,
  dateX: 7.43,          // [R] N: centre of the date window
  dateInX: 1.115,       // [R] N: the opening at the foot of its bevel, 2.23...
  dateInY: 0.747,       // [R] N: ...by 1.49
  dateHalfX: 1.48,      // [R] N: and at the dial's surface
  dateHalfY: 1.1,       // [R] N
  dateDepth: 0.3,       // [E] how far the bevel goes down
  dateH: 1.03,          // [R] F: height of the date's figures, 1.55 through the lens
  // --- hands (hands.js): heights of each hand's top (its ridge), in the order they are stacked ---
  hourZ: 6.62,
  minuteZ: 6.84,
  secondsZ: 7.06,
  capZ: 7.28,           // [E]
  hourLen: 5.75, hourTail: 1.82, hourW: 0.87,
  hourLume0: 2.9, hourLume1: 5.0,
  minuteLen: 8.96, minuteTail: 1.8, minuteW: 0.87,
  minuteLume0: 2.92, minuteLume1: 8.27,
  secondsLen: 9.4, secondsTail: 3.1,
};

/** This size, for the part files. over: what it measures over all, which the heights and radii above must add up to. Then each part file's own figures that differ from the 41's. */
export const size = sizeOf({ D: { ...D, ...onDial }, over: { thick: 10.85, lugToLug: 33.56, across: 28.14, date: 1.5 },
  case: {
    OUT: 8.3, SEAT_R: 13.64, HOLE_R: 11.15, RIM_R: 13.13, RIM_SEEK: 13.6,
    TOP_LEAN: [7, 12], UNDER: 7.8, SKEWED: [12.3, 16.6],       // [R] S: where the lean sets in and is full, where the flank's lower edge starts to fall
    NOSE: { out: 1.9, in: 2.1, power: 2.2 }, FLARE: [8.5, 0.01328], BARREL_POWER: 1.8,   // [R] F: the outline is all but straight at the tips; S: where the flank turns dark
    BRIGHT: { wide: 0, y0: 0.8, y1: 7, end: 2.9 },
    // [R] F of 279160-0002, the mean of the readings above and below the middle: how far inside the outline the flank's top edge lies
    INSET: [[0, 0.34], [2, 0.36], [4, 0.41], [6, 0.5], [8, 0.48], [10, 0.4], [12, 0.3], [13, 0.22], [14, 0.16], [15, 0.1], [17, 0.05]],
    // [R] K, 279178 and 279160: from the bezel down, the slot, the figures, the words. On the 36 and the 41 the figures stand over the slot.
    SLOT: { x: 4.9, z0: 3.3, z1: 4.4, deep: 0.4 }, FIGURED: { z: 1.98, pitch: 1.21, tall: 0.78 }, WORDS: { z: 0.66, cap: 0.82, long: 8.95, weight: 300 },
    INK: '#7c7c7a',      // [R] K: the cuts are plain steel or gold, not filled
  },
  // [R] F: the black bands lie at 15.2 to 15.6 above, soft on their inner side, and from 15.9 to 16.6 below, where the lugs slope 60 to 70 degrees; S: the flank is dark
  // from 4.1 up to its top edge
  rooms: { CASE: { tips: 'bar( t, 2.41, 2.8, 0.07 ) + bar( t, - 2.24, - 1.97, 0.02 )', side: '0.36, 0.44', flank: '0.27, 0.86, 0.03', step: '0.07',
    // S: the dark band runs on over the lugs, where the flank turns away; F: a white strip inside the flank's grey rim
    edge: `
  v = mix( v, 0.05, bar( d.z, 0.27, 0.86, 0.03 ) * smoothstep( 0.42, 0.48, ax ) );
  v = mix( v, 2.5, smoothstep( 0.22, 0.3, ax ) * ( 1.0 - smoothstep( - 0.6, - 0.45, d.z ) ) * ( 1.0 - smoothstep( 0.4, 0.5, ay ) ) );` } },
  // [R] F and S: the lens reaches 0.3 over the start of the crystal's round; the lug's tip is 1.14 wide. N: the markers and the coronet
  // reach out to between the minute marks, which leave their places free
  limits: { LENS_OVER: 0.35, TIP_WIDE: 1.1, OPENING: 0.6, MARKERS_TO: 9.73 },
  // [R] the fronts of 279174-0001, 279178-0003 and 279175-0008 are one picture in three metals: what each brightness of steel becomes in gold (a row of
  // finish.js's GOLD), fitted over case, flutes and links, 3 of 255 off in the mean. Warmer than on the pictures of the 41 that the shared curve is from.
  finish: { GOLD: {
    yellow: { dark: [1.06, 0.85, 0.75], low: [1.85, 1.11, 0.61], high: [1.352, 1.262, 0.829], from: [0.0, 0.56, 0.59] },
    everose: { dark: [1.51, 0.72, 0.65], low: [2.02, 0.98, 0.68], high: [1.758, 1.501, 1.357], from: [0.0, 0.0, 0.0] },
  },
  // [R] the coronet and the markers' frames, their brightest places: 254, 222, 165 and 252, 220, 205 on 279178-0003 and 279175-0008
  APPLIED: { yellow: [1.62, 1.44, 0.83], everose: [2.34, 1.76, 1.47] } },
  crown: { SCALE: 0.8805, LONG: 1.07 },        // [R] F: the 36's crown drawn in to 5.23 across, but 2.68 long instead of 2.5
  back: { DRUM: 11.0, GUTTERS: 112, LID: true },          // [R] K: 110 to 113 by fitting even spacing to Rolex's picture from behind
  bezel: { DOMED: true, BOW: 0.095, CREST_R: 11.69, LIP_R: 11.56, BEVEL_Z: 7.46, LEDGE: 11.415, SLIT_R: 13.26, FOOT_Z: 5.43 },
  crystal: {
    RIM: [190, 190, 186, 189, 174, 187, 196, 215, 207, 205, 222, 253, 255, 250, 199, 196, 194, 183, 180, 179, 177, 180, 185, 186, 187, 187, 188, 189, 189, 188, 187, 187, 186, 188, 188, 189],
    WALL: [188, 186, 185, 185, 187, 192, 195, 199, 205, 215, 229, 243, 243, 242, 232, 208, 193, 186, 182, 180, 179, 180, 183, 185, 185, 187, 189, 189, 189, 189, 188, 186, 190, 192, 190, 189],
    RIM_R: 11.26, RIM_Z: 7.74, LINE_R: 10.93 },
  // [M] 62, counted by fitting even spacing to 279173-0001 and by eye on the unrolled ring; a ridge stands at 12
  // [R] the ridges' line and the skirt: the outline of the ring on side views of 279174-0020 and 279173-0007; [E] how deep the valleys go
  fluted: { FLUTES: 62, RIDGE: [[11.88, 7.63], [13.2, 6.84]], VALLEY: [[11.68, 7.34], [13.36, 6.58]], LIP: [11.6, 7.14], FOOT_Z: 5.43, SLIT_R: 13.26,
    SKIRT: [[13.5, 6.48], [13.6, 6.3], [13.69, 6.14], [13.73, 5.95], [13.71, 5.74], [13.61, 5.57], [13.38, 5.41]] },
  ...dial, ...oyster, ...jubilee, ...president,
});
