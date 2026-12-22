// Shared dimensions of the Bulgari Octo Finissimo Automatic, ref. 103297, mm. Sources, scales and how each figure was
// read: research/watch3d/octo-finissimo.md.
// [M] maker, [P] press, [R] read off a picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X. z = 0 is the case's flat underside (the case back's face,
// flush with the flanks' lower edge); the lugs' feet hang below it. 6.40 over all is from those feet to the top of the glass.
// Heights are read off the maker's side picture and scaled so that they add up to 6.40 (the picture itself measures
// about 6.9 by its own length: see the research file).
// No three.js here: node loads this file to run checkDims().
export const DEG = Math.PI / 180;

export const D = {
  // --- the case (case.js). Its corners are cut at 45 degrees and stepped: every corner face is a function of
  //     s = |x| + |y| alone, so a "corner line" below is that sum ---
  flankX: 20.0,       // [M] 40 across, flank to flank
  flankTopY: 11.05,   // [R] half length of the flank at its top edge...
  flankLowY: 11.9,    // [R] ...and from chamferLowZ down to z = 0: its upper corners are clipped by the polished bevel
  hoodY: 19.85,       // [R] the brushed top ends here at 12 and 6, between the bracelet's tabs...
  hoodEndY: 20.6,     // [R] ...and a polished bevel falls to here
  hoodEndZ: 2.35,     // [R] height of that bevel's lower edge
  topZ: 2.98,         // [R] the brushed top of the case ("tier c")
  s0: 31.05,          // [R] corner line where that top ends and the polished bevel starts
  s1: 31.9,           // [R] ...where the bevel ends and the riser drops straight
  chamferLowZ: 2.37,  // [R] height at s1
  lowTopZ: 2.13,      // [R] the lower brushed step ("tier d"), from s1 to s2
  s2: 34.9,           // [R] the big mirror facet of the lug starts here...
  s3: 38.4,           // [R] ...and ends here
  facetLowZ: -0.68,   // [R] ...at this height; an upright polished face falls from there to the foot
  footZ: -1.37,       // [R] the lugs' feet, the lowest point of the watch's head
  lugX: 19.0,         // [R] outer face of the lugs, polished: from s1 to s3
  lugInX: 15.25,      // [R] inner face of the lugs: the bracelet runs between
  tabX: 10.85,        // [R] the notch for the bracelet's tab is lugInX to tabX wide...
  tabY: 16.9,         // [R] ...and starts at this |y|
  // underside of the lug, along s: flat at 0 to u0, an S down to the foot at u1
  u0: 33.8, u1: 36.2, // [R]
  edge: 0.05,         // [E] the hair-thin polished line on every sharp edge
  // --- octagon and bezel (bezel.js) ---
  octApo: 19.9,       // [R] the polished octagon between case and bezel: axis to the middle of a side (sides at 12, 1:30, 3...)
  octZ0: 2.98, octZ1: 3.36, // [R] its upright polished edge
  octInZ: 3.5,        // [E] its face rises to this at the bezel's foot
  bezelR: 19.65,      // [R] the round bezel
  bezelZ0: 3.5, bezelZ1: 3.7, // [R] its upright polished band
  bezelInR: 16.9, bezelInZ: 4.44, // [R] inner edge of its brushed cone: it rises 0.74 over 2.75
  glassR: 16.8,       // [R]
  glassEdgeZ: 4.46,   // [R] the dome starts here at the edge...
  glassTop: 5.03,     // [M] with footZ: 6.40 over all; ...and tops out here
  glassUnder: 4.27,   // [E] flat underside
  // --- flange and dial (dial.js) ---
  flangeR: 16.75,     // [E] outer edge of the blasted ring round the dial, under the glass
  flangeZ: 3.86,      // [E] its flat face
  openApo: 15.27,     // [R] its eight-sided opening: axis to the middle of a side (sides at 12, 1:30, 3...), regular
  dialZ: 3.42,        // [E] the dial's face
  dialUnder: 3.12,    // [E]
  markR1: 14.7,       // [R] outer end of the batons at 3 and 9 (0.57 inside the opening)...
  markR1d: 15.2,      // [R] ...and of the other six: they follow the opening's slanted sides
  markR0: 9.77, markR0d: 10.05, // [R] inner ends
  markW: 0.48,        // [R] width
  markTop: 3.56,      // [E]
  n12: { x0: -1.48, x1: -0.97, x2: -0.48, x3: 1.52, y0: 8.5, y1: 14.65 },  // [R] applied 12: the 1's bar x0..x1, the 2 x2..x3
  n6: { x0: -1.13, x1: 1.03, y0: -14.7, y1: -8.53 },                        // [R] applied 6
  nameY: 5.3, nameW: 10.7, nameCap: 1.02, nameX: 0, // [R] applied BVLGARI: middle of its height, width over all, cap height
  swissY: -14.76, swissX: -2.94, madeX: 2.76, swissCap: 0.52,      // [R] SWISS and MADE: middle of their height, middle of each word
  subX: -6.48, subY: -6.47,   // [R] centre of the small seconds
  subR1: 4.92, subR0l: 3.15, subR0s: 3.95, subW: 0.2, // [R] printed marks: outer end, inner end of the four long and the eight short, width
  // --- hands (hands.js), undersides and tops in the order they are stacked ---
  subHandZ0: 3.5, subHandZ1: 3.62,
  hourZ0: 3.66, hourZ1: 3.83,  // clears the batons' tops
  minuteZ0: 3.9, minuteZ1: 4.07,
  capZ: 4.13,         // [E]
  minuteLen: 13.28,   // [R] pivot to tip: four photographs of real watches give 13.2 to 13.3, 8.3 to 8.45 and 4.3; the maker's
                      // own pictures give 13.7, 9.2 and 4.5. The photographs are followed
  hourLen: 8.42,      // [R]
  subHandLen: 4.33,   // [R]
  // --- crown (case.js) ---
  crownZ: 1.55,       // [R] its axis
  crownR: 2.45,       // [R] over its eight pairs of raised blocks...
  crownBodyR: 2.3,    // [R] ...and the body between them
  crownX0: 20.2, crownX1: 22.0, // [R] inner and outer end of the body
  crownStoneR: 1.5, crownStoneX: 22.3, // [R] the black ceramic insert
  // --- case back (back.js) ---
  backOpenR: 18.0,    // [R] edge of the opening in the plate
  backGlassR: 17.95, backGlassZ0: 0.04, backGlassZ1: 0.6, // [E]
  backScrews: [[9.0, 17.75], [17.3, 9.8]], // [R] |x|, |y| of the eight five-sided screws
  backScrewR: 1.15,   // [R] their round sinks
  // --- calibre BVL 138 (movement.js) ---
  moveR: 18.3,        // [M] 36.6 across
  moveZ0: 0.8,        // [E] top of the bridges as seen from the back, 0.2 inside the glass...
  moveZ1: 3.03,       // [M] ...and the dial side: 2.23 thick
};

