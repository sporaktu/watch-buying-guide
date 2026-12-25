// Measures of the Cartier Tank 31 mm wide, in mm. Sources: research/watch3d/cartier-tank.md.
// [M] the maker's page; [R] read off one of the maker's own 2048 px pictures; [E] estimate, chosen so that the parts fit.
//   WSTA0053: front 23.03 px a mm (middle 1005, 1011), side 20.15; WSTA0141 (strap)
// Axes and the zero of z: families/tank/size.js.
import { sizeOf } from '../../families/tank/size.js';

/** The Tank Must, extra-large, automatic: a date at 6, seconds from the middle, and a back with a wide bevel that eight screws hold. */
const MUST = {
  outerX: 15.5, endY: 20.5,            // [M]
  innerX: 11.7, cornerR: 4.0, bodyY: 16.0, bezelX: 11.65, bezelY: 14.3, bezelR: 0.15, openX: 11.1, openY: 13.7, openR: 0.5,     // [R] front
  shoulderZ: 5.0, brancardTop: 6.15, innerTopZ: 6.0, barTopZ: 5.75, barEdgeZ: 4.6, bezelTop: 5.85, glassTop: 6.4, glassT: 1.0, backEdgeZ: -0.65, backZ: -1.97,   // [M] 8.37 over all; [R] side
  sideScrewY: 10.9, sideScrewZ: 2.4, sideScrewR: 0.7,
  back: 'bevel', backX: 14.0, backY: 16.9, backR: 0.9, backBevel: 3.35, backScrewR: 0.7, backScrews: [[12.9, 9.0], [6.7, 15.75]],     // [R] side; WSTA0053-5 flattened
  crownZ: 1.8, crownR: 2.75, crownBeads: 16, crownBead: 'round', crownX0: 16.2, crownX1: 17.18, crownX2: 18.0, crownX3: 19.95, footR: 1.84, coneR0: 2.41, coneR1: 1.74, stoneR: 1.49,   // [R] front, and the macro WSTA0141-3 at 68.8 px a mm: domed studs on a band (coneR0), a back cone from footR, a hollow flare down to coneR1
  barY: 18.1, barZ: 2.4, barR: 0.75,
  dialTop: 3.4, dialT: 0.4, trackInX: 5.15, trackInY: 7.2, trackOutX: 6.0, trackOutY: 8.0, numX: 9.85, numY: 12.05, numInX: 7.0, numInY: 9.0,
  dateY: -10.1, dateW: 1.9, dateH: 2.6, dateFrameW: 2.6, dateFrameH: 3.2,
  hourL: 7.0, minuteL: 10.0, hourW: 1.1, minuteW: 0.9, hubR: 1.1, pinR: 0.3, hourZ: 3.8, minuteZ: 4.12, handT: 0.18, secondsZ: 4.45, secondsL: 10.0, secondsTail: 2.9, pinTop: 4.75,
};

/** The bracelet [R] WSTA0053-4, solved from its screws (pins 7.19 to 7.22 apart, plates 4.41 to 4.46): 15 H links, as on the 25.5 mm one. */
const BRACELET = {
  links: 15, pinH: 7.2, pinPlate: 4.37, end: 5.35, endHeading: -38.9,     // fitted to the rims of all 14 screws: 0.15 off in the mean, 0.28 at most
  headings: [-40.1, -61.2, -82.2, -103.8, -126, -148.6, -167.5, -180],
  width: 23.0, plateW: 15.4, padW: 3.6, padL: 10.95, padT: 3.35, plateL: 8.0, barL: 2.9,
  link: { down: 0.448, cornerIn: 0.37, crown: 0.06, holeV: -0.6 },        // where a link differs from the 25.5's (LINK in families/tank/bracelet.js): 1.5 under the pins
};

/** The strap [R] WSTA0141, on a folding buckle; the path round the wrist, the holes and the tip are in families/tank/band-fold.js. */
const STRAP = {
  width: 23.0, end: 18.2, taper0: 8, taper: 72,
  top: 1.75, under: 1.45, endTop: 0.95, endUnder: 0.85, pad0: 6, pad1: 44,
  foldR: 1.15, stitchIn: 1.35, stitch: 3.4, stitchAt: 5.5,
};

export const size = sizeOf({
  must: { D: MUST, over: { across: 31, long: 41, thick: 8.37 }, bracelet: BRACELET, strap: STRAP, buckle: 'folding' },
});
