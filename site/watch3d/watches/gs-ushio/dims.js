// Shared dimensions of the Grand Seiko "Ushio 300 Diver", SLGB023 and SLGB025, mm. Both versions are the same watch in
// two colours, so there is one set. Sources and how each was read: research/watch3d/gs-ushio.md.
// [M] maker, [P] press, [R] read off a picture, [E] estimate. Most [R] figures come from three pictures whose cameras were
// solved together (front, low three-quarter, side-on; 1.4 px rms), so a point seen in two of them has a true place in space.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the lower edge of the mid-case, where the screwed
// back begins. Over all: 40.8 across the bezel, 12.9 thick, 48.5 from lug tip to lug tip, 21 between the lugs.
// No three.js here: node loads this file to run checkDims(). Every part reads its sizes from here so that parts built
// apart still meet. Each group names the file that owns it.

/** Monotone cubic through the points: smooth, never overshoots, runs on straight past both ends. */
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

export const D = {
  // --- mid-case, lugs, crown guards, crown (case.js). The outline and the lugs' lines are the functions below ---
  lugGap: 21,           // [M] band width; the lugs' inner faces stand at x = +-10.5
  lugTipY: 24.25,       // [M] 48.5 tip to tip, reached at the inner corner; two pictures give 24.17 and 24.24
  lugTipOuterY: 23.0,   // [R] the outer corner: the end face is cut aslant in plan, from (10.5, 24.25) to (13.45, 23.0)
  lugTipOuterX: 13.45,  // [R]
  lugLowY: 21.6,        // [R] the flank's lowest corner; from there the end is cut back up to the tip
  lugLowZ: -0.7,        // [R]
  holeY: 21.6,          // [R] drilled lug hole, straight through along X
  holeZ: 1.06,          // [R]
  holeR: 0.55,          // [R] 1.13 across
  guardY: 6.9,          // [R] a flat brushed facet runs from here to the crown's opening, 3 o'clock side only
  guardX: 20.5,         // [R] the flank's x where that facet starts...
  guardEndY: 3.55,      // [R] ...and it ends here, square, at the opening the crown sits in
  guardEndX: 21.1,      // [R]
  guardTopZ: 4.72,      // [R] height of the flank's upper corner at guardY...
  guardLowZ: 2.4,       // [R] ...and of its lower one
  guardInTopZ: 6.2,     // [R] the facet's upper corner at guardEndY
  recessX: 18.5,        // [R] the flat floor of the crown's opening
  recessLowZ: 1.7,      // [R] the opening is cut down to here
  caseTopR: 19.2,       // [E] the case's top is carried in to here under the bezel
  caseTopZ: 7.15,       // [R] highest line of the case, just under the bezel
  underR: 18.7,         // [R] the polished slope under the flank comes in to here at z = 0, where the back begins
  crownZ: 3.92,         // [R] crown axis height; it points along +X
  crownR: 3.2,          // [R] over the lands between its grooves
  crownRootR: 2.85,     // [R] floor of the grooves
  crownGrooves: 8,      // [R] counted on the side-on picture, unrolled about the crown's middle
  crownX0: 20.0,        // [R] the body starts here, behind the guards...
  crownX1: 23.6,        // [R] ...and turns over here into a polished rim
  crownX2: 24.06,       // [R] the flat matt face with the raised GS
  crownFaceR: 2.2,      // [R] radius of that matt face
  // --- bezel, insert, crystal (bezel.js). It turns: 120 clicks, anticlockwise only ---
  bezelR: 20.4,         // [M] 40.8 across, over the 30 blocks of its edge
  bezelNotchR0: 19.54,  // [R] floor of the 30 notches between them: it leans, from here at its upper end...
  bezelNotchR1: 19.9,   // [R] ...to here at its foot
  bezelNotches: 30,     // [R] counted by the ring's pattern on the front picture: 12 degrees apart, a block at 12 o'clock
  bezelZ0: 7.47,        // [R] underside; a thin dark line shows between it and the case
  bezelLandZ0: 8.05,    // [R] the blocks' upright outer face from here...
  bezelLandZ1: 8.95,    // [R] ...to here, with a slope above and below
  bezelZ1: 9.4,         // [R] the brushed top of the ring at the insert's edge
  insertR1: 19.1,       // [R] outer edge of the ceramic
  insertRimZ: 9.62,     // [R] foot of the insert's polished outer bevel
  insertBevelR: 18.75,  // [R] the bevel ends here and the face begins
  insertR0: 14.95,      // [R] inner edge of the ceramic; its face ends in a bevel from 15.2
  insertZ17: 10.49,     // [R] height of its face at r 17...
  insertSlope: 0.186,   // [R] ...falling outward by this much a mm: a cone of 10.5 degrees
  glassR: 14.6,         // [R] edge of the crystal
  glassEdgeZ: 11.15,    // [E] top of the crystal's edge, a little proud of the insert
  glassTop: 11.45,      // [M] 12.9 over all less the back's 1.45
  glassUnder: 9.85,     // [E] its inner face
  // --- dial and flange (dial.js) ---
  dialZ: 7.2,           // [R] as it LOOKS through the crystal (the model's crystal does not bend light)
  dialR: 12.9,          // [R] where the flange's foot hides it
  flangeR0: 12.85, flangeZ0: 7.5,    // [R] foot of the blue ring that carries the minute track, a dark step over the dial
  flangeR1: 14.15, flangeZ1: 8.42,   // [R] its outer edge: a cone of 34 degrees
  rehautR: 14.35,       // [R] the brushed metal wall from the flange up to the crystal's seat
  rehautZ: 9.8,         // [E]
  // --- hands (hands.js): [underside, highest point] of each, lowest first ---
  hourZ: [8.02, 8.24],     // [R] tops from two pictures: 8.23, 8.88, 9.22, cap 9.45
  minuteZ: [8.62, 8.86],   // [R]
  secondsZ: [9.12, 9.24],  // [R]
  capTop: 9.5,             // [R]
  // --- screwed back (back.js): everything below z = 0. Solid titanium ---
  backR: 18.55,         // [R] outer edge
  backZ: -1.45,         // [R] its flat face
  backFaceR: 15.1,      // [R] the turned face ends here and a polished slope runs out...
  backSlopeR: 17.4,     // [R] ...to here; then a short step down and a dark joint under the case
  backNotches: 6,       // [R] square key notches, 60 degrees apart
  backNotchR0: 15.8,    // [R] inner wall of a notch; it is open through the slope's edge
  backRimR: 7.0,        // [R] outer edge of the medallion's sloping rim
  backMedalR: 6.35,     // [R] radius of the sunk medallion with the lion
};

