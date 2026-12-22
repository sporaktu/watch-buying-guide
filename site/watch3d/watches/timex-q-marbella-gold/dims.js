// Shared dimensions of the Q Timex Marbella 34 mm in gold-tone (ref. TW2Y82000), mm.
// Sources: research/watch3d/timex-q-marbella-gold.md. [M] maker, [P] press or shop, [R] read off a picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Overall: 34.0 across the bezel [M], 9.0 from the back to the crystal [P], 42 from end to end [R].
// Where two parts meet, the figure on the seam is here and neither part invents its own. No three.js: node loads this.
//
// The case is one angular body without separate lugs. From above, two straight flanks close towards 12 and 6 and are
// rounded into each other at 3 and 9. Its flat top is creased straight across at creaseY, and slopes from there at 41
// degrees to an end face as thick as the bracelet. The bracelet's first centre piece sits in a notch in that slope.

export const D = {
  // --- mid-case (case.js) ---
  flankV: 18.35,        // [R] where the two straight flanks of one side would meet, at y = 0...
  flankK: 0.385,        // [R] ...and how much each closes per mm
  flankR: 20.0,         // [R] the round that joins them; flankX() is the whole outline
  caseTop: 4.55,        // [R] the flat top under the bezel
  creaseY: 17.25,       // [R] the crease across the top
  slope: 41,            // [R] degrees: the end falls away at this angle
  endY: 20.95,          // [R] upper edge of the end face, 41.9 end to end
  endT: 2.9,            // [R] the end face is square to the slope and this deep
  underY: 17.0,         // [R] the underside is flat (z 0) out to here, then falls to the end face's lower edge
  cutTopX: 11.0, cutTopY: 17.25,   // [R] the polished cut corner between slope and flank: its edge on the slope, at the crease...
  cutEndX: 9.65,        // [R] ...and at the end
  cutFlankY: 16.3,      // [R] its edge on the flank starts here at the top...
  cutFlankDrop: 0.8,    // [R] ...and is this much lower than the slope at the end
  notchHalf: 6.06,      // [R] the notch in each slope for the first centre piece: half its width...
  notchDeep: 2.51,      // [R] ...and how far it reaches in from the end face, along the slope; it goes right through
  openR: 15.15,         // [R] round opening in the underside for the back
  boreR: 13.3,          // [E] hole for dial and movement, from the back up to the top
  // --- crown (case.js) ---
  crownX0: 17.15,       // [R] the inner face of the six-sided nut
  crownX1: 19.05,       // [R] its outer face
  crownFlat: 4.75,      // [R] across the flats; a corner points up (+Z) and one down
  crownZ: 2.35,         // [R] height of its axis, the middle of the flank
  crownEndR: 1.9,       // [R] the round end with the Q...
  crownEndX: 19.6,      // [R] ...stands out to here
  // --- bezel, bolts, crystal (bezel.js): everything above the case top ---
  bezelZ0: 4.59,        // [E] underside, 0.04 above the case top
  bezelR: 17.0,         // [M] 34.0 across
  bezelSkirtZ: 5.4,     // [R] top of the plain upright skirt, foot of the bevel
  bezelTopR: 16.05,     // [R] the bevel ends here...
  bezelTop: 7.05,       // [R] ...at the flat, circular-brushed top
  bezelR0: 13.2,        // [R] its inner edge
  facetA0: 47.1, facetA1: 64.8, facetApex: 57.4,  // [R] degrees from 3 o'clock: a flat triangle cut in the bevel, corners at its foot...
  facetApexR: 16.28,    // [R] ...and one near its top; mirrored to all four quarters
  boltR: 14.45,         // [R] centres of the four bolts, at 30, 150, 210 and 330 degrees
  boltHoleR: 1.09,      // [R] round recess
  boltHeadR: 0.9,       // [R] round stud, over its cut edge; its flat face is 0.77
  glassR: 13.1,         // [R]
  glassTop: 7.7,        // [R] flat crystal, 0.65 above the bezel; 9.0 above the back
  glassUnder: 6.6,      // [E]
  // --- dial and ring (dial.js) ---
  dialZ: 4.8,           // [R] 2.25 below the bezel: a camera fitted to the angled photograph gives 4.7 to 5.1, the front render's scales 4.65
  dialR: 11.5,          // [R] the grooved field; the ring's inner edge lies over it at 11.45
  ringR0: 11.45, ringZ0: 4.92,     // [R] [R] the sloping ring round the dial, inner edge...
  ringR1: 13.12, ringZ1: 6.08,     // [R] [R] ...and outer edge, under the bezel
  tickR0: 11.65, tickR1: 12.85, tickW: 0.165,     // [R] minute strokes
  tickShortR0: 12.25, tickShortR1: 12.75,         // [R] the two beside 12
  squareR: 12.57, squareS: 0.45,   // [R] a square at every hour
  markerR0: 8.7, markerR1: 12.1, markerW: 1.07,   // [R]
  markerLumeR0: 9.0, markerLumeR1: 11.75, markerLumeW: 0.46, // [R]
  marker12X: 0.68, marker12W: 1.1, marker12LumeW: 0.39,      // [R] the double one: centre lines, width, lume
  markerTop: 5.4,       // [R] level with the ring where they meet it
  grooveP: 1.753,       // [R] pitch of the grooves
  grooveY0: 0.65,       // [R] one lies this far below the centre
  grooveW: 0.41,        // [R] the slope under each sharp line
  // --- hands (hands.js): height of each hand's top ---
  hourZ: 5.45, minuteZ: 5.8, secondsZ: 6.12, capZ: 6.32,     // [E] but the cap's: 6.1 to 6.3 [R]; each about 0.18 thick
  hourLen: 7.63, hourW: 0.68, hourLume0: 1.5, hourLume1: 7.15,             // [R]
  minuteLen: 11.33, minuteW: 0.7, minuteLume0: 1.75, minuteLume1: 11.0,    // [R]
  secondsLen: 11.1, secondsW: 0.12,                                        // [R] the plain needle
  batonLen: 4.38, batonW: 0.59, batonLume0: 1.55, batonLume1: 4.1,         // [R] the lume-filled baton opposite it
  hubR: 0.95, capR: 0.71,          // [R]
  // --- back (back.js): everything below z 0 inside openR ---
  backZ: -1.3,          // [E] its flat face
  backR: 15.05,         // [R] outer edge of the polished ring
  backFieldR: 13.65,    // [R] the plain engraved field inside it
};

