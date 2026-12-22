// Dimensions of the Datejust 36 (first built as ref. 126233-0017), mm. Where each figure comes from:
// research/watch3d/datejust-36-126233.md. Marks: [M] the maker's, [P] press, [R] read off a named picture, [E] estimate.
// Pictures: F the maker's fronts of 126200-0002, 126234-0015, 126233-0017 and 126231-0013 (45.81 px a mm), S two side views
// of 126200-0002 and 126284RBR-0011 (17.3 px a mm in the plane x = 0), N the dials without hands (32.69 px a mm).
// The fronts and side views of the 36 and the 41 are taken by one camera at one scale, so the two were laid over each other
// and only what differs was measured again; a figure the same as the 41's was checked to be so.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case, where the back begins.
// Overall: 35.8 across the case at 9 to 3 (measured; the maker's nominal is 36), 11.8 from the back to the top of the flat
// crystal, 43.5 from lug tip to lug tip, 20 between the lugs.
//
// The part files (site/watch3d/families/datejust/) are the family's; this file, dial-size.js, oyster-size.js and
// jubilee-size.js hold all that is this size's own.
import { sizeOf } from '../../families/datejust/size.js';
import { dial, D as onDial } from './dial-size.js';
import { oyster } from './oyster-size.js';
import { jubilee } from './jubilee-size.js';

const D = {
  // --- mid-case, lugs, crown (case.js) ---
  caseR: 17.92,         // [R] F: the flank at 3 and 9 o'clock
  flankBend: 0.4178, flankFrom: 7.5,   // [R] F, within 0.03 mm: the plan outline, caseR - bend * (hypot(y, from) - from): the 41's curve, 1.96 further in at every y
  caseTop: 5.94,        // [R] S: the top edge of the flank at 3 o'clock; the lug tops fall away from it
  seatR: 17.77,         // [E] inside this radius the case top is sunk...
  seatZ: 5.69,          // [R] S: ...to here, and the bezel's skirt sits in it
  lugGap: 20,           // [P] between the lugs' inner faces, x = +-10
  wallY: 14.3,          // [E] the flat case wall between the lugs; it stays hidden under the bezel's edge
  lugTipY: 21.74,       // [P] 43.4 tip to tip, [R] F 43.5: the lug's inner corner
  lugTipOuterY: 21.46,  // [R] F: and its outer corner: the tip is cut slightly slanted
  lugRootY: 13.2,       // [R] S: the lug's inner top edge starts to fall here
  lugDrop: 4.1,         // [R] S: how far that edge has fallen at the tip
  lugLean: 0.75,        // [R] S: the lug's outer top edge lies this much lower than its inner one
  flankLow: 0.63,       // [R] S: the flank's lower edge at 3 o'clock; from it the underside slopes in to z = 0
  lugTipUnder: -1.5,    // [R] S: and at the lug tip
  crownZ: 3.28,         // [R] S: crown axis height; the crown points along +X. No crown guards
  crownR: 2.97,         // [R] F: 5.94 across the teeth
  crownX0: 18.03,       // [R] F: toothed body from here (a dark tube closes the gap to the flank)...
  crownX1: 20.33,       // [R] F: ...to the top of the coronet on its end face, which stands at about 20.1: the 41's crown, 2.12 nearer
  // --- case back (back.js): everything below z = 0 inside backRingR ---
  backRingR: 16.45,     // [R] S: the brushed outer ring's edge, at z = 0...
  backRingR1: 15.24,    // [R] S: ...it slopes in to here...
  backRingZ: -0.15,     // [R] S: ...and down to here
  backR: 15.4,          // [E] the opening in the mid-case's underside, hidden under that ring
  backFluteR1: 14.9,    // [R] S: the tool flutes stand on a cone from this radius at backRingZ...
  backFluteR0: 14.2,    // [R] S: ...to this one...
  backFluteZ: -1.28,    // [R] S: ...at this height
  backFlatR: 11.15,     // [R] S: a polished cone runs from the flutes in to the flat brushed disc
  backZ: -2.4,          // [R] S: its lowest point (the flat disc)
  // --- bezel and gasket (bezel.js): everything above the seat ---
  bezelZ0: 5.73,        // [R] S: its underside, 0.04 above the seat
  bezelBaseR: 17.37,    // [R] S: at its underside
  bezelR: 17.71,        // [R] F and S: widest, at bezelEdgeZ: 35.4 across
  bezelEdgeZ: 6.3,      // [R] S: from here it turns over in a tight round...
  bezelTurnR: 17.47,    // [R] F: ...into the broad slope, which starts at this radius...
  bezelTurnZ: 6.7,      // [R] S: ...and this height, and rises in an arc, 58 degrees steep here and 25 at the crest...
  bezelCrestR: 15.62,   // [R] F: ...to its crest here
  bezelTop: 8.35,       // [R] S
  bezelInnerR: 15.55,   // [R] F: inner wall, beside the crystal, below a narrow inward bevel that reads black
  // --- crystal (bezel.js) ---
  glassR: 15.37,        // [R] F
  glassTop: 9.4,        // [R] S: flat; 0.95 proud of the bezel
  glassFlatR: 13.9,     // [R] S: its edge is a wide round from here...
  glassEdgeR: 14.95,    // [R] S: ...to here, at glassEdgeZ
  glassEdgeZ: 8.7,      // [R] S
  glassUnder: 7.95,     // [E]
  // --- the Cyclops (lens.js) ---
  lensX: 9.3,           // [R] F: its centre, on the 3 o'clock axis
  lensHalfX: 3.55,      // [R] F: a round lens of this radius, 7.1 across...
  lensHalfY: 2.8,       // [R] F and S: ...cut off flat toward 12 and 6, 5.6 apart
  lensWall: 0.5,        // [R] S: height of its upright side
  lensRise: 1.1,        // [R] S: its middle above the crystal
  glassIndex: 1.77,     // [E] sapphire's refractive index: the crystal under the lens looks thinner than it is
  lensF: 7.33,          // [R] focal length: makes the foot of the window 1.67 times as large (measured 1.64 and 1.71)
  lensDeep: 0.35,       // [E] seen aslant, the image lies this share of its depth
  // --- dial, applied markers, date, rehaut and the ledge under the crystal's edge (dial.js) ---
  dialZ: 6.2,           // [R] F: from how far the bezel, the hands' cap and the lens stand off it in the tilted picture
  dialR: 13.78,         // [R] F and N: where the white ends and the rehaut starts
  rehautR: 14.5,        // [R] F: top of the rehaut, at rehautZ
  rehautZ: 7.65,        // [E]
  ledgeR: 15.38,        // [R] F: pale ring from the rehaut's top out to here, under the crystal's edge...
  ledgeZ: 7.85,         // [E] ...where it has risen to this
  trackR0: 12.75,       // [R] F: minute marks (printed), and figures at the fives
  trackR1: 13.5,        // [R] F
  batonR0: 8.9,         // [R] F: ten applied batons, at 1, 2 and 4 to 11, all alike
  batonR1: 12.45,       // [R] F
  batonW: 1.3,          // [R] F
  lumeR0: 9.12,         // [R] F: the lume sunk in them
  lumeR1: 12.22,        // [R] F
  lumeW: 0.9,           // [R] F
  markerTop: 6.62,      // [E] top of the applied hour markers and the coronet
  crestY0: 8.7,         // [R] N: the coronet's foot
  crestY1: 12.2,        // [R] N: top of its middle ball
  dateX: 9.36,          // [R] N: centre of the date window
  dateInX: 1.45,        // [R] N: the opening at the foot of its bevel, 2.9...
  dateInY: 0.905,       // [R] N: ...by 1.81
  dateHalfX: 1.83,      // [E] and at the dial's surface, after the soft shadow round it on F
  dateHalfY: 1.29,      // [E]
  dateDepth: 0.37,      // [E] how far the bevel goes down
  dateH: 1.25,          // [R] F: height of the date's figures, 2.12 through the lens
  // --- hands (hands.js): heights of each hand's top (its ridge), in the order they are stacked ---
  hourZ: 6.93,
  minuteZ: 7.21,
  secondsZ: 7.45,
  capZ: 7.71,           // [R] F: top of the centre cap, 0.24 under the crystal
  hourLen: 8.0, hourTail: 2.5, hourW: 1.2,        // [R] F
  hourLume0: 4.2, hourLume1: 7.0,                // [R] F
  minuteLen: 12.28, minuteTail: 2.48, minuteW: 1.2, // [R] F
  minuteLume0: 4.2, minuteLume1: 11.0,           // [R] F
  secondsLen: 12.9, secondsTail: 4.3,            // [R] F
};

