// Shared dimensions of the Black Bay Chrono model, mm. Where each figure comes from, and which are estimates:
// research/watch3d/black-bay-chrono-m79360n-0024.md.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Overall: 41.0 across the case and the bezel, 14.4 from the case back to the top of the domed crystal, 50.0 from lug
// tip to lug tip, 22.0 between the lugs.
//
// Every part file reads its sizes from here, so that parts built separately meet. Each group below names the file
// that owns it; where two parts meet, the figure on the seam is here and neither part invents its own.

export const DEG = Math.PI / 180;

export const D = {
  // --- mid-case, lugs, crown, pushers (case.js) ---
  caseR: 20.5,          // flank at 3 and 9 o'clock; the plan outline is flankX() below
  caseTop: 7.4,         // flat brushed top of the mid-case and of the lugs' roots; the bezel sits 0.04 above it
  lugGap: 22,           // between the lugs' inner faces, x = +-11
  lugTipY: 25.0,        // lug tip; 50.0 tip to tip
  lugTipX: 13.5,        // outer corner of the lug at its tip, before the corner is rounded: the lug is 2.5 wide there
  lugSplay: 0.257,      // the lug's straight outer edge moves out by this much for each mm back from the tip
  lugRootY: 16.0,       // the lug top starts to fall from the case top here
  lugDrop: 5.3,         // ...and has fallen this far at the tip (top of the tip at z 2.1)
  lugUnderTip: -1.0,    // underside of the lug at its tip (level with the case's underside, z 0, as far as |y| 16)
  bevelRoot: 0.35,      // polished bevel between the brushed lug top and the polished flank: its width in plan where
  bevelTip: 1.3,        // ...the lug leaves the bezel, and at the tip. It widens steadily between the two
  crownZ: 3.6,          // crown axis height; the crown points along +X. No crown guards
  crownR: 3.4,          // 6.8 across the flutes
  crownTubeR: 2.1,      // the bare tube that shows between the flank and the crown
  crownX0: 21.2,        // fluted body from here...
  crownX1: 24.1,        // ...to its end face, which carries the rose in relief
  crownFlutes: 40,
  pusherDeg: 30,        // the pushers stand at 2 and 4 o'clock: this far either side of the crown, on radial axes
  pusherZ: 3.6,         // their axis height, level with the crown's
  pusherR0: 20.9,       // along the axis from the watch's centre: the screw-down collar starts here when screwed down...
  pusherR1: 23.1,       // ...and ends here
  pusherR2: 24.5,       // end of the button's domed cap when screwed down and not pressed
  collarR: 2.15,        // collar, 4.3 across its flutes
  collarFlutes: 14,
  buttonR: 1.65,        // polished button, 3.3 across
  pusherTravel: 0.7,    // the button sinks this far when pressed
  pusherUnscrew: 0.8,   // collar and button together stand this much further out once the collar is unscrewed
  // --- case back (back.js): everything below z = 0 inside backR ---
  backR: 17.5,
  backZ: -2.0,          // its lowest point
  // --- bezel (bezel.js): everything from bezelZ0 up, from bezelInnerR out. Fixed: it does not turn ---
  bezelZ0: 7.44,        // its underside
  bezelR: 20.5,         // polished wall at its foot...
  rimR: 20.2,           // ...and at the top of the wall, the thin steel lip outside the insert
  rimZ: 9.85,
  insertR1: 20.0,       // insert's outer edge, low...
  insertZ1: 9.83,
  insertR0: 17.1,       // ...and inner edge, high: the insert is a shallow cone, about 9 degrees
  insertZ0: 10.3,
  bezelInnerR: 17.05,   // the bezel's steel inner wall, beside the crystal
  // --- crystal, crystal seat and gasket (case.js) ---
  glassR: 17.0,         // outside of the box crystal's upright wall
  glassEdgeZ: 11.35,    // top of the upright wall, 1.05 proud of the insert's inner edge, where the dome starts
  glassTop: 12.4,       // crown of the dome
  glassThick: 1.5,      // through the dome; the underside is domed too
  seatZ: 10.0,          // the crystal's wall stands on a ring at this height, r seatR0 to bezelInnerR
  seatR0: 16.5,
  // --- dial, sub-dials, markers, rehaut, date (dial.js) ---
  dialZ: 8.6,           // top of the dial at its centre; it is domed: see dialTop()
  dialDome: 0.25,       // the dial's edge is this much lower than its centre
  dialR: 15.6,          // where the dial ends and the rehaut starts
  rehautR: 16.5,        // top of the rehaut, at rehautZ: the dial owns everything inside this
  rehautZ: 9.95,
  subX: 7.7,            // sub-dial centres at (+-subX, 0): running seconds at 9, 45-minute counter at 3
  subR: 4.5,
  subSink: 0.3,         // sub-dial floors are this far below the dial around them
  markerR: 12.0,        // centres of the eight round hour markers (1, 2, 4, 5, 7, 8, 10, 11)
  markerDot: 1.2,       // their radius over the polished surround; the lume inside is 0.95
  markerRise: 0.4,      // markers stand this far above the dial under them
  triBase: 13.0,        // triangle at 12: its base is at this radius, its point at triTip
  triTip: 10.0,
  triHalf: 1.3,         // half its width at the base
  trackR0: 13.32,       // minute track: marks hang inward from a thin ring line, the short ones to here...
  trackR1: 14.4,        // ...from the ring's outer edge here; the twelve heavy hour marks reach in to trackHour
  trackHour: 13.25,     // (SWISS MADE sits outside the ring, between it and the dial's edge)
  dateY: -10.6,         // centre of the date window, on the 6 o'clock axis
  dateW: 2.7,           // outer edge of the window's bevel; the white opening inside it is 2.0 by 2.75
  dateH: 3.55,
  // --- hands (hands.js): heights of each hand's top face, in the order they are stacked ---
  subHandZ: 8.62,       // the two sub-dial hands; their floor is at 8.24
  subCapZ: 8.78,
  hourZ: 9.14,
  minuteZ: 9.38,
  secondsZ: 9.62,       // central chronograph seconds
  capZ: 9.84,           // top of the centre cap; the crystal's underside is at 10.9 over it
  handThick: 0.12,
  hourLen: 9.4,
  minuteLen: 14.0,
  secondsLen: 14.2,     // to the point of its red tip
  secondsTail: 4.6,     // to the far side of its round counterweight
  subLen: 3.7,
};

