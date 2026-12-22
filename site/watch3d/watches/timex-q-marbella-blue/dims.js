// Shared dimensions of the Q Timex Marbella 40.5 mm, ref. TW2Y81400, mm. How each was read, and off which picture:
// research/watch3d/timex-q-marbella-blue.md. [M] the maker's figure, [P] press, [R] read off a named picture at a stated
// scale, [E] estimate. Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the flat underside of the
// mid-case. No three.js here: node loads this file to run checkDims().
export const DEG = Math.PI / 180;

export const D = {
  // --- over all ---
  caseR: 20.25,         // [M] 40.5 mm across: the flank and the foot of the bezel at 9 o'clock
  lugTipY: 25.0,        // [P] 50 mm lug to lug (Two Broke Watch Snobs); the side picture reads 50.0 [R]
  thickness: 9.5,       // [P] 9.5 mm (Two Broke Watch Snobs); the side picture reads 9.57 [R]
  backZ: -1.25, topZ: 8.25,

  // --- mid-case, plan: a circle at 3 and 9 with a straight tangent to each lug's end [R] front picture, 14.39 px/mm ---
  sideLean: 20.2 * DEG, // [R] how far the straight flanks lean from 12-6
  // --- mid-case, side view [R] side picture, camera fitted (11.75 px/mm in the middle plane, 715 mm away) ---
  caseTopZ: 5.3,        // the level brushed top round the bezel
  creaseY: 20.7,        // where it breaks into the lug's face
  lugEndZ: 0.55,        // the lug's face ends here, at lugTipY
  lugFootY: 23.1, lugFootZ: -2.6, lugFootR: 0.65,     // the lug's end leans back and down to this corner, sharp here, rounded so
  lugUnderY: 20.4,      // from here the underside falls beside the lug's face
  edge: 0.12,           // [R] the fine polished line where top and flank meet
  lugBevel: 0.48,       // [R] the broad polished bevel along the lug's face, its width in x; one flat plane (BEVEL in case-shapes.js)
  notchHalf: 7.6,       // [R] the notch between the lugs that takes the first centre plate: 15.2 wide, back pictures
  notchY: 22.75,        // [R] its floor on the lug's face, y (2.8 along the face from the lug's end)
  notchUnderY: 19.55,   // [R] and on the underside
  lugHole: [22.2, 0.3, 0.42],   // [R] the drilled lug: y, z, radius (maker's macro, picture 08); the first plate's pin sits in it (band.js)

  // --- bezel ---
  bezelFootZ: 5.42,     // [R] a dark line shows between the case and the bezel
  bezelBandZ: 6.45,     // [R] top of the brushed upright band, where the polished slope starts
  bezelR: 20.2,         // [R] the band
  bezelFlatR: 19.17,    // [R] outer edge of the brushed flat; at topZ
  bezelIn: 16.12,       // [R] inner edge of the flat; a polished step goes down to
  bezelLipR: 15.5,      // [R] the opening round the crystal
  // Slanted planes that cut slope and band: r cos(angle from the plane's own direction) <= at + (topZ - z) * run
  facetAt: 34.2 * DEG,  // [R] either side of 12 and of 6
  facetTop: 19.15, facetRun: 0.383,   // [R] it touches the flat over +-2.6 degrees and is +-11 wide at the band's top
  crownCutTop: 19.16, crownCutRun: 0.51,   // [R] the like cut at 3 o'clock, for the crown's upper corner
  boltR: 17.65, boltAt: 60 * DEG,     // [R] the four bolts, either side of 12 and of 6
  boltHole: 1.13, boltHex: 0.91, boltTopZ: 8.2,   // [R] hole radius; hexagon to its flats (points to 3 and 9); just under the flat [R]

  // --- crystal (mineral [P]) ---
  glassR: 15.45, glassTopZ: 8.18, glassLowZ: 6.75,   // [E] flat, level with the bezel in the side picture

  // --- dial, [R] front picture ---
  dialZ: 4.95,          // [E] top of the grooved plate
  dialR: 13.2,          // [R] the plate's edge; a flat ring runs on round it
  ringZ: 4.87,          // [E] a hair lower (the plate's edge throws a fine shadow)
  ringOut: 15.22,       // [R] the blue ends here, black gasket to bezelLipR
  tickIn: 13.6, tickOut: 14.8, tickW: 0.2,     // [R] minute ticks
  squareIn: 14.36, squareOut: 14.8, squareW: 0.54,   // [R] a block at each hour
  markIn: 9.98, markOut: 14.14, markW: 1.25, markTopZ: 5.55,   // [R] applied markers; height [E]
  mark12: 0.755, mark12W: 1.22,   // [R] the pair at 12 stand this far either side of the middle

  // --- hands [R] front picture and the macro (08); heights [E] ---
  hourLen: 9.0, minuteLen: 13.8, secLen: 13.3, secTail: 5.9,
  hourZ: [5.72, 5.92], minuteZ: [6.08, 6.26], secZ: [6.38, 6.44], pinTopZ: 6.58,

  // --- crown [R] front and side pictures ---
  crownZ: 3.1,          // its axis: 3.17 from the end disc's rings, 3.07 from the hexagon's points
  crownFlat: 2.87,      // a hexagon, half across its flats (they face 12 and 6); its points are up and down
  crownIn: 20.55, crownHexOut: 22.85, crownOut: 23.4,   // where it starts, where the hexagon ends, the end disc's face
  crownDiscR: 2.25, stemR: 1.35,

  // --- back [R] side picture 03 and back picture 05, its camera fitted ---
  backR: 17.7,          // [E] the opening in the case's underside; the lid's lip covers it
  backRimR: 17.95,      // the lid's upright wall
  backFlatR: 16.5,      // the engraved disc; between them a broad polished slope
  backSlopeZ: -0.57, backFlatZ: -1.19,    // the slope starts and ends here; the disc's dome reaches backZ
};

