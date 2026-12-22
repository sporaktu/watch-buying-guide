// Shared dimensions of the Grand Seiko SBGA211 "Snowflake", mm. Sources and rulers: research/watch3d/grand-seiko-snowflake.md.
// [M] the maker's figure, [P] press, [R] read off a picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is a little above the foot of the case's flank.
// No three.js here: node loads this file to run checkDims(), and band.js imports it.
//
// Every part file reads its sizes from here, so parts built separately meet. Where two parts meet, the figure on the
// seam is here and neither part invents its own.

export const D = {
  // --- heights over all ---
  glassTop: 9.5,        // [M] top of the crystal; 12.5 above backZ
  backZ: -3.0,          // [M] the lowest point, the face of the back's glass and its ring
  // --- crystal (bezel.js): dual-curved sapphire [M]: outside and inside are both domed ---
  glassR: 16.85,        // [R] 16.6 to 16.9 on the maker's head picture
  glassEdgeZ: 8.8,      // [R] side photograph: the dome's edge stands just over the bezel's top
  glassThick: 1.2,      // [E]
  // --- bezel (bezel.js): polished, one steep cone ---
  bezelInnerR: 17.0,    // [R] a dark hairline round the crystal, then a narrow flat top
  bezelTopR: 17.4,      // [R] 17.35 to 17.4: the flat top's outer edge, where the cone begins
  bezelTopZ: 8.75,      // [R] side photograph: 2.36 above the cone's foot, less the small lip under it
  bezelR: 19.1,         // [R] 19.1 left and right: the cone's foot
  bezelFootZ: 6.75,     // [R]
  // --- inner ring between dial and crystal (bezel.js): polished, it mirrors the minute track ---
  rehautR0: 15.8,       // [R] 15.75: its foot on the dial
  rehautR1: 16.3,       // [R] its top
  rehautZ1: 7.9,        // [E] just under the crystal
  // --- mid-case and lugs (case.js). The curves are the functions below ---
  caseR: 20.5,          // [M] 41.0 across at 3 and 9, at the crease between the polished shoulder and the flank
  caseTopZ: 6.6,        // [R] the brushed top beside the bezel
  creaseZ: 5.3,         // [R] height of that crease at 3 and 9
  footR: 19.2,          // [R] side photograph: the flank tucks in to this...
  footZ: -0.6,          // [R] ...at this height
  lugTipY: 24.5,        // [M] 49.0 tip to tip, at the inner corner of each lug
  lugCornerY: 23.9,     // [R] the tip is cut at a slant: its outer corner stops 0.6 short
  lugGap: 20.0,         // [M] band width; the lugs' inner faces stand at +-10.05
  lugInnerX: 10.05,
  barY: 22.0,           // [R] the drilled holes in the lugs' flanks, 44 apart
  barZ: -1.0,           // [R]
  barR: 0.75,           // [E] spring bar
  holeR: 0.45,          // [R] the drilled hole
  // --- crown (case.js) on the 3 o'clock axis, screw-down [M] ---
  crownZ: 3.3,          // [R] 5.6 under the bezel's top on the side photograph
  crownR: 2.97,         // [R] 5.97 across on the side photograph, 5.9 on the maker's front
  crownX0: 19.75,       // [R] its root, sunk in a hollow of the flank
  crownX1: 22.4,        // [R] end of the flutes
  crownX2: 22.95,       // [R] its polished rim; the face with the raised GS lies 0.12 behind it
  crownFlutes: 26,      // [R] about 13 on the half that shows
  // --- case back (back.js): screwed, see-through [M] ---
  backR: 17.4,          // [R] outer edge of the engraved ring
  backEdgeZ: -2.05,     // [E] its height there
  backRingR0: 15.05,    // [R] inner edge of the engraved ring...
  backRingZ: -2.85,     // [E] ...nearly at backZ
  ridgeR1: 14.95,       // [R] a groove with radial ribs, about 100 round...
  ridgeR0: 13.9,        // [R]
  ridgeDrop: 0.35,      // [E] its depth
  backLipR0: 13.45,     // [R] polished lip round the window
  backGlassR: 13.45,    // [R]
  backGlassThick: 1.0,  // [E]
  notchDeg: 22.7,       // [R] six tool notches, 60 degrees apart, the first here (from the back, crown up)
  // --- movement (movement.js): calibre 9R65 ---
  movementR: 15.0,      // [E] 30 across; the window shows 12.9 of it [R]
  movementTopZ: 5.2,    // [E]
  bridgeZ: 0.0,         // [E] face of the striped bridge
  rotorZ: -1.35,        // [E] the rotor's face
  rotorR: 14.7,         // [R] the maker's picture: heavy rim 0.858 to 1 of the radius
  // --- dial (dial.js) ---
  dialZ: 5.8,           // [R] 3.7 under the crystal's top: from the parallax between the crown and the dial
  dialR: 16.2,          // [E] its rim, under the inner ring
  tickR: 14.75,         // [R] middle of the minute ticks: 14.75 to 14.81 by the case's 41 mm
  tickLen: 0.5, tickW: 0.2,        // [R]
  dateTick: [14.55, 15.35, 0.5],   // [R] the block at 3: from, to, width
  markerR0: 10.4, markerR1: 14.82, // [R] mean of opposite markers, which cancels their height
  markerTop: 6.5,       // [E] 0.7 over the dial
  marker12: [2.08, 1.38],          // [R] width at the outer and the inner end
  markerQ: [1.75, 0.95],           // [R] 6 and 9
  marker: [0.95, 0.86],            // [R] the other eight
  // date window at 3: [x0, x1, half height]
  dateFrame: [9.85, 14.12, 1.63],  // [R] mean of two pictures tilted opposite ways
  dateHole: [10.35, 13.65, 1.15],  // [R]
  dateDrop: 0.45,       // [E] the date ring under the dial's face, clear of the movement's top
  // power reserve: a sunk fan
  prX: -3.35, prY: -5.75,          // [R] pivot
  prR: 4.9,             // [R] the fan's outer edge
  prRib: 3.3,           // [R] ribs from here out; concentric grooves inside
  prSide: 0.7,          // [R] each straight side lies this far outside the line through the pivot
  prHub: 0.95,          // [R] round end of the fan behind the pivot
  prDrop: 0.28,         // [R] its wall is about as wide as a marker's bevel on the macro
  prEmpty: 90, prFull: 189.7,      // [R] degrees from +X, anticlockwise, of the two applied blocks
  prHand: 4.45,         // [R]
  prHubTop: 6.6,        // [E]
  // print
  gsY: 8.15,            // [R] centre of the applied GS, 2.8 wide, 2.28 tall
  nameY: 6.06, nameW: 8.65,        // [R] centre and width of Grand Seiko
  driveY: -8.21, driveW: 5.56, driveCap: 0.61,   // [R] SPRING DRIVE
  // --- hands (hands.js): height of each hand's top face ---
  hourZ: 6.95, minuteZ: 7.35, secondsZ: 7.65, capZ: 7.85,   // [R] parallax of the hub: 1.7 to 1.9 over the dial
  handThick: 0.25,      // [E]
  hourLen: 10.0, hourTail: 3.26, hourHalf: 1.08,      // [R] hourHalf: half its width, at the pivot
  minuteLen: 13.85, minuteTail: 3.1, minuteHalf: 0.92, // [R]
  secondsLen: 14.6, secondsTail: 5.15,                // [R]
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** A smooth line through [t, v] points, held level past its ends. */
export function smoothRun(P) {
  const slope = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); });
  return (y) => {
    if (y <= P[0][0]) return P[0][1];
    if (y >= P[P.length - 1][0]) return P[P.length - 1][1];
    let i = 0;
    while (y > P[i + 1][0]) i++;
    const h = P[i + 1][0] - P[i][0], t = (y - P[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * slope[i] + (3 * t2 - 2 * t3) * P[i + 1][1] + (t3 - t2) * h * slope[i + 1];
  };
}

// The case is four long surfaces that run from lug tip to lug tip on each side. Going outwards from the bezel:
//   the TOP, hairline brushed, from the bezel (and the lug's inner edge) to line B
//   the SHOULDER, a mirror-polished flat (Zaratsu), from line B down and out to line C, the case's widest line
//   the FLANK, mirror polished, from line C down and IN to line F, its foot; it is gently convex
//   the underside of the lugs
// Each line is given as x and z against |y|. [R] front picture, corrected for its 14.5 degree tilt, and side photograph.
const BX = smoothRun([[0, 19.12], [1.2, 19.11], [2.6, 19.0], [5, 18.62], [8, 17.8], [10.5, 17.0], [13.1, 15.95], [16, 15.0], [19.6, 13.95], [22.2, 13.0], [24.2, 12.25]]);
const BZ = smoothRun([[0, 6.6], [8, 6.6], [11, 6.5], [13.4, 6.3], [16, 5.6], [18.6, 4.3], [20.5, 3.05], [22, 1.85], [24.2, -0.25]]);
const CX = smoothRun([[0, 20.5], [1.2, 20.47], [4.9, 19.87], [8.9, 18.85], [10.5, 18.2], [12.5, 17.2], [15.5, 16.05], [18, 15.12], [20, 14.3], [22, 13.42], [24.2, 12.42]]);
const CZ = smoothRun([[0, 5.3], [6.5, 5.2], [10, 4.95], [13.4, 4.4], [16, 3.55], [18.6, 2.35], [20.5, 1.35], [22, 0.4], [24.2, -1.5]]);
const FX = smoothRun([[0, 19.2], [1.2, 19.17], [4.9, 18.6], [8.9, 17.65], [10.5, 17.05], [12.5, 16.2], [15.5, 15.2], [18, 14.45], [20, 13.75], [22, 13.0], [24.2, 12.1]]);
const FZ = smoothRun([[0, -0.6], [9, -0.65], [13.4, -1.1], [16, -1.6], [18.6, -2.1], [22, -2.65], [24.5, -2.85]]);
/** The case's long lines at |y|: { x, z } (x positive). B top/shoulder, C shoulder/flank (widest), F the flank's foot. */
export const lineB = (y) => { const a = Math.abs(y); return { x: BX(a), z: BZ(a) }; };
export const lineC = (y) => { const a = Math.abs(y); return { x: CX(a), z: CZ(a) }; };
export const lineF = (y) => { const a = Math.abs(y); return { x: FX(a), z: FZ(a) }; };
/** Height of the lugs' brushed top at |y|; it is level across (it does not tilt outwards). */
export const lugTop = (y) => BZ(Math.abs(y));
export const lugUnder = (y) => FZ(Math.abs(y));
/** Slope dz/d|y| of the lug's top. */
export const lugSlope = (y) => { const a = Math.abs(y); return (BZ(a + 0.01) - BZ(a - 0.01)) / 0.02; };
/** Where the slanting end of a lug lies, |y| at x: lugTipY at the inner face, lugCornerY at the outer edge. */
export const lugEndY = (x) => D.lugTipY - (D.lugTipY - D.lugCornerY) * clamp01((Math.abs(x) - D.lugInnerX) / (12.4 - D.lugInnerX));

/** Outside of the crystal: height at radius r. */
export function glassOuter(r) { const a = Math.min(Math.abs(r) / D.glassR, 1); return D.glassTop - (D.glassTop - D.glassEdgeZ) * a * a; }
/** Underside of the crystal at radius r: it follows the outside. */
export function glassInner(r) { return glassOuter(r) - D.glassThick; }

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims(d = D) {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs((d.glassTop - d.backZ) - 12.5) < 0.05, `thickness is ${(d.glassTop - d.backZ).toFixed(2)}, not 12.5`);
  need(Math.abs(2 * d.caseR - 41) < 0.05 && Math.abs(lineC(0).x - d.caseR) < 1e-6, 'the case is not 41.0 across');
  need(Math.abs(2 * d.lugTipY - 49) < 0.05, 'lug to lug is not 49.0');
  need(d.glassR < d.bezelInnerR && d.bezelInnerR < d.bezelTopR && d.bezelTopR < d.bezelR && d.bezelR < d.caseR, 'crystal, bezel and case are out of order');
  need(d.bezelFootZ - d.caseTopZ >= 0.08 && d.bezelTopZ > d.bezelFootZ && d.caseTopZ > d.creaseZ && d.creaseZ > d.footZ, 'bezel, case top and crease are out of order');
  need(d.glassEdgeZ >= d.bezelTopZ && d.glassEdgeZ < d.glassTop, 'the crystal\'s edge does not stand over the bezel');
  for (let y = 0; y <= 24; y += 0.5) {
    const B = lineB(y), C = lineC(y), F = lineF(y);
    need(C.x - B.x > 0.12 && B.z - C.z > 0.6, `the shoulder vanishes at y ${y}`);
    need(C.x > F.x && C.z - F.z > 1.2, `the flank is upside down or too thin at y ${y}`);
    if (y < 19.1) need(B.x >= Math.sqrt(19.1 * 19.1 - y * y) - 0.001, `the brushed top runs in under the bezel at y ${y}`);
  }
  need(d.dialZ < d.rehautZ1 && d.rehautR0 < d.rehautR1 && d.rehautR1 < d.glassR && d.rehautR0 < d.dialR, 'the inner ring does not cover the dial\'s rim');
  need(d.rehautZ1 < glassInner(d.rehautR1) + 0.3, 'the inner ring runs through the crystal');
  need(d.tickR + d.tickLen / 2 < d.rehautR0 && d.dateTick[1] < d.rehautR0, 'the minute track runs under the inner ring');
  need(d.markerR1 < d.tickR + d.tickLen / 2 + 0.01, 'the markers run past the minute track');
  const z = [d.markerTop, d.hourZ - d.handThick, d.hourZ, d.minuteZ - d.handThick, d.minuteZ];
  need(z[1] - z[0] >= 0.18, `the hour hand clears the markers by only ${(z[1] - z[0]).toFixed(2)}`);
  need(d.hourZ - d.handThick - d.prHubTop >= 0.08, 'the hour hand touches the power-reserve hand');
  need(z[3] - z[2] >= 0.1 && d.secondsZ - 0.15 - d.minuteZ >= 0.1 && d.capZ > d.secondsZ, 'two hands are closer than 0.1 mm');
  need(glassInner(0) - d.capZ >= 0.3, `only ${(glassInner(0) - d.capZ).toFixed(2)} mm between the hands and the crystal`);
  need(glassInner(d.minuteLen) - d.minuteZ >= 0.2 && glassInner(d.secondsLen) - d.secondsZ >= 0.1, 'a hand\'s tip touches the crystal');
  need(d.minuteLen < d.markerR1 && d.secondsLen < d.tickR + d.tickLen / 2, 'a hand is too long');
  need(Math.hypot(d.prX, d.prY) - d.prHub > 0.8 && Math.hypot(d.prX, d.prY) + d.prR < d.tickR, 'the power-reserve fan does not fit');
  need(d.crownX0 < d.caseR && d.crownX1 > d.caseR && d.crownZ + d.crownR < d.bezelFootZ, 'the crown touches the bezel or floats');
  need(lugTop(d.barY) - d.barZ >= d.barR + 0.4 && d.barZ - lugUnder(d.barY) >= d.barR + 0.4, 'the spring bar is not inside the lug');
  need(d.backGlassR <= d.backLipR0 && d.backLipR0 < d.ridgeR0 && d.ridgeR0 < d.ridgeR1 && d.ridgeR1 < d.backRingR0 && d.backRingR0 < d.backR && d.backR < d.footR, 'the back\'s rings are out of order');
  need(d.backZ < d.backRingZ && d.backRingZ < d.backEdgeZ && d.backEdgeZ < d.footZ, 'the back\'s heights are out of order');
  need(d.rotorZ - (d.backZ + d.backGlassThick) >= 0.3, 'the rotor is too close to the back\'s glass');
  need(d.dialZ - d.dateDrop - d.movementTopZ >= 0.1, 'the date ring lies in the top of the movement');
  need(d.bridgeZ - d.rotorZ >= 0.5 && d.movementTopZ < d.dialZ - 0.3 && d.movementR < d.footR, 'the movement does not fit in the case');
  return bad;
}