/** The dial's furniture, from the front picture laid flat on the dial's plane at 60 px/mm; mm from the centre. */
export const DIAL = {
  block: { r0: 12.98, r1: 13.95, w: 0.6 },             // [R] the flange's twelve hour blocks
  tick: { r0: 13.0, r1: 13.5, w: 0.09 },               // [R] and the minutes between
  marker: { r0: 9.26, r1: 12.48, w: 1.54, h: 0.72 },   // [R] applied bars at 1, 2, 4, 5, 7, 8, 10, 11; h from their tops at z 7.9
  marker369: { r0: 8.8, r1: 12.58, w: 1.92, h: 0.72 }, // [R] longer and wider at 3, 6 and 9
  marker12: { y0: 9.03, y1: 12.68, x0: 1.38, x1: 2.32, shoulderY: 12.18, topX: 1.22, gap: 0.42, h: 0.72 },   // [R] two halves with a deep groove between
  gs: { y: 7.02, w: 2.46, h: 1.97, up: 0.3 },          // [R] applied; up [E]
  word: { y: 5.07, w: 7.5, up: 0.08 },                 // [R] "Grand Seiko", raised print
  lines: [['SPRING DRIVE', -4.56, 5.54, 0.56], ['UFA', -5.7, 2.05, 0.77], ["DIVER'S 300m", -6.83, 5.5, 0.56]],   // [R] text, middle y, width, cap height
  // [R] the small print at the foot, tops to the middle: [text, clock angle of its middle, width along the arc, cap height]
  foot: { r: 12.52, lines: [['JAPAN', 199.6, 2.3, 0.4], ['9RB1', 189.4, 1.2, 0.3], ['-0AA0', 168.8, 1.7, 0.3], ['T', 162.3, 0.24, 0.3], ['2', 159.0, 0.3, 0.3]] },
  // [R] power reserve: a sickle in three equal parts of 33.2 degrees, a day each, about the hand's pivot. Full is down and left
  // (the thick end), empty is straight up. Angles are clock angles about the pivot
  reserve: { x: -3.23, y: -5.7, r: 4.08, empty: 0, full: -99.6, wEmpty: 0.08, wFull: 0.68, gap: 0.14, hook: 0.72, boss: 0.6, up: 0.42 },
};

/** The hands, from the same picture; lengths from the centre, widths across. */
export const HANDS = {
  hour: { tip: 8.45, tipW: 1.42, w: 2.62, at: 1.3, tail: 2.38 },            // [R] a blunt bar widening to the middle
  minute: { tip: 12.41, headBase: 8.75, headW: 3.3, neckW: 1.1, w: 2.6, tail: 2.95 },   // [R] an arrow head on a tapering bar
  seconds: { tip: 13.41, w: 0.24, lume: 4.54, lumeR: 0.98, cap: 0.92 },     // [R] the round lume plot stands on the short end
};

