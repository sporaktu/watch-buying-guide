// Shared sizes of the Seiko 5 Sports SRPD51 model (42.5 mm steel, calibre 4R36), mm.
// Where each figure comes from: research/watch3d/seiko-5-srpd.md. Marks: [M] the maker's page, [P] watch press,
// [R] read off a photograph with a millimetre grid laid on it, [E] an estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X. The lugs' undersides lie at z = -1.6.
// Overall [M]: 42.5 across the case, 13.4 thick, 46.0 lug to lug, 22 between the lugs.
//
// Every part file reads its sizes from here, so that parts built separately meet. Each group names the file that owns
// it. Where a builder measured a figure again, the part's own file has it, marked NOT IN DIMS, with the picture named.

export const D = {
  // --- mid-case, lugs, crown (case.js) ---
  caseR: 21.25,         // [M] half the case, at 3 and 9 o'clock without the crown; the outline is flankX()
  deckZ: 6.1,           // [R] case top under the bezel; the lug tops fall away from it: lugTop()
  deckR: 19.6,          // the round seat the bezel turns on
  underZ: -1.6,         // [R] flat underside of the case and lugs, where the back's ring starts
  lugGap: 22.3,         // [M 22] between the lugs' inner faces, x = +-11.15
  lugTipY: 23.0,        // [M] 46.0 tip to tip
  lugRootY: 17.6,       // the gap between the lugs is cut in to here at x = 0 [R, back views]; the end link hides it
  barY: 20.5,           // [R] spring bar, along X; its hole goes right through the lug and shows on the flank...
  barZ: -0.1,
  barHoleR: 0.43,       // ...as a dark dot this big
  crownA: -23.5,        // [R] the crown's axis, degrees from 3 o'clock (negative is toward 6): "4 o'clock"
  crownZ: 1.95,         // [R]
  crownR: 3.4,          // [R] over the ridges
  crownU0: 20.6,        // along the crown's axis from the watch's middle: the ridged barrel from here...
  crownU1: 23.7,        // ...to here...
  crownU2: 24.5,        // ...then a polished shoulder to the plain satin end face
  crownEndR: 2.9,
  crownFlutes: 42,      // [E, counted across the visible half]
  recessHalf: 3.8,      // half the slot between the two crown guards, square to the crown's axis
  recessU: 20.3,        // its floor
  // --- case back (back.js), measured from the watch's middle toward the back ---
  backR: 15.9,          // [R] outer edge of the screwed ring, at underZ
  backCrestR: 14.3,     // [R] the ring's polished cone ends here, then a flat rim
  backZ: -3.4,          // [M] 13.4 under the crystal: the lowest point
  paneR: 12.9,          // [R] the glass
  paneZ: -3.3,          // its outer face
  paneIn: -2.3,         // its inner face; everything of the movement stays above this
  notches: 6,           // [R] key notches in the cone
  // --- movement (movement.js), calibre 4R36: 27.4 across, 5.32 thick [P] ---
  movR: 13.7,
  movBack: -1.95,       // the rotor's outer face
  movFront: 3.4,
  // --- bezel, insert, crystal (bezel.js): everything above the deck ---
  skirtR: 20.15,        // [R] the smooth ring under the ribs, skirtZ0 to ribZ0
  skirtZ0: 6.35,
  ribZ0: 7.15,          // [R] the ribs, from here...
  ribZ1: 9.45,          // ...to here
  ribR: 20.5,           // [R] over the ribs: 41.0 across
  ribRootR: 19.75,      // [R] the hollows between them, seen from above
  ribs: 60,             // [R] counted: one for each minute
  grooveZ: 8.5,         // [R] middle of the groove cut round all the ribs
  grooveW: 0.4,
  rimZ: 9.8,            // top of the thin bright ring round the insert; a polished bevel falls from it to the ribs
  rimR: 19.2,
  bezelClicks: 120,     // [P] one way, anticlockwise
  insertR1: 19.0,       // [R] aluminium insert: 38.0 across...
  insertR0: 15.8,       // ...31.6 inside
  insertZ: 9.72,        // its face, flat
  glassR: 15.55,        // Hardlex, flat; a ground bevel round its edge
  glassTop: 10.0,       // [M] 13.4 over the back
  glassBevel: 0.4,
  glassUnder: 7.15,     // its underside
  // --- dial, chapter ring, markers, window (dial.js) ---
  dialZ: 4.6,
  dialR: 13.75,         // [R] where the sunray blue ends
  chapterR: 14.8,       // [R] the sloped ring with the minute marks, from dialR at chapterZ0...
  chapterZ0: 4.7,
  chapterZ1: 5.5,       // ...to here
  seatZ: 7.1,           // the dark polished wall between the chapter ring and the crystal ends here
  markR0: 13.9,         // [R] minute marks...
  markR1: 14.65,
  plotR: 11.52,         // [R] centres of the eight round plots...
  plotOuter: 1.33,      // ...over their steel rims...
  plotLume: 1.02,       // ...and of the lume inside
  capsuleR0: 8.9,       // [R] the plots at 6 and 9: rounded bars from here...
  capsuleR1: 13.35,     // ...to here...
  capsuleHalf: 1.26,    // ...this far to each side...
  capsuleTail: 7.4,     // ...with a thin steel tail in to here
  markerTop: 5.15,      // top of the steel rims; the lume domes 0.1 higher
  winX0: 5.05,          // [R] day-date window...
  winX1: 12.1,
  winH: 2.05,           // ...this tall, y = +-winH / 2
  winSplit: 9.3,        // [R] the seam between the day and the date wheels
  wheelZ: 4.2,          // both wheels' faces
  // --- hands (hands.js): heights of each hand's top face, in the order they are stacked ---
  hourZ: 5.75,
  minuteZ: 6.2,
  secondsZ: 6.55,
  capZ: 6.75,
  hourLen: 9.0,         // [R] to the end of its fine tip
  minuteLen: 12.4,      // [R]
  secondsLen: 13.1,     // [R]
  secondsTail: 7.0,     // [R] to the far rim of its lume disc...
  discR: 6.1,           // ...whose centre is here
};

