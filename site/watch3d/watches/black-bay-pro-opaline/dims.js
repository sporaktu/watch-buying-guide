// Shared dimensions of the Black Bay Pro (opaline) model, mm. Sources and picture scales: research/watch3d/black-bay-pro-opaline.md.
// Marks: [M] the maker states it, [P] a review states it, [R] read off a picture of this model, [E] an estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case at its middle.
// Every part file reads its sizes from here, so parts built separately meet. Each group names the file that owns it;
// where two parts meet, the figure on the seam is here and neither part invents its own.
// Dial readings are the front picture's times 1.01 (hands 1.005), because the dial lies deeper than the bezel's edge.

export const DEG = Math.PI / 180;

export const D = {
  // --- mid-case, lugs, crown (case.js) ---
  caseR: 19.4,          // [R] round part of the flank, just inside the bezel's edge; the outline is flankX() below
  caseTop: 7.05,        // [R] top of the flank at the middle: a tall, slab-sided case
  lugGap: 20,           // [M] between the lugs' inner faces, x = +-10
  lugTipY: 23.5,        // [P] 47 lug tip to lug tip
  lugTipX: 12.27,       // [R] outer edge of a lug at its tip before the corner is rounded
  lugSplay: 0.35,       // [R] the lug's straight outer edge moves out by this much for each mm back from the tip
  flankA: 5,            // [R] the outline is a circle to this |y|...
  flankB: 9,            // [R] ...and the lug's straight edge from this one, with one smooth curve between
  lugCornerR: 1.8,      // [R] plan radius of the lug's outer corner at the tip
  lugTipZ: -2.25,       // [R] the lug's top curve and its underside meet here, so in side view the tip is a point
  bevelTip: 0.42,       // [R] polished bevel between the brushed top and the mirror flank: its width seen from above along the lug
  bevelRoot: 0.16,      // [R] ...and where the case runs under the bezel at 3 and 9
  bevelDrop: 0.7,       // [R] how far down the flank the bevel reaches along the lugs' long middle (about 60 degrees steep)...
  bevelDropRoot: 0.24,  // [R] ...and at 3 and 9
  bevelY0: 3,           // [R] it widens from this |y|...
  bevelY1: 10,          // [R] ...to its full size at this one
  crownZ: 3.5,          // [R] crown axis height. No crown guards
  crownR: 3.6,          // [R] over the flutes: it spans the whole height of the flank
  crownX0: 19.3,        // [R] the crown sits flush against the flank, no tube showing...
  crownX1: 22.7,        // [R] ...and ends here
  crownValleyR: 3.1,    // [R] foot of the deep V flutes (one row, a cone cut at each end)
  crownBackX: 19.75,    // [R] full radius from here...
  crownFrontX: 21.75,   // [R] ...to here
  crownDiscR: 2.6,      // [R] the polished raised end disc...
  crownDiscX: 22.35,    // [R] ...and its foot
  roseD: 3.9,           // [R] the Tudor rose in relief on it, over its thorns
  // --- case back (back.js): everything below z = 0 inside backR. Solid steel, screwed ---
  backR: 18.2,          // [R] plain outer ring, polished
  backStepZ: -0.6,      // [R] that ring's upper, outer edge; above it the mid-case's own chamfered underside...
  backRingZ: -1.35,     // [R] ...and its lower edge
  toothR: 17.5,         // [R] cone of triangular teeth, over its points at the top...
  toothZ: -1.5,         // [R]
  toothR1: 16.0,        // [R] ...and at the bottom
  toothZ1: -2.55,       // [R]
  backLandR: 14.25,     // [R] a brushed slope runs from the teeth in to here...
  backInnerR: 11.7,     // [R] ...the lettered ring from there to a fine line here, and a flat brushed disc inside it
  backZ: -3.15,         // [R] lowest point
  // --- bezel (bezel.js): fixed, satin steel, 24-hour scale cut in and filled black ---
  bezelZ0: 7.15,        // [R] its underside
  bezelFootR: 19.0,     // [R] an undercut chamfer rises from here...
  bezelWallZ: 7.73,     // [R] ...to the foot of the polished wall
  bezelR: 19.5,         // [M] 39 across
  bezelEdgeZ: 8.62,     // [R] the wall ends here and rolls over into the brushed face
  faceR1: 19.18,        // [R] brushed face: outer edge...
  faceZ1: 8.87,         // [R]
  faceR0: 16.38,        // [R] ...and inner edge, higher: it rises 15 degrees inwards
  faceZ0: 9.63,         // [R]
  bezelInnerR: 15.95,   // [R] polished inner chamfer ends here, beside the crystal
  bezelInnerZ: 9.42,    // [E]
  numeralR0: 16.63,     // [R] numerals: radius of their inner ends...
  numeralR1: 18.95,     // [R] ...and outer ends
  numeralPen: 0.28,     // [R] stroke
  hourTickW: 0.25,      // [R] strokes at the odd hours, as long as the numerals are high
  engraveDepth: 0.12,   // [E]
  // --- crystal, its seat (bezel.js) ---
  glassR: 15.84,        // [R] outside of the crystal's upright wall
  glassEdgeZ: 10.6,     // [R] top of the wall, where the dome starts (the corner between them is well rounded)
  glassTop: 11.45,      // [M] 14.6 thick with the back at -3.15
  glassThick: 1.7,      // [E] through the dome; the underside is domed too
  seatZ: 8.75,          // [E] the wall stands on a ring at this height
  seatR0: 15.36,        // [E] inner edge of that ring: the rehaut ends just inside it
  // --- dial, markers, rehaut, date (dial.js) ---
  dialZ: 6.9,           // [E] top of the dial at its centre. See the depth checks below
  dialDome: 0.2,        // [E] the maker says "domed": the edge is this much lower
  dialR: 14.4,          // [R] where the opaline dial ends and the rehaut starts
  rehautR: 15.34,       // [R] top of the steel rehaut
  rehautZ: 8.8,         // [E]
  rehautFoot: 0.2,      // [E] the rehaut starts this far inside the dial's edge, below it, so no gap shows
  markerRise: 0.36,     // [R] applied markers stand this far above the dial under them
  dotR: 11.03,          // [R] centres of the eight round markers
  dotOuter: 1.12,       // [R] their radius over the black surround: 1.15 on the straight-on photograph, 1.06 on the maker's front, which draws the markers small
  dotLume: 1.0,         // [R]
  triBase: 13.16,       // [R] triangle at 12: its flat edge...
  triTip: 9.42,         // [R] ...and its point
  triHalf: 1.65,        // [R] half its width at the flat edge
  triFrame: 0.11,       // [R]
  batonR0: 9.21,        // [R] batons at 6 and 9: inner end...
  batonR1: 13.13,       // [R] ...outer end
  batonW: 1.53,         // [R]
  batonFrame: 0.11,     // [R] black edge
  dateX: 11.24,         // [R] centre of the date window at 3
  dateFrameW: 3.55,     // [R] outer edge of the opaline sloped frame...
  dateFrameH: 2.95,     // [R]
  dateW: 2.78,          // [R] ...and the opening at its foot
  dateH: 2.07,          // [R]
  dateSink: 0.42,       // [E] the date disc lies this far below the dial
  dateDigitH: 1.68,     // [R]
  trackR: 13.75,        // [R] minute track ring...
  trackW: 0.12,         // [R]
  tickR0: 12.68,        // [R] the thin marks run from here to the ring...
  tickW: 0.11,          // [R]
  hourR0: 12.75,        // [R] ...the hour blocks from here, this wide
  hourW: 0.51,          // [R]
  shortBlockR0: 13.42,  // [R] blocks at 12, 3, 6 and 9, outside the marker
  shortTickR0: 13.36,   // [R] the marks beside the triangle (59, 1) and beside the date (14, 16)
  // --- hands (hands.js): height of each hand's top face, in the order they are stacked ---
  gmtZ: 7.72,           // [R] the stack is tall: its cap stands about 1.7 over the markers in the maker's steep view
  hourZ: 8.06,
  minuteZ: 8.42,
  secondsZ: 8.93,
  capZ: 8.95,           // [E] top of the centre cap
  handThick: 0.17,      // [E]
  secondsThick: 0.13,   // [E]
  lumeSunk: 0.05,       // [E] the lume lies this far below the frame's face
  hubHourR: 1.5,        // [R] turned hubs under the cap...
  hubMinuteR: 1.25,     // [R]
  hubGmtR: 1.4,         // [E] ...hidden under the hour hub
  capR: 0.98,           // [R]
  hourLen: 9.2,         // [R]
  minuteLen: 13.57,     // [R]
  gmtLen: 14.17,        // [R] its tip just crosses the minute ring
  secondsLen: 13.52,    // [R]
  secondsTail: 4.52,    // [R]
};

