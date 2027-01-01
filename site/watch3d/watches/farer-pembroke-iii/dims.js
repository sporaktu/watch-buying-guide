// Shared dimensions of the Farer Pembroke III model, mm. Where each figure comes from, and which are estimates:
// research/watch3d/farer-pembroke-iii.md. [M] maker, [R] measured on the maker's front render, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Overall [M]: 40.0 across the flanks, 11.7 from the case back to the top of the flat crystal, 44.0 from lug tip to
// lug tip, 20.0 between the lugs.
//
// Every part file reads its sizes from here, so that parts built separately meet. Each group below names the file
// that owns it; where two parts meet, the figure on the seam is here and neither part invents its own.
// No three.js here: node loads this file to run checkDims().

export const D = {
  // --- mid-case and lugs (case.js): everything of steel from z = 0 up to caseTop, the lugs, and the closed underside
  //     out to backR where the case back takes over ---
  caseR: 20.0,          // [M] the flank at its belly; the flank is a barrel, flankR(z) below
  caseEdgeR: 19.35,     // [E] the flank at its top and bottom edges (z = caseTop and z = 0), before their small chamfers
  caseTop: 6.6,         // [E] the mid-case's shoulder; the bezel stands on it
  bellyZ: 3.9,          // [E] height of the barrel's widest point: about 40% of the way down from the bezel on the press pictures
  lugGap: 20,           // [M] between the lugs' inner faces, x = +-10
  lugTipY: 22.0,        // [M] 44.0 tip to tip
  lugRootY: 12.5,       // [R] the lug's outer edge leaves the case's circle here
  lugTopY0: 13.0,       // [E] the lug's top is level with the shoulder as far as here: it comes out from under the bezel
                        //     as a wedge on the press pictures (a top that falls from the root buries the chamfer)...
  lugTopBend: 4.0,      // [E] ...then bends over this length into a straight fall to the tip
  lugTipTop: 1.3,       // [E] height of the lug's top at its tip (lugTop below)
  lugTipUnder: -1.2,    // [E] height of the lug's underside at its tip (lugUnder below)
  lugChamfer: 0.9,      // [R] the polished chamfer down the lug's outer top edge, widest at the case, 0.45 at the tip
  barY: 20.8,           // [E] spring bar axis: 0.5 of hole and 0.7 of steel inside the tip. The maker's "43 mm pin to
                        //     pin" would put it 0.5 from the tip, which cannot be; see the research file
  barZ: 0.25,           // [E] low, so the strap's end passes under the barrel's belly
  barR: 0.75,           // spring bar body; its pivots are 0.45 in the lugs' holes
  // --- crown (case.js): along +X at y = 0 ---
  crownZ: 2.9,          // [E] its axis: 40 to 45% of the mid-case's height up from the back on the press pictures
  crownR: 3.475,        // [R] 6.95 across the flutes
  crownX0: 20.45,       // [R] the fluted body starts here (a 0.45 neck shows between it and the flank)...
  crownX1: 23.1,        // [R] ...and ends here; a plain rounded rim follows...
  crownEndX: 23.6,      // [R] ...to the steel's end face; the bronze cap stands 0.15 proud of it, to 23.75
  crownFlutes: 20,      // [R] 9 or 10 show across the half seen from the front
  crownCapR: 2.35,      // [E] the bronze cap with the raised "A" [M]
  // --- bezel (bezel.js): everything of steel above caseTop, out from bezelInnerR ---
  bezelZ0: 6.6,         // its underside, on the mid-case's shoulder
  teeth: 120,           // [R] counted on the render
  toothR: 19.45,        // [R] tooth tips
  toothValleyR: 19.1,   // [R]
  toothZ0: 6.85,        // [E] the knurled band, from here...
  toothZ1: 8.1,         // [E] ...to here: one row of teeth 1.25 tall, about 1.2 times their 1.02 pitch on the press
                        //     pictures, with a plain brushed wall at toothValleyR above them up to bezelTopZ1
  bezelTopR1: 19.1,     // [R] the brushed top's outer edge, at bezelTopZ1...
  bezelTopZ1: 9.7,     // [E]
  bezelTopR0: 18.05,    // [R] ...and its inner edge, at bezelTop: the top falls gently outward
  bezelTop: 10.05,       // [E]
  bezelInnerR: 17.8,    // [E] the bezel's inner wall beside the crystal; a polished chamfer runs up from it to
                        //     (bezelTopR0, bezelTop)
  bezelInnerZ: 9.85,    // [E] foot of that chamfer
  // --- crystal, its seat and gasket (bezel.js) ---
  glassR: 17.78,        // [E] flat sapphire [M]
  glassTop: 10.5,        // 11.7 above backZ [M]; 0.45 proud of the bezel's top [E]
  glassUnder: 8.9,      // [E] 1.6 thick
  glassChamfer: 0.3,    // [E] the bright edge seen from the front
  seatR0: 17.1,         // [R] polished steel ring under the crystal's rim, r 17.1 to 17.8, at seatZ: the bright ring
  seatZ: 8.88,          //     round the dial opening seen from the front
  gasketZ: 8.78,        // [E] black ring between the date ring's top and the seat, r ringR1 to seatR0 + 0.05
  // --- dial and its sloped date ring (dial.js) ---
  dialZ: 6.9,           // [E] the flat face
  dialR: 14.18,         // [R] edge of the flat face, foot of the sloped ring
  ringR1: 17.1,         // [R] top edge of the sloped ring = the dial opening
  ringZ1: 8.7,          // [E] its top: the ring rises 1.8 over 2.92, about 32 degrees (30 to 40 on the press pictures)
  trackR0: 13.32,       // [R] minute track: inner circle...
  trackR1: 13.95,       // [R] ...and outer circle, with a stroke across at every minute
  blockR0: 12.9,        // [R] five-minute blocks, 0.58 wide, from here...
  blockR1: 14.01,       // [R] ...to the outer circle's outer edge
  blockW: 0.58,
  numeralR: 10.8,       // [R] centres of the hour numerals (1 2 4 5 7 8 10 11), which stand upright
  numeralH: 3.1,        // [R]
  numeralStroke: 0.43,  // [R]
  dateR: 15.57,         // [R] centres of the date numerals, measured in plan (the ring slopes)
  dateH: 0.88,          // [R] their height in plan
  dateTickR0: 14.95,    // [R] the sunk strokes between dates, in plan
  dateTickR1: 16.0,
  // --- hands (hands.js). Heights are each hand's underside; from the dial up: date, hour, minute, seconds, as the
  //     Sellita SW221's sheet stacks them (0.41, 1.00, 1.40, 1.80 above the movement's dial seat) ---
  dateZ: 7.1,           // the date hand: an ivory needle with the red A at its tip
  dateThick: 0.1,
  dateTipThick: 0.22,   // the red A stands thicker [R: it throws a shadow and shows its sides]
  dateApexR: 12.1,      // [R] the A's point, towards the centre (12.26 on the render)
  dateFeetR: 14.36,     // [R] its feet, past the track and just over the ring's foot (14.64 on the render; kept
                        //     shorter so that the A's underside clears the sloped ring)
  dateTipW: 2.5,        // [R] across its feet (2.56 on the render)
  dateHubR: 1.45,       // [R] the ivory washer at the bottom of the stack
  hourZ: 7.5,
  hourLen: 9.3,         // [R] its point touches the 0 of the 10
  hourW: 1.43,          // [R] its mean: the blade widens from 1.24 at the shoulders to 1.69 below the point
  minuteZ: 7.85,
  minuteLen: 13.7,      // [R]
  minuteW: 1.24,        // [R] at its root; 1.66 below the point
  handThick: 0.14,      // hour and minute hands
  hubR: 0.975,          // [R] the seconds hand's navy hub, 1.95 across
  handHubR: 1.22,       // [R] the hour and minute hands' hubs, a ring 2.44 across round it
  secondsZ: 8.2,
  secondsThick: 0.09,
  secondsLen: 13.65,    // [R]
  secondsBlue: 1.85,    // [R] the tip's last stretch is painted bright blue
  secondsTail: 3.73,    // [R] the counterweight, widening to 0.9 at its blunt end
  lolliR: 9.4,          // [R] centre of the seconds hand's ring
  lolliOuter: 0.81,     // [R] 1.62 across
  lolliInner: 0.57,     // [R] the lume disc, 1.14 across
  capZ: 8.45,            // top of the pin at the centre: the highest point under the crystal
  // --- case back (back.js): everything below z = 0 inside backR ---
  backR: 19.2,          // [R] 1.86 to 1.91 times the circle on it, on three pictures; it nearly fills the mid-case's foot
  backZ: -1.2,          // its lowest point: 11.7 below glassTop [M]; it stands 0.5 to 1 proud on the press pictures
  backNotches: 6,       // [R] tool slots milled in its sloped rim, 60 degrees apart on both pictures of the back
  backDiscR: 10.27,     // [R] the sunk circle round the mountain and the sea, scaled by the 20 mm between the lugs (good to 0.2)
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (t) => { const c = clamp01(t); return c * c * (3 - 2 * c); };

/** The flank's radius at height z, 0 to caseTop: a barrel, widest (caseR) at bellyZ. [M: "barrel-shaped flanks"] */
export function flankR(z) {
  const half = z < D.bellyZ ? D.bellyZ : D.caseTop - D.bellyZ;
  const u = clamp01(Math.abs(z - D.bellyZ) / half);
  return D.caseR - (D.caseR - D.caseEdgeR) * u * u;
}

/**
 * Top of a lug at |y|: level with the shoulder to lugTopY0, then one rounded sweep (its slope growing evenly over
 * lugTopBend, then steady) down to lugTipTop at the tip. [E, from the press pictures of the side]
 */
export function lugTop(y) {
  const slope = (D.caseTop - D.lugTipTop) / (D.lugTipY - D.lugTopY0 - D.lugTopBend / 2);
  const d = Math.abs(y) - D.lugTopY0;
  return D.caseTop - slope * (d <= 0 ? 0 : d < D.lugTopBend ? d * d / (2 * D.lugTopBend) : d - D.lugTopBend / 2);
}

/** Underside of a lug at |y|: level with the mid-case's underside to |y| 15, then down to lugTipUnder at the tip. [E] */
export function lugUnder(y) {
  const u = clamp01((Math.abs(y) - 15) / (D.lugTipY - 15));
  return D.lugTipUnder * Math.pow(u, 1.5);
}

// The lug's outer edge seen from above [R]: it leaves the case's circle at |y| 12.5 and runs nearly straight to
// |y| 20, where the tip's corner begins.
const LUG_EDGE = [[12.5, 15.61], [14, 14.9], [15, 14.5], [16, 14.1], [17, 13.7], [18, 13.35], [19, 13.0], [20, 12.65], [22, 11.95]];

/**
 * Outer edge of a lug seen from above, as a positive x at |y| from lugRootY to the tip, before the tip's corners are
 * rounded (radius about 1.4 outside, 0.4 inside [R]). The inner edge is x = lugGap / 2.
 */
export function lugOuterX(y) {
  const a = Math.abs(y), P = LUG_EDGE;
  if (a <= P[0][0]) return Math.sqrt(Math.max(0, D.caseR * D.caseR - a * a));
  for (let i = 1; i < P.length; i++) {
    if (a <= P[i][0]) { const t = (a - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t; }
  }
  return P[P.length - 1][1];
}

/** Height of the sloped date ring's face at radius r, dialR to ringR1: a straight slope. */
export function ringZ(r) {
  return D.dialZ + (D.ringZ1 - D.dialZ) * clamp01((r - D.dialR) / (D.ringR1 - D.dialR));
}

/** Degrees clockwise from 12 o'clock of date n on the scale (1 is at 12; 31 dates share the circle). [R] */
export function dateAngle(n) { return (n - 1) * 360 / 31; }
/** Dates 9 to 23 stand with their heads towards the centre; the others with their feet towards it. [R] */
export function dateFlipped(n) { return n >= 9 && n <= 23; }
/** Dates 28 to 31 are red. [R] */
export function dateRed(n) { return n >= 28; }

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs((D.glassTop - D.backZ) - 11.7) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 11.7`);
  need(Math.abs(2 * D.caseR - 40) < 0.05, 'the case is not 40.0 across');
  need(Math.abs(2 * D.lugTipY - 44) < 0.05, 'lug to lug is not 44.0');
  need(Math.abs(flankR(D.bellyZ) - D.caseR) < 1e-9 && Math.abs(flankR(0) - D.caseEdgeR) < 1e-9 && Math.abs(flankR(D.caseTop) - D.caseEdgeR) < 1e-9, 'the barrel flank does not pass through its three radii');
  need(D.bezelZ0 === D.caseTop, 'the bezel does not stand on the mid-case');
  need(D.bezelZ0 < D.toothZ0 && D.toothZ0 < D.toothZ1 && D.toothZ1 < D.bezelTopZ1 && D.bezelTopZ1 < D.bezelTop, 'the bezel\'s heights are out of order');
  need(D.toothValleyR < D.toothR && D.toothR < D.caseR && D.toothR > D.caseEdgeR, 'the teeth do not stand between the shoulder and the flank');
  need(D.bezelInnerR < D.bezelTopR0 && D.bezelTopR0 < D.bezelTopR1 && D.bezelTopR1 <= D.toothValleyR + 1e-9, 'the bezel\'s radii are out of order');
  need(D.glassR < D.bezelInnerR, 'the crystal is wider than the bezel opening');
  need(D.glassTop > D.bezelTop && D.glassTop - D.bezelTop <= 0.8, 'the flat crystal is not a little proud of the bezel');
  need(D.glassUnder < D.bezelInnerZ, 'the crystal\'s underside shows above the bezel\'s inner wall');
  need(D.seatZ < D.glassUnder && D.gasketZ < D.seatZ && D.ringZ1 <= D.gasketZ, 'date ring, gasket, seat and crystal are out of order');
  need(D.seatR0 === D.ringR1 && D.seatR0 < D.glassR, 'the seat does not start at the dial opening');
  need(D.dialR < D.ringR1 && D.dialZ < D.ringZ1, 'the date ring does not rise outward');
  need(D.blockR1 < D.dialR && D.trackR1 < D.blockR1 && D.blockR0 < D.trackR0, 'the minute track is out of order');
  need(D.dateTickR0 > D.dialR && D.dateTickR1 < D.ringR1 && D.dateR + D.dateH / 2 < D.ringR1, 'the date scale is off its ring');
  const z = [D.dialZ + 0.2, D.dateZ, D.hourZ, D.minuteZ, D.secondsZ];
  const top = [D.dialZ, D.dateZ + D.dateTipThick, D.hourZ + D.handThick, D.minuteZ + D.handThick, D.secondsZ + D.secondsThick];
  for (let i = 1; i < z.length; i++) need(z[i] - top[i - 1] >= 0.1 - 1e-9, `only ${(z[i] - top[i - 1]).toFixed(2)} mm of air under hand ${i}`);
  need(D.capZ >= D.secondsZ + D.secondsThick, 'the centre pin does not cover the seconds hand');
  need(D.glassUnder - D.capZ >= 0.3 - 1e-9, `only ${(D.glassUnder - D.capZ).toFixed(2)} mm between the hands and the crystal`);
  need(D.minuteLen < D.blockR1 && D.secondsLen < D.dialR, 'a hand reaches the sloped ring');
  need(D.dateZ - ringZ(D.dateFeetR) >= 0.05, 'the date hand\'s A touches the sloped ring');
  need(D.hourLen < D.numeralR, 'the hour hand covers the numerals\' centres');
  need(D.crownZ + D.crownR < D.caseTop + 0.6 && D.crownZ - D.crownR > -0.6, 'the crown is much taller than the mid-case');
  need(D.crownX0 > flankR(D.crownZ), 'the crown\'s flutes start inside the flank');
  need(lugTop(D.lugTipY) - lugUnder(D.lugTipY) >= 2.2, 'the lug tip is thinner than 2.2 mm');
  need(lugTop(D.barY) - D.barZ >= 0.45 + 0.6 && D.barZ - lugUnder(D.barY) >= 0.45 + 0.4, 'the spring bar\'s hole is not inside the lug');
  need(D.lugTipY - D.barY >= 0.45 + 0.6, 'under 0.6 mm of steel beyond the spring bar\'s hole');
  need(lugOuterX(D.barY) - D.lugGap / 2 >= 1.8, 'the lug is too narrow at the spring bar');
  need(D.backR < D.caseEdgeR - 0.1 && D.backZ < 0, 'the case back is out of place');
  return bad;
}