/** A monotone cubic through points [x, y] with x rising: it never overshoots them. Flat outside its ends. */
export function curve(P) {
  const n = P.length, h = [], d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) { h.push(P[i + 1][0] - P[i][0]); d.push((P[i + 1][1] - P[i][1]) / h[i]); }
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / d[i - 1] + b / d[i]); }
  }
  return (x) => {
    if (x <= P[0][0]) return P[0][1];
    if (x >= P[n - 1][0]) return P[n - 1][1];
    let i = 0; while (x > P[i + 1][0]) i++;
    const t = (x - P[i][0]) / h[i], t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h[i] * m[i] + (3 * t2 - 2 * t3) * P[i + 1][1] + (t3 - t2) * h[i] * m[i + 1];
  };
}

// The case seen from above [R, the maker's front picture, both sides averaged]: half its width at |y|. The lug's outer
// side ends in a corner at LUG_CORNER; from there its end face runs slantwise in to the tip.
const PLAN = curve([[0, 21.25], [2, 21.13], [4, 20.85], [6, 20.38], [8, 19.76], [10, 19.05], [12, 18.26], [14, 17.42], [16, 16.6], [18, 15.73], [20, 14.85], [21.45, 14.15]]);
export const LUG_CORNER = [14.15, 21.45];
export const LUG_TIP = [11.75, 23.0];
export function flankX(y) { return PLAN(Math.abs(y)); }

/** Outline of the two crown guards on the 3 o'clock side [R], outside flankX(): [x, y] from the top down. The slot for
 *  the crown lies between guardTop's last point and guardLow's first. */
export const GUARD_TOP = [[21.25, 0], [21.46, -1], [21.77, -2], [22.2, -3], [22.8, -4], [23.3, -4.95], [23.42, -5.4], [23.3, -5.8], [22.95, -5.95]];
export const GUARD_LOW = [[20.05, -12.95], [20.2, -13.3], [19.95, -13.85], [19.3, -14.4], [18.4, -15], [17.2, -16], [16.4, -17], [15.85, -18], [15.4, -19], [14.85, -20]];

// Heights along a lug [R, the dealer's side view]: the ridge of its top beside the end link, and the edge where the
// brushed top meets the polished flank. Both dive at the tip, which is a rounded nose about z = -0.4.
// TOP was read again on both lugs of the dealer's side view at 28.2 px a mm (work/case/ov2.png): the first reading lay 0.7 inside.
const TOP = curve([[0, 6.1], [16, 6.1], [17, 5.87], [18, 5.44], [18.6, 5.19], [19.5, 4.78], [20.3, 4.34], [21, 3.85], [21.6, 3.35], [22.1, 2.75], [22.5, 2.05], [22.8, 1.25], [23, -0.5]]);
const EDGE = curve([[0, 4.9], [7, 5.05], [11.5, 5.05], [15, 4.55], [17.2, 3.65], [19.5, 2.2], [20.8, 1.2], [22, -0.2], [22.6, -1.1]]);
export function lugTop(y) { return TOP(Math.abs(y)); }
export function flankEdge(y) { return EDGE(Math.abs(y)); }
export function lugSlope(y) { const a = Math.abs(y), e = 0.02; return (TOP(a + e) - TOP(a - e)) / (2 * e); }
/** A point `depth` below the lug-top curve at y (y > 0), square to the curve. Returns [y, z]. */
export function underLugTop(y, depth) { const s = lugSlope(y), l = Math.hypot(1, s); return [y + (s / l) * depth, lugTop(y) - depth / l]; }

