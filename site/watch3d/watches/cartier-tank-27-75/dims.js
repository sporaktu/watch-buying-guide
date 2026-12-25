// Measures of the Cartier Tank 27.75 mm wide, in mm. Sources: research/watch3d/cartier-tank.md.
// [M] the maker's page; [R] read off one of the maker's own 2048 px pictures; [E] estimate, chosen so that the parts fit.
//   WGTA0346: front 21.48 px a mm (middle 1021, 942.5), side 20.3; WGTA0357 and WGTA0373 are the same watch in other metals
// Axes and the zero of z: families/tank/size.js.
import { sizeOf } from '../../families/tank/size.js';

/** The Tank Louis Cartier, large, automatic: flanks rounded to the front and to the back, a cambered crystal, a deep cushion of a back. */
const WOUND = {
  flank: 'round', outerX: 13.875, endY: 19.05,     // [M]
  innerX: 10.45, cornerR: 3.3, bodyY: 14.7, bezelX: 10.4, bezelY: 12.95, bezelR: 0.15, openX: 10.0, openY: 12.5, openR: 0.45,     // [R] front
  shoulderZ: 3.7, brancardTop: 5.1, innerTopZ: 5.0, barTopZ: 4.75, barEdgeZ: 3.7, bezelTop: 4.95, glassEdge: 5.2, glassTop: 6.05, glassT: 1.15, backEdgeZ: -0.9, backZ: -2.13,   // [M] 8.18 over all; [R] side
  sideScrewY: 10.5, sideScrewZ: 1.8, sideScrewR: 0.75,
  backX: 12.9, backY: 14.7, backR: 0.9, backBevel: 3.6, backScrewR: 0.75, backScrews: [[11.9, 13.4], [11.9, 5.15]],     // [R] WGTA0346-4, -5
  crownZ: 2.3, crownR: 2.25, crownBeads: 16, crownX0: 14.18, crownX1: 14.98, crownX2: 16.55, crownX3: 18.33, coneR0: 1.9, coneR1: 1.5, stoneR: 1.33,
  barY: 16.7, barZ: 2.0, barR: 0.75,
  dialTop: 2.85, dialT: 0.4, trackInX: 4.9, trackInY: 6.55, trackOutX: 5.55, trackOutY: 7.2, numX: 9.15, numY: 11.0, numInX: 6.55, numInY: 8.3,
  hourL: 5.4, minuteL: 8.4, hourW: 1.0, minuteW: 0.82, hubR: 1.0, pinR: 0.28, hourZ: 3.27, minuteZ: 3.6, handT: 0.2, pinTop: 4.0,
};

const STRAP = {
  half: 89.5, shape: [[0, -23], [6.1, -26], [10.2, -32], [14.2, -44], [18.3, -53], [22.4, -62], [26.4, -69], [30.5, -77], [34.6, -86], [38.6, -95], [42.7, -104], [46.8, -113], [50.8, -123], [54.9, -132], [59, -140], [63, -148], [67.1, -155], [71.2, -161], [75.3, -167], [79.3, -172], [83.4, -177], [89.5, -180]],
  width: 20.7, end: 16.2, taper0: 8, taper: 72,
  top: 1.75, under: 1.45, endTop: 0.95, endUnder: 0.85, pad0: 6, pad1: 52,
  uP: 86.7, long: 117.3, tip: 9.5, gap: 0.08, foldR: 1.15, pivotR: 0.55,
  frame0: 9.0, frame1: 12.0,
  holes: 7, inUse: 5, holeAt: 5.6, holePitch: 6.6, holeR: 0.75,
  loops: [7.9, 16.8], loopW: 5.4, loopT: 1.5, stitchIn: 1.35, stitch: 3.4, stitchAt: 5.5,
};

export const size = sizeOf({
  wound: { D: WOUND, over: { across: 27.75, long: 38.1, thick: 8.18 }, strap: STRAP },
});