const half = curve([[0, 20], [3, 19.82], [6, 19.28], [8, 18.73], [9, 18.41], [10, 18.07], [11, 17.7], [12, 17.34], [13, 16.98], [14, 16.62], [15, 16.28], [16, 15.93], [17, 15.59], [18, 15.25], [19, 14.91], [20, 14.57], [21, 14.22], [22, 13.86], [23, 13.5], [24, 13.1]]);
const guard = curve([[3.55, 21.1], [6.9, 20.5], [8, 20.0], [9, 19.5], [10, 19.0], [11, 18.48], [12, 18.0], [13, 17.53], [14, 17.06], [15, 16.6], [16, 16.18], [17, 15.78], [18, 15.4], [19, 15.02], [20, 14.66], [21, 14.28], [22, 13.9], [23, 13.5], [24, 13.1]]);
/** [R] Half width of the case at a height y from the middle (the flank's plane): the 9 o'clock side ([E] inside y 7.5, where the
 *  bezel hides it), and the 3 o'clock side with its crown guards, which run nearly straight from the lug's end. */
export const halfX = (y, crownSide = false) => (crownSide ? guard : half)(Math.abs(y));
const flankT = curve([[0, 4.55], [6.9, 4.72], [8.4, 4.92], [9.9, 5.06], [11.5, 5.12], [13, 5.02], [14.5, 4.8], [16, 4.45], [17.5, 4.02], [19, 3.46], [21, 2.7], [22.8, 1.97], [23.4, 1.72]]);
/** [R] Upper edge of the brushed flank at y; the polished facet stands on it. */
export const flankTop = (y) => flankT(Math.abs(y));
const ridgeT = curve([[0, 7.1], [5.9, 7.1], [7.3, 7.08], [8.7, 7.0], [10.1, 6.86], [11.6, 6.62], [13, 6.31], [14.5, 5.93], [16, 5.47], [17.5, 4.95], [19, 4.32], [21, 3.4], [22.8, 2.5], [23.4, 2.2]]);
/** [R] Height of the ridge between that polished facet and the brushed top. */
export const ridgeZ = (y) => ridgeT(Math.abs(y));
const facetPlain = curve([[0, 0.34], [4, 0.42], [8, 0.6], [12, 0.645], [14, 0.6], [16, 0.575], [18, 0.56], [20, 0.53], [22, 0.45], [24, 0.38]]);
const ridgeCrown = curve([[3.55, 20.72], [4.2, 20.32], [5, 19.88], [6, 19.36], [6.9, 18.9], [8, 18.42], [9, 18.03], [10, 17.64], [11, 17.24], [12, 16.86], [13, 16.49], [14, 16.13], [15, 15.77], [16, 15.41], [17, 15.05], [18, 14.71], [19, 14.38], [20, 14.08], [21, 13.77], [22, 13.45], [23, 13.12], [24, 12.78]]);
/** [R] Where that ridge stands, in plan; at 9 o'clock [E] inside y 12. */
export const ridgeX = (y, crownSide = false) => { const a = Math.abs(y); return crownSide ? ridgeCrown(a) : half(a) - facetPlain(a); };
const flankU = curve([[0, 2.35], [6.9, 2.4], [10, 1.85], [13, 1.28], [16, 0.67], [19, 0.0], [21.6, -0.68]]);
/** [R] Lower edge of the brushed flank at y; the polished slope to the underside starts here. */
export const flankUnder = (y) => flankU(Math.abs(y));
const underT = curve([[0, 0.06], [6, 0.05], [8.5, -0.07], [10.5, -0.28], [13, -0.5], [16, -0.75], [18, -0.95], [21, -1.21]]);
/** [R] Lowest line of that slope at y. */
export const lugUnder = (y) => underT(Math.abs(y));
const innerT = curve([[17.4, 6.62], [18.9, 6.1], [21.1, 5.05], [22.5, 4.24], [23.7, 3.32], [24.25, 2.85]]);
/** [R] Top of a lug at its inner edge, x = 10.5. The brushed top falls from here to the ridge. */
export const lugInner = (y) => innerT(Math.abs(y));
const endT = curve([[17.6, 7.95], [19.5, 6.85], [21.8, 5.2], [23.4, 3.68], [24.7, 2.3], [25.4, 1.5], [26.35, 0.1]]);
/** [R] Top line of the end link's raised centre (|x| under 5.03) at y; it leads on to the first link's centre bar. */
export const endTop = (y) => endT(Math.abs(y));
/** [R] Top line of the end link's outer parts: level with the lug's inner edge beside them, half a mm under the centre. */
export const endOuterTop = (y) => Math.min(lugInner(y) - 0.02, endTop(y) - 0.4);
/** [R] Height of the insert's face at radius r. */
export const insertZ = (r) => D.insertZ17 - D.insertSlope * (r - 17);

