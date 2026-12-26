// Shared dimensions of the Land-Dweller 40 (ref. 127334-0001), mm. Where each figure comes from: research/watch3d/land-dweller.md.
// Marks: [M] the maker's words, [P] press, [R] read off a named picture, [E] estimate.
// Pictures, all Rolex's own renders: F the front (45.81 px a mm, seen 7.8 degrees below square on), S the side view from the crown side,
// L the whole watch side-on with its bracelet closed, B the band's back. F and S were read through their solved cameras.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case at 3 o'clock.
//
// Every part file (site/watch3d/families/land-dweller/) reads its sizes from here, so that parts built separately meet. Where two parts meet,
// the figure on the seam is here and neither part invents its own.
import { sizeOf } from '../../families/land-dweller/size.js';

const D = {
  // --- the case (case.js): one piece, its ends bent down into the bracelet ---
  plan: [[0, 20.02], [2, 19.92], [4, 19.6], [6, 19.12], [8, 18.52], [10, 17.82], [12, 17.05], [14, 16.27], [16, 15.55], [18, 14.86], [20, 14.18], [22, 13.52], [24.4, 12.72]],   // [R] F: outer face, half width at |y|
  caseTop: 4.35,        // [R] S: the flat satin top under and beside the bezel
  breakY: 19.9,         // [R] F and S: where it breaks, straight across, and runs down...
  endSlope: 41.7,       // [R] S: ...this steeply, degrees...
  endY: 23.95,          // [R] F and S: ...to its end edge; tip to tip 47.9 (the press gives 46.5, measured lower down)
  chamferWide: (y) => 0.62 + 0.18 * Math.min(1, Math.max(0, (y - 17) / 5)),   // [R] F: the polished chamfer, seen from above
  chamferDeep: 0.5,     // [R] S: and how far it falls
  under: [[0, 0], [16, 0], [18, -0.02], [18.7, -0.1], [19.6, -0.34], [20.5, -0.67], [21.4, -1.14], [22.1, -1.6]],   // [R] S: the flank's lower edge
  notchX: 4.95,         // [R] F: half width of the notch at 12 and 6 that takes the three inner rows
  openR: 17.2,          // [E] the hole through the case, for movement and dial
  // --- where the band begins (band.js): the middle of the seam between the case's end and the first outer link, on the pins' line ---
  endJoint: [23.28, -0.87],   // [R] S, from the end's edge and the links' thickness
  // --- bezel (bezel.js): all above the case top ---
  bezelZ0: 4.39,        // [R] S: its underside
  bezelR: 19.9,         // [R] F and S: the smooth rim under the flutes...
  bezelRimZ: 4.74,      // [R] S: ...upright to here, then sloping in to the flutes' foot...
  bezelEdgeR: 19.68,    // [R] F and S: ...where the flutes begin...
  bezelEdgeZ: 5.39,     // [R] S
  bezelCrestR: 17.95,   // [R] S: ...and rise to their crest...
  bezelTop: 6.72,       // [R] S
  bezelTipR: 17.42,     // [R] F: ...whose inner ends point in to here in the valleys and out to 17.75 at the ridges: a zigzag, with a cone falling in below it
  flutes: 60,           // [R] F, counted; [P] 60
  // --- crystal (crystal.js) and the Cyclops (lens.js) ---
  glassR: 17.0,         // [R] S and F
  glassEdgeZ: 6.83,     // [R] S: its edge stands free above here
  glassFlatR: 16.75,    // [R] S: the small round at its top edge begins here
  glassTop: 7.5,        // [R] S: flat
  glassUnder: 6.4,      // [E]
  lensX: 10.4,          // [R] F: the Cyclops' centre on the 3 o'clock axis
  lensHalfX: 3.69,      // [R] F: a round lens of this radius...
  lensHalfY: 2.87,      // [R] F and S: ...cut off flat toward 12 and 6
  lensWall: 0.3,        // [R] S: its upright side
  lensRise: 0.85,       // [R] S: its middle above the crystal
  glassIndex: 1.77,     // [E] sapphire
  lensF: 5.9,           // [E] the dial builder sets it so that the date reads as large as on F
  lensDeep: 0.35,       // [E] seen aslant, the image lies this share of its depth
  // --- dial (dial.js) and hands (hands.js): heights ---
  dialZ: 4.72,          // [R] F: the top of the honeycomb's cells; the tick ring round it lies a little higher
  ringZ: 4.95,          // [R] F: the flat outer ring with the minute ticks (the lines of sight through the sapphire counted)
  ringR0: 14.42,        // [R] F: the ring's inner edge...
  ringR1: 16.42,        // [R] F: ...and its outer one, where the rehaut starts
  rehautR: 16.95,       // [R] F: the rehaut's top edge, against the crystal's gasket
  rehautZ: 6.3,         // [E]
  markerTop: 5.12,      // [E] tops of the applied markers, the 6, the 9 and the coronet
  hourZ: 5.36, minuteZ: 5.62, secondsZ: 5.88, capZ: 6.14,     // [E] the top of each hand, in the order they are stacked
  // --- back (back.js): everything below z = 0 inside backR ---
  backR: 18.19,         // [R] S: the back's outer edge, at backStepZ; above it runs straight up into the case
  backStepZ: -1.17,     // [R] S
  backR1: 17.51,        // [R] S: a rounded shoulder in to here...
  backR1Z: -1.48,       // [R] S
  backToothR1: 16.97,   // [R] S: the toothed ring for the opening tool lies between these two...
  backToothR0: 16.05,   // [R] the dealer's square-on picture
  backToothZ: -2.09,    // [R] S: ...its outer edge at this height
  backZ: -2.2,          // [R] S: the lowest point, the ring round the glass
  backGlassR: 15.75,    // [R] the glass inside the ring
  backGlassZ: -2.12,    // [E] its outer face
  backGlassIn: -1.35,   // [E] its inner face
  // --- the movement (movement.js) ---
  moveR: 15.3,          // [R] the dealer's square-on picture: the rotor's outer edge. The rotor is wider here than on the 36; everything under it is one size
  moveZ0: -1.15,        // [E] its lowest face, the rotor's
  moveZ1: 3.5,          // [E] and its top, under the dial
  // --- crown (crown.js), on the +X axis ---
  crownZ: 1.92,         // [R] S
  crownR: 3.0,          // [R] S and F: over the teeth
  crownCapR: 2.52,      // [R] S: the smooth end face inside them
  crownX0: 20.12,       // [R] F: the toothed body from here...
  crownX1: 22.5,        // [R] F: ...to its end face; the coronet stands 0.2 on it
  // --- the band (band.js, bracelet.js, clasp.js) ---
  links: 23,            // [R] L, counted: outer links from the case at 12 round to the case at 6
  pitch: 6.75,          // [R] L: from one outer link to the next, the mean of 23
  bandHalf: { case: 12.72, clasp: 8.8, over: 32 },      // [R] F and B: half width where it leaves the case and round the clasp, and how far along it narrows
  innerHalf: { case: 4.85, clasp: 4.5, over: 45 },      // [R] F and B: the same for the three polished rows together
  middleShare: 0.342,   // [R] F: the middle row's share of them
  rowGap: 0.05,         // [E] a hairline between two rows
};

/** This size, for the part files. over: what it measures over all, which the heights and widths above must add up to. */
export const size = sizeOf({ D, over: { thick: 9.7, across: 40.04, lugToLug: 47.9 } });
