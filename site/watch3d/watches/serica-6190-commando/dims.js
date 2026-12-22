// Shared dimensions of the Serica 6190 Commando Field Chronometer, mm. Sources: research/watch3d/serica-6190.md.
// [M] maker, [P] press, [R] read off a picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the brushed flank at 3 o'clock.
// Overall: 38 across, 10.4 thick, 46.5 lug tip to lug tip, 20 between the lugs.
// No three.js here: node loads this file to run checkDims(). Every part file reads its sizes from here, so that parts
// built separately meet; each group names the file that owns it. The bracelet's own numbers are in band.js.

export const D = {
  // --- mid-case, lugs, crown (case.js) ---
  caseR: 19.0,          // [M] 38 across at 3 and 9 o'clock; the plan outline is flankX() below
  flankTop: 3.85,       // [R] the brushed flank's top edge at 3 o'clock; along the lugs it is flankTopZ()
  facet: 0.5,           // [R] height and width of the polished facet at 3 and 9 o'clock; it widens to the whole lug at the tip
  caseTop: 4.35,        // [R] the case's shoulder, under the bezel
  stepR: 19.0,          // [R] the brushed ring of the case that shows outside the bezel between the lugs
  lugGap: 20.2,         // [M] 20 between the lugs' inner faces, and a hair
  lugTipY: 23.25,       // [M] 46.5 tip to tip, at the lug's inner corner
  lugCutX: 12.69,       // [R] outer corner of the slanting cut that ends a lug...
  lugCutY: 22.4,        // [R] ...at this y; the inner corner is at (lugGap / 2, lugTipY)
  crownZ: 1.42,         // [R] crown axis height; it points along +X
  crownR: 3.9,          // [M] 8 mm; 7.7 over the teeth on two pictures
  crownX0: 19.65,       // [R] head from here...
  crownX1: 22.35,       // [R] ...end of the toothed part...
  crownX2: 22.78,       // [R] ...to the middle of the plain polished dome
  crownDomeR: 2.75,     // [R]
  crownTeeth: 24,       // [R] unrolled from the maker's side picture and a press one: 15 degrees apart
  crownTubeR: 2.1,      // [R]
  // --- case back (back.js): everything below the flank's underside inside backR ---
  backR: 17.9,          // [R] the case's polished under-rim, outside
  backRimZ: -1.35,      // [R] where the lid's side steps in
  lidR: 17.2,           // [R] the lid's flat, circular brushed
  backZ: -2.15,         // [R] the lid's face, lowest of the head but for the lug tips
  slots: 6,             // [R] key slots every 60 degrees, from 3 o'clock
  slotR0: 15.2, slotW: 2.2,   // [R] open to the lid's edge
  zoneR: 14.1,          // [P] a fine turned line between the text's zone and the outer ring
  // --- bezel, crystal (bezel.js): everything above the case top ---
  bezelZ0: 4.37,        // [R] foot, on the case's shoulder
  bezelR: 18.5,         // [R] upright band, brushed along the height
  bezelBand: 5.85,      // [R] top of that band, where the polished bevel starts
  bezelTopR: 17.75,     // [R] bevel's inner edge; the flat brushed top runs from here in
  bezelTop: 7.05,       // [R]
  bezelR0: 15.5,        // [R] inner edge of the flat top
  glassR: 15.4,         // [R] crystal's edge
  glassEdgeZ: 7.2,      // [R] height of the crystal at its edge
  glassTop: 8.25,       // [M] 10.4 over all, on the back's -2.15
  glassUnder: 6.7,      // [E] underside at the middle; it is domed like the top
  // --- dial (dial.js, numerals.js) ---
  dialZ: 4.6,           // [E]
  dialR: 15.45,         // [R] seen out to the bezel's wall: there is no flange
  lumeTop: 4.86,        // [E] domes, bars and numerals stand this high
  // --- hands (hands.js): [underside, top face] of each, in the order they are stacked ---
  hourZ: [5.0, 5.16],
  minuteZ: [5.27, 5.42],
  secondsZ: [5.53, 5.62],
  capZ: 5.74,           // top of the seconds hand's hub
  hourLen: 7.05,        // [R]
  minuteLen: 12.95,     // [R]
  secondsLen: 13.1,     // [R]
};

