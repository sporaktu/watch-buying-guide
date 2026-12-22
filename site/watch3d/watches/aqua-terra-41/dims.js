// Shared dimensions of the Omega Seamaster Aqua Terra 150M 41 mm model (ref. 220.10.41.21.02.005), mm.
// Marks: [M] the maker's figure, [P] press, [R] read off a named picture (research/watch3d/aqua-terra-41.md), [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case's flank at 3 o'clock.
// Seen from the back with 12 up the crown is on the LEFT and AQUA TERRA stands upright at 12.
//
// Every part file reads its sizes from here, so that parts built apart meet. Where two parts meet, the figure on the
// seam is here and neither part invents its own.

export const D = {
  // --- mid-case, twisted lugs, crown (case.js) ---
  caseR: 20.5,          // [M] 41 across, at 3 and 9 o'clock; the plan outline is flankX() below
  caseTop: 5.7,         // [R] top of the mid-case, where the bezel sits (side views: flank 5.2 to 5.8 high)
  lugGap: 20,           // [M] between the lugs' inner faces, x = +-10
  wallY: 18.6,          // [E] the case wall between the lugs; hidden under the bezel and over the back's ring
  lugTipY: 23.955,      // [M] the lug's inner tip corner: 47.91 tip to tip
  lugTipOuterY: 22.8,   // [R] its outer tip corner: the end is cut slanting (press2-omega-sib01002-portrait-4, 140 px/mm)
  lugTipOuterX: 12.65,  // [R]
  lugBevelY: 21.7,      // [R] the end's polished bevel starts near here at the outer side, 22.4 at the inner (case.js builds it)
  lugTipUnder: -1.7,    // [R] underside of the lug at its tip
  crownZ: 2.75,         // [R] crown axis height; the crown points along +X. No crown guards
  crownX0: 20.95,       // [E] the crown's inner end (a tube closes the gap to the flank)
  crownX1: 23.5,        // [R] its end face, which carries the raised omega (to 23.7)
  crownR0: 3.0,         // [R] conical: 6.0 across at the case...
  crownR1: 3.2,         // [R] ...6.4 across near its outer end, then a chamfer down to the end disc
  crownFaceR: 2.6,      // [R] the end disc
  crownLobes: 10,       // [R] counted on Fratello's side view: one lobe every 36 degrees
  // --- case back (back.js): everything below the case at r <= backR ---
  backR: 19.6,          // [R] widest, at the case
  backScallopR: 18.1,   // [R] where the polished, scalloped edge meets the flat brushed ring
  backScallops: 16,     // [R] counted on the unrolled back picture: one every 22.5 degrees, one of them at 12
  backRingZ: -2.65,     // [R] the flat brushed ring with the engraving
  backGlassR: 15.9,     // [R] the sapphire's edge, inside a thin polished line
  backGlassZ: -2.8,     // [R] its outer face: the lowest point of the watch
  backGlassUnder: -1.95, // [E] its inner face
  backWallR: 14.75,     // [R] the dark inner wall round the movement
  // --- the movement (movement.js): calibre 8900 ---
  movementR: 14.4,      // [R] what shows inside the back's wall ([P] 29 across, 14.5)
  rotorZ: -1.55,        // [E] the rotor's outer face, 0.4 inside the glass
  bridgeZ: -0.75,       // [E] the bridges' faces
  plateZ: 0.1,          // [E] the main plate's face, seen in the openings
  // --- bezel and crystal (bezel.js): everything above the case top ---
  bezelZ0: 5.74,        // [E] its underside, 0.04 above the case top
  bezelBaseR: 19.45,    // [E] at its underside, a fine shadow line above the case
  bezelR: 19.84,        // [R] widest, at bezelEdgeZ
  bezelEdgeZ: 6.7,      // [R] top of its short upright wall; the broad polished slope starts here
  bezelLipR: 17.75,     // [R] the slope's inner end
  bezelTop: 8.75,       // [R]
  bezelInnerR: 17.5,    // [R] inner wall, beside the crystal
  glassR: 17.44,        // [E] 0.06 inside the bezel's wall
  glassEdgeTop: 9.05,   // [E] top of the crystal's upright edge, 0.3 proud of the bezel
  glassTop: 10.46,      // apex of the dome: 13.26 [M] above the back's glass
  glassUnder: 8.35,     // [E] underside at its edge
  glassUnderTop: 9.4,   // [E] underside at the centre
  // --- dial, applied markers, minute ring and rehaut (dial.js) ---
  dialZ: 6.25,          // [R] the teak field
  ringZ: 6.36,          // [E] the minute ring stands a step above it
  dialR: 14.45,         // [R] the teak field's edge, a fine groove
  ringR: 16.15,         // [R] the minute ring's outer edge, where the rehaut starts
  rehautR: 17.1,        // [R] the rehaut's top edge...
  rehautZ: 8.2,         // [E] ...at this height, under the crystal's edge
  teakPitch: 0.944,     // [R] one line every 0.944; every third is a wide groove (73.1 px at 25.8 px/mm)
  teakWide: 0.31,       // [R] width of a wide groove
  teakFine: 0.08,       // [R] and of a fine line
  markerR0: 9.75,       // [R] hour markers, inner end, 0.67 wide
  markerR1: 14.35,      // [R] outer end, 1.85 wide
  markerTop: 6.75,      // [R] their top, 0.5 above the field
  // --- hands (hands.js): heights of each hand's top face, in the order they are stacked ---
  hourZ: 7.08,          // [E] these four: 0.1 of air between hands, 0.4 under the crystal
  minuteZ: 7.42,        // [E]
  secondsZ: 7.72,       // [E]
  capZ: 7.95,           // [E] top of the seconds hand's hub
  hourLen: 9.2, hourTail: 2.05,           // [R]
  minuteLen: 14.0, minuteTail: 2.05,      // [R] its arrow head is 2.98 long and 2.28 wide
  secondsLen: 15.5, secondsTail: 4.6,     // [R]
};

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/**
 * Outer edge of the case seen from above, as a positive x at y. Fitted to the maker's front picture within 0.07:
 * 20.5 at 3 and 9 o'clock, 19.9 at |y| 5.1, 18.95 at 8.3, 17.7 at 11.5, 16.4 at 14.7, 15.0 at 18, 12.75 at 22.6.
 */