/** This size, for the part files. over: what it measures over all, which the heights and radii above must add up to. Then each part file's own figures that differ from the 41's. */
export const size = sizeOf({ D: { ...D, ...onDial }, over: { thick: 11.8, lugToLug: 43.48, across: 35.84, date: 1.67 },
  case: { OUT: 11.6, SEAT_R: 17.61, HOLE_R: 14.95, RIM_R: 16.48 },
  back: { DRUM: 14.4 },
  // the numerals and the coronet in Everose are pinker than the case's gold: 247, 220, 208 on average on 126201-0051
  finish: { APPLIED: { everose: [1.15, 0.92, 0.83] } },
  bezel: { DOMED: true, BOW: 0.175, CREST_R: 15.64, LIP_R: 15.53, BEVEL_Z: 8.13, LEDGE: 15.385, SLIT_R: 17.25, FOOT_Z: 5.75 },
  // the edge's tones on F every ten degrees from 3 o'clock toward 12, at r 15.22 on 126234-0015 and at r 15.05, where all three bezels agree
  crystal: {
    RIM: [190, 190, 186, 189, 174, 187, 196, 215, 207, 205, 222, 253, 255, 250, 199, 196, 194, 183, 180, 179, 177, 180, 185, 186, 187, 187, 188, 189, 189, 188, 187, 187, 186, 188, 188, 189],
    WALL: [188, 186, 185, 185, 187, 192, 195, 199, 205, 215, 229, 243, 243, 242, 232, 208, 193, 186, 182, 180, 179, 180, 183, 185, 185, 187, 189, 189, 189, 189, 188, 186, 190, 192, 190, 189],
    RIM_R: 15.2, RIM_Z: 8.41, LINE_R: 14.83 },
  fluted: { FLUTES: 76, RIDGE: [[15.95, 8.6], [17.31, 7.4]], VALLEY: [[15.7, 8.27], [17.45, 7.14]], LIP: [15.52, 7.98], FOOT_Z: 5.75, SLIT_R: 17.25,
    SKIRT: [[17.55, 6.9], [17.62, 6.65], [17.65, 6.4], [17.62, 6.2], [17.52, 6.02], [17.37, 5.73]] },
  ...dial, ...oyster, ...jubilee,
});
