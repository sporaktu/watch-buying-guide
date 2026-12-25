// Every measurement of the Cape Cod Small, 31 mm, in mm. No three.js in here, so node can load it for checks.
// [M] Hermès, [R] measured on Hermès's own pictures (research/watch3d/cape-cod.md says which), [P] a dealer's figure, [E] estimate.
// Hermès calls this size 31 mm "lug to lug" and 23 mm wide. On its own pictures the case is 23 wide and 33.1 from tip to tip.
import { sizeOf } from '../../families/cape-cod/size.js';

const D = {
  // --- seen from the front
  half: 11.5,           // [M] 23 across, the rails' outer edges
  creaseX: 9.8,         // [R] the dark line between a rail and the body
  railBendY: 9.0,       // [R] the rails are straight up to here
  lug: [[11.51, 10.97], [11.35, 12.35], [10.98, 13.52], [10.34, 14.58], [9.49, 15.43], [8.53, 16.12], [7.31, 16.55]], // [R] a lug's outline to its tip, x y
  gapX: 7.24,           // [R] inner edge of a lug; the gap is 14.5
  gapY: 13.1, gapChamfer: 1.24, gapChamferY: 11.45,  // [R] below y 13.1 that edge runs out to x 8.48 at y 11.45
  bodyY: 11.29,         // [R] ends of the body: it is square
  stubHalf: 1.62, stubY: 13.9, stubFace: 0.62,   // [R] the stub in the middle of each end: half its width, how far it reaches, half its flat middle face
  openHalfX: 8.66, openHalfY: 8.58, openR: 1.4,    // [R] the crystal's outer edge
  grooveOut: 0.2,       // [R] a fine line round it, this far outside
  dialHalfX: 7.95, dialHalfY: 8.0, dialR: 0.9,   // [R] what is seen of the dial
  // --- heights
  railTop: [[0, 6.75], [2.6, 6.72], [6.7, 6.3], [10, 5.75], [13, 4.75], [15.3, 3.0], [16.3, 1.6], [16.9, 0.4]],   // [R] camera solve; a dealer gives 6.8 thick [P]
  railUnder: [[0, 3.75], [6, 3.25], [8.5, 2.8], [10, 2.45], [12.2, 2.0], [14, 1.35], [16, 0.55], [16.9, 0.3]],    // [R] so too: the crease under the rail, then the lug's underside
  flankZ: 0.85,         // [R] the bulging side of the body under the crease ends here, over the back plate
  faceZ: 6.25, faceR: 82, faceEndY: 9.6, endDrop: 2.2,   // [E] the body's face: its height, its arch, where it goes over the end and how far down
  glassZ: 6.3, glassThick: 0.85, ringW: 0.4,    // [E] height and thickness; [R] the grey line round it
  // --- dial and hands
  dialZ: 4.3, printZ: 4.32,                      // [E]
  hourZ: 4.62, minuteZ: 4.88, capZ: 5.12,        // [E] undersides of the hands and top of the pin
  hourLen: 4.43, minuteLen: 6.73, hubR: 0.89, handW: 0.72,   // [R]
  hubX: 0, hubY: 0,     // [R] the pictures put it 0.2 low: the tilt of the photograph
  // --- back and crown
  plateHalfX: 10.34, plateHalfY: 11.05, plateR: 0.35, plateThick: 0.85,   // [R] camera solve
  screwX: 9.2, screwY: 9.9, screwR: 0.55,     // [R]
  medalR: 6.2, medalBorder: 0.95,               // [R] the sunk round picture and its ribbed border
  crownX0: 11.35, crownIn: 10.75, crownX1: 13.55, crownR: 1.45, crownZ: 2.4,   // [R] coin edge and a low dome with a raised H
};

const strap = {
  // the wrist it is closed for. Hermès gives this size 6.1 to 6.7 in, 155 to 170 mm [M]
  girth: 165, wide: 1.2, top: 0.25, nTop: 3.3, nBelow: 2.5,       // [E] the rest is its shape: how much wider than deep, how flat
  barY: 14.7, barZ: 2.2, barDrop: 1.2, barLean: 30,               // [E] the bar between the lugs, and where the strap leaves it
  half0: 6.95, half1: 6, taper: 62, thick0: 2.1, thick1: 1.8,     // [P] 14 to 12 mm; thickness [R] from the edge in the side pictures
  caseHalf: 11.5, gap: 0.7, even: 0.35, straight: 6,              // [R] the second turn lies this far beside the case; [E] how it gets there
  pinLoop: 2.6, foldA: 8, fall: 11,                               // [R] the buckle's pin and the leather folded round it, and how the long piece goes over them
  barA: 8.6, railA: 14.6, tongueA: 4.2,                           // [R] from the pin to the cross bar, to the front rail; from the bar back to the hole
  holeStep: 5.3,                                                  // [R] two stitches and a bit
  single: { pin: 54, tail: 25, holes: 6, holeAt: 4 },             // [R] where the pin is along the wrist, how far the point goes past it; the last hole is 24 from the point
  double: { pin: 88, tail: 30.3, holes: 6, holeAt: 3 },           // [R]
};

// The bracelet, W403520WW00 and W060115WW00. [R] is read on their front pictures; how thick it is and how the clasp lies cannot be seen there.
const links = {
  CHAIN: {
    pitch: 6.9, first: 4.1,                    // [R] from link to link in one row, as W403520WW00 shows it least tilted (6.7 and more); from the spring bar to the first pin
    barY: 14.85, barZ: 2.2,                    // [R], [E]
    up: 1.3, down: 1.3,                        // [E] the links above and below the line of the pins
    steps: 41,                                 // [E] closes round a wrist of 163 mm; Hermès gives 155 to 170 [M]
    lid: 4, maxTurn: 24,                       // [E] steps either side of the middle that lie on the clasp's blades
    rows: { middle: 1.3, between: [1.3, 4.2], outer: [4.2, 6.95] },     // [R] x of the rows' edges
  },
};

export const size = sizeOf({ D, strap, links, over: { across: 23 } });
export const checkDims = size.checkDims;
