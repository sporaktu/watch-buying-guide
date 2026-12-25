// Every measurement of the Cape Cod 41 mm in steel, in mm. No three.js in here, so node can load it for checks.
// [M] Hermès, [R] measured on Hermès's own pictures (research/watch3d/cape-cod.md says which), [P] a dealer's or magazine's figure, [E] estimate.
// Hermès calls this size 41 mm "lug to lug" and 33 mm wide. On its own pictures the case is 33 wide and 46.2 from tip to tip.
import { sizeOf } from '../../families/cape-cod/size.js';

const D = {
  // --- seen from the front
  half: 16.5,           // [M] 33 across, the rails' outer edges
  creaseX: 14.5,        // [R] the dark line between a rail and the body
  railBendY: 14.2,      // [R] the rails are straight up to here
  lug: [[16.5, 16.2], [16.33, 17.8], [15.95, 19.1], [15.45, 20.15], [14.6, 21.2], [13.2, 22.3], [11.05, 23.1]],   // [R] a lug's outline to its tip, x y
  gapX: 10.95,          // [R] inner edge of a lug
  gapY: 18.9, gapChamfer: 1.75, gapChamferY: 16.6,   // [R] below y 18.9 that edge swings out to x 12.7 at the body
  bodyY: 16.4,          // [R] ends of the body: it is square
  stubHalf: 1.7, stubY: 19.2, stubFace: 0.95,    // [R] the stub in the middle of each end: half its width, how far it reaches, half its flat middle face
  openHalfX: 13.15, openHalfY: 13.5, openR: 1.75,     // [R] the crystal's outer edge
  grooveOut: 0.24,      // [R] a fine line round it, this far outside
  dialHalfX: 12.55, dialHalfY: 12.85, dialR: 1.0,    // [R] what is seen of the dial
  // --- heights
  railTop: [[0, 7.9], [4, 7.85], [9, 7.5], [12.5, 7.0], [14.8, 6.5], [17.6, 5.6], [20.6, 4.0], [22.5, 2.1], [23.3, 0.7]],   // [E] the Large's curve, to this size
  railUnder: [[0, 4.85], [3.4, 4.75], [7.4, 4.45], [10.7, 4.1], [14, 3.65], [16.4, 3.0], [17.7, 2.3], [19.3, 1.4], [20.9, 0.7], [23.3, 0.3]],   // [E] so too
  flankZ: 0.75,         // [E] the bulging side of the body under the crease ends here, over the back plate
  faceZ: 7.35, faceR: 135, faceEndY: 14.4, endDrop: 2.6,   // [E] the body's face: its height, its arch, where it goes over the end and how far down
  glassZ: 7.4, glassThick: 0.85, ringW: 0.42,      // [E] height and thickness; [R] the grey line round it
  // --- dial and hands
  dialZ: 4.85, printZ: 4.87,                     // [E]
  hourZ: 5.2, minuteZ: 5.48, secondsZ: 5.74, capZ: 5.96,   // [E] undersides of the hands and top of the pin
  hourLen: 7.75, minuteLen: 11.2, secondsLen: 11.6, secondsTail: 1.6, hubR: 1.15, handW: 0.7,   // [R]
  hubX: 0, hubY: 0,
  // --- back and crown
  plateHalfX: 13.4, plateHalfY: 15.95, plateR: 1.0, plateThick: 0.75,    // [E] the Large's, to this size
  screwX: 12.0, screwY: 14.55, screwR: 0.62,     // [E]
  medalR: 6.9, medalBorder: 1.03,                // [E]
  crownX0: 16.35, crownIn: 15.4, crownX1: 18.85, crownR: 2.4, crownZ: 3.0,    // [R] coin edge and a low dome with a raised H
};