const FLANK = [0, 8, 11, 14, 16, 18, 19, 20, 21, 22, 22.5, 23, 23.35, 23.5];                               // [R] |y|
const FLANK_Z = [7.05, 7.02, 6.98, 6.88, 6.76, 6.5, 6.24, 5.82, 5.1, 3.95, 3.15, 2.1, 0.6, D.lugTipZ];     // [R] height of the top edge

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

/** Underside of the mid-case and lugs: flat to |y| 14, then falling to lugTipZ at the tip. */
export function lugUnder(y) {
  return D.lugTipZ * Math.pow(Math.max(0, Math.min(D.lugTipY, Math.abs(y)) - 14) / (D.lugTipY - 14), 1.35);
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

/** Height of the bezel's brushed face at radius r. */
export function bezelFace(r) { return D.faceZ1 + (D.faceZ0 - D.faceZ1) * (D.faceR1 - r) / (D.faceR1 - D.faceR0); }

export const MOVEMENT = { thick: 7.52, across: 31.8, plate: 0.8, dial: 0.4 };   // [P] calibre MT5652; back plate and dial [E]

/** Checks that must hold for the parts to fit. Returns a list of failures. */
export function checkDims() {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); }, near = (a, b, t = 0.011) => Math.abs(a - b) <= t;
  need(near(D.glassTop - D.backZ, 14.6), `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 14.6`);
  need(near(2 * D.lugTipY, 47), `lug to lug is ${(2 * D.lugTipY).toFixed(2)}, not 47`);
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
  need(D.faceR1 < D.bezelR && D.faceR0 < D.faceR1 && D.bezelInnerR < D.faceR0 && D.bezelFootR < D.bezelR, 'bezel radii out of order');
  need(D.faceZ0 > D.faceZ1 && D.faceZ1 > D.bezelEdgeZ && D.bezelEdgeZ > D.bezelWallZ && D.bezelWallZ > D.bezelZ0, 'bezel heights out of order');
  need(D.numeralR0 > D.faceR0 && D.numeralR1 < D.faceR1, 'the numerals run off the bezel\'s face');
  need(D.bezelInnerR - D.glassR >= 0.05, 'the crystal touches the bezel');
  need(D.seatR0 >= D.rehautR + 0.02 && D.seatR0 < D.glassR, 'the crystal seat and the rehaut clash');
  need(D.rehautZ >= D.seatZ && D.rehautZ - D.seatZ < 0.2, 'the rehaut does not meet the crystal seat');
  need(D.dialR < D.rehautR && D.trackR + 0.15 < D.dialR, 'the minute track runs off the dial');
  // The dial's depth is an estimate, held between two known things: the movement under it and the hands and crystal over it.
  const lowest = D.backZ + MOVEMENT.plate + MOVEMENT.thick + MOVEMENT.dial;
  need(D.dialZ >= lowest, `the movement does not fit: the dial must be at ${lowest.toFixed(2)} or higher`);
  const markTop = dialTop(D.dotR) + D.markerRise;
  need(D.gmtZ - D.handThick - markTop >= 0.1, `the GMT hand clears the markers by only ${(D.gmtZ - D.handThick - markTop).toFixed(3)}`);
  const stack = [['GMT', D.gmtZ, D.handThick], ['hour', D.hourZ, D.handThick], ['minute', D.minuteZ, D.handThick], ['seconds', D.secondsZ, D.secondsThick]];
  for (let i = 1; i < 4; i++) need(stack[i][1] - stack[i][2] - stack[i - 1][1] >= 0.1, `the ${stack[i][0]} hand touches the ${stack[i - 1][0]} hand`);
  need(glassUnder(0) - D.capZ >= 0.3 && glassUnder(D.gmtLen) - D.gmtZ >= 0.3 && glassUnder(D.secondsLen) - D.secondsZ >= 0.2, 'a hand touches the crystal');
  need(D.gmtLen < D.dialR && D.secondsLen < D.dialR && D.minuteLen < D.trackR, 'a hand is too long');
  need(D.dateX + D.dateFrameW / 2 < D.shortTickR0 && D.dateX - D.dateFrameW / 2 > D.hourLen, 'the date window is out of place');
  need(D.triBase < D.shortBlockR0 && D.batonR1 < D.shortBlockR0, 'a marker crosses the minute track');
  need(D.backInnerR < D.backLandR && D.backLandR < D.toothR1 && D.toothR1 < D.toothR && D.toothR < D.backR, 'case back radii out of order');
  need(D.backZ < D.toothZ1 && D.toothZ1 < D.toothZ && D.toothZ < D.backRingZ && D.backRingZ < D.backStepZ && D.backStepZ < 0, 'case back heights out of order');
  return bad;
}
