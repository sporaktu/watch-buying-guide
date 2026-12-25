// Shared dimensions of the Jaeger-LeCoultre Reverso Classic Small, in mm. Sources: research/watch3d/jlc-reverso-small.md.
// [M] the maker (product pages, press release); [R] read off a named picture at a stated scale; [E] estimate.
//   front  the maker's straight front of the Q2608442, 8000 px, 89.9 px a mm, the hands' middle at pixel (3996, 3490)
//   side   its crown side, 59.5 px a mm. It shows the watch 7.09 mm thick where the maker states 7.4: heights are stretched by 1.044
//   turned the two press pictures of the Q2608142 with its case half turned over, fitted together (one hinge line, both poses)
//   end    the lug end of the previous small model, the Q2608440, 26.8 px a mm
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock (the crown) is +X; z = 0 is the case's underside where it is thickest.
//
// THE CASE TURNS OVER. Everything that turns with it (case, crown, crystal, dial, hands) is built in the HEAD'S OWN AXES: the same
// directions, its origin in the middle of the case, on the plane halfway through it. index.js sets those groups where flip.js says;
// seated, that is at z = midZ. Lengths marked "head" below count from that plane. The carriage, strap and bracelet use the watch's axes.
// No three.js here: node loads this file to run checkDims().

/** The versions. The first five are the references the maker sells; the rest are the quartz watch on the other straps its page offers. */
export const MODELS = [
  { ref: 'Q2608442', metal: 'steel', calibre: 'manual', band: 'blue' },
  { ref: 'Q2608142', metal: 'steel', calibre: 'manual', band: 'bracelet' },
  { ref: 'Q2618541', metal: 'steel', calibre: 'quartz', band: 'blue' },
  { ref: 'Q2618141', metal: 'steel', calibre: 'quartz', band: 'bracelet' },
  { ref: 'Q2602542', metal: 'pink', calibre: 'manual', band: 'taupe' },
  { ref: 'Q2618541-QC1342EZ', metal: 'steel', calibre: 'quartz', band: 'red' },
  { ref: 'Q2618541-QC1354S2', metal: 'steel', calibre: 'quartz', band: 'carmine' },
  { ref: 'Q2618541-QC1342VZ', metal: 'steel', calibre: 'quartz', band: 'green' },
  { ref: 'Q2618541-QC135472', metal: 'steel', calibre: 'quartz', band: 'black' },
  { ref: 'Q2618541-QC135422', metal: 'steel', calibre: 'quartz', band: 'grey' },
  { ref: 'Q2618541-QC1354Y2', metal: 'steel', calibre: 'quartz', band: 'taupe' },
  { ref: 'Q2618541-QC305477', metal: 'steel', calibre: 'quartz', band: 'ostrich' },
];

