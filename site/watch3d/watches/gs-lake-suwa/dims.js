// Shared dimensions of the Grand Seiko Evolution 9 Spring Drive 5 Days "Lake Suwa", SLGA021, mm.
// Sources: research/watch3d/gs-lake-suwa.md. [M] maker, [P] press, [R] read off a picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the lower edge of the mid-case, where the
// screwed back begins. Overall: 40 across, 11.8 thick with both crystals, 47.9 lug tip to lug tip, 22 between the lugs.
// No three.js here: node loads this file to run checkDims(). Every part file reads its sizes from here, so that parts
// built separately meet; each group names the file that owns it.

export const D = {
  // --- mid-case, lugs, crown, crystal (case.js). The outline is halfX(); the lugs' lines are the functions below ---
  caseR: 20.0,          // [M] 40 across; the brushed flank at 3 and 9
  flankTopZ: 6.2,       // [R] upper edge of the brushed flank at 3 and 9; the polished facet starts here...
  collarR: 19.35,       // [R] ...and ends on the narrow polished top of the collar, just under the bezel
  collarZ: 6.95,        // [R]
  wallR: 18.9,          // [R] the polished, slightly hollow wall of the mid-case between the lugs at 12 and 6
  lugGap: 22,           // [M] band width 22; between the lugs' inner faces, x = +-11
  lugTipY: 23.95,       // [M] 47.9 tip to tip (the maker's own story says 47.6), reached at the inner corner
  lugTipOuterY: 22.6,   // [R] the outer corner: the end face is cut aslant in plan
  lugTipZ: -0.72,       // [R] the end face runs from the top down to here, then is cut back under...
  lugTipUnderY: 21.05,  // [R] ...to here at the flank's lower edge
  holeY: 21.2,          // [R] drilled lug hole, through the lug along X
  holeZ: -0.52,         // [R]
  holeR: 0.42,          // [R]
  underR: 19.0,         // [R] the polished slope under the flank comes in to here at z = 0, where the back begins
  crownZ: 3.9,          // [R] crown axis height; it points along +X. Perspective corrected
  crownR: 3.48,         // [R] over the teeth
  crownRootR: 3.1,      // [R] floor between the teeth
  crownTeeth: 27,       // [R] counted on the SLGA025 end-on picture, about
  crownNeckR: 2.4,      // [E]
  crownX0: 20.35,       // [R] toothed body from here...
  crownX1: 23.35,       // [R] ...to here, with a turned chamfer
  crownX2: 23.95,       // [R] the flat matt end that carries the raised GS, inside a polished rim
  crownFaceR: 2.55,     // [R] radius of that matt face
  glassR: 16.2,         // [R] crystal's edge
  glassEdgeZ: 8.75,     // [E] height where its edge turns into the dome
  glassTop: 9.7,        // [M] 11.8 over all less the back's 2.1. "Dual-curved": domed on both faces
  glassUnder: 8.25,     // [E] middle of its inner face
  glassDome: 138,       // [E] radius of the outer dome, from the two heights above
  glassInnerDome: 160,  // [E] radius of the inner face
  // --- bezel (bezel.js): fixed. Everything from bezelZ0 up, outside glassR ---
  bezelZ0: 7.2,         // [R] underside; a dark groove shows between it and the collar
  bezelR: 19.25,        // [R] its widest edge
  bezelWallZ: 7.75,     // [R] a short upright wall up to here, then the wide polished slope
  bezelTopR1: 18.1,     // [R] the slope ends and the flat brushed ring begins
  bezelTopZ: 8.55,      // [R]
  bezelTopR0: 16.7,     // [R] inner edge of the brushed ring; a bright polished lip falls from here to the crystal
  bezelLipZ: 8.3,       // [E] foot of that lip at glassR
  // --- dial, flange (dial.js) ---
  dialZ: 5.9,           // [E] from the calibre's 5.0 height and the crown's 3.4 (both [M])
  dialR: 14.8,          // [R] where the raised flange ring begins
  flangeZ0: 6.35,       // [E] its inner edge stands this high over the watch's zero
  flangeR: 15.9,        // [R] outer edge
  flangeZ1: 6.75,       // [E]
  rehautZ: 7.6,         // [E] a plain dark-blue or steel wall from the flange up to the crystal's seat
  // --- hands (hands.js): [underside, highest point] of each, lowest first ---
  hourZ: [6.34, 6.6],
  minuteZ: [6.74, 6.96],
  secondsZ: [7.1, 7.2],
  capTop: 7.42,
  // --- case back (back.js): the screwed ring and its crystal, everything below z = 0 ---
  backR: 18.95,         // [R] outer edge of the ring
  backZ: -1.75,         // [R] its flat brushed face
  backNotches: 6,       // [R] square key notches, 60 degrees apart
  backNotchR: 18.0,     // [R] middle of a notch; the notch is open to the ring's edge
  backWinR: 14.0,       // [R] the window
  backTextR: 15.4,      // [R] middle of the ring of engraving, averaged round Time+Tide's picture of the back
  backGlassZ: -2.1,     // [M] outermost point of the back crystal: 11.8 over all
  backGlassIn: -0.45,   // [E] its inner face
  // --- movement (movement.js), calibre 9RA2: 34 across and 5.0 high [M] ---
  moveR: 17.0,          // [M]
  moveZ0: 0.5,          // [M] rear of the rotor: 5.0 below the dial seat
  moveZ1: 5.5,          // [M] dial seat: the crown stands 3.4 from the rear, and the crown's axis is at 3.9
};