export function flankX(y) {
  return D.caseR - 0.5375 * (Math.hypot(y, 10.5) - 10.5);
}

/**
 * Height of the case's upper ridge (the crease between the lug's two twisted facets, its outline seen from the side):
 * 5.3 at |y| 18.6, 5.0 at 19.9, 4.55 at 20.6, 3.55 at 21.8, 2.1 at 22.8 [R, both side views].
 */
export function ridgeZ(y) {
  return D.caseTop - 4.6 * Math.pow(clamp((Math.abs(y) - 13) / 10.4, 0, 1.1), 4.4);
}

/** Underside of the case and its lugs along the flank: level to |y| 15, then down to lugTipUnder at the tip. */
export function lugUnder(y) {
  return D.lugTipUnder * Math.pow(clamp((Math.abs(y) - 15) / (D.lugTipY - 15)), 1.6);
}

const END = { y0: 17.5, z0: 4.95, m0: -0.35, y1: D.lugTipY, z1: 0.6, m1: -1.19 };   // [E] slope at the tip: -50 degrees [R]
/** Height of the top of an end link between the lugs, at |y|: from under the bezel to the first joint at the lug's tip. */
export function endTop(y) {
  const h = END.y1 - END.y0, t = (Math.abs(y) - END.y0) / h;
  if (t <= 0) return END.z0 + END.m0 * t * h;
  if (t >= 1) return END.z1 + END.m1 * (t - 1) * h;
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * END.z0 + (t3 - 2 * t2 + t) * h * END.m0 + (3 * t2 - 2 * t3) * END.z1 + (t3 - t2) * h * END.m1;
}

