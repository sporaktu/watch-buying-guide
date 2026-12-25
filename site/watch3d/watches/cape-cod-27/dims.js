// Every measurement of the Cape Cod Mini, 27 mm, in mm. No three.js in here, so node can load it for checks.
// [M] Hermès, [R] measured on Hermès's own pictures (research/watch3d/cape-cod.md says which), [P] a dealer's figure, [E] estimate.
// Hermès calls this size 27 mm "lug to lug" and 21 mm wide. On its own pictures the case is 21 wide and 30.6 from tip to tip.
import { sizeOf } from '../../families/cape-cod/size.js';

const D = {
  // --- seen from the front
  half: 10.5,           // [M] 21 across, the rails' outer edges
  creaseX: 9.05,        // [R] the dark line between a rail and the body
  railBendY: 8.4,       // [R] the rails are straight up to here
  lug: [[10.5, 10.2], [10.35, 11.35], [10.0, 12.4], [9.42, 13.4], [8.6, 14.2], [7.7, 14.85], [6.5, 15.28]],   // [R] a lug's outline to its tip, x y
  gapX: 6.45,           // [R] inner edge of a lug
  gapY: 12.3, gapChamfer: 1.35, gapChamferY: 10.95,  // [R] below y 12.3 that edge swings out to x 7.8 at the body
  bodyY: 10.6,          // [R] ends of the body: it is square
  stubHalf: 1.3, stubY: 12.8, stubFace: 0.6,     // [R] the stub in the middle of each end: half its width, how far it reaches, half its flat middle face
  openHalfX: 8.14, openHalfY: 8.2, openR: 1.2,  // [R] the crystal's outer edge
  grooveOut: 0.18,      // [R] a fine line round it, this far outside
  dialHalfX: 7.5, dialHalfY: 7.6, dialR: 0.8,    // [R] what is seen of the dial
  // --- heights
  railTop: [[0, 6.0], [2.4, 5.97], [6.2, 5.6], [9.2, 5.1], [12, 4.2], [14.1, 2.65], [15.0, 1.4], [15.6, 0.4]],    // [P] 6 mm thick; the curve is the Small's, to this length
  railUnder: [[0, 3.35], [5.5, 2.9], [7.8, 2.5], [9.2, 2.2], [11.2, 1.8], [12.9, 1.2], [14.8, 0.5], [15.6, 0.3]],   // [E] so too
  flankZ: 0.75,         // [E] the bulging side of the body under the crease ends here, over the back plate
  faceZ: 5.55, faceR: 78, faceEndY: 9.0, endDrop: 2.0,    // [E] the body's face: its height, its arch, where it goes over the end and how far down
  glassZ: 5.6, glassThick: 0.8, ringW: 0.24,     // [E] height and thickness; [R] the grey line round it
  // --- dial and hands
  dialZ: 3.7, printZ: 3.72,                      // [E]
  hourZ: 4.05, minuteZ: 4.29, capZ: 4.5,         // [E] undersides of the hands and top of the pin
  hourLen: 4.4, minuteLen: 6.3, hubR: 0.93, handW: 0.45,     // [R]
  hubX: 0, hubY: 0,
  // --- back and crown
  plateHalfX: 9.44, plateHalfY: 10.55, plateR: 0.35, plateThick: 0.75,   // [E] the Small's, to this size
  screwX: 8.4, screwY: 9.45, screwR: 0.5,         // [E]
  medalR: 5.66, medalBorder: 0.87,                // [E]
  crownX0: 10.35, crownIn: 9.8, crownX1: 12.3, crownR: 1.5, crownZ: 2.35,    // [R] coin edge and a low dome with a raised H
};

const strap = {
  // the wrist it is closed for. Hermès gives this size 5.5 to 6.5 in, 140 to 165 mm [M]
  girth: 153, wide: 1.2, top: 0.25, nTop: 3.3, nBelow: 2.5,       // [E] the rest is its shape: how much wider than deep, how flat
  barY: 13.75, barZ: 2.05, barDrop: 1.2, barLean: 30,             // [E] the bar between the lugs, and where the strap leaves it
  half0: 6.25, half1: 5.2, taper: 58, thick0: 2.0, thick1: 1.7,   // [R] 12.5 wide between the lugs; [E] at the buckle
  caseHalf: 10.5, gap: 0.7, even: 0.35, straight: 6,              // [E] how the second turn lies beside the case
  pinLoop: 2.4, foldA: 7.4, fall: 10.5,                           // [E] the buckle's pin and the leather folded round it, and how the long piece goes over them
  barA: 7.8, railA: 13.2, tongueA: 3.8,                           // [E] from the pin to the cross bar, to the front rail; from the bar back to the hole
  holeStep: 5.3,                                                  // [E] as on the Small
  single: { pin: 50, tail: 24.5, holes: 6, holeAt: 4 },            // [E] as on the Small, on this size's wrist
  double: { pin: 82, tail: 29.5, holes: 6, holeAt: 3 },            // [E]
};

export const size = sizeOf({ D, strap, over: { across: 21 } });
export const checkDims = size.checkDims;
