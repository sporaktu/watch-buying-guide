// Shared dimensions of the Universal Genève Polerouter Date in steel, ref. UGPO002, mm. Where each figure comes from:
// research/watch3d/ug-polerouter.md. Marks: [M] the maker's, [P] press, [R] read off a named picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// No true side view of this watch was found, so every split of the 9.5 mm height is an estimate.
// No three.js here: node loads this file to run checkDims().
export const D = {
  // --- mid-case, lugs, crown (case.js) ---
  caseR: 19.5,          // [M] 39.0 across the flanks; the plan outline is flankX() below
  caseTop: 4.6,         // [E] the shoulder under the bezel
  seatR: 18.8,          // [E] inside this radius the case top is sunk for the bezel...
  seatZ: 4.35,          // [E] ...to here
  lugGap: 20,           // [P] between the lugs' inner faces
  wallY: 16.6,          // [E] the case wall between the lugs, hidden under the bezel's edge
  lugTipY: 23.8,        // [M] 47.6 tip to tip
  lugRootY: 11.5,       // [E] the lug's top starts to fall here
  lugDrop: 4.5,         // [E] how far it has fallen at the tip
  lugLean: 0.7,         // [E] the outer edge of a lug's top lies this much below its inner edge
  lugTipUnder: -1.9,    // [E] underside of the lug at its tip
  flankLow: 0.35,       // [E] the flank's lower edge at 3 o'clock
  crownZ: 2.3,          // [E] the crown's axis; it points along +X, no guards
  crownR: 3.1,          // [R] 6.2 across the flutes
  crownX0: 19.65,       // [R]
  crownX1: 22.54,       // [R] top of the domed end
  // --- case back (back.js): everything below z = 0 inside backRingR ---
  backRingR: 19.2,      // [P] its flange, from films of real watches (back.js)
  backGlassR: 15.7,     // [P] the sapphire, from the same films
  backGlassZ: -1.45,    // [E] its inner face
  backZ: -2.0,          // [E] the lowest point
  // --- movement (movement.js), seen from the back with 12 up and the crown on the left ---
  moveR: 16.0,          // [M] 32 mm
  moveZ0: -1.2,         // [E] its lowest part, the rotor
  moveZ1: 2.6,          // [M] 3.8 mm high
  rotorX: 3.48,         // [P] the rotor's axis, x to the right and y to 12 as the back is seen
  rotorY: 2.36,         // [P]
  rotorR: 11.43,        // [P] these two and the axis with the press picture's own tilt of 18 degrees taken out, from the movement's middle (plan.js)
  rotorHole: 11.8,      // [P] the opening cut round it in the bridges
  // --- bezel (bezel.js) ---
  bezelZ0: 4.4,         // [E]
  bezelR: 18.95,        // [R] outer edge
  bezelFaceR1: 18.55,   // [R] polished face, outer edge...
  bezelFaceR0: 17.0,    // [R] ...and inner edge
  bezelTop: 6.2,        // [E]
  bezelInnerR: 16.7,    // [R]
  // --- crystal (bezel.js) ---
  glassR: 16.65,        // [R]
  glassTop: 7.5,        // [M] 9.5 over all: top of the dome's middle
  glassEdgeZ: 6.55,     // [E] top of its upright edge
  glassUnder: 6.35,     // [E] under the middle of the dome
  // --- dial (dial.js) ---
  dialZ: 3.9,           // [E] top of the blue disc's middle
  dialDrop: 0.18,       // [E] how far its rim lies below the middle
  dialStepR: 10.2,      // [R] where the middle turns down toward the rim
  dialR: 12.45,         // [R] blue disc
  trackR: 12.05,        // [R] hour dots; the minute strokes lie on the same circle
  dotR: 0.32,           // [R]
  ringZ0: 3.95,         // [E] ribbed ring, inner edge...
  ringZ1: 4.95,         // [E] ...and outer edge, under the crystal
  ringR1: 16.4,         // [E]
  ribs: 300,            // [R] counted by Fourier peak
  markerR0: 12.55,      // [R]
  markerR1: 15.6,       // [R]
  markerTop: 5.25,      // [E]
  dateR0: 10.35,        // [R] date frame, inner end...
  dateR1: 14.77,        // [R] ...and outer end
  dateHalfDeg: 8.4,     // [R] its radial sides lie this far either side of 3: 8.84 and 8.53 above, 8.05 and 7.95 below
  dateOpen0: 10.8,      // [R] its opening
  dateOpen1: 13.9,      // [R]
  dateTop: 4.75,        // [E] top of the frame
  dateDiscZ: 3.55,      // [E]
  // --- hands (hands.js): height of each hand's ridge, and its length ---
  hourZ: 5.1, minuteZ: 5.45, secondsZ: 5.75, capZ: 6.05,   // [E]
  hourLen: 8.0,         // [R]
  minuteLen: 12.2,      // [R]
  secondsLen: 11.7,     // [R]
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const LUG_POWER = 1.75;   // [E]

/** Height of the lug's inner top edge at |y|. Past the tip it runs on straight, as the end link and first link do. */
export function lugTop(y) {
  const t = Math.max(0, (Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return D.caseTop - D.lugDrop * (t <= 1 ? t ** LUG_POWER : 1 + LUG_POWER * (t - 1));
}

/** Slope dz/d|y| of that edge. */
export function lugSlope(y) {
  const t = clamp01((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return -(D.lugDrop * LUG_POWER / (D.lugTipY - D.lugRootY)) * t ** (LUG_POWER - 1);
}

/** A point `depth` below the lug-top curve at y > 0, square to it. Returns [y, z]. */
export function underLugTop(y, depth) {
  const s = lugSlope(y), l = Math.hypot(1, s);
  return [y + (s / l) * depth, lugTop(y) - depth / l];
}

/** The underside of a lug, and the flank's lower edge, at |y|. */
export function lugUnder(y) {
  const u = Math.max(0, (Math.abs(y) - 11) / (D.lugTipY - 11));
  return D.flankLow + (D.lugTipUnder - D.flankLow) * u ** 1.8;
}

/** Outer edge of the case from above, a positive x at y. [R] within 0.25 mm at five heights of the front picture. */
export function flankX(y) {
  return D.caseR - 0.405 * (Math.hypot(y, 7.3) - 7.3);
}

/** Returns a list of failures, empty when every check holds. */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  const rising = (list, what) => { for (let i = 1; i < list.length; i++) if (!(list[i] > list[i - 1])) { bad.push(`${what} out of order at ${list[i]}`); return; } };
  need(Math.abs(D.glassTop - D.backZ - 9.5) < 0.02, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 9.50`);
  need(Math.abs(2 * D.lugTipY - 47.6) < 0.02, `lug to lug is ${(2 * D.lugTipY).toFixed(2)}, not 47.60`);
  need(Math.abs(2 * flankX(0) - 39) < 0.02, `the case is ${(2 * flankX(0)).toFixed(2)} across, not 39.00`);
  need(Math.abs(D.moveZ1 - D.moveZ0 - 3.8) < 0.01, 'the movement is not 3.8 high');
  need(D.rotorR < D.rotorHole - 0.1, 'the rotor does not fit the opening in the bridges');
  need(Math.hypot(D.rotorX, D.rotorY) + D.rotorR <= D.moveR, 'the rotor sweeps past the edge of the movement');
  rising([D.backZ, D.backGlassZ, D.moveZ0, D.moveZ1, D.dateDiscZ, D.dialZ - D.dialDrop, D.dialZ, D.ringZ1], 'back, movement and dial heights');
  rising([D.seatZ, D.bezelZ0, D.bezelTop, D.glassEdgeZ, D.glassTop], 'bezel and crystal heights');
  rising([D.dialStepR, D.trackR, D.dialR, D.markerR0, D.markerR1, D.ringR1, D.glassR, D.bezelInnerR, D.bezelFaceR0, D.bezelFaceR1, D.bezelR, D.caseR], 'radii from dial to case');
  rising([D.dateR0, D.dateOpen0, D.dateOpen1, D.dateR1], 'date frame radii');
  rising([D.backGlassR, D.moveR, D.backRingR], 'case back radii');
  need(Math.hypot(D.rotorX, D.rotorY) + D.rotorR < D.backGlassR, 'the rotor sweeps past the edge of the back glass');
  need(D.markerTop <= D.glassUnder - 0.5, 'the markers reach the crystal');
  need(D.dateTop <= D.minuteZ - 0.4, 'the minute hand meets the date frame');
  need(D.hourLen < D.dateR0, 'the hour hand reaches the date frame');
  const z = [D.dialZ + 0.7, D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
  for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.25, `hands closer than 0.25 mm at ${z[i]}`);
  need(D.glassUnder - D.capZ >= 0.25, 'under 0.25 mm between the hands and the crystal');
  need(D.minuteLen < D.dialR && D.secondsLen < D.dialR, 'a hand is longer than the blue disc');
  need(D.crownZ + D.crownR < D.bezelTop && D.crownZ - D.crownR > D.backZ, 'the crown is not between the bezel and the back');
  need(D.crownX0 > D.caseR, 'the crown touches the flank');
  for (let y = 0; y <= D.lugRootY; y += 0.25) if (Math.hypot(flankX(y), y) < D.bezelR + 0.3) { bad.push(`the case has no rim outside the bezel at y ${y}`); break; }
  need(Math.hypot(D.lugGap / 2, D.wallY) > D.bezelR, 'the wall between the lugs stands inside the bezel');
  need(flankX(D.lugTipY) > D.lugGap / 2 + 1.8, 'the lug is too narrow at its tip');
  need(lugTop(D.lugTipY) - D.lugLean - lugUnder(D.lugTipY) >= 1.2, 'the lug tip is too thin');
  return bad;
}
