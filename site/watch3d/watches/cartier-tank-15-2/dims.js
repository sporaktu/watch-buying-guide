// Measures of the Cartier Tank 15.2 mm wide, the Tank Américaine, in mm. Sources: research/watch3d/cartier-tank.md.
// [M] the maker's page; [R] read off one of the maker's own 2048 px pictures; [E] estimate, chosen so that the parts fit.
//   WSTA0116: front 25.79 px a mm, side (-4) 23.77
// Axes: families/tank/size.js. Case, crystal and dial are curved from 12 to 6, so z = 0 is the rear edge of the brancards at the middle of the case, and heights
// are tables [y, z] of one half, both halves of the side picture averaged and scaled to the thickness the maker states.
import { sizeOf, checkAmericaine } from '../../families/tank/size.js';

/** The Tank Américaine, mini. */
const AMERICAINE = {
  outerX: 7.6, endY: 13.95,            // [M] half of 15.2 and of 27.9
  innerX: 4.87, cornerR: 2.1, bodyY: 11.0, bezelX: 4.82, bezelY: 9.1, bezelR: 0.15, openX: 4.5, openY: 8.75, openR: 0.25,
  // --- heights along the case [R] side: the front's polished round edge, the ridge where the brushed flank begins, where the polished rear bevel begins, the rear edge
  front: [[0, 6.25], [4, 6.06], [8, 5.2], [12, 3.58], [13.95, 2.5]],
  ridge: [[0, 4.85], [4, 4.66], [8, 3.81], [10, 3.07], [12, 2.5], [13.95, 2.05]],     // the line runs 1.4 behind the front and closes up to it in the last 3 mm
  rearTop: [[0, 0.8], [8, 0.75], [12, 0.45], [13.95, 0.15]],
  rear: [[0, 0], [8, -0.03], [12, -0.22], [13.95, -0.4]],
  glass: [[0, 6.38], [4, 6.2], [8, 5.32], [9, 4.98]], glassTop: 6.38, glassT: 0.8, dialUnder: 2.1,         // [R] the crystal shows as a thin line over the case in the side picture; [E] thickness; the dial lies this far under its front all along
  backZ: -0.14, plate: [[0, -0.14], [8, -0.25], [10.75, -0.42]], backX: 6.6, backY: 10.75, backR: 1.2, backScrews: [[5.55, 9.63]], backScrewR: 0.6,     // [M] 6.52 over all; [R] side; WSTA0116-5, flattened by its screws
  sideScrewY: 7.0, sideScrewZ: 2.6, sideScrewR: 0.65, endPinR: 0.45,         // [R] side: slotted; the ends of the band's bar are plain domes
  barY: 12.6, barZ: 1.1, barR: 0.6,
  // --- crown [R] side, front: eight flat sides, a ring and a collar, a faceted stone; crownR is half the width across the flats
  crownZ: 2.3, crownSides: 8, crownR: 1.97, crownX0: 7.7, crownX1: 9.07, crownX2: 9.78, crownX3: 10.47, ringR: 1.68, collarR: 1.63, stoneR: 1.22,
  // --- dial [R] front: a track with arched ends (corners at trackCorner), numerals that lean towards the middle; dialTop is the plate's height at the middle, glassTop less dialUnder
  dialTop: 4.28, dialT: 0.4, trackX: 2.47, trackCorner: 4.75, trackY: 5.3, trackInX: 1.77, trackInCorner: 4.15, trackInY: 4.6, numX: 4.15, numY: 8.05,
  hourL: 2.9, minuteL: 3.95, hourW: 0.75, minuteW: 0.62, hubR: 0.85, pinR: 0.25, hourZ: 4.63, minuteZ: 4.93, handT: 0.18, pinTop: 5.3,
};

/** The strap [R] fronts, WSTA0116-4 (its clean 6 half), -5 and -6. */
const STRAP = {
  half: 75.9, shape: [[0, -16], [5.2, -21], [8.6, -29], [12, -41], [15.5, -51], [18.9, -60], [22.4, -69], [25.8, -78], [29.3, -87], [32.7, -96], [36.1, -104], [39.6, -112], [43, -121], [46.5, -129], [49.9, -137], [53.4, -144], [56.8, -151], [60.2, -158], [63.7, -165], [67.1, -171.5], [70.6, -176], [75.9, -180]],
  width: 9.6, end: 9.0, taper0: 8, taper: 64,
  top: 1.35, under: 1.15, endTop: 0.9, endUnder: 0.8, pad0: 6, pad1: 46,
  uP: 73.1, long: 103.7, tip: 7.5, gap: 0.08, foldR: 1.15, pivotR: 0.55, bendMax: 1.25, frame0: 8.6, frame1: 11.4,      // the maker's buckle is curved by 1.1 itself [R] WSTA0116-4
  holes: 7, inUse: 5, holeAt: 5.4, holePitch: 6.0, holeR: 0.65, loops: [7.6, 16.4], loopW: 4.4, loopT: 1.2, stitchIn: 1.2, stitch: 3.4, stitchAt: 5.5,
};

export const size = sizeOf({
  americaine: { D: AMERICAINE, over: { across: 15.2, long: 27.9, thick: 6.52 }, strap: STRAP, check: checkAmericaine },
});
