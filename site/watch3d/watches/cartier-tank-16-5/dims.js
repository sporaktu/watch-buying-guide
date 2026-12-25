// Measures of the Cartier Tank 16.5 mm wide, in mm. Sources: research/watch3d/cartier-tank.md.
// [M] the maker's page; [R] read off one of the maker's own 2048 px pictures; [E] estimate, chosen so that the parts fit.
//   WGTA0352: front 25.03 px a mm (middle 1030.5, 922), side and back aslant; WGTA0336 is the same watch on another strap
// Axes and the zero of z: families/tank/size.js.
import { sizeOf } from '../../families/tank/size.js';

/** The Tank Louis Cartier, mini, quartz: the case built as the 22 mm one's; the dial has one thin frame and no minute marks. */
const LOUIS = {
  flank: 'joint', outerX: 8.25, endY: 12,     // [M]
  innerX: 5.6, cornerR: 2.3, bodyY: 8.5, bezelX: 5.55, bezelY: 7.1, bezelR: 0.15, openX: 5.2, openY: 6.75, openR: 0.4,     // [R] front
  shoulderZ: 3.3, brancardTop: 4.6, innerTopZ: 4.5, barTopZ: 4.3, barEdgeZ: 3.3, bezelTop: 4.6, glassEdge: 4.75, glassTop: 5.3, glassT: 0.9, backEdgeZ: -0.45, backZ: -0.9, backBevel: 0.7,   // [M] 6.2 over all; [R] side
  sideScrewY: 6.0, sideScrewZ: 1.5, sideScrewR: 0.6,
  backX: 7.55, backY: 8.5, backR: 0.8, backScrewX: 5.9, backScrewY: 7.55, backScrewR: 0.7,     // [R] WGTA0352-5
  crownZ: 1.6, crownR: 1.95, crownBeads: 16, crownBead: 'round', crownX0: 8.54, crownX1: 9.24, crownX2: 10.14, crownX3: 11.42, footR: 1.68, coneR0: 1.74, coneR1: 1.6, stoneR: 1.12,     // [R] front: domed studs on a band (coneR0), a drum down to coneR1, then a slanted edge
  barY: 10.2, barZ: 1.7, barR: 0.7,
  dialTop: 2.7, dialT: 0.4, trackInX: 2.6, trackInY: 3.78, trackOutX: 2.67, trackOutY: 3.85, numX: 4.65, numY: 6.1, numInX: 3.2, numInY: 4.55,
  hourL: 2.95, minuteL: 4.2, hourW: 0.62, minuteW: 0.5, hubR: 0.72, pinR: 0.2, hourZ: 3.1, minuteZ: 3.4, handT: 0.18, pinTop: 3.7,
};

const STRAP = {
  half: 91.6, shape: [[0, -18], [6.2, -21], [10.4, -27], [14.6, -38], [18.7, -47], [22.9, -55], [27.1, -63], [31.2, -71], [35.4, -80], [39.5, -88], [43.7, -96], [47.9, -104], [52, -113], [56.2, -121], [60.3, -130], [64.5, -138], [68.7, -146], [72.8, -153], [77, -160], [81.2, -167], [85.3, -174], [91.6, -180]],
  width: 11.05, end: 10.0, taper0: 8, taper: 72,
  top: 1.35, under: 1.2, endTop: 0.95, endUnder: 0.85, pad0: 6, pad1: 52,
  uP: 88.8, long: 119.4, tip: 8.5, gap: 0.08, foldR: 1.15, pivotR: 0.55, bendMax: 1.25, frame0: 8.6, frame1: 11.4,
  holes: 7, inUse: 5, holeAt: 5.4, holePitch: 6.6, holeR: 0.7, loops: [7.6, 16.4], loopW: 4.4, loopT: 1.2, stitchIn: 1.3, stitch: 3.4, stitchAt: 5.5,
};

export const size = sizeOf({
  louis: { D: LOUIS, over: { across: 16.5, long: 24, thick: 6.2 }, strap: STRAP },
});
