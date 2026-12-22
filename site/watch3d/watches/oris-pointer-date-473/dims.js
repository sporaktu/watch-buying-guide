// Shared dimensions of the Oris Big Crown Pointer Date Calibre 473 model, mm. Where each figure comes from:
// research/watch3d/oris-pointer-date-473.md. [M] maker, [P] press, [R] read off a picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock (the crown) is +X. z = 0 is a little under the middle of the case.
// Overall: 38.0 across [M], 12.7 from the case back to the top of the domed crystal [P], 45.5 lug to lug [P], 19 between
// the lugs [M].
//
// Every part file reads its sizes from here, so that parts built separately meet. Each group names the file that owns
// it; where two parts meet, the figure on the seam is here and neither part invents its own.
// No three.js here: node loads this file to run checkDims().

export const D = {
  // --- mid-case and lugs (case.js): the steel between bezelZ0 and caseUnder, with the lugs ---
  caseR: 18.9,          // [R] the flank at its belly, a hair inside the bezel's edge
  caseTopR: 18.75,      // [E] the flank where it meets the bezel
  caseUnderR: 18.5,     // [R] the flank at its foot, before its small round
  caseTop: 2.85,        // the shoulder; the bezel stands on it
  bellyZ: 0.6,          // [E]
  caseUnder: -4.6,      // [R] the polished underside
  lugGap: 19.1,         // [M] 19 "interhorn width", with 0.05 of play a side for the bracelet
  lugTipY: 22.75,       // [P] 45.5 tip to tip, at the tip's inner corner...
  lugTipOuterY: 21.85,  // [R] ...the tip's end is cut slanting, its outer corner this much nearer the case
  lugTipTop: -2.06,     // [R] height of the lug's top at its tip's inner corner, 5.5 below the dial; lugTopR() gives the rest
  lugTipUnder: -4.3,    // [R] and of its underside: 1.4 above the back's lowest face
  barY: 20.6, barZ: -2.95, barR: 0.75,  // [E] spring bar axis (quick release on strap and bracelet [R])
  // --- crown (case.js): along +X at y = 0 ---
  crownZ: 0.4,          // [R] 3.0 below the dial
  crownR: 3.75,         // [R] 7.5 across the flutes
  crownNeckR: 2.6,      // [E] the smooth neck between case and crown
  crownX0: 19.53,       // [R] the fluted barrel starts here...
  crownX1: 22.08,       // [R] ...and ends here; a polished step, then a raised disc of crownDiscR
  crownEndX: 22.6,      // [R] the disc's brushed face, engraved ORIS
  crownDiscR: 3.28,     // [R]
  crownFlutes: 43,      // [R] rounded flutes, 8.35 degrees apart on the close picture
  // --- bezel (bezel.js): a smooth polished ring above bezelZ0 ---
  bezelZ0: 2.85,
  bezelR: 19.0,         // [M] 38.0 across
  bezelEdgeZ: 3.45,     // [R] top of its low upright edge: about level with the dial
  bezelStepR: 17.6, bezelStepZ: 4.55,   // [R] a fine dark groove runs round here; the slope from the edge ends at it
  bezelLipR: 16.7, bezelLipZ: 4.87,     // [R] the inner lip beside the crystal
  bezelBoreR: 16.62,    // the crystal's seat
  // --- crystal (bezel.js): sapphire domed on both sides [M]; glassOuter(r), glassInner(r) below ---
  glassR: 16.6,
  glassEdgeZ: 4.95,     // [E] where the dome leaves the crystal's upright edge
  glassTop: 6.9,        // 12.7 above backZ [P]
  glassInTop: 5.8, glassInEdge: 4.6,     // [E] its inner face: 1.1 thick at the middle, a flatter dome than the outside
  // --- flange, dial (dial.js) ---
  flangeR0: 16.0, flangeR1: 16.5, flangeZ1: 4.5,   // [R] the brushed steel wall between dial and crystal
  dialZ: 3.4,
  dialR: 16.0,          // [R] its visible edge
  dialEdgeR: 14.0,      // [E] flat to about here, then the rim falls very slightly [R: the light rolls at the date ring]
  dialEdgeDrop: 0.12,
  dialUnder: 2.95,
  railR0: 13.16, railR1: 13.90, railLine: 0.12, railStroke: 0.115,    // [R] the minute rail's two circles, centre lines
  triFrame: [1.1, 0.51], triLume: [0.9, 0.3],   // [R] the twelve wedges in the rail, wide side out: across the white frame and the lume in it
  numeralH: 2.46,       // [R] height of a flat figure; round ones overshoot 0.05 each way
  dateR: 14.75, dateH: 1.04,            // [R] the date figures' centres and height
  orisY: 6.47, orisCap: 1.47,           // [R] middle and cap height of ORIS
  bigCrownY: 4.25, bigCrownCap: 0.64, bigCrownW: 5.49,   // [R]
  fiveDaysY: 3.10, fiveDaysCap: 0.60, fiveDaysW: 3.05,   // [R]
  swissR: 12.57, swissCap: 0.62, swissDeg: 16.7,          // [R] SWISS and MADE, each this far from 6 o'clock
  subY: -8.89,          // [R] centre of the small seconds
  subR0: 2.88, subR1: 3.67, subLine: 0.126,                // [R] its two circles; twelve strokes between them
  // --- hands (hands.js). Heights are each hand's underside; from the dial up: small seconds, date, hour, minute ---
  secZ: 3.63, secThick: 0.09, secLen: 3.45, secTail: 1.4, secHubR: 0.75,     // [R]
  dateZ: 3.85, dateThick: 0.1, dateLen: 13.85, dateArrowR: 10.97, dateArrowW: 1.48, dateNeedleW: 0.24, dateHubR: 1.3, // [R]
  hourHubZ: 4.06, minuteHubZ: 4.4,   // [E] the two swords' hubs are thicker than their blades and reach down towards the hand below
  hourZ: 4.1, hourLen: 9.2, hourW: 1.27, hourLumeW: 0.96, hourLumeR0: 3.85, hourLumeR1: 8.73, hourPointR: 7.8,       // [R]
  minuteZ: 4.55, minuteLen: 13.75, minuteW: 1.13, minuteLumeW: 0.64, minuteLumeR0: 3.77, minuteLumeR1: 12.95, minutePointR: 12.25, // [R]
  handThick: 0.16, handHubR: 1.24, handNeckW: 0.72,      // [R]
  pinR: 0.49, capZ: 4.9,                // [R] the centre pin; the highest point under the crystal: 1.45 above the dial
  // --- case back (back.js): everything inside backR below the mid-case ---
  backZ: -5.8,          // its lowest face: the engraved ring
  backR: 18.1,          // [R] its foot, on the mid-case's underside
  backFaceR1: 16.6,     // [R] the flat engraved ring, from here...
  backFaceR0: 14.9,     // [R] ...to here; a polished slope runs in from it to the window
  backGlassR: 14.1,     // [R] the window
  backGlassZ: -5.55, backGlassIn: -4.65,  // [E] the sapphire's two faces
  notchR0: 15.4, notchHalfDeg: 4.1, notchPhase: -6.5,    // [R] six milled notches, 60 degrees apart, open outward; angle
                        //     from 12 o'clock, clockwise as seen from the back
  // --- calibre 473 (movement.js) ---
  mvtR: 15.0,           // [M] 30.0 across
  mvtTop: 2.85,         // under the dial
  bridgeZ: -4.3,        // [E] the brushed bridge's visible face
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (P, a) => {
  if (a <= P[0][0]) return P[0][1];
  for (let i = 1; i < P.length; i++) if (a <= P[i][0]) { const t = (a - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t; }
  return P[P.length - 1][1];
};
// A smooth line through points: Catmull-Rom slopes, so a surface swept along it has no facets.
const smoothLine = (P) => (a) => {
  if (a <= P[0][0]) return P[0][1];
  const n = P.length - 1;
  if (a >= P[n][0]) return P[n][1];
  let i = 0; while (a > P[i + 1][0]) i++;
  const s = (k) => (k <= 0 ? (P[1][1] - P[0][1]) / (P[1][0] - P[0][0]) : k >= n ? (P[n][1] - P[n - 1][1]) / (P[n][0] - P[n - 1][0]) : (P[k + 1][1] - P[k - 1][1]) / (P[k + 1][0] - P[k - 1][0]));
  const h = P[i + 1][0] - P[i][0], t = (a - P[i][0]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * s(i) + (-2 * t3 + 3 * t2) * P[i + 1][1] + (t3 - t2) * h * s(i + 1);
};

/** The flank's radius at height z, caseUnder to caseTop, away from the lugs. */
export function flankR(z) {
  if (z >= D.bellyZ) { const u = clamp01((z - D.bellyZ) / (D.caseTop - D.bellyZ)); return D.caseR - (D.caseR - D.caseTopR) * u * u; }
  const u = clamp01((D.bellyZ - z) / (D.bellyZ - D.caseUnder)); return D.caseR - (D.caseR - D.caseUnderR) * u * u;
}

// [R] The lugs' tops are one turned surface: 35 points read on five lugs, inner and outer edges, fall on one curve of the
// distance from the watch's axis within 0.08. It comes out from under the bezel nearly level and falls away to the tips.
const LUG_TOP = smoothLine([[18.0, 2.3], [19, 2.2], [20, 2.0], [21, 1.56], [22, 0.9], [23, -0.05], [24, -1.2], [24.7, -2.1], [25, -2.45]]);
/** Height of the lugs' tops at distance r from the watch's axis. */
export const lugTopR = (r) => LUG_TOP(r);
/** Top of a lug at |y| and |x|; without x, along its inner edge, which is the line the bracelet's end link shares. */
export const lugTop = (y, x = D.lugGap / 2) => LUG_TOP(Math.hypot(x, y));
/** Slope of that line at the tip, as a heading in radians: which way the end link hands the bracelet on. */
export const lugTopHeading = () => Math.atan((lugTop(D.lugTipY) - lugTop(D.lugTipY - 0.8)) / 0.8);

const LUG_UNDER = smoothLine([[13, D.caseUnder], [16, -4.6], [19, -4.52], [21, -4.4], [D.lugTipY, D.lugTipUnder]]);
/** Underside of a lug at |y|. */
export const lugUnder = (y) => LUG_UNDER(Math.abs(y));

const LUG_EDGE = smoothLine([[11.0, 15.36], [12.5, 14.78], [14, 14.38], [16, 13.84], [18, 13.3], [20, 12.72], [D.lugTipOuterY, 12.05]]);
/** Outer edge of a lug's top seen from above: a positive x at |y|. The inner edge is x = lugGap / 2. */
export function lugOuterX(y) {
  const a = Math.abs(y);
  return a <= 11 ? Math.sqrt(Math.max(0, D.caseR * D.caseR - a * a)) : LUG_EDGE(a);
}

/** The crystal's outer and inner faces at radius r: two spheres, each from its own top to its own edge at glassR. */
const dome = (top, edge, r) => { const sag = top - edge, R = (D.glassR * D.glassR + sag * sag) / (2 * sag); return top - R + Math.sqrt(R * R - r * r); };
export const glassOuter = (r) => dome(D.glassTop, D.glassEdgeZ, r);
export const glassInner = (r) => dome(D.glassInTop, D.glassInEdge, r);
/** Height of the dial's face at radius r. */
export const dialAt = (r) => { const u = clamp01((r - D.dialEdgeR) / (D.dialR - D.dialEdgeR)); return D.dialZ - D.dialEdgeDrop * u * u; };

/** Centre of each hour figure on the dial [R]; there is no 6, the small seconds stands there. 12 is n = 12. */
export const NUMERALS = {
  12: [-0.05, 11.02], 1: [5.87, 9.34], 2: [9.68, 5.30], 3: [11.09, 0.05], 4: [9.60, -5.53], 5: [5.42, -9.70],
  7: [-5.56, -9.70], 8: [-9.72, -5.58], 9: [-11.37, -0.01], 10: [-9.35, 5.20], 11: [-5.92, 9.31],
};
/** Degrees clockwise from 12 o'clock of date n: 1 stands at 12, 31 dates share the circle. [R] */
export const dateAngle = (n) => (n - 1) * 360 / 31;
/** Dates 10 to 23 stand with their heads towards the centre, the others with their feet towards it. [R] */
export const dateFlipped = (n) => n >= 9 && n <= 23;

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims() {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs((D.glassTop - D.backZ) - 12.7) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 12.7`);
  need(Math.abs(2 * D.bezelR - 38) < 0.05, 'the case is not 38.0 across');
  need(Math.abs(2 * D.lugTipY - 45.5) < 0.05, 'lug to lug is not 45.5');
  need(Math.abs(lugTop(D.lugTipY) - D.lugTipTop) < 0.03, `the lug's top misses its tip: ${lugTop(D.lugTipY).toFixed(3)}`);
  need(D.lugGap >= 19 && D.lugGap <= 19.2, 'the lugs are not 19 apart');
  need(D.bezelZ0 === D.caseTop, 'the bezel does not stand on the mid-case');
  need(D.bezelZ0 < D.bezelEdgeZ && D.bezelEdgeZ < D.bezelStepZ && D.bezelStepZ < D.bezelLipZ, "the bezel's heights are out of order");
  need(D.bezelBoreR < D.bezelLipR && D.bezelLipR < D.bezelStepR && D.bezelStepR < D.bezelR, "the bezel's radii are out of order");
  need(D.caseR <= D.bezelR && flankR(D.caseTop) <= D.bezelR, 'the mid-case is wider than the bezel');
  need(D.glassR < D.bezelBoreR, 'the crystal is wider than its seat');
  need(glassOuter(D.glassR) > D.bezelLipZ - 0.05, "the dome starts below the bezel's lip");
  need(Math.abs(glassOuter(0) - D.glassTop) < 1e-9, 'the dome misses its top');
  need(D.flangeR0 === D.dialR && D.flangeR1 < D.glassR && D.flangeZ1 < glassInner(D.flangeR1), 'the flange does not run from the dial to the crystal');
  need(D.dialUnder < D.dialZ && D.mvtTop <= D.dialUnder, 'the movement reaches into the dial');
  const hands = [['small seconds', D.secZ, D.secThick], ['date', D.dateZ, D.dateThick + 0.01], ['hour', D.hourHubZ, D.hourZ + D.handThick - D.hourHubZ], ['minute', D.minuteHubZ, D.minuteZ + D.handThick - D.minuteHubZ]];
  need(D.secZ - D.dialZ >= 0.2, 'the small seconds hand scrapes the dial');
  need(D.dateZ - dialAt(D.dateLen) >= 0.2, 'the date hand scrapes the dial');
  for (let i = 2; i < hands.length; i++) { const air = hands[i][1] - hands[i - 1][1] - hands[i - 1][2]; need(air >= 0.1 - 1e-9, `only ${air.toFixed(2)} mm of air under the ${hands[i][0]} hand`); }
  need(D.dateZ - (D.secZ + D.secThick) >= 0.1, 'the date hand meets the small seconds hand as it passes 16 and 17');
  need(-D.subY - D.secLen > D.dateHubR + 0.3, 'the small seconds hand meets the hubs at the centre');
  need(D.hourZ - (D.secZ + D.secThick) >= 0.15, 'the small seconds hand meets the hour hand');
  need(D.minuteZ + D.handThick <= D.capZ, 'the centre pin does not cover the minute hand');
  need(glassInner(0) - D.capZ >= 0.3, `only ${(glassInner(0) - D.capZ).toFixed(2)} mm between the pin and the crystal`);
  need(glassInner(D.minuteLen) - (D.minuteZ + D.handThick) >= 0.2, `only ${(glassInner(D.minuteLen) - D.minuteZ - D.handThick).toFixed(2)} mm between the minute hand's tip and the crystal`);
  need(D.dateLen < D.dateR - D.dateH / 2 && D.minuteLen < D.dateR - D.dateH / 2, 'a hand covers the date figures');
  need(D.crownX0 > D.bezelR && D.crownX0 < D.crownX1 && D.crownX1 < D.crownEndX, "the crown's lengths are out of order");
  need(D.crownZ + D.crownR < D.bezelStepZ && D.crownZ - D.crownR > D.backZ, 'the crown is taller than the case');
  need(lugTop(D.lugTipY) - lugUnder(D.lugTipY) >= 1.8, 'the lug tip is thinner than 1.8 mm');
  need(lugTop(D.barY, lugOuterX(D.barY)) - D.barZ >= 0.45 + 0.6 && D.barZ - lugUnder(D.barY) >= 0.45 + 0.5, "the spring bar's hole is not inside the lug");
  need(lugOuterX(D.barY) - D.lugGap / 2 >= 1.8, 'the lug is too narrow at the spring bar');
  for (let y = 11, last = 1e9; y <= D.lugTipOuterY; y += 0.25) { const x = lugOuterX(y); need(x < last, `the lug widens at y ${y}`); last = x; }
  need(D.backGlassR < D.backFaceR0 && D.backFaceR0 < D.notchR0 && D.notchR0 < D.backFaceR1 && D.backFaceR1 < D.backR && D.backR < D.caseUnderR, "the back's radii are out of order");
  need(D.backZ < D.backGlassZ && D.backGlassZ < D.backGlassIn && D.backGlassIn < D.bridgeZ - 0.2, 'the bridge touches the back glass');
  need(D.mvtR < D.caseUnderR - 1 && D.mvtR > D.backGlassR, 'the movement does not fill its window');
  need(Object.keys(NUMERALS).length === 11, 'there are not eleven hour figures');
  return bad;
}