/** The dial's markers and print, mm from the dial's centre, [R] all. */
export const DIAL = {
  minutes: { r0: 11.70, r1: 12.98, width: 0.19 },
  fives: { r0: 11.27, r1: 13.61, width: 0.35 },              // at 5, 10, 20, 25, 35, 40, 50, 55 minutes
  bars: { r0: 11.27, r1: 14.45, r1Six: 15.1, width: 1.07 },   // lume at 12, 3, 6, 9
  dots: { x: 1.28, y: 12.25, r: 0.475 },                      // lume, either side of the 12 bar
  numerals: { r: 9.17, cap: 2.2, stroke: 0.5 },               // upright, their middles on this circle
  // text, width, cap height, baseline y
  lines: [['CHRONOMÈTRE', 8.05, 0.68, -3.95], ['200m=660ft', 5.9, 0.68, -4.98]],
  foot: { r0: 13.55, r1: 14.15, words: ['L SERICA', 'SWISS L'] },
};

/** The hands' outlines, mm from the pivot, [R] all; half widths are named `half`. */
export const HANDS = {
  hour: { tip: 7.05, barb: 3.65, barbHalf: 2.02, notch: 4.1, neckHalf: 0.45, hubHalf: 1.15, tail: -1.4, frame: 0.33 },
  minute: { half: [[-1.5, 0.95], [1, 0.93], [3.2, 0.82], [5.3, 0.71], [9.2, 0.5], [11.2, 0.38], [12.5, 0.17], [12.95, 0.02]], lume: [3.2, 9.4], frame: 0.27 },
  seconds: { half0: 0.205, half1: 0.13, tip: 13.1, tail: -4.6, tailHalf: 0.46, hub: 1.0, pin: 0.2 },
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** A smooth curve through points [t, v] with t rising: a monotone cubic, so no ripple between them. */
export function curve(points) {
  const n = points.length, slope = points.map((p, i) => {
    if (i === 0) return (points[1][1] - p[1]) / (points[1][0] - p[0]);
    if (i === n - 1) return (p[1] - points[i - 1][1]) / (p[0] - points[i - 1][0]);
    const a = (p[1] - points[i - 1][1]) / (p[0] - points[i - 1][0]), b = (points[i + 1][1] - p[1]) / (points[i + 1][0] - p[0]);
    return a * b <= 0 ? 0 : 2 * a * b / (a + b);
  });
  return (t) => {
    const v = clamp(t, points[0][0], points[n - 1][0]);
    let i = 0;
    while (i < n - 2 && v > points[i + 1][0]) i++;
    const [x0, y0] = points[i], [x1, y1] = points[i + 1], h = x1 - x0, u = (v - x0) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * y0 + (u3 - 2 * u2 + u) * h * slope[i] + (3 * u2 - 2 * u3) * y1 + (u3 - u2) * h * slope[i + 1];
  };
}

// Outer edge of the case in plan, [|y|, x], the mean of the four quarters of the maker's front picture (15.16 px/mm).
const PLAN = curve([[0, 19.0], [2.1, 18.97], [3.7, 18.78], [5.3, 18.38], [6.9, 17.8], [8.5, 17.14], [10.1, 16.47], [11.7, 15.8], [13.3, 15.2], [14.9, 14.64], [16.5, 14.14], [18.1, 13.68], [19.7, 13.27], [21.2, 12.94], [21.9, 12.8], [23.25, 12.5]]);
/** Outer edge of the flank seen from above, as a positive x at y (before the slanting cut at the tip). */
export const flankX = (y) => PLAN(Math.abs(y));

// The flank's two edges in the side picture (13.16 px/mm), [|y|, z].
const TOP = curve([[0, 3.85], [6, 3.83], [10.5, 3.7], [13.5, 3.5], [15, 3.2], [16, 2.92], [16.9, 2.64], [17.8, 2.32], [18.7, 1.9], [19.6, 1.42], [20.5, 0.9], [21.4, 0.28], [22.3, -0.45], [23.25, -1.35]]);
const UNDER = curve([[0, 0], [9, -0.02], [12, -0.12], [13.5, -0.2], [15, -0.36], [16, -0.55], [16.9, -0.8], [17.8, -1.08], [18.7, -1.42], [19.6, -1.82], [20.5, -2.3], [21.4, -2.62], [22.3, -2.68], [23.25, -2.3]]);
/** Height of the flank's top edge, where the polished facet starts, at a distance |y| from the centre. */
export const flankTopZ = (y) => TOP(Math.abs(y));
/** Height of the flank's lower edge and of the lug's underside. */
export const lugUnderZ = (y) => UNDER(Math.abs(y));

/** The crystal: height of its top (and, `under`, of its inside) at a radius r. Both are spheres of one curve. */
const SAG = D.glassTop - D.glassEdgeZ, DOME = (D.glassR * D.glassR + SAG * SAG) / (2 * SAG);
export function glassZ(r, under = false) {
  return (under ? D.glassUnder : D.glassTop) - (DOME - Math.sqrt(DOME * DOME - r * r));
}

/** Checks of the height stack and the seams between parts. Returns a list of failures, empty when all hold. */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  const thick = D.glassTop - D.backZ;
  need(Math.abs(thick - 10.4) < 0.03, `thickness is ${thick.toFixed(2)}, not 10.4`);
  need(Math.abs(2 * D.caseR - 38) < 0.03, `the case is ${(2 * D.caseR).toFixed(2)} across, not 38`);
  need(Math.abs(2 * D.lugTipY - 46.5) < 0.05, `${(2 * D.lugTipY).toFixed(1)} lug to lug, not 46.5`);
  need(D.lugGap >= 20 && D.lugGap <= 20.3, 'the lugs are not 20 apart');
  need(Math.abs(flankX(0) - D.caseR) < 1e-9 && Math.abs(flankTopZ(0) - D.flankTop) < 1e-9, 'the flank curves do not start at the case');
  need(Math.abs(flankX(D.lugCutY) - D.lugCutX) < 0.02, 'the slanting cut does not start on the flank');
  need(D.lugCutX - D.lugGap / 2 > 2.4, 'the lug is too narrow at its tip');
  for (let y = 0; y <= 23; y += 0.5) need(flankTopZ(y) - lugUnderZ(y) > 0.8, `the lug has no height at y ${y}`);
  need(Math.abs(D.flankTop + D.facet - D.caseTop) < 0.01, 'flank and facet do not reach the shoulder');
  need(D.bezelZ0 >= D.caseTop && D.bezelZ0 - D.caseTop < 0.05, 'the bezel does not sit on the shoulder');
  need(D.bezelZ0 < D.bezelBand && D.bezelBand < D.bezelTop && D.bezelTop < D.glassEdgeZ && D.glassEdgeZ < D.glassTop, 'the bezel heights are out of order');
  need(D.stepR > D.bezelR && D.bezelR > D.bezelTopR && D.bezelTopR > D.bezelR0 && D.bezelR0 > D.glassR, 'the bezel radii are out of order');
  need(D.crownX0 > D.caseR + 0.3 && D.crownX0 < D.crownX1 && D.crownX1 < D.crownX2 && D.crownDomeR < D.crownR, 'the crown is out of order');
  need(D.crownZ - D.crownR > D.backZ - 0.6, 'the crown hangs below the back');
  need(D.dialR <= D.bezelR0 && D.dialZ > D.caseTop && D.dialZ < D.bezelBand, 'the dial does not sit inside the bezel');
  need(DIAL.bars.r1Six < D.dialR && DIAL.fives.r1 < D.dialR && DIAL.foot.r1 < D.dialR, 'print or lume leaves the dial');
  need(D.lumeTop > D.dialZ && D.hourZ[0] - D.lumeTop >= 0.1, 'the hour hand does not clear the lume');
  need(D.minuteZ[0] - D.hourZ[1] >= 0.1 && D.secondsZ[0] - D.minuteZ[1] >= 0.1, 'two hands are closer than 0.1 mm');
  need(glassZ(0, true) - D.capZ >= 0.2 && D.capZ > D.secondsZ[1], 'under 0.2 mm between the hub and the crystal');
  need(glassZ(D.secondsLen, true) - D.secondsZ[1] >= 0.15, 'the seconds hand\'s tip reaches the crystal');
  need(glassZ(D.glassR, true) > D.dialZ + 0.3, 'the crystal\'s edge reaches the dial');
  need(D.lidR < D.backR && D.backR < D.caseR && D.backZ < D.backRimZ && D.backRimZ < 0, 'the back is out of order');
  for (const y of [0, 4, 8]) need(Math.hypot(flankX(y), y) > D.backR + 0.4, `the back shows past the flank at y ${y}`);
  return bad;
}
