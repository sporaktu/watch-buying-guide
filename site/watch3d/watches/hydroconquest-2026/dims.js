// Shared dimensions of the 2026 Longines HydroConquest 42 mm, ref. L3.788.4.96.6, mm. Sources and picture scales:
// research/watch3d/hydroconquest-2026.md.
// Marks: [M] the maker states it, [P] press states it, [R] read off a picture, [E] an estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case at its middle.
// Every part file reads its sizes from here, so parts built separately meet. Each group names the file that owns it.

export const DEG = Math.PI / 180;

export const D = {
  // --- mid-case, lugs, crown guards, crown (case.js) ---
  caseR: 20.4,          // [R] round part of the mid-case, under the bezel's teeth
  caseTop: 5.6,         // [R] flat top of the mid-case; the bezel sits just above it
  lugGap: 21,           // [P] between the lugs' inner faces, x = +-10.5
  lugTipY: 25.6,        // [P] 51.2 lug tip to lug tip
  lugTipX: 13.6,        // [R] outer edge of a lug at its tip
  lugTipZ: -2.35,       // [R] the lug's top curve and its underside meet here
  flankLowZ: -0.15,     // [R] lower edge of the brushed flank between the lugs
  // The guards and the crown were read through cameras fitted to three pictures: the maker's back and dial views (2 and
  // 9 px) and aBlogtoWatch's side view of the 42 mm (2 px).
  guardY0: 9.9,         // [R] a scooped corner leaves the flank here...
  guardX0: 18.74,
  guardCX: 19.34,       // [R] ...hollow side outward, bending about this point...
  guardCY: 8.29,
  guardY1: 6.92,        // [R] ...and reaches the crown guard's outer corner here...
  guardX1: 22.6,
  guardY2: 3.4,         // [R] ...whose flat outer face runs on to this corner beside the crown
  guardX2: 23.3,
  guardRound: 1.4,      // [E] the outer face rolls into the lower chamfer with this radius: no line shows there
  guardBoreR: 3.4,      // [R] the round recess the crown sits in, about the crown's axis...
  guardBoreDeep: 2.93,  // [R] ...ends this far in from the outer face
  lugTipSlant: 0.5,     // [R] the lug's outer corner ends this much short of its inner one
  hollowR: 20.3,        // [R] under the flank the case hollows in from here...
  hollowZ: -0.93,       // [R] ...down to the screwed back, whose rim stands a little lower
  crownZ: 2.6,          // [R] crown axis, 2.3 to 2.67 on the side view: the crown hangs a little below the flank
  crownR: 3.23,         // [R] over the flutes
  crownX0: 21.15,       // [R] the fluted body starts just outside the bezel's teeth...
  crownX1: 24.22,       // [R] ...and ends here, with a dark groove before the cap
  crownFlutes: 16,      // [R] from the angle between them, 21.5 to 25 degrees on three pictures: one more or less
  crownCapR: 2.93,      // [R] polished cap with the name, rays and winged hourglass in relief
  crownCapX: 24.42,     // [R] foot of the cap
  crownX2: 25.36,       // [R] top of its dome
  // --- case back (back.js): everything below z = 0 ---
  // Read through a camera fitted to the maker's own picture of this reference (2 px). The pictures at an angle that gave
  // the first figures show the 39 mm, and so does ref/z-back42.jpg: its ring reads L3.779.4.
  backR: 19.9,          // [R] outer edge of the thin polished rim; the side view of the 42 mm gives 20.0 to 20.5
  backEdgeZ: -1.17,     // [R] the rim's flat face
  backConeR1: 19.45,    // [R] the brushed cone starts here, inside the rim...
  backConeZ: -1.43,     // [R]
  backConeR: 14.7,      // [R] ...and runs up to the engraved ring's outer edge
  backZ: -2.75,         // [P] 11.7 thick with the crystal at 8.95
  backRingR: 11.75,     // [R] inner edge of the engraved ring, with a narrow blasted groove inside it
  backGroove: 0.14,     // [E] the groove's depth
  backBandR: 11.25,     // [R] outer edge of the one raised rim round the field
  backFieldR: 10.75,    // [R] the blasted field with the planisphere
  backField: 0.17,      // [E] the field lies this much deeper than the ring, from the letters' shadows
  backNotches: 6,       // [R] key notches in the cone, one at 12
  notchR0: 15.15,       // [R] they start here, with rounded corners...
  notchR1: 18.75,       // [R] ...and end short of the cone's edge
  notchW0: 1.03,        // [R] half their width inside...
  notchW1: 1.55,        // [R] ...and outside
  notchRound: 0.45,     // [R]
  notchZ0: -1.36,       // [R] their floors are nearly level: the cone rises away from them
  notchZ1: -1.62,       // [R]
  // --- bezel (bezel.js): everything from bezelZ0 up, between glass and edge. It turns anticlockwise only ---
  bezelZ0: 5.65,        // [R] its underside
  bezelR: 21,           // [M] 42 over the teeth
  bezelTeeth: 40,       // [R] polished lands with satin round scoops between, counted on the front picture
  bezelClicks: 120,     // [P]
  scoopR: 20.35,        // [R] foot of a scoop
  toothZ1: 7.55,        // [R] top of the toothed wall
  rimR: 20.4,           // [R] outer edge of the polished rim that slopes in to the insert...
  rimZ: 7.72,           // [R] ...and its height there
  insertR1: 19.7,       // [R] insert's outer edge, low...
  insertZ1: 7.7,        // [R]
  insertR0: 15.98,      // [R] ...and inner edge, high: it slopes outward and down
  insertZ0: 8.3,        // [R]
  markR1: 19.18,        // [R] outer end of the long marks, base of the triangle, outer line of the numerals
  markR0: 16.38,        // [R] inner end of every mark and the triangle's point
  minuteR1: 17.79,      // [R] outer end of the short minute marks
  firstR1: 17.1,        // [R] and of the shortened one a minute after the triangle
  longW: 0.38,          // [R] the marks at 5, 15, 25, 35, 45, 55
  minuteW: 0.25,        // [R] the minute marks, 1 to 14 only
  numeralR0: 16.58,     // [R] feet of the numerals
  numeralH: 2.56,       // [R]
  numeralPen: 0.38,     // [R]
  bezelTriHalf: 2.68,   // [R] half the triangle's base
  pipR: 18.15,          // [R] centre of the glowing capsule in the triangle
  pipRing: 0.84,        // [R] its steel ring, outside...
  pipLume: 0.61,        // [R] ...and inside
  // --- crystal and gasket (bezel.js, but it does not turn) ---
  glassR: 15.85,        // [R] upright wall of the flat crystal
  glassEdgeZ: 8.65,     // [R] top of the wall, foot of the bevel
  glassTopR: 15.45,     // [R] inner edge of the bevel
  glassTop: 8.95,       // [P] see backZ
  glassUnder: 7.05,     // [E] its flat underside
  // --- dial, markers, rehaut, date (dial.js) ---
  dialZ: 4.5,           // [R] flat glossy dial: 3.5 to 3.9 below the bezel's marks, from the front picture's parallax
  dialR: 15.15,         // [R] where the blue ends and the rehaut starts
  rehautR: 15.45,       // [R] top of the plain satin rehaut
  rehautZ: 7.1,         // [E]
  tickR0: 13.66,        // [R] minute track: all strokes from here...
  tickR1: 14.7,         // [R] ...to here
  tickW: 0.19,          // [R] minutes...
  hourW: 0.43,          // [R] ...and hours
  markerRise: 0.36,     // [E] applied markers stand this far above the dial
  markerFrame: 0.13,    // [R] their polished rhodium edge
  batonR0: 9.62,        // [R] batons at 1, 2, 4, 5, 7, 8, 10, 11
  batonR1: 13.32,       // [R]
  batonW: 1.53,         // [R]
  triBase: 13.32,       // [R] triangle at 12: its straight edge...
  triTip: 9.46,         // [R] ...and its point
  triHalf: 1.74,        // [R]
  dotR: 12.05,          // [R] round markers at 6 and 9: centres...
  dotOuter: 1.28,       // [R] ...and radius over the frame
  dateX: 10.06,         // [R] centre of the date at 3
  dateFrameW: 3.79,     // [R] printed white frame, outside...
  dateFrameH: 3.09,
  dateFrameLine: 0.14,  // [R]
  dateW: 2.97,          // [R] opening at the dial's surface...
  dateH: 2.41,
  dateFootW: 2.69,      // [R] ...and at the foot of its slope
  dateFootH: 2.03,
  dateCorner: 0.35,     // [R]
  dateSink: 0.4,        // [E]
  // --- hands (hands.js): height of each hand's top ridge, in the order they are stacked ---
  hourZ: 5.36,          // over the markers, whose tops are at 4.86
  minuteZ: 5.64,
  secondsZ: 5.86,
  capZ: 5.92,           // [E] top of the centre pin
  handThick: 0.18,      // [E] at the ridge
  secondsThick: 0.11,   // [E]
  hourLen: 9.6,         // [R] tip
  hourHandW: 1.56,      // [R] its shaft
  hourTail: 3.62,       // [R]
  hourHubR: 1.35,       // [R]
  minuteLen: 13.9,      // [R]
  minuteHandW: 1.32,    // [R]
  minuteTail: 3.52,     // [R]
  minuteHubR: 1.01,     // [R]
  secondsLen: 14.7,     // [R]
  secondsTail: 4.45,    // [R]
  secondsTailW: 1.22,   // [R]
  secondsHubR: 0.63,    // [R]
  secondsDotY: 8.95,    // [R] the lollipop's centre...
  secondsDotR: 0.8,     // [R] ...and radius over its ring
  // --- end link (bracelet.js) ---
  endLinkY: 25.3,       // [R] its two arms end flush with the lug tips
  endLinkCentre: 11.4,  // [R] width of the centre row, the same all the way
};

