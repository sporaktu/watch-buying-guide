// Measures of the Cartier Tank 24.4 mm wide, the Tank Américaine, in mm. Sources: research/watch3d/cartier-tank.md.
// [M] the maker's page; [R] read off one of the maker's own 2048 px pictures; [E] estimate, chosen so that the parts fit.
//   WSTA0083: front 24.96 px a mm; WGTA0300-4: side 21.3; WGTA0296-3: side 22.56
//   WHTA0040: front 24.37, close-up 60.6, side 20.72; -6 (tilted): its camera solved from 18 points of the close-up, 3 px over all
// Axes: families/tank/size.js. Case, crystal and dial are curved from 12 to 6, so z = 0 is the rear edge of the brancards at the middle of the case, and heights
// are tables [y, z] of one half, both halves of the side picture averaged and scaled to the thickness the maker states.
import { sizeOf, checkAmericaine } from '../../families/tank/size.js';

/** The Tank Américaine, large, automatic. */
const AMERICAINE = {
  outerX: 12.2, endY: 22.2,            // [M] half of 24.4 and of 44.4
  innerX: 8.4, cornerR: 3.3, bodyY: 18.7, bezelX: 8.35, bezelY: 16.2, bezelR: 0.15, openX: 8.05, openY: 15.75, openR: 0.3,
  // --- heights along the case [R] side: the front's polished round edge, the ridge where the brushed flank begins, where the polished rear bevel begins, the rear edge
  front: [[0, 8.35], [4, 8.15], [8, 7.6], [12, 6.77], [16, 5.35], [20, 3.1], [22.2, 2.0]],
  ridge: [[0, 7.48], [4, 7.28], [8, 6.73], [12, 5.9], [16, 4.48], [19, 2.87], [20.9, 2.18], [22.2, 1.78]],     // the line runs 0.87 behind the front all along and closes up to it in the last 3 mm
  rearTop: [[0, 1.85], [8, 1.55], [12, 1.05], [16, 0.4], [20, -0.4], [22.2, -0.85]],
  rear: [[0, 0], [8, -0.12], [12, -0.45], [16, -0.85], [20, -1.3], [22.2, -1.6]],
  glass: [[0, 8.39], [4, 8.18], [8, 7.62], [12, 6.77], [16, 5.33]], glassTop: 8.39, glassT: 1.0, dialUnder: 2.75,      // [E] thickness; the dial lies this far under the crystal's front all along
  backZ: -0.15, plate: [[0, -0.15], [8, -0.5], [16, -1.3], [17.6, -1.45]], backX: 11.1, backY: 17.6, backR: 1.4, backScrews: [[9.8, 16.15]], backScrewR: 0.62,     // [M] 8.54 over all; [R] side; WGTA0300-5, flattened by its screws
  sideScrewY: 11.2, sideScrewZ: 3.47, sideScrewR: 0.75, endScrewR: 0.5,      // [R] side: slotted, the small ones on the band's bar
  barY: 20.7, barZ: 0.9, barR: 0.75,
  // --- crown [R] side, front: eight flat sides, a ring and a collar, a faceted stone; crownR is half the width across the flats
  crownZ: 3.8, crownSides: 8, crownR: 2.82, crownX0: 12.3, crownX1: 13.75, crownX2: 14.5, crownX3: 15.42, ringR: 2.46, collarR: 2.36, stoneR: 1.95,
  // --- dial [R] front: a track with arched ends (corners at trackCorner), numerals that lean towards the middle; dialTop is the plate's height at the middle, glassTop less dialUnder
  dialTop: 5.64, dialT: 0.4, trackX: 4.2, trackCorner: 8.4, trackY: 9.7, trackInX: 3.0, trackInCorner: 7.4, trackInY: 8.2, numX: 7.3, numY: 14.7,
  hourL: 5.0, minuteL: 7.4, hourW: 0.95, minuteW: 0.8, hubR: 1.0, pinR: 0.28, hourZ: 6.0, minuteZ: 6.33, handT: 0.2, pinTop: 6.75,
};

/** The skeleton, hand-wound: a slimmer case, open from front to back, and a grained frame round the crystal that stands proud of the brancards. The movement
 *  (families/tank/skeleton.js) is flat, its front level with the frame's two ends. */
const SKELETON = {
  ...AMERICAINE, window: true,
  innerX: 8.78, bezelX: 8.75, bezelY: 16.7, openX: 8.2, openY: 16.0,      // [R] close-up: the frame is 0.6 wide all round
  front: [[0, 7.39], [4, 7.2], [8, 6.66], [12, 5.76], [16, 4.49], [20, 2.58], [22.2, 1.66]],       // [R] side WHTA0040-4, both halves averaged, scaled to 8.24 over all
  ridge: [[0, 6.31], [4, 6.11], [8, 5.58], [12, 4.66], [16, 3.3], [19, 2.02], [21, 1.6], [22.2, 1.42]],     // closes up to the front at the end, as in WHTA0040-4
  rearTop: [[0, 1.15], [4, 1.08], [8, 0.8], [12, 0.33], [16, -0.33], [20, -1.17], [22.2, -1.56]],
  rear: [[0, 0], [4, -0.14], [8, -0.38], [12, -0.61], [16, -1.22], [20, -1.95], [22.2, -2.24]],
  frame: [[0, 7.67], [4, 7.51], [8, 6.96], [12, 6.04], [16, 4.78], [16.7, 4.55]],                 // the frame's front edge
  glass: [[0, 7.67], [4, 7.51], [8, 6.96], [12, 6.04], [16, 4.78]], glassTop: 7.67, dialUnder: 3.07,
  backX: 11.1, backY: 18.85, backScrews: [[9.8, 17.4]], backZ: -0.57, plate: [[0, -0.57], [4, -0.61], [8, -0.8], [12, -1.08], [16, -1.46], [18.85, -1.86]], windowX: 8.4, windowY: 16.15, windowR: 0.7,      // [M] 8.24 over all, the back's crystal included; [R] the side picture shows the plate 37.7 long, WHTA0040-5 the rest by its scale
  crownZ: 3.35,
  // --- the movement's own places are in skeleton.js; pivotY: the hands stand above the middle of the case
  pivotY: 0.54, dialTop: 4.6, hourL: 5.52, minuteL: 7.7, hourW: 0.7, minuteW: 0.68, hubR: 1.04, pinR: 0.35, hourZ: 4.86, minuteZ: 5.17, pinTop: 5.55,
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
  skeleton: { D: SKELETON, over: { across: 24.4, long: 44.4, thick: 8.24 }, strap: STRAP, buckle: 'folding', check: checkAmericaine },
});
