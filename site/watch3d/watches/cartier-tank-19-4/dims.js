// Measures of the Cartier Tank 19.4 mm wide, the Tank Américaine, in mm. Sources: research/watch3d/cartier-tank.md.
// [M] the maker's page; [R] read off one of the maker's own 2048 px pictures; [E] estimate, chosen so that the parts fit.
//   WSTA0117: front 24.69 px a mm; WGTA0356-3: side 22.12
// Axes: families/tank/size.js. Case, crystal and dial are curved from 12 to 6, so z = 0 is the rear edge of the brancards at the middle of the case, and heights
// are tables [y, z] of one half, both halves of the side picture averaged and scaled to the thickness the maker states.
import { sizeOf, checkAmericaine } from '../../families/tank/size.js';

/** The Tank Américaine, small. */
const AMERICAINE = {
  outerX: 9.7, endY: 17.7,             // [M] half of 19.4 and of 35.4
  innerX: 6.5, cornerR: 2.6, bodyY: 14.4, bezelX: 6.45, bezelY: 12.0, bezelR: 0.15, openX: 6.12, openY: 11.73, openR: 0.3,
  // --- heights along the case [R] side: the front's polished round edge, the ridge where the brushed flank begins, where the polished rear bevel begins, the rear edge
  front: [[0, 6.43], [4, 6.24], [8, 5.66], [12, 4.56], [16, 2.74], [17.7, 1.6]],
  ridge: [[0, 5.0], [4, 4.82], [8, 4.24], [12, 3.12], [14.6, 2.25], [16, 1.95], [17.7, 1.25]],     // the line runs 1.42 behind the front and closes up to it in the last 3 mm
  rearTop: [[0, 0.77], [8, 0.62], [12, 0.2], [16, -0.45], [17.7, -0.7]],
  rear: [[0, 0], [8, -0.24], [12, -0.48], [16, -0.86], [17.7, -1.05]],
  glass: [[0, 6.62], [4, 6.4], [8, 5.86], [12, 4.62]], glassTop: 6.62, glassT: 0.85, dialUnder: 2.25,      // [R] the crystal shows over the case in the side picture; [E] thickness; the dial lies this far under its front all along
  backZ: -0.14, plate: [[0, -0.14], [8, -0.4], [12, -0.72], [14.2, -0.88]], backX: 8.9, backY: 14.2, backR: 1.3, backScrews: [[7.4, 12.92]], backScrewR: 0.62,     // [M] 6.76 over all; [R] side; WGTA0356-4, flattened by its screws
  sideScrewY: 8.5, sideScrewZ: 2.64, sideScrewR: 0.68, endPinR: 0.45,        // [R] side: slotted; the ends of the band's bar are plain domes
  barY: 16.27, barZ: 0.55, barR: 0.65,
  // --- crown [R] side, front: eight flat sides, a ring and a collar, a faceted stone; crownR is half the width across the flats
  crownZ: 2.1, crownSides: 8, crownR: 2.36, crownX0: 9.8, crownX1: 11.1, crownX2: 11.95, crownX3: 12.6, ringR: 2.19, collarR: 2.07, stoneR: 1.5,
  // --- dial [R] front: a track with arched ends (corners at trackCorner), numerals that lean towards the middle; dialTop is the plate's height at the middle, glassTop less dialUnder
  dialTop: 4.37, dialT: 0.4, trackX: 3.28, trackCorner: 6.4, trackY: 7.2, trackInX: 2.32, trackInCorner: 5.5, trackInY: 6.15, numX: 5.7, numY: 10.9,
  hourL: 3.55, minuteL: 5.0, hourW: 0.85, minuteW: 0.7, hubR: 0.93, pinR: 0.26, hourZ: 4.76, minuteZ: 5.06, handT: 0.18, pinTop: 5.45,
};

/** The strap [R] fronts, WGTA0356-3 (its clean 6 half) and -4. */
const STRAP = {
  half: 77.9, shape: [[0, -17], [5.3, -21], [8.8, -29], [12.3, -41], [15.9, -52], [19.4, -62], [22.9, -72], [26.4, -82], [30, -91], [33.5, -101], [37, -110], [40.5, -119], [44, -127], [47.6, -134], [51.1, -141], [54.6, -147], [58.1, -153], [61.7, -159], [65.2, -166], [68.7, -172], [72.2, -176], [77.9, -180]],
  width: 12.85, end: 11.6, taper0: 8, taper: 64,
  top: 1.4, under: 1.2, endTop: 0.9, endUnder: 0.8, pad0: 6, pad1: 46,
  uP: 75.1, long: 105.7, tip: 8.5, gap: 0.08, foldR: 1.15, pivotR: 0.55, bendMax: 1.25, frame0: 8.6, frame1: 11.4,      // the maker's buckle is curved by 0.9 itself [R] WGTA0356-3
  holes: 7, inUse: 5, holeAt: 5.4, holePitch: 6.0, holeR: 0.7, loops: [7.6, 16.4], loopW: 4.8, loopT: 1.2, stitchIn: 1.3, stitch: 3.4, stitchAt: 5.5,
};

export const size = sizeOf({
  americaine: { D: AMERICAINE, over: { across: 19.4, long: 35.4, thick: 6.76 }, strap: STRAP, check: checkAmericaine },
});