const FLANK = [0, 10, 16.3, 19.5, 21.7, 23.3, 24.4, 25.2, 25.5, D.lugTipY];                   // [R] |y|
const FLANK_Z = [D.caseTop, 5.52, 5.2, 4.78, 3.95, 2.8, 1.5, -0.4, -1.65, D.lugTipZ];         // [R] height of the top edge

// Monotone cubic through readings (Fritsch and Carlson), so a curve never bulges between two of them.
function monotone(X, Y) {
  const n = X.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return (x) => {
    const v = Math.min(X[n - 1], Math.max(X[0], x));
    let i = 0;
    while (i < n - 2 && v > X[i + 1]) i++;
    const h = X[i + 1] - X[i], t = (v - X[i]) / h, t2 = t * t, t3 = t2 * t;
    return [
      (2 * t3 - 3 * t2 + 1) * Y[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * Y[i + 1] + (t3 - t2) * h * m[i + 1],
      ((6 * t2 - 6 * t) * (Y[i] - Y[i + 1])) / h + (3 * t2 - 4 * t + 1) * m[i] + (3 * t2 - 2 * t) * m[i + 1],
    ];
  };
}
const flank = monotone(FLANK, FLANK_Z);

/** Height of the case's top edge, over the middle and down the lugs, at |y|. All but upright at the tip: space points
 *  along it by length, not by y. */
export function lugTop(y) { return flank(Math.abs(y))[0]; }

/** Slope dz/d|y| of the same curve. */
export function lugSlope(y) { return flank(Math.abs(y))[1]; }

/** A point `depth` below the lug-top curve at y (y > 0), square to the curve. Returns [y, z]. */
export function underLugTop(y, depth) {
  const s = lugSlope(y), l = Math.hypot(1, s);
  return [y + (s / l) * depth, lugTop(y) - depth / l];
}

const under = monotone([0, 19.5, 21.7, 23.6, 24.9, D.lugTipY], [D.flankLowZ, D.flankLowZ, -0.62, -1.45, -2.05, D.lugTipZ]);   // [R]
/** Lower edge of the brushed flank: level between the lugs, then falling to the tip. */
export function lugUnder(y) { return under(Math.abs(y))[0]; }

const side = monotone([0, 3.5, 7, 9.2, 11.05, 13.95, 16.7, 19.55, 22.3, 24.35, D.lugTipY],
  [D.caseR, 20.12, 19.62, 19.0, 18.3, 17.2, 16.3, 15.35, 14.45, 13.9, D.lugTipX]);                                      // [R]
/** Outer edge of the case seen from above, as a positive x at |y|: the plain flank, as on the 9 o'clock side. The 3
 *  o'clock side is the same down to guardY0, where the crown guard steps out of it (guardOutline). */
export function flankX(y) { return side(Math.abs(y))[0]; }

/** The guard's outline from above, for y > 0, from the flank to the corner beside the crown: a scooped (concave) corner,
 *  then the flat outer face. Points [x, y]. The guard below the crown is its mirror image. */
export function guardOutline(steps = 10) {
  const a = [D.guardX0, D.guardY0], b = [D.guardX1, D.guardY1], out = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    out.push([u * u * a[0] + 2 * u * t * D.guardCX + t * t * b[0], u * u * a[1] + 2 * u * t * D.guardCY + t * t * b[1]]);
  }
  out.push([D.guardX2, D.guardY2]);
  return out;
}