const clamp0 = (v) => Math.max(0, v);

/** Height of the top of a lug, and of the case top it continues, at a distance |y| from the centre. 2.1 at the tip. */
export function lugTop(y) {
  const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return D.caseTop - D.lugDrop * Math.pow(t, 1.7);
}

/** Slope dz/d|y| of the lug top. */
export function lugSlope(y) {
  const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return -(D.lugDrop * 1.7 / (D.lugTipY - D.lugRootY)) * Math.pow(t, 0.7);
}

/** A point `depth` below the lug-top curve at y (y > 0), measured square to the curve. Returns [y, z]. */
export function underLugTop(y, depth) {
  const s = lugSlope(y), l = Math.hypot(1, s);
  return [y + (s / l) * depth, lugTop(y) - (1 / l) * depth];
}

/** Underside of a lug: level with the case's underside to |y| 16, then down to lugUnderTip, so the tip is 3.1 thick. */
export function lugUnder(y) {
  const u = clamp0((Math.abs(y) - 16) / (D.lugTipY - 16));
  return D.lugUnderTip * Math.pow(u, 1.5);
}

const FLANK_R = 20.46, FLANK_BLEND = 0.3;

/**
 * Outer edge of the case seen from above, as a positive x at y. The case is round (20.5 at 3 and 9 o'clock) and each
 * lug's outer edge is a straight line that leaves the round at about |y| 11.5, where the pushers stand, and runs to
 * 13.5 at the tip (before the tip's corner is rounded). The two are blended over about 0.3 mm, so the outline is
 * smooth but the shoulder where a lug leaves the round still reads as a shoulder.
 */
export function flankX(y) {
  const a = Math.abs(y);
  const round = Math.sqrt(Math.max(0, FLANK_R * FLANK_R - a * a));
  const lug = D.lugTipX + D.lugSplay * (D.lugTipY - a);
  return 0.5 * (round + lug + Math.hypot(round - lug, FLANK_BLEND));
}

/** Top of the domed dial at radius r from the centre. */
export function dialTop(r) {
  const u = Math.min(1, r / D.dialR);
  return D.dialZ - D.dialDome * u * u;
}

