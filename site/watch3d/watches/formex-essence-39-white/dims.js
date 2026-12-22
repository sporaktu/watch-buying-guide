// Shared dimensions of the Formex Essence 39 Alpine White, ref. 0339.1.6613.101, mm. How each was read, and off which
// picture: research/watch3d/formex-essence-39-white.md.
// [M] the maker's figure, [P] press, [R] read off a named picture at a stated scale, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the lower edge of the case's brushed flank.
// No three.js here: node loads this file to run checkDims().

export const D = {
  // --- over all ---
  caseHalf: 19.5,       // [M] 39 mm: half the width across the flanks at 3 and 9
  lugTipY: 22.75,       // [M] 45.5 mm lug to lug: the inner corner of each lug's end
  lugGap: 10.0,         // [M] 20 mm between the lugs: half of it
  thickness: 10.0,      // [M] back to crystal. Press gives 10.5; the side pictures read 9.8 [R]
  glassTop: 8.8, backZ: -1.2,

  // --- lower case, plan. The flank is an arc about 3 o'clock, then a straight line to the lug's outer corner ---
  flankR: 19.0, flankTanY: 6.5,         // [R] arc radius, and where it runs into the straight: the maker's front (WatchTime's copy, 12.1 px/mm) and the back picture agree to 0.1
  lugCornerX: 13.2, lugCornerY: 20.8,   // [R] the lug's outer corner; from here the end runs straight to (lugGap, lugTipY)
  gapWallR: 19.35,      // [R] between the lugs the case ends in this round wall, just outside the bezel, and the end link starts here (maker's front, back view)

  // --- lower case, heights ---
  shoulderZ: 5.85, shoulderR: 19.0,     // [R] the brushed shoulder round the bezel (it runs on under the bezel) ...
  creaseR: 21.21, creaseC: 0.7, creaseZ: 5.7,   // [R] ... to a crease: an arc about a point this far beyond the middle. It leaves the lug at
                        // y = 18.0 by the bracelet (maker's front) and at 13.5 on the flank (Fratello 7: 13.6 to 14)
  lugFall: 1.304,       // [R] outside the crease the lug faces fall this much a millimetre further out (a cone about the same point)
  topBevel: 0.28,       // [R] polished bevel between flank and top; 0.5 along the lug faces
  lowFlatY: 12.0,       // [R] the flank's lower edge is level to here, ...
  lowBendY: 18.9, lowBendZ: -1.5,       // [R] ... falls straight to here, ...
  lugLowZ: -1.75,       // [R] ... and the lug's end stands on this

  // --- upper case: bezel, held by four screws ---
  bezelTopZ: 8.65,      // [R] the flat, brushed 12 to 6
  bezelIn: 15.0,        // [R] opening round the crystal
  bezelFlat: 17.5,      // [R] outer edge of the brushed flat
  bezelOut: 19.3, bezelChamferZ: 6.45,  // [R] foot of the polished slope
  bezelFootZ: 5.95,     // [R] the brushed upright band under it ends just over the shoulder: a dark line shows
  screwXY: 13.3,        // [R] the four socket screws at (+-, +-)
  screwR: 1.25, screwTopZ: 7.25, screwHex: 1.5,   // [R] head radius, top, socket across flats
  screwPocketR: 1.62,   // [R] round pocket cut through the bezel's slope about each screw

  // --- crystal ---
  glassR: 14.95, glassLow: 7.45,        // [E] flat sapphire, 1.35 thick, a hair proud of the bezel
  glassBevel: 0.2,      // [R]

  // --- dial ---
  dialZ: 5.7,           // [R] 0.95 under the plane of the ticks
  dialR: 13.4,          // grooved plate, runs under the ring
  ringIn: 13.05, ringStepZ: 6.45,       // [R] the minute ring's inner edge stands this high
  ringOut: 15.05, ringOutZ: 6.95,       // [E] and rises to here at the bezel's inner wall
  tickR: 13.9,          // [R] middle of the minute ticks: the ruler for the whole dial
  groovePitch: 1.366, grooveN: 9, grooveW: 0.36, grooveD: 0.1,   // [R] 19 grooves, one through the centre; depth [E]
  markIn: 9.16, markOut: 12.88, markW: 1.18, markH: 0.45,   // [R] applied markers
  mark12: 0.64,         // [R] the two bars at 12 stand this far either side of the middle
  mark6In: 11.8,        // [R] the short marker under the date
  dateY: -10.37,        // [R] middle of the date opening
  dateDiscZ: 5.05,      // [E]

  // --- hands (heights [R] to 0.1 off the tilted macros) ---
  hourLen: 7.95, minuteLen: 12.1, secLen: 13.2, secTail: 3.85,   // [R]
  hourZ: [6.3, 6.55], minuteZ: [6.67, 6.92], secZ: [7.03, 7.13], pinTop: 7.2,

  // --- crown ---
  crownZ: 3.1, crownR: 2.97, crownFaceR: 2.6, crownIn: 19.75, crownOut: 22.05, crownTeeth: 10,   // [R]

  // --- back. x here is the watch's own (+ is 3 o'clock), not the picture's ---
  backScrew: 11.05, backPin: 13.0,      // [R] four slotted screws and four pins at (+-, +-)
  backGlassR: 11.45,    // [R] what shows of the movement
  backRingR: 14.1,      // [R] the lettered ring lies between the glass and this
  backPlateR: 17.76, backPlateTurn: 19, backPlateRound: 1.0, backPlateCut: 17.05,   // [R] the plate's outline: backOutline()
  backSeam: 0.12,       // [R] the dark line round it: the plate ends half of it inside the outline, the case half outside
  backPlateZ: -0.15,    // [R] nearly flush with the flank's lower edge; the case's underside round it lies the same
  backRingZ: [-0.6, -1.15], backRingIn: 12.05,   // [R] the lettered ring is a cone from backRingR in to here
  backGlassZ: -1.2, backGlassIn: -0.4,  // [E] the glass 0.8 thick: the rotor's boss appears 0.43 above the plate in three pictures
  movementZ: [-0.17, 4.45],             // [E] rotor's boss, about level with the plate, to dial side: SW200-2 is 4.6 thick [P]
};