/** The dial's furniture, from the square-on picture (18.2 px/mm at the dial), mm from the centre. */
export const DIAL = {
  tickR: [15.05, 15.65], tick: 0.12, tick5: 0.34,        // [R] silver minute ticks on the flange; every fifth a block
  marker: { r0: 10.05, r1: 14.4, foot: 10.5, w1: 1.78, w0: 1.37, h: 0.55 },   // [R] faceted bar, tapering inwards; h [E]
  marker12: { r0: 9.95, r1: 14.2, w1: 4.17, w0: 2.8, h: 0.55 },               // [R] double width, two grooves; w0 at the foot, w1 where the sides would meet r1
  date: { x0: 9.68, x1: 14.0, y: 1.69, ox0: 10.3, ox1: 13.5, oy: 1.12 },   // [R] frame, and its opening
  gs: { y: 7.97, h: 2.2, w: 2.77, up: 0.28 },            // [R] applied; up [E]
  word: { y: 5.8, w: 8.5, cap: 1.05 },                   // [R] "Grand Seiko" printed in blackletter
  drive: { y: -6.76, w: 5.55, cap: 0.71 },               // [R] "SPRING DRIVE"
  days: { y: -7.86, w: 2.97, cap: 0.71 },                // [R] "5 DAYS"
  // [R] the small print either side of the 6, tops to the middle: [text, clock angle of its middle, width along the arc, cap height]
  foot: { r: 14.25, lines: [['JAPAN', 197.5, 2.15, 0.45], ['9RA2', 187.9, 1.45, 0.32], ['-0AA0', 170.3, 1.75, 0.31], ['T', 164.6, 0, 0.31], ['1', 161.9, 0, 0.31]] },
};

/** The hands, from the same picture. Lengths from the centre. */
export const HANDS = {
  hour: { tip: 8.9, tipW: 0.75, wide: 2.6, tail: 2.75 },
  minute: { tip: 14.7, wide: 1.95, tail: 2.65 },
  seconds: { tip: 15.36, half: 0.09, tail: 5.0, tailW: 0.75, cap: 0.6 },
};