/** Floor of a sub-dial (taken as flat, at the height of the dial at the sub-dial's centre less the sink). */
export function subFloor() {
  return dialTop(D.subX) - D.subSink;
}

/**
 * A pusher's axis: side +1 is the start/stop pusher at 2 o'clock, -1 the reset pusher at 4 o'clock.
 * Returns { dir: [x, y, 0] (unit, pointing out), at(r): the point [x, y, z] at distance r along it from the centre }.
 */
export function pusherAxis(side) {
  const a = D.pusherDeg * DEG * side, dir = [Math.cos(a), Math.sin(a), 0];
  return { dir, at: (r) => [dir[0] * r, dir[1] * r, D.pusherZ] };
}

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs((D.glassTop - D.backZ) - 14.4) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 14.4`);
  need(Math.abs(flankX(0) - D.caseR) < 0.02, `the flank is ${flankX(0).toFixed(3)} at 3 o'clock, not ${D.caseR}`);
  for (let y = 0; y <= 11; y += 0.5) need(flankX(y) <= Math.sqrt(D.bezelR * D.bezelR - y * y) + 0.12, `the case stands out from under the bezel at y ${y}`);
  need(Math.abs(flankX(D.lugTipY) - D.lugTipX) < 0.05 && D.lugTipX - D.lugGap / 2 >= 2.4, 'the lug is too narrow at its tip');
  need(lugTop(D.lugTipY) - lugUnder(D.lugTipY) >= 2.5, 'the lug tip is thinner than 2.5 mm');
  need(D.bezelZ0 > D.caseTop + 0.02, 'the bezel does not clear the case top');
  need(D.crownZ + D.crownR < D.bezelZ0 - 0.2 && D.crownZ - D.crownR > 0, 'the crown does not fit the flank');
  need(D.pusherZ + D.collarR < D.bezelZ0 - 0.2 && D.pusherZ - D.collarR > 0, 'a pusher does not fit the flank');
  const side = Math.sin(D.pusherDeg * DEG) * D.pusherR0 - D.collarR - D.crownR;
  need(side >= 2, `only ${side.toFixed(2)} mm between a pusher's collar and the crown`);
  need(D.pusherR0 < D.pusherR1 && D.pusherR1 < D.pusherR2 && D.buttonR < D.collarR, 'the pusher is out of order');
  need(D.pusherR2 - D.pusherR1 > D.pusherTravel + 0.3, 'the button would sink out of sight when pressed');
  need(D.insertR1 < D.rimR && D.insertZ1 < D.rimZ, 'the insert does not tuck under the rim');
  need(D.glassR < D.bezelInnerR + 1e-9 && D.glassR < D.insertR0, 'the crystal is wider than the bezel opening');
  need(D.glassEdgeZ - D.insertZ0 >= 0.5 && D.glassTop > D.glassEdgeZ, 'the crystal does not stand proud of the insert');
  need(D.rehautZ < D.seatZ + 1e-9 && D.seatZ < D.insertZ0, 'rehaut, seat and insert are out of order');
  need(D.dialR < D.rehautR && D.rehautR <= D.seatR0 && D.seatR0 < D.glassR, 'dial, rehaut, seat and crystal radii are out of order');
  need(D.subX - D.subR > 2.5 && D.subX + D.subR < D.markerR + 0.4, 'a sub-dial is out of place');
  need(D.subCapZ > D.subHandZ && D.subHandZ - D.handThick > subFloor() + 0.15, 'a sub-dial hand does not clear its floor');
  need(D.hourZ - D.handThick >= D.subCapZ + 0.15, 'the hour hand does not clear the sub-dial hands');
  need(D.hourZ - D.handThick >= dialTop(D.markerR) + D.markerRise + 0.1, 'the hour hand does not clear the markers');
  const z = [D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
  for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.2, 'two hands are closer than 0.2 mm');
  need((D.glassTop - D.glassThick) - D.capZ >= 0.5, 'under 0.5 mm between the hands and the crystal');
  need(D.minuteLen < D.trackR1 && D.secondsLen < D.trackR1 && D.hourLen < D.markerR, 'a hand is too long');
  need(Math.abs(D.dateY) + D.dateH / 2 < D.trackHour && Math.abs(D.dateY) - D.dateH / 2 > D.subR, 'the date window is out of place');
  return bad;
}