export const DEG = Math.PI / 180;

/** Half the width of the lower case at height y on the dial: the flank's plan outline. */
export function flankX(y) {
  const a = Math.abs(y), m = (flankAt(D.flankTanY) - D.lugCornerX) / (D.lugCornerY - D.flankTanY);
  if (a <= D.flankTanY) return flankAt(a);
  if (a <= D.lugCornerY) return D.lugCornerX + m * (D.lugCornerY - a);
  return D.lugCornerX - (a - D.lugCornerY) * (D.lugCornerX - D.lugGap) / (D.lugTipY - D.lugCornerY);
}
const flankAt = (a) => D.caseHalf - D.flankR + Math.sqrt(D.flankR ** 2 - a * a);

/** Height of the lower case's top at (x, y): the brushed shoulder, then the lug face. The end links' shoulders follow it. */
export function caseTopZ(x, y) {
  const past = creaseDist(x, y) - D.creaseR;
  return past > 0 ? D.creaseZ - D.lugFall * past : shoulderTopZ(x, y);
}
/** Distance from the point the lugs' crease is drawn about: creaseR on the crease. */
export const creaseDist = (x, y) => Math.hypot(x, Math.abs(y) + D.creaseC);
/** The crease's y at x, on the 12 o'clock side. */
export const creaseY = (x) => Math.sqrt(D.creaseR ** 2 - x * x) - D.creaseC;
/** Height of the shoulder inside the crease: level to shoulderR, then a little down to the crease. */
export function shoulderTopZ(x, y) {
  const r = Math.hypot(x, y) || 1, s = Math.abs(y) / r, out = Math.sqrt(D.creaseR ** 2 - (D.creaseC * x / r) ** 2) - D.creaseC * s;   // the crease's distance from the middle, this way
  return D.shoulderZ + (D.creaseZ - D.shoulderZ) * Math.min(1, Math.max(0, r - D.shoulderR) / (out - D.shoulderR));
}

/** Height of the flank's lower edge at y. */
export function caseLowZ(y) {
  const a = Math.abs(y);
  if (a <= D.lowFlatY) return 0;
  if (a <= D.lowBendY) return D.lowBendZ * (a - D.lowFlatY) / (D.lowBendY - D.lowFlatY);
  return Math.max(D.lugLowZ, D.lowBendZ + (D.lugLowZ - D.lowBendZ) * (a - D.lowBendY) / 1.2);
}

/** The slope of the bezel at radius r. */
export const bezelZ = (r) => r <= D.bezelFlat ? D.bezelTopZ : D.bezelTopZ + (D.bezelChamferZ - D.bezelTopZ) * (r - D.bezelFlat) / (D.bezelOut - D.bezelFlat);

/** Height of the minute ring at radius r. */
export const ringZ = (r) => D.ringStepZ + (D.ringOutZ - D.ringStepZ) * (r - D.ringIn) / (D.ringOut - D.ringIn);