/** Monotone cubic through the points: smooth, and never overshoots. Runs on straight past both ends. */
export const curve = (pts) => {
  const n = pts.length, h = [], d = [], m = [];
  for (let i = 0; i < n - 1; i++) { h[i] = pts[i + 1][0] - pts[i][0]; d[i] = (pts[i + 1][1] - pts[i][1]) / h[i]; }
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
  return (x) => {
    if (x <= pts[0][0]) return pts[0][1] + m[0] * (x - pts[0][0]);
    if (x >= pts[n - 1][0]) return pts[n - 1][1] + m[n - 1] * (x - pts[n - 1][0]);
    let i = 0; while (x > pts[i + 1][0]) i++;
    const t = (x - pts[i][0]) / h[i], u = 1 - t;
    return pts[i][1] * (1 + 2 * t) * u * u + m[i] * h[i] * t * u * u + pts[i + 1][1] * t * t * (3 - 2 * t) - m[i + 1] * h[i] * t * t * u;
  };
};
const half = curve([[7, 18.8], [8, 18.45], [10.1, 17.75], [13.1, 16.7], [16.2, 15.55], [19.2, 14.4], [22.6, 13.22]]);
/** [R] Half width of the mid-case and lugs (the brushed flank) at a height y from the middle, from the maker's cutout. */
export const halfX = (y) => { const a = Math.abs(y); if (a <= 5) return Math.sqrt(D.caseR ** 2 - a * a); if (a >= 7) return half(a); const t = (a - 5) / 2; return Math.sqrt(D.caseR ** 2 - a * a) * (1 - t) + half(a) * t; };
const flankT = curve([[0, 6.2], [5, 6.12], [7, 5.98], [9.2, 5.67], [11.6, 5.13], [14, 4.45], [16.5, 3.55], [19, 2.37], [21, 1.3], [22.6, 0.36]]);
/** [R] Upper edge of the brushed flank at y (perspective corrected from the side-on SLGA025 picture). */
export const flankTop = (y) => flankT(Math.abs(y));
const ridgeT = curve([[0, 6.95], [8.6, 6.95], [9.6, 6.76], [11.6, 6.22], [13.5, 5.68], [16.5, 4.62], [19.2, 3.28], [21.2, 2.08], [22.6, 1.0]]);
/** [R] Height of the ridge between the polished outer facet and the brushed top of a lug. */
export const ridgeZ = (y) => ridgeT(Math.abs(y));
/** [R] Half width at y of that ridge: the facet is 1.2 wide in plan, 0.95 at the tip, and meets the collar at the middle. */
export const ridgeX = (y) => { const a = Math.abs(y); return halfX(a) - (a < 8 ? 0.65 + 0.55 * (a / 8) ** 2 : 1.2 - 0.25 * Math.min(1, (a - 8) / 14.6)); };
/** [R] Height of the brushed top at (x, y): it rises a little from the ridge towards the end link. */
export const lugTop = (x, y) => ridgeZ(y) + 0.35 * Math.min(1, Math.max(0, (ridgeX(y) - Math.abs(x)) / 4));
const flankU = curve([[0, 1.15], [5, 1.13], [9.2, 0.8], [12, 0.43], [14, 0.07], [16.1, -0.52], [19, -1.45], [21.05, -2.26]]);
/** [R] Lower edge of the brushed flank at y. */
export const flankUnder = (y) => flankU(Math.abs(y));
const underT = curve([[0, 0], [8, -0.01], [11, -0.1], [14, -0.6], [16, -1.14], [19, -2.03], [20.4, -2.55]]);
/** [R] Lowest line of the polished slope under the flank at y. */
export const lugUnder = (y) => underT(Math.abs(y));
const endT = curve([[17.6, 6.1], [19.5, 5.2], [21.55, 3.6], [23.6, 1.15], [24.6, -0.75], [25.45, -2.6]]);
/** [R] Top line of the end link's raised centre at y. It leads on to the first link. */
export const endTop = (y) => endT(Math.abs(y));
/** [R] Top line of the end link's outer parts: a third of a mm above the lug's inner edge and parallel to it (Time+Tide's side
 *  macro, 20 px at 42 px/mm), and never nearer the raised centre's top than 0.55. */
export const endOuterTop = (y) => Math.min(endTop(y) - 0.55, lugTop(10.95, y) + 0.33);