/** Everything that can be checked in numbers. Returns the failures; index.js puts them in report.warnings. */
export function checkDims() {
  const f = [], near = (name, got, want, tol) => { if (!(Math.abs(got - want) <= tol)) f.push(`${name} is ${got.toFixed(2)}, should be ${want} (within ${tol})`); };
  const less = (name, a, b, gap = 0) => { if (!(a + gap <= b + 1e-9)) f.push(`${name}: ${a.toFixed(2)} should be at least ${gap} under ${b.toFixed(2)}`); };
  near('thickness', D.glassTop - D.backZ, 12.9, 0.02);
  near('diameter over the bezel', D.bezelR * 2, 40.8, 0.01);
  near('lug to lug', D.lugTipY * 2, 48.5, 0.01);
  near('gap between the lugs', D.lugGap, 21, 0.01);
  near('minute scale on the insert', insertZ(17), 10.49, 0.01);
  less('case under the bezel', D.caseTopZ, D.bezelZ0, 0.2);
  less('bezel blocks in order', D.bezelLandZ0, D.bezelLandZ1, 0.5);
  less('insert in the ring', D.insertR1, D.bezelNotchR0, 0.3);
  less('crystal inside the insert', D.glassR, D.insertR0, 0.1);
  less('crystal proud of the insert', insertZ(D.insertR0), D.glassEdgeZ, 0.1);
  less('wall inside the crystal', D.rehautR, D.glassR, 0.1);
  less('flange inside the wall', D.flangeR1, D.rehautR, 0.1);
  less('flange over the dial', D.dialZ, D.flangeZ0, 0.2);
  less('hour blocks on the flange', DIAL.block.r1, D.flangeR1, 0.1);
  less('markers inside the flange', DIAL.marker369.r1, D.dialR, 0.2);
  less('markers under the hour hand', D.dialZ + DIAL.marker.h, D.hourZ[0], 0.08);
  less('emblem under the hour hand', D.dialZ + DIAL.gs.up, D.hourZ[0], 0.2);
  less('reserve hand under the hour hand', D.dialZ + DIAL.reserve.up, D.hourZ[0], 0.2);
  for (const [a, b, n] of [[D.hourZ, D.minuteZ, 'minute over hour hand'], [D.minuteZ, D.secondsZ, 'seconds over minute hand']]) less(n, a[1], b[0], 0.1);
  less('cap under the crystal', D.capTop, D.glassUnder, 0.2);
  less('seconds hand over the flange', D.flangeZ1, D.secondsZ[0], 0.3);
  less('seconds hand inside the wall', HANDS.seconds.tip, D.rehautR, 0.5);
  less('crown inside its guards', D.crownR, D.guardEndY, 0.15);
  less('crown under the bezel', D.crownZ + D.crownR, D.bezelZ0, 0.1);
  less('crown clear of the recess', D.recessX, D.crownX0, 0.5);
  less('back inside the case', D.backR, D.underR);
  less('notches in the slope', D.backFaceR, D.backNotchR0, 0.5);
  less('slope inside the edge', D.backSlopeR, D.backR, 0.5);
  less('medallion inside the face', D.backMedalR, D.backFaceR, 5);
  for (const crown of [false, true]) for (let y = crown ? D.guardEndY : 0; y < 23; y += 0.2) {
    if (halfX(y + 0.2, crown) > halfX(y, crown) + 1e-6) { f.push(`the case outline swells at y ${y.toFixed(1)}`); break; }
    if (ridgeZ(y) < flankTop(y) + 0.3) { f.push(`the polished facet closes up at y ${y.toFixed(1)}`); break; }
    if (y < 21 && flankUnder(y) < lugUnder(y) + 0.4) { f.push(`the slope under the flank closes up at y ${y.toFixed(1)}`); break; }
    if (y > 12 && ridgeX(y, crown) < D.lugGap / 2 + 1.5) { f.push(`the lug's ridge runs into the gap at y ${y.toFixed(1)}`); break; }
    if (y > 17.5 && lugInner(y) < ridgeZ(y) + 0.3) { f.push(`the lug's top does not rise inward at y ${y.toFixed(1)}`); break; }
  }
  for (let y = 19.6; y < 24; y += 0.2) if (endTop(y) < endOuterTop(y) + 0.35) { f.push(`the end link's centre is not raised at y ${y.toFixed(1)}`); break; }
  less('lug hole over the underside', flankUnder(D.holeY) + D.holeR, D.holeZ, 0.5);
  less('lug hole under the facet', D.holeZ + D.holeR, flankTop(D.holeY), 0.5);
  return f;
}