/**
 * The outline of the back plate, the middle of its dark seam moved out by d: [x, y] points, anticlockwise about +Z. A circle
 * that eight straight lines touch, 19 degrees either side of each axis; they meet in four rounded corners; at 3 o'clock, by
 * the crown, it is cut off straight.
 */
export function backOutline(d = 0, n = 12) {
  const R = D.backPlateR, t = D.backPlateTurn, q = D.backPlateRound, cut = D.backPlateCut + d, c = (R - q) / Math.cos((45 - t) * DEG), pts = [];
  for (let k = 0; k < 4; k++) {
    for (let i = 0; i <= n; i++) { const a = (90 * k - t + 2 * t * i / n) * DEG; pts.push([(R + d) * Math.cos(a), (R + d) * Math.sin(a)]); }
    for (let i = 0; i <= n; i++) { const a = (90 * k + t + (90 - 2 * t) * i / n) * DEG, m = (90 * k + 45) * DEG; pts.push([c * Math.cos(m) + (q + d) * Math.cos(a), c * Math.sin(m) + (q + d) * Math.sin(a)]); }
  }
  const y = Math.sqrt((R + d) ** 2 - cut ** 2), kept = pts.filter(p => p[0] < cut - 1e-6);
  const at = kept.findIndex((p, i) => p[1] > 0 && p[0] > R / 2 && kept[(i + kept.length - 1) % kept.length][1] < 0 || (i === 0 && p[1] > 0));
  kept.splice(at, 0, [cut, -y], [cut, y]);
  return kept;
}

/** Returns a list of failures, empty when every check holds. */
export function checkDims(d = D) {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs(d.glassTop - d.backZ - d.thickness) < 0.02, `thickness is ${(d.glassTop - d.backZ).toFixed(2)}, not ${d.thickness}`);
  need(Math.abs(2 * flankX(0) - 39) < 0.02, `the case is ${(2 * flankX(0)).toFixed(2)} wide, not 39`);
  need(Math.abs(2 * d.lugTipY - 45.5) < 0.02 && Math.abs(2 * d.lugGap - 20) < 0.02, 'lug to lug or lug gap is off the maker\'s figure');
  need(Math.abs(flankX(d.lugTipY) - d.lugGap) < 0.01, 'the lug\'s end does not reach its inner corner');
  const tips = [caseTopZ(d.lugCornerX, d.lugCornerY), caseTopZ(d.lugGap, d.lugTipY)];
  need(Math.abs(tips[0] - tips[1]) < 0.35, `the lug's end is not level: ${tips.map(v => v.toFixed(2))}`);
  need(tips[1] - d.lugLowZ > 1.2, 'the lug\'s end is too thin');
  need(d.bezelIn < d.bezelFlat && d.bezelFlat < d.bezelOut && d.bezelOut < d.caseHalf, 'the bezel\'s radii are out of order');
  need(d.shoulderZ < d.bezelFootZ && d.bezelFootZ < d.bezelChamferZ && d.bezelChamferZ < d.bezelTopZ, 'the bezel\'s heights are out of order');
  need(Math.hypot(d.screwXY, d.screwXY) + d.screwR < Math.hypot(flankX(d.screwXY), d.screwXY), 'a case screw hangs over the flank');
  need(d.glassLow - d.pinTop >= 0.2, `only ${(d.glassLow - d.pinTop).toFixed(2)} between the hands and the crystal`);
  need(d.hourZ[0] - (d.dialZ + d.markH) >= 0.1, 'the hour hand has no air over the markers');
  need(d.minuteZ[0] - d.hourZ[1] >= 0.1 && d.secZ[0] - d.minuteZ[1] >= 0.1, 'the hands have no air between them');
  need(d.minuteLen < d.markOut && d.secLen < d.tickR, 'a hand is too long');
  need(d.secLen < d.ringIn || d.secZ[0] - ringZ(d.secLen) >= 0.3, 'the seconds hand touches the minute ring');
  need(d.markOut < d.ringIn && d.markIn > 4, 'the markers do not fit the grooved dial');
  need(d.dialZ > d.movementZ[1] + 0.4 && d.dateDiscZ > d.movementZ[1] && d.dateDiscZ < d.dialZ - d.grooveD, 'dial, date disc and movement overlap');
  need(d.crownZ - d.crownR > 0 && d.crownIn > d.caseHalf, 'the crown is off the flank');
  need(d.backGlassR < d.backRingR && d.backRingR < d.backPlateCut, 'the back\'s radii are out of order');
  need(d.backGlassIn < d.movementZ[0] - 0.2, 'the rotor touches the back glass');
  need(Math.hypot(d.backScrew, d.backScrew) - 1 > d.backRingR, 'the back\'s screws stand in its lettering');
  return bad;
}