/** Height of the case's top face at the corner line s (outside the octagon). */
export function topAt(s) {
  if (s <= D.s0) return D.topZ;
  if (s <= D.s1) return D.topZ + (D.chamferLowZ - D.topZ) * (s - D.s0) / (D.s1 - D.s0);
  if (s <= D.s2) return D.lowTopZ;
  return D.lowTopZ + (D.facetLowZ - D.lowTopZ) * Math.min(1, (s - D.s2) / (D.s3 - D.s2));
}
/** Height of the lug's underside at the corner line s: flat, an S that steepens and ends in a crease, then the foot. */
export function underAt(s) {
  if (s <= D.u0) return 0;
  if (s >= D.u1) return D.footZ;
  const t = (s - D.u0) / (D.u1 - D.u0);
  return D.footZ * (0.62 * t * t + 0.38 * t * t * (3 - 2 * t));
}
/** Slope of the lug's big facet in a plane x = constant: dz/dy. The end link's face carries it on, flush. */
export const facetSlope = (D.facetLowZ - D.lowTopZ) / (D.s3 - D.s2);
/** The end link's face at |y|, in line with the lug's facet at its inner side. */
export const endFaceZ = (y) => D.lowTopZ + facetSlope * (Math.abs(y) - (D.s2 - D.lugInX));

