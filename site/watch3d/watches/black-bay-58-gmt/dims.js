// Shared dimensions of the Black Bay 58 GMT model, mm. Sources and picture scales: research/watch3d/black-bay-58-gmt-m7939g1a0nru.md.
// Marks: [M] the maker states it, [P] a review states it, [R] read off a picture, [E] an estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case at its middle.
// Every part file reads its sizes from here, so parts built separately meet. Each group names the file that owns it;
// where two parts meet, the figure on the seam is here and neither part invents its own.

export const DEG = Math.PI / 180;

export const D = {
  // --- mid-case, lugs, crown (case.js) ---
  caseR: 19.35,         // [R] round part of the flank, a little inside the bezel; the outline is flankX() below
  caseTop: 6.9,         // [R] top of the flank at the middle; the bezel sits just above it
  lugGap: 20,           // [P] between the lugs' inner faces, x = +-10
  lugTipY: 23.9,        // [P] 47.8 lug tip to lug tip
  lugTipX: 12.44,       // [R] outer edge of a lug at its tip before the corner is rounded
  lugSplay: 0.346,      // [R] the lug's straight outer edge moves out by this much for each mm back from the tip
  flankA: 5,            // [R] the outline is a circle to this |y|...
  flankB: 9,            // [R] ...and the lug's straight edge from this one, with one smooth curve between
  lugCornerR: 1.7,      // [R] plan radius of the lug's outer corner at the tip
  lugTipZ: -2.25,       // [R] the lug's top curve and its underside meet here, so in side view the tip is a point
  bevelTip: 0.65,       // [R] polished bevel between the brushed top and the mirror flank: width in plan along the lug...
  bevelRoot: 0.12,      // [R] ...fading to this where the lug runs under the bezel...
  bevelY0: 9,           // [R] ...widening from this |y|...
  bevelY1: 20,          // [R] ...to its full width at this one
  crownZ: 3.5,          // [R] crown axis height. No crown guards
  crownR: 3.3,          // [R] over the flutes (6.4 on one picture, 6.8 on another)
  crownX0: 19.25,       // [R] the crown sits flush against the flank, no tube showing...
  crownX1: 22.0,        // [R] ...and ends here
  crownFlutes: 22,      // [R] deep V flutes, one row: fits both the end-on side photo and the maker's front picture
  crownValleyR: 2.84,   // [R] foot of the flutes
  crownBackX: 19.5,     // [R] full radius from here...
  crownFrontX: 21.1,    // [R] ...to here, with a cone at each end
  crownDiscR: 2.62,     // [R] the polished end disc...
  crownDiscX: 21.8,     // [R] ...and its foot
  roseD: 3.76,          // [R] the rose on it, over its thorns
  // --- case back (back.js): everything below z = 0 ---
  backR: 18.3,          // [R] plain brushed outer ring
  backStepZ: -0.35,     // [E] the plain ring slopes: this is its outer, low edge (back.js has the rest)
  toothR: 15.0,         // [R] ring of triangular teeth, over its points
  backInnerR: 11.7,     // [R] thin inner circle; the engraved ring lies between it and the teeth
  backZ: -2.0,          // [R] lowest point
  // --- bezel (bezel.js): everything from bezelZ0 up, between glass and edge. It turns both ways ---
  bezelZ0: 6.95,        // [R] its underside
  bezelR: 19.5,         // [M] over the teeth
  bezelTeeth: 120,      // [R] brushed flat lands with polished scoops between
  bezelClicks: 48,      // [P] one review
  rimR: 19.15,          // [R] top edge of the toothed wall, outer edge of the polished rim
  rimZ: 8.62,           // [R]
  insertR1: 18.87,      // [R] insert's outer edge, low...
  insertZ1: 8.6,        // [R]
  insertR0: 15.67,      // [R] ...and inner edge, high: it slopes outward and down
  insertZ0: 8.95,       // [R]
  bezelInnerR: 15.6,    // [R] steel wall beside the crystal
  landZ0: 7.14,         // [R] brushed lands between the scoops, from here (above a small lower chamfer)...
  landZ1: 8.2,          // [R] ...to here, where the bevel starts
  edgeFootR: 19.32,     // [R] the lower chamfer meets the underside here
  edgeBevelR: 19.17,    // [R] the bevel ends here and rolls over into the rim...
  edgeBevelZ: 8.54,     // [R]
  scoopR: 19.19,        // [R] a scoop's floor at the top of the lands...
  scoopLean: 0.1,       // [R] ...and its lean inward per mm going down, which widens each scoop at its foot
  scoopSlope: 1.7,      // [R] a scoop's straight flanks have this slope...
  scoopNose: 0.15,      // [R] ...over a floor this round
  rimLipR: 18.9,        // [R] the rim's inner edge, a hair outside the insert
  numeralR0: 15.94,     // [R] numerals: radius of their feet...
  numeralH: 2.66,       // [R] ...height...
  numeralPen: 0.27,     // [R] ...and stroke
  bezelTriHalf: 1.65,   // [R] triangle at 24: half its width...
  bezelTriR1: 18.65,    // [R] ...its flat edge...
  bezelTriR0: 16.0,     // [R] ...and its point
  bezelDotR: 16.5,      // [R] dots at the odd hours: centre...
  bezelDot: 0.475,      // [R] ...and radius
  // --- crystal, its seat and gasket (case.js) ---
  glassR: 15.5,         // [R] outside of the box crystal's upright wall
  glassEdgeZ: 10.1,     // [R] top of the wall, where the dome starts (the corner between them is rounded)
  glassTop: 10.8,       // [P] 12.8 thick with the back at -2.0
  glassThick: 1.5,      // [E] through the dome; the underside is domed too
  seatZ: 8.35,          // [E] the wall stands on a ring at this height
  seatR0: 15.42,        // [E] inner edge of that ring: the rehaut ends just inside it
  // --- dial, markers, rehaut, date (dial.js) ---
  dialZ: 7.2,           // [E] top of the dial at its centre
  dialDome: 0.25,       // [E] the maker says "domed": the edge is this much lower
  dialR: 14.3,          // [R] where the black dial ends and the rehaut starts
  rehautR: 15.4,        // [R] top of the polished rehaut
  rehautZ: 8.4,         // [E]
  markerRise: 0.36,     // [E] applied markers stand this far above the dial under them
  dotR: 10.65,          // [R] centres of the eight round markers
  dotOuter: 0.99,       // [R] their radius over the gilt ring
  dotLume: 0.77,        // [R]
  triBase: 12.7,        // [R] triangle at 12: its flat edge...
  triTip: 9.08,         // [R] ...and its point (both read against the minute ring)
  triHalf: 1.48,        // [R] half its width at the flat edge
  triFrame: 0.2,        // [R]
  batonR0: 9.08,        // [R] batons at 6 and 9: inner end...
  batonR1: 12.69,       // [R] ...outer end
  batonW: 1.25,         // [R]
  dateX: 10.07,         // [R] centre of the date window at 3
  dateFrameW: 3.21,     // [R] outer edge of the black sloped frame...
  dateFrameH: 2.63,
  dateW: 2.59,          // [R] ...and the opening at its foot
  dateH: 1.93,
  dateSink: 0.42,       // [E] the date disc lies this far below the dial
  batonFrame: 0.18,     // [R] gilt edge of the batons
  dateLip: 0.05,        // [E] upright edge at the foot of the date's slope
  rehautFoot: 0.2,      // [E] the rehaut starts this far inside the dial's edge, below it, so no gap shows
  trackW: 0.13,         // [R] minute track: the ring's line...
  tickW: 0.12,          // [R] ...the thin marks...
  hourW: 0.51,          // [R] ...and the hour blocks
  trackCut: 12.92,      // [R] blocks at 12, 6 and 9 and the marks beside the triangle start here, outside the marker
  trackR: 13.4,         // [R] minute track ring, 0.13 wide
  tickR0: 12.27,        // [R] thin minute marks run from here to the ring; the hour blocks are 0.5 wide
  // --- hands (hands.js): height of each hand's top face, in the order they are stacked ---
  gmtZ: 7.74,           // over the markers, whose tops are at 7.42
  hourZ: 7.98,
  minuteZ: 8.22,
  secondsZ: 8.44,
  capZ: 8.58,           // [E] top of the centre cap
  handThick: 0.13,      // [E]
  secondsThick: 0.11,   // [E] thinner: it has to clear the minute hand by 0.1
  handBevel: 0.05,      // [E] polished bevel round a frame's outer edge
  handLip: 0.025,       // [E] the finer one round the lume
  handCrown: [0.018, 0.1],      // [E] a face falls this much over this width to its bevel...
  handCrownSlim: [0.012, 0.06], // [E] ...and on the narrower minute and GMT frames
  lumeSunk: 0.045,      // [E] the lume's edge lies this far below the frame's face...
  lumeDome: 0.035,      // [E] ...and its middle this much higher, still inside the frame
  hubHourR: 1.505,      // [R] turned hubs under the cap...
  hubMinuteR: 1.2625,   // [R]
  hubGmtR: 1.36,        // [E] ...hidden under the hour hub
  capR: 1.01,           // [R]
  postR: 0.74,          // [E] the tube seen between the hubs
  hourLen: 8.79,        // [R]
  minuteLen: 13.18,     // [R]
  gmtLen: 13.74,        // [R]
  secondsLen: 13.43,    // [R]
  secondsTail: 5.03,    // [R] to the far side of the disc counterweight
};