/** Slope dz/d|y| of the end link's top. */
export function endSlope(y) {
  return (endTop(Math.abs(y) + 1e-4) - endTop(Math.abs(y) - 1e-4)) / 2e-4;
}

/** A point `depth` below the end link's top at y (y > 0), measured square to it. Returns [y, z]. */
export function underEndTop(y, depth) {
  const s = endSlope(y), l = Math.hypot(1, s);
  return [y + (s / l) * depth, endTop(y) - depth / l];
}

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  const rising = (list, what) => { for (let i = 1; i < list.length; i++) if (!(list[i] > list[i - 1])) bad.push(`${what} are out of order at ${list[i]}`); };
  need(Math.abs((D.glassTop - D.backGlassZ) - 13.26) < 0.01, `thickness is ${(D.glassTop - D.backGlassZ).toFixed(2)}, not 13.26`);
  need(Math.abs(2 * D.lugTipY - 47.91) < 0.01, `lug to lug is ${(2 * D.lugTipY).toFixed(2)}, not 47.91`);
  need(Math.abs(2 * D.caseR - 41) < 0.01, `the case is ${2 * D.caseR} across, not 41`);
  need(D.lugGap === 20, `the lugs are ${D.lugGap} apart, not 20`);
  rising([D.backGlassZ, D.backRingZ, D.backGlassUnder, D.rotorZ, D.bridgeZ, D.plateZ, D.caseTop, D.bezelZ0, D.dialZ, D.ringZ, D.markerTop, D.hourZ, D.minuteZ, D.secondsZ, D.capZ, D.rehautZ, D.glassUnder, D.bezelTop, D.glassEdgeTop, D.glassUnderTop, D.glassTop], 'the heights');
  rising([D.movementR, D.backWallR, D.backGlassR, D.backScallopR, D.backR, D.caseR], 'the back\'s radii');
  rising([D.markerR0, D.markerR1, D.dialR, D.ringR, D.rehautR, D.glassR, D.bezelInnerR, D.bezelLipR, D.bezelBaseR, D.bezelR, D.caseR, D.crownX0, D.crownX1], 'the front\'s radii');
  need(D.hourZ - D.markerTop >= 0.2, 'the hour hand does not clear the markers');
  const z = [D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
  for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.2, 'two hands are closer than 0.2');
  need(D.glassUnder - D.capZ >= 0.3, 'under 0.3 between the hands and the crystal');
  need(D.rotorZ - D.backGlassUnder >= 0.3, 'the rotor is under 0.3 from the back\'s glass');
  need(D.minuteLen < D.dialR && D.secondsLen < D.ringR, 'a hand is longer than its ring');
  need(D.crownZ - D.crownR1 > -0.6 && D.crownZ + D.crownR1 < D.bezelEdgeZ, 'the crown is not centred on the flank');
  for (let y = 0; y <= 14; y += 0.2) if (Math.hypot(flankX(y), y) < D.bezelR + 0.3) { bad.push(`the bezel overhangs the flank at y ${y.toFixed(1)}`); break; }
  need(Math.hypot(D.lugGap / 2, D.wallY) > D.backR && D.wallY < D.backR && D.wallY < D.bezelR, 'the wall between the lugs is not hidden');
  need(Math.abs(flankX(D.lugTipOuterY) - D.lugTipOuterX) < 0.25, 'the lug\'s outer tip corner is off the outline');
  for (let y = 18; y <= 22; y += 0.5) need(ridgeZ(y) > endTop(y) && ridgeZ(y) - endTop(y) < 1.4, `the lug's ridge is ${(ridgeZ(y) - endTop(y)).toFixed(2)} over the end link at y ${y}`);
  need(D.crownR1 > D.crownR0, 'the crown is not conical');
  return bad;
}
