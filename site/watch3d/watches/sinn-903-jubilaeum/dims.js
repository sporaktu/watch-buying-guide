// Shared dimensions of the Sinn 903 Ti II Jubilaeum, mm. Sources and rulers: research/watch3d/sinn-903-jubilaeum.md.
// [M] the maker's figure (or its importer's), [P] press, [R] read off a picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case's flank.
// No three.js here: node loads this file to run checkDims(), and band.js imports it.
//
// Every part file reads its sizes from here, so parts built separately meet. Where two parts meet, the figure on the
// seam is here and neither part invents its own.

export const D = {
  // --- mid-case and lugs (case.js) ---
  bandR: 19.85,         // [R] the flank, a plain satin cylinder from z = 0 to bandTop (39.7 across on the side picture)
  bandTop: 4.9,         // [R] 4.6 on the maker's side render, 5.3 on the side photograph
  underR: 18.6,         // [R] below the flank a polished cove runs in to this radius...
  underZ: -1.0,         // [R] ...at this height, where the case back's edge begins
  lugGap: 22.0,         // [M] between the lugs' inner faces, x = +-11
  lugTipY: 24.25,       // [M] 48.5 tip to tip, at the inner corner of each lug
  lugCornerY: 22.7,     // [R] the tip is cut off at a slant: its outer corner stops 1.55 short of its inner one
  lugRootY: 12.0,       // [R] the lug's top leaves the flank's top edge here and falls almost straight to the tip
  lugTipTop: 0.7,      // [R] side render: top of the lug at its tip
  lugTipUnder: -3.5,     // [R] side render: underside of the lug at its tip; the end face is upright and 4 tall
  barY: 21.7,           // [E] spring bar axis: the bracelet's first link turns on it too
  barZ: 0.1,            // [E]
  barR: 0.9,            // [E]
  // --- outer bezel (bezel.js): 60 flutes, turns, and carries the slide-rule ring round with it ---
  bezelZ0: 5.05,        // [R] a dark hairline over the flank, then the bezel's satin wall
  bezelTop: 8.6,       // [R] its top edge: the wall is 3.55 tall (3.35 on the photograph, 3.7 on the render)
  bezelR: 20.5,         // [M] 41.0 across the flutes' tips
  flutes: 60,           // [R] counted on both front pictures: tips 6.0 degrees apart
  fluteDepth: 0.465,    // [R] circles fitted to the tips and the hollows of the front render; each flute runs out at fluteZ0
  fluteZ0: 5.5,        // [R] the flutes' pointed lower ends
  bezelInnerR: 19.65,    // [R] front render: the polished top slopes in to here, a dark line, then the crystal
  bezelLipZ: 8.8,      // [E] height of the polished top at its inner edge
  // --- crystal (bezel.js): sapphire, slightly domed ---
  glassR: 19.55,         // [R] front render
  glassEdgeZ: 9.3,     // [R] its short upright edge ends here in a small chamfer...
  glassTop: 10.55,       // [E] ...and the dome tops out here: 14.5 thick over all [M]
  glassThick: 1.9,      // [E]
  // --- slide-rule ring (bezel.js): titanium, sloped like a dish, turns with the bezel ---
  flangeR0: 16.3,      // [R] front render: its lower edge, over the dial's rim...
  flangeZ0: 6.02,       // [E] ...this high (0.12 over the dial)
  flangeR1: 19.15,      // [R] front render: its upper edge...
  flangeZ1: 7.3,       // [E] ...this high: a slope of 24 degrees
  // --- crown (case.js) on the 3 o'clock axis; screw-down [P] ---
  crownZ: 2.2,         // [R] side render: a little under the middle of the flank
  crownR: 2.97,          // [R] 5.94 across the teeth on the front, back and side renders
  crownX0: 20.5,        // [R] the toothed body from here...
  crownX1: 23.4,        // [R] ...to here, then a polished dome with a raised S
  crownCapX: 24.6,      // [R] front render: top of the dome
  crownTeeth: 24,       // [R] counted on the unrolled side render
  // --- pushers (case.js) on radial axes 30 degrees above and below 3 o'clock ---
  pusherDeg: 30.0,      // [R] front and back renders, about the bezel's fitted centre
  pusherZ: 2.2,        // [R] side render
  pusherStemR: 1.45,    // [R] 1.42 on the front render, 1.48 on the back
  pusherCapR: 2.0,     // [R] 2.09 on the side render, 1.95 on the photograph
  pusherCap0: 21.9,     // [R] the cap's underside, from the watch's axis...
  pusherCap1: 24.7,     // [R] ...and its flat end: 24.77, 24.67 and 24.6 on the front, back and side renders
  pusherTravel: 0.6,    // [E]
  // --- case back (back.js): everything below underZ ---
  backR: 19.15,         // [R] 38.2 to 38.6 across on the two back pictures
  backEdgeZ: -2.25,    // [R] both side pictures: foot of its satin edge, 1.26 tall; from here the engraved ring slopes in to the window
  backRingZ: -3.85,     // [R] side render: the ring's inner edge
  backRingR0: 14.75,    // [R] a narrow polished step between the ring and the glass
  backGlassR: 14.45,    // [R] the window
  backZ: -3.95,          // [E] the glass's face, the lowest point: backZ to glassTop is 14.5 [M]
  backGlassThick: 1.0,  // [E]
  // --- movement (movement.js): La Joux-Perret L112 ---
  movementR: 15.2,      // [M] 30.4 across
  movementTopZ: 5.45,   // [E] its dial side, under the dial's plate
  bridgeZ: -1.35,       // [E] face of the automatic bridge
  rotorZ: -2.45,        // [E] the rotor's lowest point: 7.9 thick over all [M]
  // --- dial (dial.js) ---
  dialZ: 5.9,           // [E] the dial's flat face
  dialR: 16.7,          // [E] its rim, under the slide-rule ring
  dialSeenR: 16.3,      // [R] front render
  ringR: 14.19,         // [R] 14.18 fitted on the front render, 14.17 on the studio photograph: the fine white circle inside the slide rule
  subX: 8.3,            // [R] centres of the sub-dials at 9 (-x) and 3 (+x)
  subY: -8.07,           // [R] centre of the sub-dial at 6
  subR: 4.34,           // [R]
  subDrop: 0.15,        // [E] the silver discs lie this far below the dial's face
  markerTop: 6.55,      // [E] top of the solid lume bars and the 12
  // --- hands (hands.js): height of each hand's top face ---
  subHandZ: 6.25,       // [E] three black hands...
  subCapZ: 6.4,         // [E] ...and the tops of their hubs
  hourZ: 7.1,           // [E]
  minuteZ: 7.55,        // [E]
  chronoZ: 7.9,         // [E]
  capZ: 8.15,           // [E] top of the centre pin
  hourLen: 8.1,         // [R] 8.10 and 8.12 on the same two pictures
  minuteLen: 12.15,     // [R] 227 px
  chronoLen: 12.65,      // [R] 239 px, to the point of the red arrow
  chronoTail: 4.0,      // [R]
  subHandLen: 3.92,     // [R]
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** Height of a lug's top at a distance |y| from the centre: the flank's top edge to lugRootY, then a slight arch down. */
export function lugTop(y) {
  const t = clamp01((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return D.bandTop - (D.bandTop - D.lugTipTop) * Math.pow(t, 1.3);   // [R] side render: 4.3, 3.1 and 1.65 at y 14.7, 18.6 and 22
}

/** Slope dz/d|y| of the lug's top. */
export function lugSlope(y) {
  const L = D.lugTipY - D.lugRootY, t = clamp01((Math.abs(y) - D.lugRootY) / L);
  return -((D.bandTop - D.lugTipTop) * 1.3 / L) * Math.pow(t, 0.3);
}

// Underside of a lug, [|y|, z]: level with the flank's foot by the root, level again at the tip. [R] side render, corrected
// for its perspective.
const LUG_UNDER = [[10.6, 0], [11.7, -0.01], [12.6, -0.12], [13.6, -0.36], [14.6, -0.63], [15.6, -0.92], [16.6, -1.26], [17.5, -1.65], [18.5, -2.07], [19.5, -2.47], [20.47, -2.88], [21.44, -3.28], [22.1, -3.47], [22.8, -3.5]];

/** A smooth line through [y, z] points, held level past its ends. */
export function smoothRun(P) {
  const slope = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); });
  return (y) => {
    if (y <= P[0][0]) return P[0][1];
    if (y >= P[P.length - 1][0]) return P[P.length - 1][1];
    let i = 0;
    while (y > P[i + 1][0]) i++;
    const h = P[i + 1][0] - P[i][0], t = (y - P[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * slope[i] + (3 * t2 - 2 * t3) * P[i + 1][1] + (t3 - t2) * h * slope[i + 1];
  };
}
const underRun = smoothRun(LUG_UNDER);

/** Underside of a lug at |y|. */
export function lugUnder(y) { return underRun(Math.abs(y)); }

// The lug's outer edge seen from above, [|y|, x at the top edge, x at the foot]. The flank leans out a little toward
// the wrist. [R] back picture (orthographic) for the foot, front picture for the top.
const LUG_EDGE = [[10.6, 16.79, 16.79], [12.6, 15.55, 15.85], [15.3, 14.65, 15.15], [17.5, 14.1, 14.65], [21.3, 13.45, 14.3], [24.25, 13.05, 14.15]];

/** Outer edge of a lug seen from above, a positive x at |y|. foot: 0 at the top edge, 1 at the underside. */
export function lugOuterX(y, foot = 0) {
  const a = Math.abs(y), P = LUG_EDGE, at = (p) => p[1] + (p[2] - p[1]) * foot;
  if (a <= P[0][0]) return Math.sqrt(Math.max(0, D.bandR * D.bandR - a * a));
  for (let i = 1; i < P.length; i++) {
    if (a > P[i][0]) continue;
    const p0 = P[Math.max(0, i - 2)], p1 = P[i - 1], p2 = P[i], p3 = P[Math.min(P.length - 1, i + 1)];
    const h = p2[0] - p1[0], t = (a - p1[0]) / h, t2 = t * t, t3 = t2 * t;
    const m1 = (at(p2) - at(p0)) / ((p2[0] - p0[0]) || 1) * h, m2 = (at(p3) - at(p1)) / ((p3[0] - p1[0]) || 1) * h;
    return (2 * t3 - 3 * t2 + 1) * at(p1) + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * at(p2) + (t3 - t2) * m2;
  }
  return at(P[P.length - 1]);
}

/** Outside of the crystal: height at radius r. A shallow dome from the centre to the chamfer at its edge. */
export function glassOuter(r) {
  const a = Math.min(Math.abs(r) / (D.glassR - 0.35), 1);
  return D.glassTop - (D.glassTop - D.glassEdgeZ - 0.12) * a * a;
}
/** Underside of the crystal at radius r. */
export function glassInner(r) { return glassOuter(r) - D.glassThick; }

/** Height of the slide-rule ring at radius r. */
export function flangeZ(r) { return D.flangeZ0 + (D.flangeZ1 - D.flangeZ0) * (r - D.flangeR0) / (D.flangeR1 - D.flangeR0); }

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs((D.glassTop - D.backZ) - 14.5) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 14.5`);
  need(Math.abs(2 * D.bezelR - 41) < 0.05, 'the bezel is not 41.0 across');
  need(Math.abs(2 * D.lugTipY - 48.5) < 0.05, 'lug to lug is not 48.5');
  need(D.bandTop < D.bezelZ0 && D.bezelZ0 < D.fluteZ0 && D.fluteZ0 < D.bezelTop && D.bezelTop <= D.bezelLipZ, 'flank, bezel and flutes are out of order');
  need(D.bandR < D.bezelR - D.fluteDepth + 0.01, 'the flutes cut in past the flank below them');
  need(D.glassR < D.bezelInnerR && D.bezelInnerR < D.bezelR - D.fluteDepth, 'the crystal, the bezel\'s opening and its flutes are out of order');
  need(D.bezelLipZ < D.glassEdgeZ && D.glassEdgeZ < glassOuter(D.glassR - 0.35) + 1e-9, 'the crystal\'s edge does not stand over the bezel');
  need(D.dialSeenR <= D.flangeR0 && D.flangeR0 < D.dialR, 'the slide-rule ring does not cover the dial\'s rim');
  need(D.flangeZ0 - D.dialZ >= 0.08, 'the slide-rule ring drags on the dial');
  need(D.flangeR1 < D.glassR && D.flangeZ1 < glassInner(D.flangeR1) - 0.05, `the slide-rule ring (${D.flangeZ1}) reaches the crystal (${glassInner(D.flangeR1).toFixed(2)})`);
  need(D.subX + D.subR < 12.72, 'a sub-dial runs past the seconds track');
  need(D.subX - D.subR > 3.5 && -D.subY - D.subR > 3.4, 'a sub-dial reaches the centre hub');
  const z = [D.dialZ, D.subHandZ, D.hourZ, D.minuteZ, D.chronoZ, D.capZ];
  for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.24, 'two hands are closer than 0.24 mm');
  need(D.markerTop <= D.hourZ - 0.3 - 0.1, 'the hour hand does not clear the markers');
  need(D.subCapZ <= D.hourZ - 0.3 - 0.1, 'the hour hand does not clear the sub-dial hubs');
  need(glassInner(0) - D.capZ >= 0.3, `only ${(glassInner(0) - D.capZ).toFixed(2)} mm between the hands and the crystal`);
  need(glassInner(D.chronoLen) - D.chronoZ >= 0.2, 'the chronograph hand touches the crystal');
  need(D.subHandLen < D.subR, 'a sub-dial hand is longer than its sub-dial');
  need(D.crownX0 - 0.3 > D.bezelR - 0.17 * (8.26 - D.crownZ - D.crownR), 'the crown touches the bezel');   // the bezel's wall leans in towards its foot
  need(D.crownX0 > D.bandR && D.pusherCap0 - D.pusherTravel > D.bandR + 0.3, 'a pusher or the crown is inside the case');
  const a = D.pusherDeg * Math.PI / 180, capY = D.pusherCap0 * Math.sin(a) - D.pusherCapR * Math.cos(a);
  need(capY - D.crownR >= 1.0, `only ${(capY - D.crownR).toFixed(2)} mm between a pusher and the crown`);
  need(lugTop(D.lugTipY) - lugUnder(D.lugTipY) > 3.8, 'the lug\'s tip is thinner than 3.8');
  need(lugTop(D.barY) - D.barZ >= D.barR + 0.5 && D.barZ - lugUnder(D.barY) >= D.barR + 0.5, 'the spring bar is not inside the lug');
  need(D.backZ < D.backRingZ && D.backRingZ < D.backEdgeZ && D.backEdgeZ < D.underZ && D.underZ < 0, 'the case back\'s steps are out of order');
  need(D.backGlassR < D.backRingR0 && D.backRingR0 < D.backR, 'the case back\'s rings are out of order');
  need(D.rotorZ - (D.backZ + D.backGlassThick) >= 0.2, `only ${(D.rotorZ - D.backZ - D.backGlassThick).toFixed(2)} mm between the rotor and the glass`);
  need(Math.abs((D.movementTopZ - D.rotorZ) - 7.9) < 0.05, 'the movement is not 7.9 thick');
  need(D.movementTopZ < D.dialZ - 0.3 && D.movementR < D.underR, 'the movement does not fit in the case');
  return bad;
}