const strap = {
  // the wrist it is closed for. Hermès gives this size 6.5 to 7.5 in, 165 to 190 mm [M]
  girth: 180, wide: 1.2, top: 0.25, nTop: 3.3, nBelow: 2.5,       // [E] the rest is its shape: how much wider than deep, how flat
  barY: 20.55, barZ: 2.4, barDrop: 1.2, barLean: 34,              // [E] the bar between the lugs, and where the strap leaves it
  half0: 10.55, half1: 9, taper: 74, thick0: 2.3, thick1: 2.0,    // [R] 21.1 wide between the lugs; [E] at the buckle
  caseHalf: 16.5, gap: 0.7, even: 0.35, straight: 6,              // [E] this size is sold with a single turn only
  pinLoop: 2.9, foldA: 9.4, fall: 12.5,                           // [E] the buckle's pin and the leather folded round it, and how the long piece goes over them
  barA: 10.7, railA: 18.3, tongueA: 5.4,                          // [E] from the pin to the cross bar, to the front rail; from the bar back to the hole
  holeStep: 5.3,                                                  // [E] as on the Small
  single: { pin: 58, tail: 26, holes: 6, holeAt: 4 },              // [E] as on the Small, on this size's wrist
  double: { pin: 97, tail: 33, holes: 6, holeAt: 3 },              // [E]
};

// The automatics are deeper: a movement 3.9 mm thick, and a window in the back that stands 0.9 out of its plate. z 0 is that window.
const DEEP = {
  dialZ: 6.8, printZ: 6.82, hourZ: 7.2, minuteZ: 7.5, secondsZ: 7.78, capZ: 8.0,     // [E]
  plateZ: 0.9, plateFaceX: 13.3, plateFaceY: 14.0,                  // [E], [R] the plate's brushed face, and the wide bevel round it
  plateHalfX: 14.4, plateHalfY: 16.45, plateThick: 2.0,             // [R] out to here; [E] up to here
  screwX: 12.7, screwY: 15.3, screwZ: 1.6,                          // [R] the screws lie in the corners of that bevel
  crownR: 2.8, crownX1: 19.6,                                       // [R]
};
const deep = {
  // in steel: no picture shows its side or its back, so the heights are the quartz case's, 2.1 mm higher, and the back is the titanium one's
  waffle: { D: { ...DEEP,
    railTop: [[0, 10], [4, 9.95], [9, 9.6], [12.5, 9.15], [14.8, 8.6], [17.6, 7.5], [20.6, 5.6], [22.5, 3.4], [23.3, 1.7]],   // [E]
    railUnder: [[0, 6.6], [3.4, 6.5], [7.4, 6.2], [10.7, 5.8], [14, 5.2], [16.4, 4.4], [17.7, 3.6], [19.3, 2.5], [20.9, 1.6], [23.3, 0.9]],   // [E]
    flankZ: 1.9, faceZ: 9.45, glassZ: 9.5, glassThick: 0.9, crownZ: 4.2, secondsLen: 11.3,             // [E]
  }, strap: { barZ: 3.1 }, case: { END: { out: 0.14, high: 3.0, low: 1.95, r: 0.05 } } },      // [E] the steps under the ends clear the back's bevel
  // in titanium: 10.36 mm in all [M, by the press]. The case is solved from five press photographs at once, good to 0.25 mm: its top is
  // 8.8 over the plate's face. What is left is the window behind and the crystal in front [E]
  anthracite: { D: { ...DEEP, flush: true,                          // rails and body are one surface
    railTop: [[0, 9.85], [5, 9.7], [10, 9.26], [13, 8.8], [16.4, 8.08], [19.4, 7.2], [23, 5.74]],      // [R]
    railUnder: [[0, 5.4], [10, 4.6], [15, 3.6], [17, 2.8], [21, 2.8], [22, 3.6], [23, 4.2]],           // [R]
    openHalfX: 12.52, openHalfY: 12.59, openR: 1.5, dialHalfX: 12.44, dialHalfY: 12.51, dialR: 1.4, ringW: 0.12,      // [R] a smaller opening, a bright bevel round it
    flankZ: 2.9, faceZ: 9.85, faceR: 89, glassZ: 10.36, glassThick: 1.3, crownZ: 4.0, secondsLen: 11,                  // [R], the glass [E]
  }, strap: { barY: 20.95, barZ: 3.6 } },                           // [R]
};

export const size = sizeOf({ D, strap, deep, over: { across: 33 } });
export const checkDims = size.checkDims;
