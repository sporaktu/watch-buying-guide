// Shared dimensions of the Jaeger-LeCoultre Master Control Chronometre Date (Q4158120), mm. Where each figure comes
// from, and which are estimates: research/watch3d/jlc-master-control-chronometre-date.md.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Overall: 38.0 across the case at 9-3 (without the crown), 8.4 from the case back to the top of the crystal, 41.8 from
// one end of the case to the other (the bracelet starts there: the case has no lugs, only a notch for the first link).
//
// Every part file reads its sizes from here, so that parts built separately meet. Each group below names the file
// that owns it; where two parts meet, the figure on the seam is here and neither part invents its own.
// No three.js here: this file loads in node, and checkDims() runs there and in the page.

export const D = {
  // --- mid-case: a barrel with two broad shoulders, no lugs (case.js) ---
  caseR: 19.0,          // flank at 3 and 9 o'clock; the outline from above is caseEdgeX() below
  caseTop: 3.7,         // the shoulders' flat top, brushed along 12-6
  caseBevel: 0.3,       // polished bevel along the outer top edge, 45 degrees: 0.3 in and 0.3 down
  caseEndY: 20.9,       // where the case ends and the bracelet starts, at 12 and at 6
  caseEndX: 12.2,       // half the case's width there: the first link is 24.4 wide
  shoulderY: 13.0,      // the shoulders' top is level to here, then falls in a long sweep (caseTopAt): 0.4 by 16, 1.1 by 18
  endTopZ: 0.8,         // top of the case at its end
  endUnderZ: -1.9,      // where the underside would reach at caseEndY; the end face leans in (caseEnd), so it stops near -1.35
  underY: 12.5,         // the underside is level (z 0) to here, then falls to endUnderZ
  notchHalfX: 5.25,     // the notch in each end that the first centre link sits in: |x| under this...
  notchY: 19.1,         // ...and |y| over this (the link in it reaches 19.3). Its walls carry a polished bevel, caseBevel wide
  // --- bezel (case.js): round and polished, standing on a round seat of its own radius ---
  bezelFootR: 18.6,     // foot, at caseTop. Where the shoulders have fallen away under it (|y| over shoulderY), a
                        // polished upright wall of this radius carries it down to them
  bezelWaistR: 17.8,    // top of the foot's ramp (a dark band from the front, 0.8 wide)...
  bezelWaistZ: 4.4,     // ...at this height; above it the rounded upper band
  bezelTop: 5.7,        // highest ring of the bezel
  bezelInnerR: 17.0,    // its inner edge, against the crystal
  // --- crystal and rehaut (case.js) ---
  glassR: 17.0,         // flat sapphire with a small chamfer, 0.7 proud of the bezel
  glassTop: 6.4,
  glassChamfer: 0.15,
  glassUnder: 5.5,
  rehautR0: 15.9,       // polished sloping ring under the crystal: foot on the dial at dialZ...
  rehautR1: 16.9,       // ...top at rehautZ; from the front it mirrors the minute track
  rehautZ: 5.45,
  // --- crown (case.js): push-pull, no guards, on the +X axis ---
  crownZ: 1.6,          // axis height
  crownR: 2.75,         // 5.5 across the flutes
  crownX0: 19.25,       // fluted body from here...
  crownX1: 21.8,        // ...to its end face (2.8 out from the case), which carries the JL emblem in relief
  crownFlutes: 22,      // broad flutes with flat lands
  // --- case back (back.js): everything below z = 0 inside backR, the sapphire included ---
  backR: 18.6,          // edge of the round back
  backRimZ: -0.5,       // flat polished outer ring, r 17.6 to 18.5, with the four screws
  backBandR1: 17.5,     // the frosted band that carries the raised lettering: a cone from here at backBandZ1...
  backBandZ1: -0.65,
  backBandR0: 15.7,     // ...in to here at backBandZ0. These four set the cone's slope; the frosted ground itself runs
                        // on in to 15.3 on the picture (back.js, BAND_R0), with the groove's dark line at 15.25
  backBandZ0: -1.75,
  backFlatR1: 15.2,     // polished flat ring, the lowest of the watch (backZ), r 14.8 to 15.2; a groove at 15.25
  backFlatR0: 14.8,
  backZ: -2.0,
  backBevelR0: 13.05,   // polished bevel from the flat ring down in to the glass
  backGlassR: 13.0,     // the sapphire window's visible radius
  backGlassZ: -1.8,     // its outer face
  backGlassThick: 0.5,
  backTextR: 16.6,      // middle of the lettering on the band, in plan
  backTextCap: 0.95,    // its cap height
  backScrewR: 17.7,     // four slotted screws on the diagonals
  backScrewDeg: 45,
  backScrewHeadR: 0.7,
  // --- movement (movement.js): everything inside movementR behind the glass ---
  movementR: 13.3,      // Calibre 899: 26.6 across, 3.3 thick
  movementZ: 0.0,       // the bridges' flat face, the one seen through the back (the movement fills z from here up)
  rotorZ: -1.0,         // the rotor's face nearest the glass: nothing of the movement is lower than this
  // --- dial (dial.js) ---
  dialZ: 3.6,           // the dial's face (taken flat; the real one is very slightly domed)
  dialR: 15.9,          // its visible edge, under the foot of the rehaut
  printR: 15.3,         // nothing is printed outside this
  trackFineR0: 14.68,   // 240 fine ticks (four to the minute) from here...
  trackFineR1: 15.23,   // ...to here, 0.07 wide; the tick on each minute 0.17 wide
  trackDashR0: 13.75,   // inner row: one dash per minute from here...
  trackDashR1: 14.18,   // ...to here, 0.16 wide; none at the eight hours that carry an index
  dotR: 14.9,           // a polished pearl at each hour (numerals.js), 0.65 across, in a dark printed ring 1.1 across
  dateX: 10.54,         // centre of the date window on the 3 o'clock axis
  dateW: 3.18,          // the opening, 9 to 3...
  dateH: 2.59,          // ...by 12 to 6
  dateFrameW: 4.04,     // the applied polished frame round it (numerals.js), outside
  dateFrameH: 3.34,
  dateZ: 3.05,          // the date disc's face, 0.55 under the dial's
  // --- applied markers (numerals.js): numerals 12, 6, 9; indices at the other hours but 3; the JL emblem ---
  numeralR: 11.6,       // centre of each numeral's box is on this radius; all stand upright (traced: the 12 at 11.69)
  numeralH: 3.1,        // cap height (traced: the "12" is 2.93 wide by 3.10, the "9" 1.97 by 3.13)
  indexR0: 10.08,       // faceted indices: the narrow end, towards the centre...
  indexR1: 14.15,       // ...and the wide end, which reaches into the dash row (the ridge ends at 13.82)
  indexW0: 0.44,        // across both facets at the narrow end
  indexW1: 1.05,        // and at the wide end
  appliedTop: 3.98,     // top of the numerals and of the indices' ridge, 0.38 over the dial
  emblemY: 7.1,         // the applied JL emblem's centre, 1.92 wide by 1.10 high
  // --- hands (hands.js): heights of each hand's top (its ridge) ---
  hourZ: 4.45,          // 0.25 thick at the ridge: its underside 4.2 clears the applied markers by 0.22
  minuteZ: 4.82,        // underside 4.57
  secondsZ: 5.08,       // 0.14 thick: underside 4.94
  capZ: 5.2,            // top of the centre post's end: 0.3 under the crystal
  hourLen: 9.5,
  hourW: 1.5,           // widest, 1.6 from the centre
  minuteLen: 13.6,
  minuteW: 1.3,
  hourTail: 2.2,        // the hands' short pointed tails, from the pivot
  minuteTail: 2.58,
  secondsLen: 14.2,
  secondsTail: 5.95,    // the counterweight, 0.38 wide by the hub and 0.67 at its square end
  secondsW: 0.24,
  capR: 0.26,           // there is no cap: this is the centre post's polished end in the seconds hand's hub
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const FALL = 2.08;      // the shoulder's fall: a gentle start from shoulderY, steepening to about 38 degrees at the end

/** Height of the top of the case at |y|: caseTop to shoulderY, endTopZ at the end (and on along the same curve). */
export function caseTopAt(y) {
  const t = Math.max(0, (Math.abs(y) - D.shoulderY) / (D.caseEndY - D.shoulderY));
  return D.caseTop - (D.caseTop - D.endTopZ) * Math.pow(t, FALL);
}

/** Slope dz/d|y| of the top of the case (about -0.77 at the end: 37.6 degrees down). */
export function caseTopSlope(y) {
  const t = Math.max(0, (Math.abs(y) - D.shoulderY) / (D.caseEndY - D.shoulderY));
  return -((D.caseTop - D.endTopZ) * FALL / (D.caseEndY - D.shoulderY)) * Math.pow(t, FALL - 1);
}

/** A point `depth` below the top of the case at |y|, measured square to the surface: [y, z]. */
export function underCaseTop(y, depth) {
  const s = caseTopSlope(y), l = Math.hypot(1, s);
  return [y + (s / l) * depth, caseTopAt(y) - (1 / l) * depth];
}

/**
 * The end of the case, at 12 (and mirrored at 6): a flat face square to the top there, so the first link, which carries
 * on in the line of the top, butts against it. Returns { top: [y, z], dir: [dy, dz] (down the slope, unit), normal:
 * [ny, nz] (out of the top, unit), under: [y, z] (where the face meets the underside) }. A point of the case lies
 * inside the end face when (y - top[0]) * dir[0] + (z - top[1]) * dir[1] <= 0.
 */
export function caseEnd() {
  const s = caseTopSlope(D.caseEndY), l = Math.hypot(1, s);
  const dir = [1 / l, s / l], normal = [-s / l, 1 / l], top = [D.caseEndY, D.endTopZ];
  // walk down the face until it meets the underside
  let d = 0;
  for (let i = 0; i < 400; i++) { d += 0.01; if (top[1] - normal[1] * d <= caseUnderAt(top[0] - normal[0] * d)) break; }
  return { top, dir, normal, under: [top[0] - normal[0] * d, top[1] - normal[1] * d], depth: d };
}

/** Underside of the case at |y|: level with z 0 to underY, then down to endUnderZ at the end. */
export function caseUnderAt(y) {
  const u = clamp01((Math.abs(y) - D.underY) / (D.caseEndY - D.underY));
  return D.endUnderZ * Math.pow(u, 1.5);
}

// The case's outline seen from above, measured on JLC's front picture (half-widths, mean of left and right): the 38.0
// circle to about |y| 9.5, then a long, slightly hollow run in to the end, where it is as wide as the first link.
const EDGE = [[9.5, 16.45], [11, 15.72], [12.5, 15.1], [15, 14.1], [17.5, 13.2], [20, 12.4], [20.9, 12.2]];

/** Outer edge of the case seen from above, as a positive x at |y| from 0 to caseEndY. */
export function caseEdgeX(y) {
  const a = Math.abs(y), P = EDGE;
  if (a <= P[0][0]) return Math.sqrt(D.caseR * D.caseR - a * a);
  for (let i = 1; i < P.length; i++) {
    if (a <= P[i][0]) {
      // Catmull-Rom through the measured points, so the edge has no corners; the first tangent is the circle's.
      const p1 = P[i - 1], p2 = P[i], p3 = P[Math.min(P.length - 1, i + 1)];
      const p0 = i >= 2 ? P[i - 2] : [P[0][0] - 1, Math.sqrt(D.caseR * D.caseR - (P[0][0] - 1) ** 2)];
      const t = (a - p1[0]) / (p2[0] - p1[0]);
      const m1 = (p2[1] - p0[1]) / (p2[0] - p0[0]) * (p2[0] - p1[0]), m2 = (p3[1] - p1[1]) / (p3[0] - p1[0]) * (p2[0] - p1[0]);
      const t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
    }
  }
  return P[P.length - 1][1];
}

/** Checks that the figures above describe the watch asked for and that the parts can stack. Returns the failures. */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  const near = (a, b, tol = 0.011) => Math.abs(a - b) <= tol;
  need(near(D.glassTop - D.backZ, 8.4), `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 8.4`);
  need(near(2 * D.caseR, 38), `the case is ${2 * D.caseR} across, not 38`);
  need(near(caseEdgeX(D.caseEndY), D.caseEndX), 'the outline does not end at caseEndX');
  need(near(caseTopAt(D.caseEndY), D.endTopZ) && near(caseTopAt(0), D.caseTop), 'the top of the case does not run from caseTop to endTopZ');
  need(near(caseUnderAt(D.caseEndY), D.endUnderZ), 'the underside of the case does not end at endUnderZ');
  for (let y = 0; y < D.caseEndY; y += 0.5) need(caseEdgeX(y + 0.5) <= caseEdgeX(y) + 1e-9, `the outline widens at y ${y}`);
  // The stack, from the back up.
  const stack = [
    ['backZ', D.backZ], ['backGlassZ', D.backGlassZ], ['back glass, inside', D.backGlassZ + D.backGlassThick],
    ['rotorZ', D.rotorZ], ['movementZ', D.movementZ], ['dateZ', D.dateZ], ['dialZ', D.dialZ], ['appliedTop', D.appliedTop],
    ['hour hand, underside', D.hourZ - 0.25], ['hourZ', D.hourZ], ['minute hand, underside', D.minuteZ - 0.25], ['minuteZ', D.minuteZ],
    ['seconds hand, underside', D.secondsZ - 0.14], ['secondsZ', D.secondsZ], ['capZ', D.capZ], ['glassUnder', D.glassUnder],
    ['bezelTop', D.bezelTop], ['glassTop', D.glassTop],
  ];
  for (let i = 1; i < stack.length; i++) need(stack[i][1] > stack[i - 1][1], `${stack[i][0]} is not above ${stack[i - 1][0]}`);
  need(D.rotorZ - (D.backGlassZ + D.backGlassThick) >= 0.2 - 1e-9, 'the rotor is less than 0.2 from the back glass');
  need(D.hourZ - 0.25 - D.appliedTop >= 0.2 - 1e-9, 'the hour hand is less than 0.2 over the applied markers');
  need(D.minuteZ - 0.25 - D.hourZ >= 0.1 - 1e-9, 'the minute hand is less than 0.1 over the hour hand');
  need(D.secondsZ - 0.14 - D.minuteZ >= 0.1 - 1e-9, 'the seconds hand is less than 0.1 over the minute hand');
  need(D.glassUnder - D.capZ >= 0.3 - 1e-9, 'the hands are less than 0.3 under the crystal');
  need(D.rehautZ < D.glassUnder && D.rehautR1 < D.glassR && D.rehautR0 >= D.dialR - 1e-9, 'the rehaut does not sit between the dial and the crystal');
  // Hands and markers.
  need(D.hourLen < D.indexR0, 'the hour hand reaches the indices');
  need(D.minuteLen < D.trackDashR0 + 0.2, 'the minute hand overshoots the minute dashes');
  need(D.secondsLen < D.trackFineR1, 'the seconds hand overshoots the track');
  need(D.dateX + D.dateFrameW / 2 < D.trackDashR0, 'the date frame runs into the minute track');
  need(D.dateX - D.dateFrameW / 2 > D.numeralR - 3.2, 'the date frame is too near the centre');
  need(D.dotR + 0.55 < D.printR + 0.2, 'the hour pearls sit outside the dial');
  // Bezel, crystal, crown.
  need(D.bezelFootR < D.caseR && D.bezelWaistR < D.bezelFootR && D.bezelInnerR < D.bezelWaistR, 'the bezel rings are out of order');
  need(near(D.glassR, D.bezelInnerR), 'the crystal does not meet the bezel');
  need(D.crownX0 > D.caseR && D.crownX1 - D.caseR <= 2.85 && D.crownX1 - D.caseR >= 2.7, 'the crown does not stand 2.8 out from the case');
  need(D.notchY > Math.sqrt(D.bezelFootR ** 2 - D.notchHalfX ** 2) + 0.3, 'the notch cuts under the bezel');
  need(D.notchHalfX < D.caseEndX - 3, 'the notch leaves no horns');
  // Case back.
  const rings = [D.backGlassR, D.backBevelR0, D.backFlatR0, D.backFlatR1, D.backBandR0, D.backBandR1, D.backR];
  for (let i = 1; i < rings.length; i++) need(rings[i] >= rings[i - 1], 'the case back rings are out of order');
  need(D.backR < D.caseR, 'the case back is wider than the case');
  need(D.backScrewR + D.backScrewHeadR < D.backR, 'a back screw hangs over the edge of the back');
  need(D.movementR >= D.backGlassR, 'the movement does not fill the window');
  need(D.backZ <= D.backBandZ0 && D.backBandZ0 < D.backBandZ1 && D.backBandZ1 < D.backRimZ && D.backRimZ < 0, 'the case back steps are out of order');
  return bad;
}
