// Every measurement of the Cape Cod Large, 37 mm, in mm. No three.js in here, so node can load it for checks.
// [M] Hermès, [R] measured on Hermès's own pictures (research/watch3d/cape-cod.md says which), [P] a dealer's figure, [E] estimate.
// Hermès calls this size 37 mm "lug to lug" and 29 mm wide. On its own pictures the case is 29 wide and 40.7 from tip to tip.
import { sizeOf } from '../../families/cape-cod/size.js';

const D = {
  // --- seen from the front
  half: 14.5,           // [M] 29 across, the rails' outer edges
  creaseX: 12.8,        // [R] the dark line between a rail and the body
  railBendY: 12.5,      // [R] the rails are straight up to here
  lug: [[14.5, 14.3], [14.35, 15.7], [14.02, 16.85], [13.6, 17.78], [12.85, 18.72], [11.7, 19.66], [10.0, 20.35]],   // [R] a lug's outline to its tip, x y
  gapX: 9.9,            // [R] inner edge of a lug
  gapY: 17.0, gapChamfer: 1.2, gapChamferY: 14.95,   // [R] below y 17 that edge swings out to x 11.1 at the body
  bodyY: 14.75,         // [R] ends of the body: it is square
  stubHalf: 1.75, stubY: 17.0, stubFace: 0.9,    // [R] the stub in the middle of each end: half its width, how far it reaches, half its flat middle face
  openHalfX: 11.2, openHalfY: 11.2, openR: 1.53,   // [R] the crystal's outer edge
  grooveOut: 0.22,      // [R] a fine line round it, this far outside
  dialHalfX: 10.65, dialHalfY: 10.65, dialR: 0.95,   // [R] what is seen of the dial
  // --- heights
  railTop: [[0, 7.0], [3.6, 6.95], [8, 6.65], [11, 6.2], [13, 5.8], [15.5, 5.0], [18.2, 3.6], [19.9, 1.9], [20.6, 0.6]],    // [R] camera solve
  railUnder: [[0, 4.3], [3, 4.2], [6.5, 3.95], [9.4, 3.65], [12.3, 3.25], [14.5, 2.65], [15.6, 2.0], [17, 1.25], [18.4, 0.6], [20.6, 0.3]],   // [R] so too: the crease under the rail, then the lug's underside
  flankZ: 0.67,         // [R] the bulging side of the body under the crease ends here, over the back plate
  faceZ: 6.5, faceR: 118, faceEndY: 12.8, endDrop: 2.3,   // [E] the body's face: its height, its arch, where it goes over the end and how far down
  glassZ: 6.55, glassThick: 0.9, ringW: 0.35,    // [E] height and thickness; [R] the grey line round it
  // --- dial and hands
  dialZ: 4.15, printZ: 4.17,                     // [E]
  hourZ: 4.5, minuteZ: 4.76, secondsZ: 5.0, capZ: 5.2,    // [E] undersides of the hands and top of the pin
  hourLen: 6.44, minuteLen: 9.65, secondsLen: 8.17, secondsTail: 2.3, hubR: 1.08, handW: 0.68,   // [R]
  hubX: 0, hubY: 0,
  // --- back and crown
  plateHalfX: 11.75, plateHalfY: 14.4, plateR: 0.95, plateThick: 0.67,   // [R] camera solve: the screws at 10.47, 13.12
  screwX: 10.47, screwY: 13.12, screwR: 0.6,     // [R]
  medalR: 6.35, medalBorder: 0.95,               // [R] the sunk round picture and its ribbed border
  crownX0: 14.35, crownIn: 13.6, crownX1: 16.7, crownR: 1.99, crownZ: 2.7,    // [R] coin edge and a low dome with a raised H
};

const strap = {
  // the wrist it is closed for. Hermès gives this size 6.7 to 7.3 in, 170 to 185 mm [M]
  girth: 178, wide: 1.2, top: 0.25, nTop: 3.3, nBelow: 2.5,       // [E] the rest is its shape: how much wider than deep, how flat
  barY: 18.25, barZ: 2.3, barDrop: 1.2, barLean: 32,              // [E] the bar between the lugs, and where the strap leaves it
  half0: 9.6, half1: 8.5, taper: 72, thick0: 2.2, thick1: 1.9,    // [R] 19.4 wide between the lugs, 17 at the buckle [P]
  caseHalf: 14.5, gap: 0.7, even: 0.35, straight: 6,              // [R] the second turn lies this far beside the case; [E] how it gets there
  pinLoop: 2.8, foldA: 9, fall: 12,                               // [R] the buckle's pin and the leather folded round it, and how the long piece goes over them
  barA: 10.2, railA: 17.6, tongueA: 5.2,                          // [R] from the pin to the cross bar, to the front rail; from the bar back to the hole
  holeStep: 5.3,                                                  // [E] as on the Small
  single: { pin: 57, tail: 26, holes: 6, holeAt: 4 },              // [E] as on the Small, on this size's wrist
  double: { pin: 95, tail: 32, holes: 6, holeAt: 3 },              // [E]
};

export const size = sizeOf({ D, strap, over: { across: 29 } });
export const checkDims = size.checkDims;