// The guard's section, square to its outer face: how far its top lies under lugTop and its chamfer over lugUnder, `d` in
// from the face's plane. [R] through the same cameras as guardY0. The chamfer's readings are those of a sharp edge; the
// round of guardRound is laid into it.
const GUARD_DROP = [[0, 2.5], [0.29, 2.14], [0.56, 1.76], [1.07, 1.2], [1.63, 0.8], [2.28, 0.45], [2.8, 0.17], [3.22, 0]];
const GUARD_RISE = [[0, 1.5], [0.43, 1.0], [1.07, 0.62], [1.9, 0.33], [2.6, 0.13], [3.22, 0]];
const levelling = (table) => { const f = monotone([...table.map(p => p[0]), 99], [...table.map(p => p[1]), 0]); return (d) => f(d); };
const dropAt = levelling(GUARD_DROP), riseAt = levelling(GUARD_RISE);
/** The guard's top at `d`: [how far under lugTop, slope]. */
export function guardDrop(d) { return dropAt(d); }

const roundTurn = (d) => Math.acos(Math.max(-1, 1 - d / D.guardRound));       // how far the round has turned at d
const roundEnd = (() => { let a = 1e-4, b = 1.3; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (-riseAt(m)[1] < 1 / Math.tan(roundTurn(m))) a = m; else b = m; } return a; })();
const roundTop = riseAt(roundEnd)[0] + D.guardRound * Math.sin(roundTurn(roundEnd));
/** The guard's lower side at `d`: [how far over lugUnder, the angle its normal has turned from straight outward (0) to
 *  straight down (90 degrees)]. At d = 0 it is upright and runs on into the outer face without an edge. */
