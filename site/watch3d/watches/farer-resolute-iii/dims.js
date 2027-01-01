// Shared dimensions of the Farer Resolute III model, mm. Where each figure comes from, and which are estimates:
// research/watch3d/farer-resolute-iii.md.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Overall: 39.0 across the case, 11.8 from the case back to the top of the box crystal, 45.0 from lug tip to lug tip,
// 43.0 between the spring bars, 20.0 between the lugs.
//
// Every part file reads its sizes from here, so that parts built separately meet. Each group below names the file
// that owns it; where two parts meet, the figure on the seam is here and neither part invents its own.
// No three.js here: band.js imports this file and both load in node.

export const D = {
  // --- mid-case and lugs (case.js): one polished piece whose flank bulges and flows into the lugs ---
  caseR: 19.5,          // the flank's widest radius, at z = bulgeZ (39.0 across)
  bulgeZ: 3.3,
  caseFootR: 18.6,      // the flank at z = 0, where it turns under to meet the back...
  caseLipR: 19.15,      // ...and at z = caseTop, the edge of the flat lip the bezel stands on
  caseTop: 6.4,
  lugGap: 20,           // between the lugs' inner faces, x = +-10
  lugTipY: 22.5,        // 45.0 tip to tip
  lugRootY: 12.5,       // the lug's brushed top leaves the lip's height here and falls to the tip: lugTop()
  lugTipTop: 0.5,       // top of the lug at its tip
  lugTipUnder: -1.5,    // underside of the lug at its tip; the tip is squared off, 2.0 thick
  barY: 21.5,           // spring bar axis: 43.0 pin to pin
  barZ: -0.1,
  barR: 0.75,
  // --- bezel (case.js): fixed, polished, two tiers ---
  bezelR0: 19.05,       // lower tier: an upright polished band from caseTop...
  bezelStepZ: 7.05,     // ...to here, where a small flat step runs in to
  bezelR1: 18.55,       // the upper tier, which rounds over to
  bezelTop: 7.7,        // its top inner edge at
  bezelInnerR: 18.05,   // where the crystal comes out
  // --- crystal (case.js): box sapphire, an upright wall, a rounded shoulder and a low dome ---
  glassR: 18.0,         // outside of the upright wall
  glassWallTop: 8.95,   // the wall is upright from bezelTop to here (1.25 showing)...
  glassShoulderR: 17.2, // ...the shoulder rounds in to here...
  glassShoulderZ: 9.75, // ...at this height; from there a shallow dome
  glassTop: 10.2,       // top of the dome at the centre
  glassThick: 1.0,      // so its underside is at 9.2 at the centre
  glassInnerR: 16.9,    // inside of the wall
  seatZ: 7.3,           // the crystal's lower rim; the ring from glassInnerR out to glassR at this height is the pale
                        // band seen through the wall (F.seat)
  // --- crown (case.js): screw-down, on the 3 o'clock axis ---
  crownZ: 3.2,          // axis height
  crownR: 3.0,          // 6.0 across the knurling
  crownX0: 19.42,       // knurled barrel's inner rim (full teeth 19.75 to 22.1; a collar joins it to the flank)...
  crownX1: 22.3,        // ...to its rounded polished rim, which ends at
  crownEnd: 22.8,       // the bronze cap's face (3.3 beyond the case)
  crownCapR: 2.25,      // the bronze cap carrying the raised Farer "A"
  crownTeeth: 70,       // fine coin-edge knurling, about 0.27 pitch (counted on the picture)
  // --- case back (back.js) and movement (movement.js): everything below z = 0 ---
  backR: 17.4,          // the mid-case's underside is closed in to here (the case's own bore); the plate covers it
  backPlateR: 18.45,    // the round back plate's edge at z = 0, measured on both back pictures (no step at 17.4)...
  backRimZ: -0.55,      // the back plate's edge, and its four ears; from there one polished curve runs down to
  backZ: -1.6,          // the ring round the window: the lowest point of the head
  backGlassR: 13.0,     // sapphire window, its outer face 0.12 above (inside) the ring's face, at -1.48...
  backGlassThick: 1.0,  // ...and its inner face at -0.48 (its thickness is an estimate; see rotorZ)
  backTextR: 15.8,      // mid-line of the engraved ring of words, on that curve
  backTextCap: 0.95,
  backScrewR: 18.9,     // four slotted screws in ears of the plate that reach under the lug roots...
  backScrewDeg: 38,     // ...this far either side of the 12-6 axis
  backScrewHeadR: 1.0,
  movementR: 12.8,      // La Joux-Perret G101 (25.6 across): movement.js owns everything inside this radius behind
                        // the glass; back.js owns the wall and ledge from here out to the glass's edge
  // The movement's heights are the maker's own drawings (research/watch3d/farer-resolute-iii.md): 4.45 from the rotor's
  // face to the dial's seat, the rotor's plate 0.48 thick and its rim 1.58, and at least 0.40 of air before the glass.
  rotorZ: -0.04,        // the rotor's flat face, nearest the glass: 0.44 of air (measured on Farer's slanted picture of the
                        // back: it looks 1.04 below the glass's outer face, which through 1.0 of sapphire is 1.44)
  movementZ: 0.6,       // the striped bridges' face: 0.16 under the rotor's plate, 0.06 under its hub (estimate)
  ringZ: 1.66,          // the frosted ring round them, 1.06 lower: the rotor's heavy rim hangs down there, outside the bridges
  movementH: 4.45,      // the whole calibre, rotor included: it ends at z 4.41, behind the dial
  // --- dial (dial.js) ---
  dialZ: 6.8,           // the dial's flat gloss face
  dialR: 16.95,         // its edge, under the foot of the rehaut (case.js: an upright pale ring at glassInnerR
                        // from dialZ to seatZ)
  trackR0: 15.30,       // minute track: round-ended dashes from here (measured about the dial's own centre in the photo)...
  trackR1: 16.12,       // ...to here, 0.2 wide; bullet pips at the hours 15.2 to 16.13, 0.55 wide, point inward
  // --- applied numerals (numerals.js) ---
  numeralR: 12.6,       // centre of each numeral's box is on this radius; all stand upright
  numeralH: 3.4,        // cap height
  numeralTop: 7.25,     // top (black) face, 0.45 over the dial: a lume block with a black printed cap
  // --- hands (hands.js): heights of each hand's top face ---
  hourZ: 7.3,           // 0.2 thick: 0.3 of air over the dial
  minuteZ: 7.65,        // its underside 7.45 clears the numerals' tops by 0.2
  secondsZ: 7.95,
  capZ: 8.2,            // top of the orange centre hub
  hourLen: 9.5,
  minuteLen: 15.65,     // reaches 0.3 into the minute track
  secondsLen: 15.45,    // to the point of the "A" at its tip, which just touches the dashes' inner ends
  secondsTail: 2.9,
  handTail: 2.55,       // hour and minute hands' short square tails
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** Height of the top of a lug at a distance |y| from the centre: caseTop to lugRootY, lugTipTop at the tip. */
export function lugTop(y) {
  const t = clamp01((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return D.caseTop - (D.caseTop - D.lugTipTop) * Math.pow(t, 1.7);
}

/** Slope dz/d|y| of the lug top (about -1.0 at the tip, 45 degrees down). */
export function lugSlope(y) {
  const t = clamp01((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return -((D.caseTop - D.lugTipTop) * 1.7 / (D.lugTipY - D.lugRootY)) * Math.pow(t, 0.7);
}

/** Underside of a lug: level with the mid-case's underside to |y| 15, then down to lugTipUnder at the tip. */
export function lugUnder(y) {
  const u = clamp01((Math.abs(y) - 15) / (D.lugTipY - 15));
  return D.lugTipUnder * Math.pow(u, 1.5);
}

// The case's outline seen from above, measured on Farer's front picture (corrected for the lugs lying further from
// the camera): it is the 39.0 circle to about |y| 9.5, leaves it there without a corner (the flank flows into the lug),
// and runs almost straight to the tip.
const EDGE = [[9.5, 17.03], [10.5, 16.47], [12.7, 15.5], [14.7, 14.55], [16.7, 13.72], [18.7, 13.02], [20.7, 12.4], [21.7, 12.1], [22.5, 11.9]];

/**
 * Outer edge of the case seen from above, as a positive x at |y| from 0 to the lug tip (before the tip's corners are
 * rounded): the circle near the middle, the lug's outer flank beyond. The lug's inner face is x = lugGap / 2.
 */
export function lugOuterX(y) {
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

/** Outside of the crystal: height at radius r, from the dome's top out to the upright wall (glassWallTop at glassR). */
export function glassOuter(r) {
  const a = Math.min(Math.abs(r), D.glassR), rs = D.glassShoulderR;
  const sag = D.glassTop - D.glassShoulderZ;
  if (a <= rs) return D.glassTop - sag * (a / rs) * (a / rs);
  // The shoulder: a quarter of an ellipse from where the dome ends, carrying on its slope, down to the wall's top.
  const w = D.glassR - rs, h = D.glassShoulderZ - D.glassWallTop;
  const u = clamp01((a - rs) / w);
  const slope0 = -2 * sag / rs;
  return D.glassShoulderZ + slope0 * (a - rs) * (1 - u) - h * (1 - Math.sqrt(Math.max(0, 1 - u * u)));
}

/** Underside of the crystal at radius r, to glassInnerR (there the inner wall drops to seatZ). */
export function glassInner(r) {
  const a = Math.min(Math.abs(r), D.glassInnerR), ri = D.glassInnerR - 0.6;
  const top = D.glassTop - D.glassThick, sag = 0.4;
  if (a <= ri) return top - sag * (a / ri) * (a / ri);
  const u = clamp01((a - ri) / (D.glassInnerR - ri));
  return top - sag - 0.55 * (1 - Math.sqrt(Math.max(0, 1 - u * u)));
}

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs((D.glassTop - D.backZ) - 11.8) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 11.8`);
  need(Math.abs(2 * D.caseR - 39) < 0.05, 'the case is not 39.0 across');
  need(Math.abs(2 * D.lugTipY - 45) < 0.05, 'lug to lug is not 45.0');
  need(Math.abs(2 * D.barY - 43) < 0.05, 'pin to pin is not 43.0');
  need(D.caseTop < D.bezelStepZ && D.bezelStepZ < D.bezelTop, 'mid-case, bezel step and bezel top are out of order');
  need(D.bezelInnerR < D.bezelR1 && D.bezelR1 < D.bezelR0 && D.bezelR0 < D.caseLipR && D.caseLipR < D.caseR, 'the bezel tiers and the lip are out of order');
  need(D.glassR < D.bezelInnerR + 1e-9, 'the crystal is wider than the bezel opening');
  need(Math.abs(glassOuter(D.glassR) - D.glassWallTop) < 0.02, `the shoulder ends at ${glassOuter(D.glassR).toFixed(2)}, not on the wall's top`);
  need(Math.abs(glassOuter(0) - D.glassTop) < 1e-9, 'the dome does not reach glassTop');
  need(D.glassWallTop > D.bezelTop + 0.8, 'the crystal\'s wall does not stand over the bezel');
  need(D.seatZ < D.bezelTop && D.seatZ > D.dialZ, 'the crystal seat is out of place');
  need(D.glassInnerR < D.dialR && D.dialR < D.glassR, 'the dial\'s edge is not under the rehaut');
  need(D.trackR1 < D.glassInnerR - 0.5, 'the minute track runs under the crystal\'s wall');
  need(D.numeralR + D.numeralH / 2 < D.trackR0 - 0.2, 'the numerals reach the minute track');
  need(D.hourLen < D.numeralR - D.numeralH / 2, 'the hour hand reaches the numerals');
  need(D.hourZ - 0.2 >= D.dialZ + 0.25, 'the hour hand is not clear of the dial');
  need(D.minuteZ - 0.2 >= D.numeralTop + 0.15, 'the minute hand does not clear the numerals');
  const z = [D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
  for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.2, 'two hands are closer than 0.2 mm');
  need(glassInner(0) - D.capZ >= 0.3, 'under 0.3 mm between the hands and the crystal');
  need(glassInner(D.minuteLen) - D.minuteZ >= 0.3, 'the minute hand\'s tip is under 0.3 mm from the crystal');
  need(D.minuteLen <= D.trackR1 && D.secondsLen <= D.trackR0 + 0.2, 'a hand is longer than the dial');
  need(D.crownZ + D.crownR < D.caseTop && D.crownZ - D.crownR > 0, 'the crown is taller than the mid-case');
  need(lugTop(D.lugTipY) - lugUnder(D.lugTipY) >= 1.8, 'the lug tip is thinner than 1.8 mm');
  need(lugTop(D.barY) - D.barZ >= D.barR + 0.4 && D.barZ - lugUnder(D.barY) >= D.barR + 0.1, 'the spring bar is not inside the lug');
  need(lugOuterX(D.barY) - D.lugGap / 2 >= 1.8, 'the lug is too narrow at the spring bar');
  need(Math.abs(lugOuterX(9.5) - Math.sqrt(D.caseR ** 2 - 9.5 ** 2)) < 0.02, 'the lug\'s flank does not start on the case\'s circle');
  need(D.backGlassR + 0.5 < D.backTextR - D.backTextCap / 2 - 0.3 && D.backTextR + D.backTextCap / 2 + 0.3 < D.backR - 0.6, 'the case back rings are out of order');
  need(D.backR < D.backPlateR && D.backPlateR < D.caseFootR, 'the back plate is wider than the mid-case\'s foot');
  need(D.backZ < D.backRimZ && D.backRimZ < 0, 'the case back steps are out of order');
  need(D.movementR < D.backGlassR && D.rotorZ < D.movementZ && D.movementZ < D.ringZ && D.rotorZ + D.movementH < D.dialZ - 0.4, 'the movement is out of place');
  need(D.rotorZ - (D.backZ + 0.12 + D.backGlassThick) >= 0.4 - 1e-9, 'the rotor is under 0.4 mm from the back glass');
  // A back screw must sit under the lug root, inside the case's outline seen from above.
  const sx = D.backScrewR * Math.sin(D.backScrewDeg * Math.PI / 180), sy = D.backScrewR * Math.cos(D.backScrewDeg * Math.PI / 180);
  need(sx + D.backScrewHeadR + 0.5 < lugOuterX(sy), `a back screw (x ${sx.toFixed(2)}, y ${sy.toFixed(2)}) is not under the lug root`);
  return bad;
}