const RAD = Math.PI / 180, TAN = Math.tan(D.slope * RAD), COS = Math.cos(D.slope * RAD), SIN = Math.sin(D.slope * RAD);
const flankT = D.flankR * Math.sin(Math.atan(D.flankK));                  // the round meets the straight flank at this y
const flankC = D.flankV - D.flankR / Math.cos(Math.atan(D.flankK));       // and its centre lies here on the 3-9 line

/** Outer edge of the case seen from above, as a positive x at y: a round at 3 and 9, then a straight line tangent to it. */
export function flankX(y) {
  const a = Math.abs(y);
  return a < flankT ? flankC + Math.sqrt(D.flankR * D.flankR - a * a) : D.flankV - D.flankK * a;
}

/** Top of the case at y: flat, then the sloping end. */
export function topZ(y) { return D.caseTop - TAN * Math.max(0, Math.abs(y) - D.creaseY); }

/** The end face, square to the slope: [y, z] at depth t below its upper edge (0 to endT). */
export function endFace(t) { return [D.endY - SIN * t, topZ(D.endY) - COS * t]; }

/** Underside of the case at y, on its way from the flat to the end face's lower edge. */
export function underZ(y) {
  const [y1, z1] = endFace(D.endT), a = Math.abs(y);
  return a <= D.underY ? 0 : z1 * Math.min(1, (a - D.underY) / (y1 - D.underY));
}