export function guardRise(d) {
  if (d < roundEnd) { const t = roundTurn(d); return [roundTop - D.guardRound * Math.sin(t), t]; }
  const [z, slope] = riseAt(d);
  return [z, Math.atan2(1, -slope)];
}

/** Height of the insert's sloped face at radius r. */
export function insertZ(r) { return D.insertZ1 + (D.insertZ0 - D.insertZ1) * (D.insertR1 - r) / (D.insertR1 - D.insertR0); }

/** Checks that must hold for the parts to fit. Returns a list of failures. */
export function checkDims() {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); }, near = (a, b, t = 0.011) => Math.abs(a - b) <= t;
  need(near(D.glassTop - D.backZ, 11.7), `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 11.7`);
  need(near(2 * D.lugTipY, 51.2), `lug to lug is ${(2 * D.lugTipY).toFixed(2)}, not 51.2`);
  need(near(2 * D.bezelR, 42), `the bezel is ${(2 * D.bezelR).toFixed(2)} across, not 42`);
  need(near(D.lugGap, 21), 'the lugs are not 21 apart');
  need(near(lugTop(0), D.caseTop) && near(lugTop(D.lugTipY), D.lugTipZ), 'the lug-top curve misses its ends');
  let prev = Infinity;
  for (let y = 0; y <= D.lugTipY + 1e-9; y += 0.1) {
    const z = lugTop(y);
    need(z <= prev + 1e-9, `the lug top rises again at y ${y.toFixed(1)}`);
    need(z >= lugUnder(y) - 1e-6, `the lug top is under its underside at y ${y.toFixed(1)}`);
    prev = z;
  }
  for (let y = 0.2; y <= D.lugTipY; y += 0.2) need(flankX(y) < flankX(y - 0.2), `the case outline widens at y ${y.toFixed(1)}`);
  need(flankX(0) <= D.bezelR, 'the case is wider than the bezel at 9 o\'clock');
  need(D.lugTipX - D.lugGap / 2 > 2, 'the lug tip is thinner than 2');
  need(near(flankX(D.guardY0), D.guardX0, 0.02), 'the crown guard does not leave the flank where it should');
  need(D.crownX0 > D.bezelR && D.crownX0 < D.guardX2, 'the crown touches the bezel or stands clear of its guards');
  need(D.crownZ + D.crownR < D.toothZ1 && D.crownZ - D.crownR > D.hollowZ, 'the crown is higher than the bezel or hangs under the case');
  need(D.guardBoreR > D.crownR && Math.abs(D.guardY2 - D.crownR) < 0.2, 'the guards do not hug the crown');
  need(guardDrop(0)[0] + guardRise(0)[0] < lugTop(D.guardY1) - lugUnder(D.guardY1) - 0.5, 'the guard has no outer face left');
  need(near(guardRise(roundEnd - 1e-4)[1], guardRise(roundEnd + 1e-4)[1], 0.02), 'the guard\'s round does not run into its chamfer');
  need(D.crownX1 < D.crownCapX && D.crownCapX < D.crownX2 && D.crownCapR < D.crownR, 'crown out of order');
  need(D.bezelZ0 - D.caseTop >= 0.02 && D.bezelZ0 - D.caseTop < 0.2, 'the bezel is not seated on the case');
  need(D.scoopR < D.bezelR && D.rimR <= D.scoopR + 0.1 && D.insertR1 < D.rimR && D.insertR0 < D.insertR1, 'bezel radii out of order');
  need(D.bezelZ0 < D.toothZ1 && D.toothZ1 < D.rimZ && D.insertZ1 <= D.rimZ && D.insertZ0 > D.insertZ1, 'bezel heights out of order');
  need(D.bezelClicks % D.bezelTeeth === 0 && 360 % (360 / D.bezelClicks) === 0, 'the clicks do not divide the teeth');
  need(D.insertR0 - D.glassR >= 0.05, 'the crystal touches the turning bezel');
  need(D.glassTopR < D.glassR && D.glassTop > D.glassEdgeZ && D.glassEdgeZ > D.insertZ0, 'the crystal does not stand above the insert');
  need(D.rehautZ >= D.glassUnder && D.rehautZ - D.glassUnder < 0.2, 'the rehaut does not meet the crystal');
  need(D.dialR < D.rehautR && D.rehautR < D.glassR && D.tickR1 < D.dialR, 'the minute track runs off the dial');
  const markTop = D.dialZ + D.markerRise;
  need(D.hourZ - D.handThick - markTop >= 0.1, `the hour hand clears the markers by only ${(D.hourZ - D.handThick - markTop).toFixed(3)}`);
  need(D.minuteZ - D.handThick - D.hourZ >= 0.08, 'the minute hand touches the hour hand');
  need(D.secondsZ - D.secondsThick - D.minuteZ >= 0.08, 'the seconds hand touches the minute hand');
  need(D.glassUnder - D.capZ >= 0.3, 'the hands touch the crystal');
  need(D.secondsLen <= D.tickR1 + 0.01 && D.minuteLen < D.tickR1 && D.hourLen < D.batonR0 + 0.05, 'a hand is too long');
  need(D.dateX + D.dateFrameW / 2 < D.tickR0 - 0.5 && D.dateX - D.dateFrameW / 2 > D.hourHandW, 'the date window is out of place');
  need(D.triBase < D.tickR0 && D.batonR1 < D.tickR0 && D.dotR + D.dotOuter < D.tickR0, 'a marker crosses the minute track');
  need(D.backFieldR < D.backBandR && D.backBandR < D.backRingR && D.backRingR < D.backConeR && D.backConeR < D.backConeR1 && D.backConeR1 < D.backR, 'case back radii out of order');
  need(D.backZ < D.backConeZ && D.backConeZ < D.backEdgeZ && D.backEdgeZ < D.hollowZ && D.hollowZ < D.flankLowZ, 'case back heights out of order');
  need(D.backConeR < D.notchR0 && D.notchR1 < D.backConeR1 && D.notchZ1 <= D.notchZ0, 'the key notches run off the cone');
  need(D.backR + 0.1 < D.hollowR && D.hollowR < D.caseR, 'the back is wider than the case');
  for (let y = 0; y < D.guardY0; y += 0.5) need(Math.hypot(flankX(y), y) - D.backR > 0.4, `the back reaches the flank at y ${y}`);
  need(D.endLinkY <= D.lugTipY && D.endLinkCentre < D.lugGap, 'the end link does not fit the lugs');
  return bad;
}
