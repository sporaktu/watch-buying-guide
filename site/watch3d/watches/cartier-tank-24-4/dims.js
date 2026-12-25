// Measures of the Cartier Tank 24.4 mm wide, the Tank Américaine, in mm. Sources: research/watch3d/cartier-tank.md.
// [M] the maker's page; [R] read off one of the maker's own 2048 px pictures; [E] estimate, chosen so that the parts fit.
//   WSTA0083: front 24.96 px a mm; WGTA0300-4: side 21.3; WGTA0296-3: side 22.56
// Axes: families/tank/size.js. Case, crystal and dial are curved from 12 to 6, so z = 0 is the rear edge of the brancards at the middle of the case, and heights
// are tables [y, z] of one half, both halves of the side picture averaged and scaled to the thickness the maker states.
import { sizeOf, checkAmericaine } from '../../families/tank/size.js';

/** The Tank Américaine, large, automatic. */
const AMERICAINE = {
  outerX: 12.2, endY: 22.2,            // [M] half of 24.4 and of 44.4
  innerX: 8.4, cornerR: 3.3, bodyY: 18.7, bezelX: 8.35, bezelY: 16.2, bezelR: 0.15, openX: 7.9, openY: 15.6, openR: 0.3,
  // --- heights along the case [R] side: the front's polished round edge, the ridge where the brushed flank begins, where the polished rear bevel begins, the rear edge
  front: [[0, 8.35], [4, 8.15], [8, 7.6], [12, 6.77], [16, 5.35], [20, 3.1], [22.2, 2.0]],
  ridge: [[0, 7.3], [4, 7.2], [8, 6.95], [12, 6.2], [16, 4.85], [20, 2.7], [22.2, 1.6]],
  rearTop: [[0, 1.85], [8, 1.55], [12, 1.05], [16, 0.4], [20, -0.4], [22.2, -0.85]],
  rear: [[0, 0], [8, -0.12], [12, -0.45], [16, -0.85], [20, -1.3], [22.2, -1.6]],
  glass: [[0, 8.39], [4, 8.18], [8, 7.62], [12, 6.77], [16, 5.33]], glassTop: 8.39, glassT: 1.0, dialUnder: 2.75,      // [E] thickness; the dial lies this far under the crystal's front all along
  backZ: -0.15, plate: [[0, -0.15], [8, -0.5], [16, -1.3], [17.6, -1.45]], backX: 11.1, backY: 17.6, backR: 1.4, backScrews: [[9.8, 16.15]], backScrewR: 0.62,     // [M] 8.54 over all; [R] side; WGTA0300-5, flattened by its screws
  sideScrewY: 11.2, sideScrewZ: 3.47, sideScrewR: 0.75, endScrewR: 0.5,      // [R] side: slotted, the small ones on the band's bar
  barY: 20.7, barZ: 0.9, barR: 0.75,
  // --- crown [R] side, front: eight flat sides, a collar, a faceted stone
  crownZ: 3.8, crownSides: 8, crownR: 2.85, crownX0: 12.3, crownX1: 13.7, crownX2: 14.5, crownX3: 15.7, collarR: 2.5, stoneR: 2.0,
  // --- dial [R] front: a track with arched ends (corners at trackCorner), numerals that lean towards the middle; dialTop is the plate's height at the middle, glassTop less dialUnder
  dialTop: 5.64, dialT: 0.4, trackX: 4.2, trackCorner: 8.4, trackY: 9.7, trackInX: 3.0, trackInCorner: 7.4, trackInY: 8.2, numX: 7.3, numY: 14.7,
  hourL: 5.0, minuteL: 7.4, hourW: 0.95, minuteW: 0.8, hubR: 1.0, pinR: 0.28, hourZ: 6.0, minuteZ: 6.33, handT: 0.2, pinTop: 6.75,
};

/** The strap [R] WGTA0300-4, -5, -6, on a folding buckle; the rest of its path is in families/tank/band-fold.js. */
const STRAP = {
  width: 16.6, end: 14.8, taper0: 8, taper: 72,
  top: 1.75, under: 1.4, endTop: 0.95, endUnder: 0.85, pad0: 6, pad1: 44,
  foldR: 1.15, stitchIn: 1.35, stitch: 3.4, stitchAt: 5.5,
  fold: { shape: [[0, -32], [6, -37], [10, -43.5], [14, -52], [18, -60], [22, -68], [26.3, -76], [30.3, -83.5], [34.3, -91.5], [38.3, -99], [42.4, -106], [46.4, -113.5], [50.5, -121], [54.5, -129], [58.6, -138], [65, -150], [72, -162], [80, -173], [89.5, -180]],
    coverIn: 7.95, coverOut: 10.05 },
};

export const size = sizeOf({
  americaine: { D: AMERICAINE, over: { across: 24.4, long: 44.4, thick: 8.54 }, strap: STRAP, buckle: 'folding', check: checkAmericaine },
});