/** Everything that can be checked in numbers. Returns the failures; index.js puts them in report.warnings. */
export function checkDims() {
  const f = [], near = (name, got, want, tol) => { if (!(Math.abs(got - want) <= tol)) f.push(`${name} is ${got.toFixed(2)}, should be ${want} (within ${tol})`); };
  const less = (name, a, b, gap = 0) => { if (!(a + gap <= b + 1e-9)) f.push(`${name}: ${a.toFixed(2)} should be at least ${gap} under ${b.toFixed(2)}`); };
  near('thickness with both crystals', D.glassTop - D.backGlassZ, 11.8, 0.05);
  near('diameter', D.caseR * 2, 40, 0.01);
  near('lug to lug', D.lugTipY * 2, 47.9, 0.01);
  near('movement height', D.moveZ1 - D.moveZ0, 5.0, 0.01);
  near('crown from the rear of the movement', D.crownZ - D.moveZ0, 3.4, 0.01);
  near('dome height at its edge', D.glassTop - (D.glassDome - Math.sqrt(D.glassDome ** 2 - D.glassR ** 2)), D.glassEdgeZ, 0.12);
  less('collar under the bezel', D.collarZ, D.bezelZ0, 0.15);
  less('collar inside the flank', D.collarR, D.caseR, 0.4);
  less('crown clear of the case', D.caseR, D.crownX0, 0.2);
  less('crown clear of the bezel', D.crownZ + D.crownRootR, D.bezelZ0, 0.05);
  less('crystal inside the bezel ring', D.glassR, D.bezelTopR0, 0.3);
  less('flange inside the crystal', D.flangeR, D.glassR, 0.1);
  less('dial over the movement', D.moveZ1, D.dialZ, 0.3);
  less('movement clear of the back crystal', D.backGlassIn, D.moveZ0, 0.3);
  less('movement inside the case', D.moveR, D.wallR, 1);
  less('back inside the case', D.backR, D.underR);
  less('window inside the engraving', D.backWinR, D.backTextR, 1);
  less('emblem under the hour hand', D.dialZ + DIAL.gs.up, D.hourZ[0], 0.1);
  less('markers under the minute hand', D.dialZ + DIAL.marker.h, D.minuteZ[0], 0.2);
  less('hour hand inside the markers', HANDS.hour.tip, DIAL.marker.r0, 0.5);
  for (const [a, b, n] of [[D.hourZ, D.minuteZ, 'minute over hour hand'], [D.minuteZ, D.secondsZ, 'seconds over minute hand']]) less(n, a[1], b[0], 0.1);
  const glassUnderAt = (r) => D.glassUnder - r * r / (2 * D.glassInnerDome);
  less('hand cap under the crystal', D.capTop, D.glassUnder, 0.2);
  less('seconds tip under the crystal', D.secondsZ[1], glassUnderAt(HANDS.seconds.tip), 0.2);
  less('seconds tip over the flange', D.flangeZ1, D.secondsZ[0], 0.2);
  less('minute hand inside the flange', HANDS.minute.tip, D.dialR);
  less('ticks inside the flange', DIAL.tickR[1], D.flangeR, 0.15);
  for (let y = 0; y < 22.4; y += 0.2) {
    if (halfX(y + 0.2) > halfX(y) + 1e-6) { f.push(`the case outline swells at y ${y.toFixed(1)}`); break; }
    if (ridgeZ(y) < flankTop(y) + 0.3) { f.push(`the lug's polished facet closes up at y ${y.toFixed(1)}`); break; }
    if (flankUnder(y) < lugUnder(y) + 0.2) { f.push(`the slope under the flank closes up at y ${y.toFixed(1)}`); break; }
    if (y > 12 && ridgeX(y) < D.lugGap / 2 + 0.3) { f.push(`the lug's ridge runs into the gap at y ${y.toFixed(1)}`); break; }
    if (y < 21 && ridgeZ(y) - lugUnder(y) < 3.5) { f.push(`the lug is only ${(ridgeZ(y) - lugUnder(y)).toFixed(2)} thick at y ${y.toFixed(1)}`); break; }
  }
  less('lug hole over the underside', lugUnder(D.holeY) + D.holeR, D.holeZ, 0.5);
  less('lug hole under the top', D.holeZ + D.holeR, flankTop(D.holeY), 0.5);
  return f;
}