/** Half the case's width at y, at the flank (the front's outline). Beyond the lugs' ends it runs on. */
export function flankX(y) {
  const u = Math.abs(y), s = Math.sin(D.sideLean), c = Math.cos(D.sideLean);
  return u <= D.caseR * s ? Math.sqrt(D.caseR ** 2 - u * u) : (D.caseR - u * s) / c;
}
/** The y where the round flank turns into the straight one. */
export const flankTanY = D.caseR * Math.sin(D.sideLean);
/** Height of the case's upper face at y: level, then the lug's face. */
export function caseTop(y) { const u = Math.abs(y); return u <= D.creaseY ? D.caseTopZ : D.caseTopZ - (u - D.creaseY) * lugSlope; }
export const lugSlope = (D.caseTopZ - D.lugEndZ) / (D.lugTipY - D.creaseY);
/** The lug's face as a direction: heading of the first centre plate, radians in the (y, z) plane on the half towards 12. */
export const lugHeading = -Math.atan(lugSlope);
/** The bezel's radius at height z and angle a (radians clockwise from 12), before the inner step: cone or band, cut by the facets. */
export function bezelRadius(z, a) {
  const R = z <= D.bezelBandZ ? D.bezelR : D.bezelR + (D.bezelFlatR - D.bezelR) * (z - D.bezelBandZ) / (D.topZ - D.bezelBandZ);
  let r = R;
  for (const [at, top, run] of bezelCuts) { const c = Math.cos(a - at); if (c > 0.9) r = Math.min(r, (top + (D.topZ - z) * run) / c); }
  return r;
}
export const bezelCuts = [...[1, -1].flatMap(s => [s * D.facetAt, Math.PI + s * D.facetAt]).map(a => [a, D.facetTop, D.facetRun]), [Math.PI / 2, D.crownCutTop, D.crownCutRun]];

/**
 * THE BACK, seen from behind with 12 up: the crown (3 o'clock) is on the LEFT, and the engraving stands upright and reads from
 * left to right (maker's picture 05). So build it facing +Z with its own +X to the reader's right, and turn it half a turn about Y.
 * THE CLASP, seen from below with 6 UP (crown on the right): TIMEX stands upright there, its feet towards 12 (pictures 04, 06).
 */

/** Returns a list of failures, empty when every check holds. */
export function checkDims() {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs(2 * D.caseR - 40.5) < 0.01, `the case is ${2 * D.caseR} across, not 40.5`);
  need(Math.abs(D.topZ - D.backZ - D.thickness) < 0.02, `thickness is ${(D.topZ - D.backZ).toFixed(2)}, not ${D.thickness}`);
  need(Math.abs(2 * D.lugTipY - 50) < 0.01, `lug to lug is ${2 * D.lugTipY}, not 50`);
  const up = (names) => { for (let i = 1; i < names.length; i++) need(D[names[i]] > D[names[i - 1]], `${names[i]} is not above ${names[i - 1]}`); };
  up(['backZ', 'backFlatZ', 'backSlopeZ', 'ringZ', 'dialZ', 'caseTopZ', 'bezelFootZ', 'bezelBandZ', 'glassLowZ', 'glassTopZ', 'topZ']);
  up(['markIn', 'dialR', 'tickIn', 'squareIn', 'tickOut', 'ringOut', 'glassR', 'bezelLipR', 'bezelIn', 'boltR', 'bezelFlatR', 'bezelR', 'caseR']);
  need(D.boltR + D.boltHole < D.bezelFlatR - 0.2 && D.boltR - D.boltHole > D.bezelIn + 0.2, 'a bolt runs over the edge of the bezel\'s flat');
  need(D.backFlatR < D.backR && D.backR < D.backRimR && D.backRimR < D.caseR - 1, 'the back does not cover its opening, or runs out of the case');
  need(D.hourZ[0] - D.markTopZ >= 0.1, 'the hour hand has no air over the markers');
  need(D.minuteZ[0] - D.hourZ[1] >= 0.1, 'the minute hand has no air over the hour hand');
  need(D.secZ[0] - D.minuteZ[1] >= 0.1, 'the seconds hand has no air over the minute hand');
  need(D.glassLowZ - D.pinTopZ >= 0.15, 'the hands touch the crystal');
  need(D.minuteLen < D.tickOut && D.hourLen < D.markIn + 0.1, 'a hand is too long');
  need(Math.abs(flankX(20.7) - 13.95) < 0.12, `the flank is ${flankX(20.7).toFixed(2)} from the middle at the crease, not 13.95 as on the front picture`);
  need(Math.abs(flankX(25) - 12.25) < 0.15, `a lug's end is ${flankX(25).toFixed(2)} from the middle, not 12.25`);
  need(D.crownZ + D.crownFlat / Math.cos(30 * DEG) < D.bezelBandZ, 'the crown stands in the bezel\'s slope');
  need(D.lugHole[1] < caseTop(D.lugHole[0]) - 1 && D.lugHole[0] > D.lugUnderY, 'the lug\'s hole is not in the steel');
  need(D.notchY < D.lugTipY - 1.5 && D.notchHalf < flankX(25) - 3, 'the notch leaves no lug');
  return bad;
}