/** The crown's own frame: u outward along its axis, v square to it (toward 12). Returns [x, y]. */
export function crownPoint(u, v) { const a = D.crownA * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [u * c - v * s, u * s + v * c]; }

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  const near = (a, b, e) => Math.abs(a - b) <= e;
  need(near(D.glassTop - D.backZ, 13.4, 0.01), `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 13.4`);
  need(near(2 * D.caseR, 42.5, 0.01), `the case is ${(2 * D.caseR).toFixed(2)} across, not 42.5`);
  need(near(2 * D.lugTipY, 46, 0.01), `lug to lug is ${(2 * D.lugTipY).toFixed(2)}, not 46.0`);
  need(D.lugGap >= 22 && D.lugGap <= 22.5, 'the lugs are not about 22 apart');
  need(near(flankX(0), D.caseR, 1e-9) && near(LUG_TIP[1], D.lugTipY, 1e-9) && near(flankX(LUG_CORNER[1]), LUG_CORNER[0], 1e-6), 'the outline misses its own end points');
  need(LUG_TIP[0] > D.lugGap / 2 + 0.3, 'the lug has no width at its tip');
  need(D.ribR < D.caseR && D.ribRootR < D.ribR && D.rimR < D.ribRootR && D.insertR1 < D.rimR && D.insertR0 < D.insertR1, 'the bezel radii are out of order');
  need(D.glassR < D.insertR0 && D.glassR > D.chapterR + 0.4, 'the crystal does not fit between the insert and the chapter ring');
  need(D.deckZ < D.skirtZ0 && D.skirtZ0 < D.ribZ0 && D.ribZ0 < D.grooveZ - 0.5 && D.grooveZ + 0.5 < D.ribZ1 && D.ribZ1 < D.rimZ, 'the bezel heights are out of order');
  need(D.insertZ < D.rimZ && D.rimZ <= D.glassTop && D.glassTop - D.rimZ <= 0.3, 'insert, rim and crystal are not nearly level');
  need(D.crownZ + D.crownR < D.skirtZ0 - 0.5, 'the crown reaches the bezel');
  need(D.crownZ - D.crownR > D.underZ - 0.05, 'the crown hangs below the case');
  need(D.recessHalf >= D.crownR + 0.25, 'the crown touches its guards');
  need(D.crownU0 > D.recessU && D.crownU0 < D.crownU1 && D.crownU1 < D.crownU2, 'the crown lengths are out of order');
  for (const [p, sign, name] of [[GUARD_TOP[GUARD_TOP.length - 1], 1, 'upper'], [GUARD_LOW[0], -1, 'lower']]) {
    const a = D.crownA * Math.PI / 180, v = -p[0] * Math.sin(a) + p[1] * Math.cos(a);
    need(sign * v >= D.recessHalf - 0.15, `the ${name} crown guard stands ${(sign * v).toFixed(2)} from the crown's axis, inside its slot`);
  }
  need(D.dialR < D.chapterR && D.markR0 > D.dialR && D.markR1 < D.chapterR, 'dial, minute marks and chapter ring are out of order');
  need(D.plotR + D.plotOuter < D.dialR - 0.3 && D.capsuleR1 < D.dialR - 0.2, 'a marker runs into the chapter ring');
  need(D.winX1 < D.dialR - 0.5 && D.winX0 > 3 && D.winSplit > D.winX0 + 3 && D.winSplit < D.winX1 - 2, 'the day-date window is out of place');
  need(D.wheelZ < D.dialZ - 0.2 && D.movFront < D.wheelZ - 0.3, 'the day and date wheels are not between movement and dial');
  const z = [D.markerTop + 0.1, D.hourZ - 0.3, D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
  need(z[1] - z[0] >= 0.15, 'the hour hand does not clear the markers');
  for (let i = 3; i < 5; i++) need(z[i] - z[i - 1] >= 0.3, 'two hands are closer than 0.3 mm, top to top');
  need(D.glassUnder - D.capZ >= 0.3, 'under 0.3 mm between the hands and the crystal');
  need(D.minuteLen < D.markR0 && D.secondsLen < D.markR0, 'a hand reaches the chapter ring');
  need(D.chapterZ1 < D.seatZ && D.seatZ <= D.glassUnder, 'the wall inside the crystal is out of order');
  need(D.backZ < D.paneZ && D.paneZ < D.paneIn && D.paneIn < D.movBack - 0.2 && D.movBack < D.movFront, 'back, glass and movement are out of order');
  need(near(D.movFront - D.movBack, 5.32, 0.1), 'the movement is not about 5.32 thick');
  need(D.paneR < D.backCrestR && D.backCrestR < D.backR && D.backR < D.lugRootY, 'the case back radii are out of order');
  need(lugTop(D.barY) > D.barZ + 1.5 && D.underZ < D.barZ - 1, 'the spring bar is not inside the lug');
  for (let y = 0; y <= 22; y += 1) need(flankEdge(y) < lugTop(y) - 0.3, `the flank's edge is not under the lug's ridge at y ${y}`);
  return bad;
}
