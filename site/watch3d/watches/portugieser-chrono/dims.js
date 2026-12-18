// Shared dimensions of the Portugieser Chronograph model, mm. Where each figure comes from, and which are estimates:
// research/watch3d/portugieser-chrono-iw3716.md.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the caseband.
// Overall: 41.0 across the bezel, 13.1 from the case back to the top of the domed crystal, 47.0 from lug tip to lug
// tip, 20.0 between the lugs.
//
// Every part file reads its sizes from here, so that parts built separately meet. Each group below names the file
// that owns it; where two parts meet, the figure on the seam is here and neither part invents its own.
// No three.js here: band.js imports this file and both load in node.

export const D = {
  // --- caseband and lugs (case.js) ---
  bandR: 20.1,          // the satin caseband, a plain cylinder from z = 0 to bandTop
  bandTop: 6.3,
  lugGap: 20,           // between the lugs' inner faces, x = +-10
  lugTipY: 23.5,        // 47.0 tip to tip
  lugRootY: 13.0,       // the lug's top leaves the caseband's top edge here and falls to the tip: lugTop()
  lugTipTop: -0.2,      // top of the lug at its tip
  lugTipUnder: -2.2,    // underside of the lug at its tip; the tip is squared off, 2.0 thick
  barY: 21.8,           // spring bar axis, 1.7 in from the tip
  barZ: -0.1,
  barR: 0.9,
  // --- bezel (case.js): a thin polished ring with a groove under it ---
  grooveR: 19.85,       // deepest point of the concave groove between the caseband and the bezel, at z 6.75
  bezelZ0: 7.2,         // the polished band starts here...
  bezelR: 20.5,         // ...bulges to this at z 7.9 (41.0 across)...
  bezelTop: 8.5,        // ...and ends at its top inner edge
  bezelInnerR: 19.5,    // the polished top runs from here out to the bulge
  // --- crystal: domed sapphire with an arched edge, standing 2.3 over the bezel at the centre (case.js) ---
  glassR: 19.45,        // where it comes out of the bezel, at bezelTop
  glassShoulderR: 18.6, // the arched edge ends here...
  glassShoulderZ: 10.25, // ...at this height; from there a shallow dome
  glassTop: 10.8,       // top of the dome at the centre
  glassThick: 1.1,      // so its underside is at 9.7 at the centre and about 9.15 at r 18
  seatZ: 8.3,           // the crystal's lower rim; the ring from flangeR1 out to glassR at this height is the
                        // dark band seen through the crystal's edge
  // --- crown (case.js): on the 3 o'clock axis, not screw-down ---
  crownZ: 3.15,         // axis height, the middle of the caseband
  crownR: 2.9,          // 5.8 across the teeth
  crownX0: 20.7,        // toothed body from here (a 1.6-radius neck joins it to the caseband)...
  crownX1: 23.6,        // ...to its end face, which carries the emblem
  crownTeeth: 18,
  // --- pushers (case.js): on radial axes 30 degrees above and below 3 o'clock, at pusherZ ---
  pusherDeg: 30,
  pusherZ: 3.15,
  pusherStemR: 1.3,     // the stem, seen between the caseband and the cap
  pusherCapR: 2.5,      // the polished mushroom cap
  pusherCap0: 21.0,     // the cap's underside, as a distance from the watch's axis...
  pusherCap1: 22.9,     // ...and the top of its gently domed face
  pusherTravel: 0.6,    // how far a pressed pusher goes in
  // --- case back (back.js): everything below z = 0 ---
  backR: 18.8,          // the back's flange, a flat ledge at backLedgeZ that carries the four screws
  backLedgeZ: -0.9,
  backScrewR: 17.6,     // screws on the diagonals (45, 135, 225, 315 degrees)
  backRingR1: 16.4,     // the raised ring that carries the engraving: outer...
  backRingR0: 12.6,     // ...and inner edge
  backZ: -2.3,          // the ring's flat face: the lowest point of the head
  backGlassR: 12.4,     // sapphire window, 0.1 below the ring's face
  // --- dial and flange (dial.js) ---
  dialZ: 6.75,          // the dial's flat face
  dialR: 17.0,          // its edge; a 0.2 shadow gap, then the flange
  flangeR0: 17.2,       // the sloped ring that carries the quarter-second scale: foot, at dialZ...
  flangeR1: 19.05,      // ...and top, at seatZ
  dotR: 16.55,          // ring of 60 blue beads: 0.32 across at the minutes, 0.65 at the hours
  subY: 8.1,            // centre of the 30-minute counter at +subY and of the small seconds at -subY, on x = 0
  subR: 5.76,           // edge of each sunk sub-dial at the dial's face...
  subFloorR: 5.63,      // ...and at its floor: a narrow bright bevel between them
  subDrop: 0.22,        // how far the floor is below the dial's face
  // --- applied numerals (numerals.js) ---
  numeralR: 14.4,       // centre of each numeral's box is on this radius (the 3 and the 9 on 14.6); all stand upright
  numeralH: 2.4,        // cap height
  numeralTop: 7.05,     // top face, 0.3 over the dial
  // --- hands (hands.js): heights of each hand's top face ---
  subHandZ: 6.97,       // both sub-dial hands
  subCapZ: 7.1,         // top of their hubs
  hourZ: 7.45,
  minuteZ: 7.8,
  chronoZ: 8.07,        // the centre chronograph seconds hand
  capZ: 8.35,           // top of the centre hub's pin
  hourLen: 11.8,
  minuteLen: 16.3,      // reaches the ring of beads
  chronoLen: 17.2,      // reaches the foot of the flange
  chronoTail: 4.2,
  subHandLen: 4.6,
  subHandTail: 2.1,
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** Height of the top of a lug at a distance |y| from the centre: the caseband's top edge to lugRootY, -0.2 at the tip. */
export function lugTop(y) {
  const t = clamp01((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return D.bandTop - (D.bandTop - D.lugTipTop) * Math.pow(t, 1.9);
}

/** Slope dz/d|y| of the lug top (about -1.18 at the tip, 50 degrees down). */
export function lugSlope(y) {
  const t = clamp01((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return -((D.bandTop - D.lugTipTop) * 1.9 / (D.lugTipY - D.lugRootY)) * Math.pow(t, 0.9);
}

/** Underside of a lug: level with the caseband's underside to |y| 14.5, then down to -2.2 at the tip. */
export function lugUnder(y) {
  const u = clamp01((Math.abs(y) - 14.5) / (D.lugTipY - 14.5));
  return D.lugTipUnder * Math.pow(u, 1.6);
}

// The lug's outer edge seen from above, measured on the front picture: it leaves the case's circle near |y| 14.2 with
// an inside corner and bows gently outward on its way to the tip.
const LUG_EDGE = [[14.2, 14.23], [16.0, 14.0], [17.2, 13.7], [19.0, 13.2], [21.3, 12.4], [22.45, 11.9], [23.5, 11.3]];

/**
 * Outer edge of a lug seen from above, as a positive x at |y| from 14.2 to the tip (before the tip's corners are
 * rounded). The inner edge is x = lugGap / 2. Inside |y| 14.2 the lug is buried in the caseband.
 */
export function lugOuterX(y) {
  const a = Math.abs(y), P = LUG_EDGE;
  if (a <= P[0][0]) return P[0][1];
  for (let i = 1; i < P.length; i++) {
    if (a <= P[i][0]) {
      // Catmull-Rom through the measured points, so the edge has no corners.
      const p0 = P[Math.max(0, i - 2)], p1 = P[i - 1], p2 = P[i], p3 = P[Math.min(P.length - 1, i + 1)];
      const t = (a - p1[0]) / (p2[0] - p1[0]);
      const m1 = (p2[1] - p0[1]) / (p2[0] - p0[0]) * (p2[0] - p1[0]), m2 = (p3[1] - p1[1]) / (p3[0] - p1[0]) * (p2[0] - p1[0]);
      const t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
    }
  }
  return P[P.length - 1][1];
}

/** Outside of the crystal: height at radius r, from the dome's top to where it comes out of the bezel. */
export function glassOuter(r) {
  const a = Math.abs(r), rs = D.glassShoulderR;
  const sag = D.glassTop - D.glassShoulderZ;
  if (a <= rs) return D.glassTop - sag * (a / rs) * (a / rs);
  // The arched edge: a quarter of an ellipse from the shoulder, where it carries on the dome's slope, down to glassR.
  const w = D.glassR - rs, h = D.glassShoulderZ - D.bezelTop;
  const u = clamp01((a - rs) / w);
  const slope0 = -2 * sag / rs;              // the dome's slope at the shoulder
  const ellipse = h * (1 - Math.sqrt(Math.max(0, 1 - u * u)));
  return D.glassShoulderZ + slope0 * (a - rs) * (1 - u) - ellipse;
}

/** Underside of the crystal at radius r (to r = 18.0; outside that the inner wall drops to seatZ at flangeR1). */
export function glassInner(r) {
  const a = Math.min(Math.abs(r), 18.0);
  return glassOuter(a * (D.glassShoulderR / 18.0) * 0.96) - D.glassThick;
}

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs((D.glassTop - D.backZ) - 13.1) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 13.1`);
  need(Math.abs(2 * D.bezelR - 41) < 0.05, 'the bezel is not 41.0 across');
  need(Math.abs(2 * D.lugTipY - 47) < 0.05, 'lug to lug is not 47.0');
  need(D.bandTop < D.bezelZ0 && D.bezelZ0 < D.bezelTop, 'caseband, groove and bezel are out of order');
  need(D.grooveR < D.bandR && D.bandR < D.bezelR, 'the groove is not the narrowest and the bezel the widest');
  need(D.glassR < D.bezelInnerR + 1e-9, 'the crystal is wider than the bezel opening');
  need(Math.abs(glassOuter(D.glassR) - D.bezelTop) < 0.02, `the crystal's edge is at ${glassOuter(D.glassR).toFixed(2)}, not on the bezel's top`);
  need(Math.abs(glassOuter(0) - D.glassTop) < 1e-9, 'the dome does not reach glassTop');
  need(D.seatZ < D.bezelTop && D.flangeR1 < D.glassR, 'the crystal seat is out of place');
  need(D.dialR < D.flangeR0 && D.flangeR0 < D.flangeR1, 'dial, gap and flange are out of order');
  need(D.subY + D.subR < D.numeralR, 'a sub-dial reaches past the centre of the 12 or the 6');
  need(D.subY - D.subR > 1.6, 'a sub-dial reaches the centre hub');
  need(D.numeralTop <= D.minuteZ - 0.2 - 0.15, 'the minute hand does not clear the numerals');
  need(D.subCapZ <= D.hourZ - 0.2 - 0.1, 'the hour hand does not clear the sub-dial hubs');
  const z = [D.subHandZ, D.hourZ, D.minuteZ, D.chronoZ, D.capZ];
  for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.2, 'two hands are closer than 0.2 mm');
  need(glassInner(0) - D.capZ >= 0.3, 'under 0.3 mm between the hands and the crystal');
  need(D.minuteLen < D.dotR && D.chronoLen <= D.flangeR0 + 1e-9, 'a hand is longer than the dial');
  need(D.subHandLen < D.subFloorR && D.subHandTail < D.subFloorR, 'a sub-dial hand is longer than its sub-dial');
  need(D.crownZ + D.crownR < D.bandTop && D.crownZ - D.crownR > 0, 'the crown is taller than the caseband');
  need(D.pusherZ + D.pusherCapR < D.bezelZ0 && D.pusherZ - D.pusherCapR > -0.6, 'a pusher cap is taller than the caseband');
  // The pusher's cap must clear the crown: nearest points seen from above.
  const a = D.pusherDeg * Math.PI / 180;
  const capY = D.pusherCap0 * Math.sin(a) - D.pusherCapR * Math.cos(a);
  need(capY - D.crownR >= 1.0, `only ${(capY - D.crownR).toFixed(2)} mm between a pusher cap and the crown`);
  need(lugTop(D.lugTipY) - lugUnder(D.lugTipY) >= 1.8, 'the lug tip is thinner than 1.8 mm');
  need(lugTop(D.barY) - D.barZ >= D.barR + 0.5 && D.barZ - lugUnder(D.barY) >= D.barR + 0.5, 'the spring bar is not inside the lug');
  need(lugOuterX(D.barY) - D.lugGap / 2 >= 1.8, 'the lug is too narrow at the spring bar');
  need(D.backRingR1 < D.backScrewR - 0.8 && D.backScrewR + 0.8 < D.backR && D.backR < D.bandR, 'the case back rings are out of order');
  need(D.backZ < D.backLedgeZ && D.backLedgeZ < 0, 'the case back steps are out of order');
  return bad;
}