/** Distance from the axis to a regular octagon with sides facing 0, 45, 90... degrees, in the direction a (radians). */
export function octR(apo, a) {
  const q = Math.PI / 4, t = a - q * Math.round(a / q);
  return apo / Math.cos(t);
}
/** Its eight corners, anticlockwise, the first at 22.5 degrees. */
export const octagon = (apo) => Array.from({ length: 8 }, (_, k) => {
  const a = (k + 0.5) * Math.PI / 4, r = apo / Math.cos(Math.PI / 8);
  return [r * Math.cos(a), r * Math.sin(a)];
});

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  const near = (a, b, e) => Math.abs(a - b) <= e;
  need(near(2 * D.flankX, 40, 0.02), `the case is ${(2 * D.flankX).toFixed(2)} across, not 40`);
  need(near(D.glassTop - D.footZ, 6.4, 0.01), `thickness is ${(D.glassTop - D.footZ).toFixed(2)}, not 6.40`);
  need(near(2 * (D.s3 - D.lugInX), 46.2, 0.3), `lug to lug is ${(2 * (D.s3 - D.lugInX)).toFixed(2)}, not about 46`);
  need(near(D.moveZ1 - D.moveZ0, 2.23, 0.005), 'the movement is not 2.23 thick');
  need(near(2 * D.moveR, 36.6, 0.01), 'the movement is not 36.6 across');
  const up = [D.footZ, D.facetLowZ, 0, D.lowTopZ, D.chamferLowZ, D.topZ, D.octZ1, D.bezelZ0, D.bezelZ1, D.bezelInZ, D.glassEdgeZ, D.glassTop];
  for (let i = 1; i < up.length; i++) need(up[i] > up[i - 1], `the case heights are out of order at ${up[i]}`);
  need(D.octZ0 === D.topZ && D.octInZ === D.bezelZ0, 'octagon, case and bezel do not meet');
  const s = [D.s0, D.s1, D.u0, D.s2, D.u1, D.s3];
  for (let i = 1; i < s.length; i++) need(s[i] > s[i - 1], 'the corner lines are out of order');
  need(near(D.flankX + D.flankTopY, D.s0, 0.02) && near(D.flankX + D.flankLowY, D.s1, 0.02), 'the flank does not meet the corner bevel');
  need(D.lugX < D.flankX && D.lugX + D.flankLowY < D.s1, 'the lug does not start behind the flank');
  need(D.octApo < D.flankX && D.bezelR < D.octApo && D.octApo / Math.cos(Math.PI / 8) < D.s0 / Math.SQRT2, 'bezel, octagon and case are out of order');
  need(D.octApo < D.hoodEndY && D.hoodY < D.hoodEndY, 'the octagon overhangs the case at 12');
  need(D.glassR < D.bezelInR && D.flangeR < D.glassR && octR(D.openApo, Math.PI / 8) < D.flangeR - 0.15, 'glass, flange and dial opening are out of order');
  need(D.markR1 < D.openApo - 0.3 && D.markR1d < octR(D.openApo, Math.PI / 6) - 0.3, 'a baton touches the edge of the opening');
  need(D.n12.y1 < D.openApo - 0.3 && D.n6.y0 > -D.openApo + 0.3, 'a numeral touches the edge of the opening');
  need(D.dialUnder - D.moveZ1 >= 0.05 && D.moveZ0 - D.backGlassZ1 >= 0.15, 'the movement touches the dial or the back glass');
  need(D.subHandZ0 - D.dialZ >= 0.07 && D.hourZ0 - D.markTop >= 0.1 && D.minuteZ0 - D.hourZ1 >= 0.06, 'the hands are too close to what is under them');
  need(D.capZ >= D.minuteZ1 && D.glassUnder - D.capZ >= 0.12, 'too little room between the hands and the glass');
  need(D.minuteLen < D.openApo - 0.8 && Math.hypot(D.subX, D.subY) - D.subHandLen > 1.5, 'a hand is too long');
  need(D.hourLen > Math.hypot(D.subX, D.subY) - D.subHandLen ? D.subHandZ1 <= D.hourZ0 : true, 'the hour hand would hit the small seconds hand');
  need(D.crownX0 > D.flankX && D.crownStoneX > D.crownX1 && D.crownStoneR < D.crownBodyR, 'the crown is out of order');
  need(D.backOpenR < Math.hypot(...D.backScrews[0]) - D.backScrewR && D.backGlassR < D.backOpenR, 'a case-back screw runs into the glass');
  need(D.tabX < D.lugInX && D.tabY < D.hoodY, 'the notch for the tab is out of order');
  return bad;
}
