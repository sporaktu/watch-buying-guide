// Measures of the Cartier Tank 22 mm wide, in mm. Sources: research/watch3d/cartier-tank.md.
// [M] the maker's page; [R] read off one of the maker's own 2048 px pictures; [E] estimate, chosen so that the parts fit.
//   must   WSTA0107: front 24.85 px a mm, side 23.2; WSTA0135 and WSTA0137 (strap): front 24.85
//   louis  WGTA0342: front 25.05, side 45.7; wound: WGTA0010: front 25.18, back 40.3 (straight from behind), side 24.7
//   The side picture shows 6.33 mm over all where the maker states 6.6: heights read off it are stretched by 1.04.
// Axes and the zero of z: families/tank/size.js.
import { sizeOf } from '../../families/tank/size.js';

/** The Tank Must, small. Heights, crown and screws are the large one's: both sides agree within the pictures' error. */
const MUST = {
  outerX: 11, endY: 14.75,             // [M]
  innerX: 8.12, cornerR: 2.95, bodyY: 11.14, bezelX: 8.08, bezelY: 9.6, bezelR: 0.15, openX: 7.6, openY: 9.0, openR: 0.6,
  shoulderZ: 3.75, brancardTop: 5.1, innerTopZ: 5.0, barTopZ: 4.75, barEdgeZ: 3.7, bezelTop: 4.85, glassTop: 5.4, glassT: 1.0, backEdgeZ: -0.6, backZ: -1.2,
  sideScrewY: 7.1, sideScrewZ: 1.95, sideScrewR: 0.7,
  backX: 10.2, backY: 11.14, backR: 1.0, backBevel: 1.86, backScrewX: 9.2, backScrewY: 10.05, backScrewR: 0.73,
  crownZ: 1.68, crownR: 2.5, crownBeads: 16, crownX0: 11.25, crownX1: 12.25, crownX2: 13.15, crownX3: 14.97, coneR0: 2.1, coneR1: 1.45, stoneR: 1.33,
  barY: 12.85, barZ: 2.0, barR: 0.75,
  dialTop: 2.9, dialT: 0.4, trackInX: 3.91, trackInY: 5.13, trackOutX: 4.51, trackOutY: 5.75, numX: 7.06, numY: 8.28, numInX: 5.05, numInY: 6.25,
  hourL: 4.48, minuteL: 6.5, hourW: 0.86, minuteW: 0.62, hubR: 0.9, pinR: 0.25, hourZ: 3.32, minuteZ: 3.66, handT: 0.2, pinTop: 4.05,
};

/** [R] 17 H links: eight with screws, one in the middle with a hole, eight plain ones. */
const BRACELET = {
  links: 17, pinH: 5.42, pinPlate: 3.7, end: 4.52, endHeading: -32.5,
  headings: [-33.3, -50.5, -71.3, -93.7, -111.9, -130.5, -151.6, -166.6, -180],
  width: 16.05, plateW: 10.45, padW: 2.65, padL: 8.4, padT: 3.0, plateL: 6.35, barL: 2.1,
};

const STRAP = {
  half: 86, shape: [[0, -19], [6.4, -21], [10, -31], [13.6, -40], [17.4, -47], [21.2, -56], [25, -66], [28.8, -73], [32.6, -82], [38.2, -93], [44, -105], [47.8, -115], [51.5, -124], [55.2, -131], [58.8, -139], [62.4, -146], [65.8, -153], [69, -159], [72.4, -165], [75.5, -170], [81, -177], [86, -180]],
  width: 16.1, end: 14.1, taper0: 8, taper: 72,
  top: 1.6, under: 1.4, endTop: 0.95, endUnder: 0.85, pad0: 6, pad1: 52,
  uP: 83.2, long: 113.8, tip: 8.5, gap: 0.08, foldR: 1.15, pivotR: 0.55, frame0: 8.6, frame1: 11.4,
  holes: 7, inUse: 5, holeAt: 5.4, holePitch: 6.6, holeR: 0.7, loops: [7.6, 16.4], loopW: 5.0, loopT: 1.4, stitchIn: 1.3, stitch: 3.4, stitchAt: 5.5,
};

/** The Tank Louis Cartier, small, quartz: thinner than the Must, a cambered crystal, a slimmer crown, and a back plate as long and as wide as
 *  the case; z = 0 is the joint between the two. */
const LOUIS = {
  ...MUST, flank: 'joint',
  brancardTop: 4.6, innerTopZ: 4.5, shoulderZ: 3.3, barTopZ: 4.3, barEdgeZ: 3.3, bezelTop: 4.65, glassEdge: 4.8, glassTop: 5.45, glassT: 0.9,   // [M] 6.35 over all; [R] metal 5.5, crystal 0.9 over it
  backEdgeZ: -0.45, backZ: -0.9, backBevel: 0.7, backScrewX: 8.4, backScrewY: 10.2,     // [R] the mini's back (WGTA0352-5), [E] carried over to this width: none of this one is shown
  sideScrewY: 7.21, sideScrewZ: 1.4, sideScrewR: 0.7,
  crownZ: 1.57, crownR: 2.22, crownX0: 11.1, crownX1: 11.95, crownX2: 13.5, crownX3: 15.2, coneR0: 1.83, coneR1: 1.45, stoneR: 1.33,
  barZ: 1.7, dialTop: 2.7, hourZ: 3.1, minuteZ: 3.42, pinTop: 3.78,
};
/** The same, hand-wound: flanks rounded to the front and to the back, the back a cushion held by four screws. */
const WOUND = {
  ...MUST, flank: 'round',
  brancardTop: 4.95, innerTopZ: 4.85, shoulderZ: 3.6, barTopZ: 4.6, barEdgeZ: 3.6, bezelTop: 4.8, glassEdge: 5.05, glassTop: 5.57, glassT: 0.9,
  backX: 10.1, backY: 11.1, backR: 0.8, backEdgeZ: -0.5, backZ: -1.05, backBevel: 3, backScrews: [[8.96, 9.97]],     // [R] WGTA0010-7
  sideScrewY: 7.2, sideScrewZ: 1.8, sideScrewR: 0.75,
  crownZ: 1.6, crownR: 2.22, crownX0: 11.1, crownX1: 11.95, crownX2: 13.45, crownX3: 15.2, coneR0: 1.83, coneR1: 1.45, stoneR: 1.33,
  dialTop: 2.75, hourZ: 3.15, minuteZ: 3.47, pinTop: 3.85,
};

export const size = sizeOf({
  must: { D: MUST, over: { across: 22, long: 29.5, thick: 6.6 }, bracelet: BRACELET, strap: STRAP },
  louis: { D: LOUIS, over: { across: 22, long: 29.5, thick: 6.35 }, strap: STRAP },
  wound: { D: WOUND, over: { across: 22, long: 29.5, thick: 6.62 }, strap: STRAP },
});
