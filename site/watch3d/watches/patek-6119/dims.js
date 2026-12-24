// Shared dimensions of the Patek Philippe Calatrava 6119, in mm. Sources: research/watch3d/patek-6119.md.
// [M] the maker (press release of April 2021 and product pages); [R] read off a named picture at a stated scale; [P] press; [E] estimate.
//   front  the maker's straight front of the 6119R, 39.3 px a mm in the dial's plane, dial centre at pixel (920.8, 963.6)
//   back   its straight back, 39.4 px a mm, centre (999.7, 962.5); 39.53 at the lugs' tips
//   side   its 3 o'clock side, 37.95 px a mm in the middle plane, 38.95 at the lugs' outer faces, up to 39.6 at the crown
//   calibre  the maker's picture of the 30-255 PS by itself, 44.82 px a mm, centre (964.1, 963.0)
// The side picture shows the watch 7.46 mm thick where the maker states 8.08; every height read off it is stretched by 1.083 to meet that.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock (the crown) is +X; z = 0 is the underside of the mid-case's upright band.
// Seen from behind with 12 up the crown is on the LEFT, as in the maker's own picture of the back.
// No three.js here: node loads this file to run checkDims().

/** The versions sold: rose gold with the silvery grained dial, white gold with the charcoal satin one. */
export const MODELS = [
  { ref: '6119R-001', metal: 'rose' },
  { ref: '6119G-001', metal: 'white' },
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
  caseD: 39, thickness: 8.08, thickOverLugs: 8.43, lugToLug: 46.9, lugWidth: 21, overCrown: 41.35,   // [M]
  caseR: 19.5,           // [M] the band and the bezel's flange are both this wide

  // --- mid-case: an upright polished band, z 0 to bandTop, that runs straight on into the lugs' outer faces
  bandTop: 3.37,         // [R] side
  // the lugs seen from the front: half width of the outline by |y|. [R] mean of both backs and both fronts, eight edges each, +-0.1
  lugPlan: [[9.0, 17.3], [10.0, 16.76], [11.0, 16.24], [12.0, 15.73], [13.0, 15.26], [14.0, 14.83], [15.0, 14.43], [16.0, 14.06], [17.0, 13.72],
    [18.0, 13.41], [19.0, 13.12], [20.0, 12.86], [21.0, 12.64], [22.0, 12.44], [23.0, 12.26], [23.45, 12.2]],
  lugIn: 10.5,           // [M] half the gap between the lugs; their inner faces are flat
  lugTip: 23.45,         // [M] half of 46.9
  // the lugs from the side: top edge and underside, z by |y|. [R] side. Between the two ends the tip is round (lugEnd)
  lugTop: [[13.0, 3.37], [13.9, 3.35], [15.6, 3.29], [16.87, 3.22], [18.24, 3.08], [19.35, 2.89], [20.38, 2.52], [21.58, 1.92], [22.6, 0.81], [23.1, 0.02], [23.45, -0.95]],
  lugUnder: [[10.5, 0.0], [14.7, 0.05], [16.4, 0.07], [17.8, 0.0], [18.84, -0.17], [19.6, -0.51], [20.2, -0.97], [20.86, -1.62], [21.5, -2.16], [22.1, -2.32], [22.7, -2.12], [23.15, -1.68], [23.45, -0.95]],
  barY: 21.35, barZ: -0.95, barR: 0.75,   // [E] the spring bar: the middle of the lug's round end [R] side, its quick-release pip beside the lug's underside

  // --- bezel
  seam0: 3.37, seam1: 3.42, seamR: 19.42,  // [R] side: the fine joint between case and bezel, a gold groove 0.05 wide
  flangeTop: 4.14,       // [R] side: the bezel's upright polished flange, seam1 to here, at caseR
  // the hobnails: two rows of four-sided pyramids on a cone, the two rows lined up with each other
  nailR0: 19.44, nailZ0: 4.25,     // [R] front 764 px; side. The outer row's outer edge
  nailR1: 17.93, nailZ1: 4.71,     // [R] front 704 px; side. The inner row's inner edge
  nailMid: 18.68,        // [R] front 734 px: the line between the rows
  nailCount: 144,        // [R] front: 2.46 to 2.5 degrees each; the bezel's builder counts again
  nailH: 0.12,           // [R] side pictures at 12 and 6: a point's height over the grooves
  nailTurn: 0.37,        // [R] front: one groove lies this many degrees clockwise from 12
  railR0: 17.93, railR1: 17.24, railZ0: 4.71, railTop: 5.24,   // [R] front, side: the plain polished rail round the crystal
  // --- crystal: box form, standing out of the rail
  glassR: 17.15, glassEdgeR: 16.45, glassEdge: 5.92, glassTop: 6.11, glassT: 1.15,   // [R] front, side; [M] top (8.08 over all); [E] thickness
  // --- inside the crystal
  dialR: 16.55, wallR: 16.15, wallEdge: 16.47, wallTopR: 17.05, wallTop: 4.75,   // [R] fronts unrolled: the dial is seen out to wallR, where the wall stands on it; a fine gold edge at wallEdge. The rest [E]
  dialTop: 2.45, dialT: 0.4,       // [E]

  // --- dial print and markers: radii [R] front
  railOut1: 15.7, railOut0: 15.56, railIn1: 15.1, railIn0: 14.97,   // the minute track's two rings, outer and inner edge of each
  tickW: 0.165,           // the minute strokes between the rings, none at the five-minute points
  dotAt: 15.33, dotR: 0.51,        // twelve gold balls on the track, one at every five minutes
  mkIn: 9.86, mkNeck: 10.43, mkRidge0: 11.22, mkRidge1: 13.94, mkOut: 14.38, mkW: 0.96,   // a marker from its point out: point, shoulders, where the ridge begins and ends, square end, width
  mk57In: 10.66, mk57Neck: 11.08, mk57Ridge0: 11.78,   // those at 5 and 7 begin further out, clear of the seconds dial
  mk12Gap: 1.0,          // 12 has two, this far apart from middle to middle (0.92 wide each, 0.08 between them)
  mk6In: 13.2, mk6Out: 14.4, mk6W: 0.9,   // 6 has a short square pyramid
  mkH: 0.42,             // [E] their height, from the macros' facets
  subY: -7.54, subR: 5.02, subRing: 0.15, // the seconds dial: middle, outer radius of the gold ring round it and the ring's width
  subTick1: 4.56, subTick0: 3.5, subTickW: 0.125, subCross: 3.31, subCrossW: 0.087,   // its twelve strokes, and the cross that quarters it
  nameY: 6.47, nameCap: 1.1, nameW: 9.54, townY: 5.0, townCap: 0.78, townW: 3.54,   // PATEK PHILIPPE and GENEVE: middle of the line, height of the capitals, width
  swissR: 15.98, swissCap: 0.25, swissW: 1.27,   // SWISS, under the ball at 6

  // --- hands [R] front; heights [E]
  minuteL: 15.27, minuteTail: 3.1, hourL: 9.8, hourTail: 3.0, hubR: 1.17, secL: 4.43, secHubR: 0.6,
  hourZ: 3.02, minuteZ: 3.42, secZ: 2.72, handT: 0.24, handsTop: 3.95,   // each hand's underside; the top of everything on the centre

  // --- crown
  crownR: 2.68, crownZ: 1.38, crownX0: 19.62, crownX1: 21.6, crownTop: 21.85, crownTeeth: 22,   // [R] side, front; [M] its end; the teeth counted one by one on the side pictures of both versions
  crownFirst: 15.7, crownValley: 2.42, crossR: 2.17, crossTurn: 14.5,   // [R] side: a crest this many degrees clockwise from 12; the valleys' radius; the cross's tips and its turn anticlockwise

  // --- back: a plain polished ring pressed in, the glass standing out of it
  // [radius, z] from the band's lower edge in: the case's own turn-in, then the joint, then the ring
  bowl: [[19.5, 0], [19.42, -0.16], [19.15, -0.42], [18.9, -0.68], [18.66, -0.9]],   // [R] side, back
  backJoint: 18.6,       // [R] side: a fine joint under the bowl, a gold groove 0.05 wide
  backRing: [[18.65, -1.02], [18.62, -1.16], [18.45, -1.3], [17.45, -1.44], [16.35, -1.52], [15.72, -1.53]],   // [R] back: a flat band 17.45 to 18.55, a crease, a slope down to the glass
  backRingIn: 16.12,     // [R] both backs: the slope is cut off here; inside it one looks through the glass's sloping edge
  backGlassR: 15.6, backGlassZ: -1.97, backGlassT: 1.0, windowR: 15.05,   // [R] side, back; [M] 8.08 over all; [E] thickness

  // --- movement, calibre 30-255 PS
  moveR: 15.5, moveFitR: 15.2, moveT: 2.55,   // [M] 31 over all, 30.4 inside the case, 2.55 high
  moveBottom: -0.62, moveTop: 1.93,           // [E] its bridges' faces (towards the glass back) and its dial side
};