/** Smooth monotone curve through a table of [key, value] rows with rising keys: for edges a reflection runs along. */
export function curve(table, k) {
  const n = table.length;
  if (k <= table[0][0]) return table[0][1];
  if (k >= table[n - 1][0]) return table[n - 1][1];
  let i = 0; while (k > table[i + 1][0]) i++;
  const d = (j) => (table[j + 1][1] - table[j][1]) / (table[j + 1][0] - table[j][0]);
  const m = (j) => { if (j === 0) return d(0); if (j === n - 1) return d(n - 2); const a = d(j - 1), b = d(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const h = table[i + 1][0] - table[i][0], t = (k - table[i][0]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * table[i][1] + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * table[i + 1][1] + (t3 - t2) * h * m(i + 1);
}

export const D = {
  // --- the maker's totals
  length: 35.78, width: 21.2, thickness: 7.4, strapWidth: 15, buckleWidth: 14,   // [M] lug to lug; the maker says 21, the front picture 21.2 at 89.9 px a mm; thickness; strap at the lugs and at the buckle

  // --- the case that turns over (head)
  midZ: 2.9,             // [R] side: the plane halfway through the case, above z = 0; it is alike on both sides of it, or it could not seat turned over
  halfT: 2.9,            // [R] side: 2.77 x 1.044. Front and back crest above and below that plane
  halfW: 10.6,           // [R] front: half width at the seam
  halfL: 12.5,           // [R] side: the flat end faces, 25.0 apart
  bodyY: 9.95,           // [R] side: the plain body reaches to here; then the gadroons
  // half thickness by |x|: a front (and back) a hair arched, then a round shoulder down to the seam. [R] end, 26.8 px a mm; the seam's half width from the front;
  // the round nose laid over the end faces of both turned pictures
  section: [[0, 2.9], [3.0, 2.87], [5.5, 2.79], [7.4, 2.66], [8.2, 2.51], [8.8, 2.31], [9.35, 2.02], [9.85, 1.62], [10.2, 1.21], [10.42, 0.81], [10.55, 0.42], [10.6, 0]],
  flatX: 8.1,            // [R] front, back: where the broad mirror of the front ends and the shoulder begins
  // the gadroons at each end, by |y|: groove, ridge, groove, ridge, groove, ridge (to the end face). [R] side: ridges 0.34, 0.34 and 0.55 wide
  ridges: [[10.39, 10.73], [11.17, 11.51], [11.95, 12.5]],
  grooveDeep: 0.3,       // [E] from the turned pictures. Sandblasted floors, polished rounded ridges; they run all round over the sides
  seamW: 0.05,           // [R] side: a fine dark joint along the case's middle plane, on both long sides
  // the window. [R] front, half widths and half heights
  frameX: 7.79, frameY: 9.65,        // where the polished front breaks into the sandblasted slope
  glassX: 7.3, glassY: 9.15, glassCorner: 0.2,   // the slope's inner edge, where the crystal begins
  slopeDrop: 0.32,       // [E] the slope's fall
  glassTop: 2.62, glassEdge: 2.4, glassT: 0.75,    // [E] head: the crystal's top in its middle and along its edge, its thickness: just under the front
  dialX: 7.3, dialY: 9.1, // [E] the dial's plate, under the slope's edge
  dialTop: 0.72, dialT: 0.4,         // [E] head. The dial lies deep: its frame throws a 0.4 mm shade on the front picture
  // the end faces: straight-brushed flats at |y| = halfL. [R] turned: a sprung ball near the crown's edge and two small holes, all on the middle plane
  ballX: 8.0, ballR: 0.95, ballOut: 0.42,   // the ball's middle, its radius where it leaves the face, how far it stands out (it is pressed in between the carriage's ends)
  holeX: [3.75, -3.75], holeR: 0.32,

  // --- crown (head): on the middle plane, y = 0
  crownX0: 10.47, crownX1: 12.19, crownTop: 12.61, crownR: 2.26, crownFlutes: 28,   // [R] front: the teeth from the case out to the cap, the emblem's top, over the crests; side: 14 teeth above and 14 below, counted on two watches

  // --- the mechanism. [R] turned: the case hangs on two studs hingeX from its middle on the 9 o'clock side, on its middle plane, which run in the
  // carriage's end walls from -hingeX to hingeX. It slides towards 3 o'clock until the studs are over the carriage's middle, turns over there
  // with its crown rising, and slides on until it is seated, crown at 9
  hingeX: 9.2, studR: 0.5,

  // --- the carriage (watch's axes)
  gapY: 0.05,            // [R] side: between the case's end faces and the carriage's end walls
  floorTop: -0.4,        // [R] side: the brushed bevel begins no higher than -0.39; the turned pictures' bevels fit -0.64
  under: -1.6,           // [M] 7.4 over all: its flat outside against the wrist
  floorX: 7.75, floorEdge: 8.1, floorEdgeZ: -0.95,    // [R] turned pictures (with 68 middles of the perlage), outside, end: flat to floorX, then a brushed bevel falls to floorEdge
  plateX: 8.2,           // [R] outside: the plate's outer side, polished, from floorEdgeZ down
  plateY: 13.25, plateZ: 0.92,       // [R] side: the plate's ends run in under the lug blocks: a fine L-shaped joint, along y = 13.25 up to z = 0.92, and in to the end wall
  underRound: 0.14,      // [R] turned: the plate's long lower edges are rounded
  // --- the lug blocks: one at each end, a sloping polished front with a slot for the strap
  wallY: 12.55,          // their end walls, sandblasted, with a step where the studs run
  lugTip: 17.89,         // [M] half of 35.78
  slotX: 7.585, slotY: 14.4, slotFrontY: 14.7,   // [R] front: the slot is 15.17 wide and begins at 14.7 on the front; its inner wall a little further in [E]
  // half width of a block's outline by |y|. [R] front
  lugPlan: [[12.55, 10.6], [14.0, 10.13], [16.0, 9.47], [17.6, 8.95], [17.89, 8.85]],
  // z by |y|: the crest of its front (middle), the edge between its front and its side facet, and its underside. [R] side
  lugCrest: [[12.55, 5.74], [17.35, 1.59], [17.75, 1.1], [17.89, 0.85]],
  lugFacet: [[12.55, 2.25], [15.2, 1.2], [17.8, 0.03]],
  lugUnder: [[12.55, -1.6], [16.6, -1.6], [17.1, -1.45], [17.4, -1.1], [17.55, -0.7]],
  lugEnd: [[-0.7, 17.55], [0.0, 17.76], [0.85, 17.89]],   // y of the tips' end faces by z
  barY: 15.6, barZ: 0.9, barR: 0.65,   // [E] the strap's bar; the strap leaves 36 degrees down through it [R] side
  leverX: 5.15, leverY: 15.05, leverZ: -2.08,         // [R] outside, side: a quick-release lever stands 0.48 proud of the underside

  // --- dial [R] front, in the dial's plane, from the hands' middle. y up
  beadX: 6.83, beadY: 8.75, beadW: 0.2,             // the row of tiny raised squares along the dial's edge
  trackX: 4.28, trackY: 5.72, trackInX: 3.53, trackInY: 5.08,   // the sunk frame of the minute track, outer and inner edge (half sizes); the inner edge of the centre
  numeralH: 1.96,        // capitals' height, all twelve
  // numerals' middles: [hour, x, y]
  numerals: [[12, 0.05, 7.13], [1, 4.12, 7.13], [2, 5.76, 3.65], [3, 5.82, -0.02], [4, 5.74, -3.79], [5, 3.99, -7.26], [6, 0, -7.26], [7, -3.93, -7.26], [8, -5.73, -3.8], [9, -5.64, -0.05], [10, -5.67, 3.64], [11, -4.02, 7.13]],
  emblemX: 0.07, emblemY: 3.77, emblemW: 1.23, nameX: 0.02, nameY: 2.81, nameW: 5.82,   // the emblem's middle and its width over the arms; the wordmark's middle, the feet of its small capitals, its width from curl to curl: logo.js laid over the picture
  swissY: -8.4, swissCap: 0.31, swissX: 1.27, madeX: 1.31,      // SWISS and MADE: middles either side of the 6

  // --- hands [R] front; heights [E] head
  minuteL: 6.28, hourL: 4.26, hubR: 0.86, capR: 0.62, pinR: 0.25,
  hourZ: 0.98, minuteZ: 1.2, handT: 0.12, handsTop: 1.55,      // each hand's underside; the top of the pin
};

/** Half the case's thickness at x (head). */
export const sectionZ = (x) => curve(D.section, Math.min(D.halfW, Math.abs(x)));
/** The lug blocks' outline and heights at |y|. */
export const lugHalf = (y) => curve(D.lugPlan, Math.abs(y));
export const lugCrestZ = (y) => curve(D.lugCrest, Math.abs(y));
export const lugFacetZ = (y) => curve(D.lugFacet, Math.abs(y));
export const lugUnderZ = (y) => curve(D.lugUnder, Math.abs(y));
/** The blocks' front at (x, y): beside the case it is the case's own arch, rolling round with its shoulder and on past the seam to the facet's edge, a
 *  hair lower; further out the same line, narrowed with the block and falling with its crest. [R] the three-quarter pictures */
const LUG_ARCH = [...D.section.slice(0, -1), [D.halfW, -0.59]], LUG_FALL = D.halfT + 0.59;
export const lugFrontZ = (x, y) => {
  const arch = (D.halfT - curve(LUG_ARCH, Math.min(1, Math.abs(x) / lugHalf(y)) * D.halfW)) / LUG_FALL;
  return lugCrestZ(y) + (lugFacetZ(y) - lugCrestZ(y)) * arch;
};

/** Returns a list of failures, empty when every check holds. */
export function checkDims(d = D) {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); }, near = (a, b, e, what) => need(Math.abs(a - b) <= e, `${what} is ${a.toFixed(3)}, not ${b}`);
  near(d.midZ + d.halfT - d.under, d.thickness, 0.011, 'the thickness');
  near(2 * d.lugTip, d.length, 0.011, 'lug to lug');
  near(2 * d.halfW, d.width, 0.01, 'the width');
  need(Math.abs(d.midZ - d.halfT) < 1e-9, 'the case is not alike on both sides of its middle plane: it cannot seat turned over');
  need(-d.floorTop >= 0.08, 'the case touches the carriage\'s floor');
  need(d.wallY - d.halfL >= 0.03 && Math.abs(d.wallY - d.halfL - d.gapY) < 1e-9, 'the case is not free between the end walls');
  need(d.floorTop > d.floorEdgeZ && d.floorEdgeZ > d.under + 0.4, 'the carriage\'s plate is too thin at its edge');
  need(d.section.every((p, i) => !i || (p[0] > d.section[i - 1][0] && p[1] < d.section[i - 1][1])), 'the case\'s section does not fall from its middle to the seam');
  near(d.section[d.section.length - 1][0], d.halfW, 1e-9, 'the section\'s end');
  need(d.ridges[0][0] > d.bodyY && d.ridges[2][1] === d.halfL, 'the gadroons do not fill the case\'s ends');
  const up = (list, what) => { for (let i = 1; i < list.length; i++) need(list[i] >= list[i - 1], `${what}: ${list[i]} comes after ${list[i - 1]}`); };
  up([-d.halfT, d.dialTop - d.dialT, d.dialTop, d.hourZ, d.minuteZ, d.handsTop, d.glassEdge, d.glassTop, d.halfT], 'heights in the case');
  need(d.hourZ - d.dialTop >= 0.2, 'the hour hand touches the emblem or a numeral');
  need(d.minuteZ - d.hourZ - d.handT >= 0.09, 'the hands touch each other');
  need(d.glassTop - d.glassT - d.handsTop >= 0.2, 'the hands touch the crystal');
  up([d.trackInX, d.trackX, d.beadX, d.glassX, d.frameX, d.halfW], 'half widths on the front');
  up([d.trackInY, d.trackY, d.beadY, d.glassY, d.frameY, d.bodyY], 'half heights on the front');
  need(d.dialX >= d.glassX && d.dialY >= d.glassY - 0.06, 'the dial does not reach under the frame');
  need(d.minuteL < d.beadX && d.hourL < d.trackY, 'a hand is too long');
  need(d.crownR < d.midZ && d.crownX1 > d.halfW + 1, 'the crown runs into the carriage or the case');
  need(d.ballX + d.ballR < d.halfW && d.ballR < sectionZ(d.ballX + d.ballR * 0.5), 'the ball is not inside the end face');
  need(2 * d.slotX >= d.strapWidth + 0.1, 'the strap does not fit the slot');
  need(d.barY + d.barR < d.lugTip - 0.5 && lugFrontZ(d.slotX, d.barY) > d.barZ + d.barR && lugUnderZ(d.barY) < d.barZ - d.barR, 'the strap\'s bar is not inside the lug');
  need(d.slotY > d.wallY + 1.2, 'the wall between the case and the strap is too thin');
  return bad;
}