const FLANK = [0, 8, 11, 13.6, 16.5, 18.5, 20.36, 21.78, 22.7, 23.4, 23.8, 23.9];                 // [R] |y|
const FLANK_Z = [6.9, 6.85, 6.7, 6.5, 6.13, 5.72, 4.8, 3.56, 2.25, 0.69, -0.95, D.lugTipZ];       // [R] height of the top edge

// Monotone cubic through those readings (Fritsch and Carlson), so the curve never bulges between two of them.
const FLANK_M = (() => {
  const n = FLANK.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((FLANK_Z[i + 1] - FLANK_Z[i]) / (FLANK[i + 1] - FLANK[i]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? 0 : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return m;
})();

function flank(a) {
  const y = Math.min(D.lugTipY, Math.abs(a));
  let i = 0;
  while (i < FLANK.length - 2 && y > FLANK[i + 1]) i++;
  const h = FLANK[i + 1] - FLANK[i], t = (y - FLANK[i]) / h, t2 = t * t, t3 = t2 * t;
  const z = (2 * t3 - 3 * t2 + 1) * FLANK_Z[i] + (t3 - 2 * t2 + t) * h * FLANK_M[i] + (3 * t2 - 2 * t3) * FLANK_Z[i + 1] + (t3 - t2) * h * FLANK_M[i + 1];
  const s = ((6 * t2 - 6 * t) * (FLANK_Z[i] - FLANK_Z[i + 1])) / h + (3 * t2 - 4 * t + 1) * FLANK_M[i] + (3 * t2 - 2 * t) * FLANK_M[i + 1];
  return [z, s];
}

/** Height of the case's top edge, over the middle and down the lugs, at a distance |y| from the centre. It falls ever
 *  steeper and is close to upright at the tip, so space points along it by length, not by y. */
export function lugTop(y) { return flank(y)[0]; }

/** Slope dz/d|y| of the same curve. */
export function lugSlope(y) { return flank(y)[1]; }

/** A point `depth` below the lug-top curve at y (y > 0), square to the curve. Returns [y, z]. */
export function underLugTop(y, depth) {
  const s = lugSlope(y), l = Math.hypot(1, s);
  return [y + (s / l) * depth, lugTop(y) - depth / l];
}

/** Underside of the mid-case and lugs: flat to |y| 12, then falling to lugTipZ at the tip. */
export function lugUnder(y) {
  return D.lugTipZ * Math.pow(Math.max(0, Math.min(D.lugTipY, Math.abs(y)) - 12) / (D.lugTipY - 12), 1.5);
}

/** Outer edge of the case seen from above, as a positive x at y, before the lug tip's corner is rounded (lugCornerR). */
export function flankX(y) {
  const a = Math.abs(y), A = D.flankA, B = D.flankB;
  if (a <= A) return Math.sqrt(D.caseR * D.caseR - a * a);
  const line = D.lugTipX + D.lugSplay * (D.lugTipY - a);
  if (a >= B) return line;
  const x0 = Math.sqrt(D.caseR * D.caseR - A * A), m0 = -A / x0, x1 = D.lugTipX + D.lugSplay * (D.lugTipY - B), m1 = -D.lugSplay;
  const h = B - A, t = (a - A) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * x0 + (t3 - 2 * t2 + t) * h * m0 + (3 * t2 - 2 * t3) * x1 + (t3 - t2) * h * m1;
}

/** Top of the domed dial at radius r from the centre. */
export function dialTop(r) {
  const u = Math.min(1, r / D.dialR);
  return D.dialZ - D.dialDome * u * u;
}

/** Underside of the crystal's dome at radius r (parallel to the outer dome, which falls from glassTop to glassEdgeZ). */
export function glassUnder(r) {
  const u = Math.min(1, r / D.glassR);
  return D.glassTop - D.glassThick - (D.glassTop - D.glassEdgeZ) * u * u;
}

/** Checks that must hold for the parts to fit. Returns a list of failures. */
export function checkDims() {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); }, near = (a, b, t = 0.011) => Math.abs(a - b) <= t;
  need(near(D.glassTop - D.backZ, 12.8), `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 12.8`);
  need(near(2 * D.lugTipY, 47.8), `lug to lug is ${(2 * D.lugTipY).toFixed(2)}, not 47.8`);
  need(near(2 * D.bezelR, 39), `the bezel is ${(2 * D.bezelR).toFixed(2)} across, not 39`);
  need(near(D.lugGap, 20), 'the lugs are not 20 apart');
  need(near(lugTop(0), D.caseTop) && near(lugTop(D.lugTipY), D.lugTipZ), 'the lug-top curve misses its ends');
  let prev = Infinity;
  for (let y = 0; y <= D.lugTipY + 1e-9; y += 0.1) {
    const z = lugTop(y);
    need(z <= prev + 1e-9, `the lug top rises again at y ${y.toFixed(1)}`);
    need(z >= lugUnder(y) - 1e-6, `the lug top is under its underside at y ${y.toFixed(1)}`);
    prev = z;
  }
  for (let y = 0.2; y <= D.lugTipY; y += 0.2) need(flankX(y) < flankX(y - 0.2), `the case outline widens at y ${y.toFixed(1)}`);
  need(flankX(0) <= D.bezelR, 'the case is wider than the bezel at 3 and 9 o\'clock');
  need(D.lugTipX - D.lugGap / 2 > 2, 'the lug tip is thinner than 2');
  need(D.crownZ + D.crownR < D.bezelZ0 && D.crownZ - D.crownR > -0.3, 'the crown meets the bezel or hangs under the case');
  need(D.crownX0 < flankX(0), 'the crown does not reach the flank');
  need(D.bezelZ0 - D.caseTop >= 0.02 && D.bezelZ0 - D.caseTop < 0.2, 'the bezel is not seated on the case');
  need(D.rimR < D.bezelR && D.insertR1 < D.rimR && D.insertR0 < D.insertR1 && D.bezelInnerR < D.insertR0, 'bezel radii out of order');
  need(D.insertZ0 > D.insertZ1 && D.rimZ >= D.insertZ1, 'the insert does not slope outward and down inside its rim');
  need(D.bezelInnerR - D.glassR >= 0.05, 'the crystal touches the turning bezel');
  need(D.seatR0 >= D.rehautR + 0.02 && D.seatR0 < D.glassR, 'the crystal seat and the rehaut clash');
  need(D.rehautZ >= D.seatZ && D.rehautZ - D.seatZ < 0.2, 'the rehaut does not meet the crystal seat');
  need(D.dialR < D.rehautR && D.trackR + 0.15 < D.dialR, 'the minute track runs off the dial');
  const markTop = dialTop(D.dotR) + D.markerRise;
  need(D.gmtZ - D.handThick - markTop >= 0.1, `the GMT hand clears the markers by only ${(D.gmtZ - D.handThick - markTop).toFixed(3)}`);
  const stack = [['GMT', D.gmtZ], ['hour', D.hourZ], ['minute', D.minuteZ], ['seconds', D.secondsZ]];
  for (let i = 1; i < 4; i++) need(stack[i][1] - D.handThick - stack[i - 1][1] >= 0.08, `the ${stack[i][0]} hand touches the ${stack[i - 1][0]} hand`);
  need(glassUnder(0) - D.capZ >= 0.3 && glassUnder(D.gmtLen) - D.gmtZ >= 0.3 && glassUnder(D.secondsLen) - D.secondsZ >= 0.1, 'a hand touches the crystal');
  need(D.gmtLen < D.dialR && D.secondsLen < D.dialR && D.minuteLen < D.trackR, 'a hand is too long');
  need(D.dateX + D.dateFrameW / 2 < D.trackR - 0.5 + 0.6 && D.dateX - D.dateFrameW / 2 > D.hourLen - 0.5, 'the date window is out of place');
  need(D.triBase < D.trackR - 0.13 && D.batonR1 < D.trackR - 0.13, 'a marker crosses the minute track ring');
  need(D.backInnerR < D.toothR && D.toothR < D.backR && D.backZ < D.backStepZ && D.backStepZ < 0, 'case back out of order');
  need(360 % (360 / D.bezelClicks) === 0 && 24 % (24 / 24) === 0, 'the bezel clicks do not divide the turn');
  return bad;
}
