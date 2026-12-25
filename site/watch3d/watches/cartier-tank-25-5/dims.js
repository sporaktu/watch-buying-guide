// Measures of the Cartier Tank 25.5 mm wide, in mm. Sources: research/watch3d/cartier-tank.md.
// [M] the maker's page; [R] read off one of the maker's own 2048 px pictures; [E] estimate, chosen so that the parts fit.
//   must   WSTA0106: front 22.8 px a mm, macro 82.5, side 21.9; WSTA0136 and WSTA0138 (strap): front 22.8, side 22.25
//   The side picture shows 6.4 mm over all where the maker states 6.6: heights read off it are stretched by 1.03.
// Axes and the zero of z: families/tank/size.js.
import { sizeOf } from '../../families/tank/size.js';

/** The Tank Must, large. */
const MUST = {
  // --- case, seen from the front [R] unless marked
  outerX: 12.75, endY: 16.85,          // [M] half of 25.5 and of 33.7
  innerX: 9.6, cornerR: 2.55,          // the brancards' inner faces; the round of their outer corners
  bodyY: 12.85,                        // the brushed bars end here; behind them the body falls straight down
  bezelX: 9.55, bezelY: 11.4, bezelR: 0.15,   // the frame round the crystal, its outer edge and corners
  openX: 9.1, openY: 10.75, openR: 0.42,      // what is seen of the dial
  // --- heights [R] side
  shoulderZ: 3.75, brancardTop: 5.1, innerTopZ: 5.0,   // a flank is flat up to the shoulder, then a dome over to the inner edge
  barTopZ: 4.75, barEdgeZ: 3.7,        // the brushed bar beside the frame and at its outer edge, a gentle round between [E]
  bezelTop: 4.85, glassTop: 5.4, glassT: 1.0,  // [R] the crystal stands 0.3 over the brancards; [E] thickness
  backEdgeZ: -0.6, backZ: -1.2,        // the back plate's upright edge, then a wide shallow bevel
  // --- screws through the flanks [R] side
  sideScrewY: 8.63, sideScrewZ: 1.95, sideScrewR: 0.73,
  // --- back plate [R] the rose gold one from straight behind (43.4 px a mm), the steel ones aslant
  backX: 11.95, backY: 12.85, backR: 1.0, backBevel: 1.87, backScrewX: 10.94, backScrewY: 11.75, backScrewR: 0.73,
  // --- crown [R] front, side: collar, ring of beads, cone, stone
  crownZ: 1.68, crownR: 2.55, crownBeads: 16, crownX0: 13.0, crownX1: 14.05, crownX2: 14.93, crownX3: 16.84, coneR0: 2.1, coneR1: 1.45, stoneR: 1.36,
  // --- the bar that holds the band, between the ends of the brancards
  barY: 14.6, barZ: 2.0, barR: 0.75,   // [R] side, back
  // --- dial [R] front and macro; from the hands' middle, which is the dial's
  dialTop: 2.9, dialT: 0.4,            // [E]
  trackInX: 4.3, trackInY: 5.6, trackOutX: 4.93, trackOutY: 6.25,   // the minute track's two frames
  numX: 8.2, numY: 9.6, numInX: 5.72, numInY: 6.98,                 // the numerals stand between these two frames
  // --- hands [R] front, macro; heights [E]
  hourL: 5.48, minuteL: 7.46, hourW: 0.95, minuteW: 0.78, hubR: 0.97, pinR: 0.26, hourZ: 3.32, minuteZ: 3.66, handT: 0.2, pinTop: 4.05,
};

/** The bracelet [R]: 15 H links round the loop, seven with screws on the 12 side, one in the middle with a hole, seven plain ones. */
const BRACELET = {
  links: 15, pinH: 6.55, pinPlate: 4.2, end: 5.45, endHeading: -32.8,
  headings: [-33.1, -54.4, -77.9, -104.9, -128.7, -149.4, -166.6, -180],
  width: 18.9, plateW: 12.3, padW: 3.1, padL: 10.0, padT: 3.1, plateL: 7.35, barL: 2.6,
};

/** The strap [R] fronts and side; lengths follow from where the buckle and the loops lie. */
const STRAP = {
  half: 86, shape: [[0, -19], [6.4, -21], [10, -31], [13.6, -38], [17.4, -43], [21.2, -53], [25, -66], [28.8, -72], [32.6, -82], [38.2, -93], [44, -105], [47.8, -115], [51.5, -124], [55.2, -131], [58.8, -139], [62.4, -146], [65.8, -153], [69, -159], [72.4, -165], [75.5, -170], [81, -177], [86, -180]],
  width: 19.05, end: 16.2, taper0: 8, taper: 72,
  top: 1.75, under: 1.45, endTop: 0.95, endUnder: 0.85, pad0: 6, pad1: 52,
  uP: 83.2, long: 113.8, tip: 9.5, gap: 0.08, foldR: 1.15, pivotR: 0.55,
  frame0: 9.0, frame1: 12.0,
  holes: 7, inUse: 5, holeAt: 5.6, holePitch: 6.6, holeR: 0.75,
  loops: [7.9, 16.8], loopW: 5.4, loopT: 1.5, stitchIn: 1.35, stitch: 3.4, stitchAt: 5.5,
};

export const size = sizeOf({
  must: { D: MUST, over: { across: 25.5, long: 33.7, thick: 6.6 }, bracelet: BRACELET, strap: STRAP },
});