/** Half width of the lugs' outline at |y| (the case's own circle inside 9 mm). */
export const lugHalf = (y) => (Math.abs(y) < 9.0 ? Math.sqrt(D.caseR ** 2 - y * y) : curve(D.lugPlan, Math.abs(y)));
/** The lugs' top edge and underside at |y|. */
export const lugTopZ = (y) => curve(D.lugTop, Math.abs(y));
export const lugUnderZ = (y) => curve(D.lugUnder, Math.abs(y));

/** Returns a list of failures, empty when every check holds. */
export function checkDims(d = D) {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); }, near = (a, b, e, what) => need(Math.abs(a - b) <= e, `${what} is ${a.toFixed(3)}, not ${b}`);
  near(d.glassTop - d.backGlassZ, d.thickness, 0.011, 'the thickness');
  near(2 * d.caseR, d.caseD, 0.01, 'the diameter');
  near(2 * d.lugTip, d.lugToLug, 0.01, 'lug to lug');
  near(2 * d.lugIn, d.lugWidth, 0.01, 'the gap between the lugs');
  near(d.glassTop - Math.min(...d.lugUnder.map((p) => p[1])), d.thickOverLugs, 0.03, 'the height from crystal to lugs');
  near(d.caseR + d.crownTop, d.overCrown, 0.01, 'the width over the crown');
  const up = (list, what) => { for (let i = 1; i < list.length; i++) need(list[i] >= list[i - 1], `${what}: ${list[i]} comes after ${list[i - 1]}`); };
  up([d.backGlassZ, d.backRing[d.backRing.length - 1][1], d.backGlassZ + d.backGlassT, d.moveBottom, 0, d.moveTop, d.dialTop - d.dialT, d.dialTop, d.secZ, d.hourZ, d.minuteZ, d.handsTop, d.wallTop, d.railTop, d.glassEdge, d.glassTop], 'heights');
  up([0, d.bandTop, d.seam0, d.seam1, d.flangeTop, d.nailZ0, d.nailZ1, d.railTop], 'the bezel\'s heights');
  up([d.railIn0, d.railIn1, d.railOut0, d.railOut1, d.wallR, d.wallEdge, d.dialR, d.wallTopR, d.glassR, d.railR1, d.railR0, d.nailMid, d.nailR0, d.caseR], 'radii');
  up([d.mkIn, d.mkNeck, d.mkRidge0, d.mkRidge1, d.mkOut, d.dotAt - d.dotR + 0.01], 'a marker');
  near(d.moveTop - d.moveBottom, d.moveT, 0.001, 'the movement\'s height');
  need(d.moveBottom - (d.backGlassZ + d.backGlassT) >= 0.2, 'the movement touches the glass back');
  need(d.backGlassR < d.backRingIn && d.backRingIn < d.backRing[0][0], 'the back ring does not hold the glass');
  need(d.swissR + d.swissCap / 2 < d.wallR, 'SWISS lies under the wall');
  need(d.windowR < d.moveFitR && d.windowR < d.backGlassR, 'the window is wider than what lies behind it');
  need(d.secZ - d.dialTop >= 0.15, 'the seconds hand touches the dial');
  need(d.hourZ - d.dialTop - d.mkH >= 0.1, 'the hour hand touches a marker');
  need(d.hourZ - (d.secZ + 0.16) >= 0.1, 'the hour hand touches the seconds hand');
  need(d.minuteZ - (d.hourZ + d.handT) >= 0.1, 'the minute hand touches the hour hand');
  need(d.glassTop - d.glassT - d.handsTop >= 0.2, 'the hands touch the crystal');
  need(-d.subY + d.subR < d.mk6In, 'the seconds dial runs into the marker at 6');
  need(-d.subY - d.subR > d.hubR, 'the seconds dial runs under the hands\' middle');
  need(d.minuteL < d.wallR - 0.1 && d.secL < d.subR - d.subRing, 'a hand is too long');
  need(d.crownZ - d.crownR < 0 && d.crownZ + d.crownR < d.nailZ1, 'the crown stands over the bezel');
  need(d.barY + d.barR < d.lugTip && curve(d.lugTop, d.barY) > d.barZ + d.barR && curve(d.lugUnder, d.barY) < d.barZ - d.barR, 'the spring bar is not inside the lug');
  return bad;
}