/** Outer foot of the bezel at angle a (degrees from 3 o'clock): round, but straight across each facet. */
export function bezelFoot(a, r = D.bezelR) {
  let q = Math.abs(((a % 180) + 180) % 180); if (q > 90) q = 180 - q;
  if (q <= D.facetA0 || q >= D.facetA1) return r;
  const half = (D.facetA1 - D.facetA0) / 2, mid = (D.facetA1 + D.facetA0) / 2;
  return r * Math.cos(half * RAD) / Math.cos((q - mid) * RAD);
}

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  const [lowY, lowZ] = endFace(D.endT);
  need(Math.abs(D.bezelR * 2 - 34) < 0.01, `the bezel is ${(D.bezelR * 2).toFixed(2)} across, not 34`);
  need(Math.abs(D.glassTop - D.backZ - 9) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 9.0`);
  need(Math.abs(D.endY * 2 - 42) < 0.3, `end to end is ${(D.endY * 2).toFixed(1)}, not 42`);
  need(flankX(0) < D.bezelR + 0.01 && flankX(0) > D.bezelR - 0.3, `the flank at 3 o'clock is at ${flankX(0).toFixed(2)}`);
  need(Math.abs(flankX(flankT - 1e-6) - flankX(flankT + 1e-6)) < 1e-3, 'the flank has a step where its round ends');
  need(D.cutTopX < flankX(D.creaseY) - 0.3 && D.cutEndX < flankX(D.endY) - 0.3, 'the cut corner is not inside the flank');
  need(flankX(D.endY) > 10.1, 'the case is narrower at its end than the bracelet');
  need(lowZ < -0.3 && lowZ > D.backZ && lowY > D.openR + 2, `the end face ends at y ${lowY.toFixed(2)}, z ${lowZ.toFixed(2)}`);
  need(D.endY - D.notchDeep * COS > D.creaseY + 1 && D.notchHalf < D.cutEndX - 2, 'the notch leaves the slope');
  need(D.openR < flankX(0) - 1 && D.backR < D.openR && D.backFieldR < D.backR && D.boreR < D.openR, 'the back and its opening are out of order');
  need(D.bezelZ0 > D.caseTop + 0.02 && D.bezelZ0 < D.bezelSkirtZ && D.bezelSkirtZ < D.bezelTop, 'the bezel heights are out of order');
  need(D.bezelR0 < D.bezelTopR && D.bezelTopR < D.facetApexR && D.facetApexR < D.bezelR, 'the bezel radii are out of order');
  need(D.facetA0 < D.facetApex && D.facetApex < D.facetA1, 'the facet is out of order');
  need(D.boltR + D.boltHoleR < D.bezelTopR && D.boltR - D.boltHoleR > D.bezelR0, 'a bolt leaves the brushed top');
  need(D.crownX0 > D.bezelR + 0.1 && D.crownX0 > flankX(0) + 0.1 && D.crownX1 > D.crownX0 && D.crownEndX > D.crownX1, 'the crown runs into the case or the bezel');
  need(D.crownZ + D.crownFlat / Math.sqrt(3) < D.bezelSkirtZ && D.crownZ - D.crownFlat / Math.sqrt(3) > D.backZ, 'the crown is taller than the case');
  need(D.glassR < D.bezelR0 && D.glassTop > D.bezelTop + 0.2, 'the crystal is too wide, or below the bezel');
  need(D.dialZ < D.ringZ0 && D.ringZ0 < D.ringZ1 && D.ringZ1 < D.glassUnder && D.ringR0 < D.dialR && D.dialR < D.ringR1 && D.ringR1 < D.boreR, 'dial, ring and crystal are out of order');
  need(D.tickR0 > D.ringR0 && D.tickR1 < D.ringR1 && D.squareR + D.squareS / 2 < D.ringR1 && D.squareR - D.squareS / 2 > D.markerR1, 'the minute track leaves the ring, or runs into the markers');
  need(D.markerLumeR0 > D.markerR0 && D.markerLumeR1 < D.markerR1 && D.markerLumeW < D.markerW, 'the lume leaves its marker');
  need(D.marker12X * 2 > D.marker12W + 0.1, 'the two markers at 12 touch');
  need(D.hourLen < D.markerR0 && D.minuteLen < D.ringR0 + 0.1 && D.secondsLen < D.ringR0, 'a hand is longer than it may be');
  need(D.markerTop <= D.minuteZ - 0.35, 'the minute hand does not clear the markers');
  const z = [D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
  for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.19, 'two hands are closer than 0.2 mm');
  need(D.glassUnder - D.capZ >= 0.2, 'under 0.2 mm between the hands and the crystal');
  return bad;
}
