// Shared dimensions of the Omega Seamaster Diver 300M 007 Edition, 210.90.42.20.01.001, mm.
// Sources: research/watch3d/seamaster-007.md. [M] maker, [P] press, [R] read off a picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// No three.js here: node loads this file to run checkDims(). Every part file reads its sizes from here, so that parts
// built separately meet; each group names the file that owns it.

export const D = {
  // --- mid-case, lugs, crown, helium valve (case.js) ---
  caseR: 20.7,          // [R] mid-case at 9 o'clock, 0.3 inside the bezel; the plan outline is flankX() below
  caseTop: 5.65,        // [R] top edge of the flank, under the bezel (155 px at 27.3 px/mm on the side view)
  caseEndR: 19.4,       // [R] the round case wall between the lugs
  lugGap: 20,           // [M] between the lugs' inner faces, x = +-10
  lugTipY: 24.8,        // [M] 49.6 tip to tip
  lugTipYOut: 23.3,     // [R] the tip is cut aslant: 24.8 at the inner face, this at the outer corner
  lugRootY: 9.0,        // [R] the lug's twisted top facet starts here with no width...
  lugFallY: 14.5,       // [R] ...and the flank's top edge starts to fall about here
  lugTipZ: -2.1,        // [R] lowest point of the lugs
  lugTipTop: 0.9,       // [R] height of the lug's end face above that point, about 3 mm in all
  springBarY: 22.1,     // [R] axis of the spring bars (they show in the notches of the end bars from behind)
  springBarZ: 0.8,      // [E]
  guardX: 22.55,        // [R] crown guards: outermost corner, at |y| guardY0...
  guardY0: 3.45,        // [R] ...where the inner face starts
  guardX1: 22.05,       // [R] second corner of the guard...
  guardY1: 5.75,        // [R] ...at this |y|, then straight...
  guardY2: 9.7,         // [R] ...to the flank here
  crownZ: 2.85,         // [E] crown axis height, the middle of the flank
  crownR: 3.15,         // [R] 6.3 across the flutes
  crownX0: 21.1,        // [R] fluted body from here...
  crownX1: 24.1,        // [R] ...to here
  crownX2: 24.95,       // [R] the thinner end cap's face
  crownX3: 25.25,       // [R] the Omega in relief on it
  crownCapR: 2.2,       // [R]
  crownFlutes: 24,      // [R]
  valveDeg: 29,         // [R] the helium valve's axis above 9 o'clock (at 10 o'clock)
  valveZ: 2.85,         // [E] its height, like the crown's
  valveD0: 20.6,        // [R] along its axis from the watch's centre: the fluted cone starts...
  valveD1: 24.0,        // [R] ...ends...
  valveD2: 24.4,        // [R] ...and the end face with He stands here
  valveR0: 3.0,         // [R] cone at the case...
  valveR1: 2.35,        // [R] ...and at its outer end
  valveFlutes: 24,      // [R]
  // --- case back (back.js): everything below z = 0 inside backR ---
  backR: 18.9,          // [R] edge of the screwed back; a dark gap of 0.15 shows round it
  backGroundR: 18.45,   // [R] outer edge of the blasted ground outside the scalloped ring
  backWaveR1: 18.0,     // [R] the raised brushed ring's peaks...
  backWaveR0: 16.4,     // [R] ...and the bottoms of its hollows (measure per part; the ring's inner edge follows)
  backRingR0: 15.9,     // [R] inner edge of the raised ring, where the blasted text ring starts
  backDiscR: 12.5,      // [R] the straight-brushed centre disc
  backGroundZ: -1.55,   // [E] blasted ground and text ring
  backZ: -2.2,          // [R] the lowest face
  // --- bezel, insert, crystal, gasket (bezel.js): everything above the case top ---
  bezelZ0: 5.77,        // [R] underside; a thin dark gap shows between it and the flank
  bezelR: 21.0,         // [M] 42 across
  bezelScallops: 12,    // [R] hollows centred at 15, 45, 75 ... degrees; ridges at 0, 30, 60 ...
  bezelPeakZ: 7.95,     // [R] top of the outer edge at a ridge...
  bezelHollowZ: 6.7,    // [R] ...and in the middle of a hollow
  insertR1: 19.95,      // [R] aluminium ring, outer edge...
  insertZ1: 8.1,        // [R]
  insertR0: 16.05,      // [R] inner edge, higher: the ring rises towards the crystal
  insertZ0: 9.15,       // [R]
  glassR: 15.95,        // [R] crystal's edge
  glassEdgeZ: 9.75,     // [R] top of the crystal's short upright edge, where the dome starts
  glassTop: 11.28,      // [M] with backZ: 13.48 thick
  glassUnderEdge: 8.95, // [E] underside at its edge...
  glassUnder: 10.05,    // [E] ...and at the centre (it is domed inside too)
  // --- dial and its wall (dial.js) ---
  dialZ: 7.0,           // [E] raised a little over the real depth, which the real crystal's refraction does for the eye
  dialR: 15.4,          // [R] edge of the flat dial
  rehautR: 15.85,       // [R] top of the wall round it...
  rehautZ: 8.8,         // [E]
  markerTop: 7.42,      // [E] top of the applied markers' frames
  lumeTop: 7.4,         // [E] the lume fills them to a hair below
  // --- hands (hands.js): [underside, top face] of each, in the order they are stacked ---
  hourZ: [7.6, 7.82],
  minuteZ: [7.95, 8.17],
  secondsZ: [8.3, 8.42],
  capZ: 8.62,           // top of the centre pin
  hourLen: 9.35,        // [R] pivot to the pentagon's tip: hands.js measures it again
  minuteLen: 13.6,      // [R]
  secondsLen: 14.2,     // [R]
};

/** The dial's markers and print, mm from the dial's centre, [R] all, on Omega's 2000 px front picture. */
export const DIAL = {
  frame: 0.215,                                                    // titanium-grey frame round each block of lume
  bar: { r: 11.15, long: 3.5, wide: 1.23 },                        // 3, 6, 9: the lume; it points at the centre
  pair: { r: 10.82, long: 3.15, wide: 1.19, x: 0.96 },             // 12: two bars side by side at x = +-0.96
  plot: { r: 11.6, R: 1.065, frameR: 1.28, at: [1, 2, 4, 5, 7, 8, 10, 11] },
  track: { r0: 14.2, r1: 15.3, five0: 13.4, one: 0.1, five: 0.2 }, // ticks; an arc at r1 joins the four minutes between
};

/** The bezel ring's scale, mm from the centre in plan, [R] all. The whole scale is lume. */
export const SCALE = {
  dots: { r: 16.65, R: 0.31 },                                     // every minute that is no multiple of 5
  bars: { at: [5, 15, 25, 35, 45, 55], r0: 16.27, r1: 19.5, width: 0.55 },
  stubs: { at: [10, 20, 30, 40, 50], r0: 16.27, r1: 17.0, width: 0.5 },   // the short bar under each numeral
  numerals: { at: [10, 20, 30, 40, 50], r0: 17.15, r1: 19.4 },     // tops outwards
  triangle: { base: 19.75, width: 5.6, apex: 16.3, line: 0.42 },   // outlined, point inwards
  pip: { r: 18.3, R: 0.53, ringR: 0.8 },                           // lume in a small titanium ring
};

/** The mesh as wire, mm, at the full width between the lugs. */
export const WEAVE = {
  columns: 16,          // [R] columns of flat-ground ovals across, at the lugs and at the clasp alike
  turn: 2.5,            // [R] one turn of a coil across the band = two columns
  wire: 0.56,           // [R] wire radius, from the ovals' 1.03 width
  along: 1.47,          // [R] a coil's half axis along the band, from the ovals' length and lean...
  thick: 1.11,          // [R] ...and through it (both to the wire's middle)
  half: 1.37,           // [R] ground flat at this height each side: 2.74 thick (2.86 measured, 3 in one review)
};

/** The clasp, mm, in its own flat frame: x across, y along the band (+y towards the 12 o'clock half), seam at y = 0. */
export const CLASP = {
  width: 21.5,          // [R] cover, edge to edge
  peakY: -8.25,         // [R] the cover's curved upper edge: this at the middle...
  shoulderY: -6.3,      // [R] ...and this at its corners
  slotY: -0.1,          // [R] the cover's plate ends here, over the end bar
  armY: 8.3,            // [R] its two arms run on to here on either side of the 12 o'clock mesh
  armIn: 8.75,          // [R] inner faces of the arms, x = +-
  barY0: 0.25,          // [R] the rounded end bar of the 12 o'clock mesh...
  barY1: 2.2,           // [R] ...and where the mesh leaves it
  pushY0: -2.2, pushY1: 3.3, pushOut: 1.55,   // [R] the push-pieces: along, and how far they stand out of the side
  omega: { h: 3.5, y: -3.9 },                 // [R] height and middle of the engraved Omega; its top points to -y
  bladeLen: 36,         // [R] pivot to the hinge pin, along the band
};

/** Eyelets of the 6 o'clock half. */
export const EYELETS = {
  r: 1.95, hole: 0.77, stand: 0.35,           // [R] washer, hole, and how proud of the mesh it stands
  first: 47.5, every: 6, count: 8,            // [R] mm from the end bar (20 ovals); every sixth coil (7.32 mm); [E] eight of them
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Outer edge of the case and lugs in plan, [|y|, x], the mean of the four quarters of Omega's front picture (26.02 px/mm).
const FLANK = [[0, 20.7], [4, 20.35], [7, 19.6], [9, 18.85], [11, 17.95], [13, 16.8], [14, 16.2], [15, 15.72], [16, 15.28],
  [17, 14.9], [18, 14.54], [19, 14.24], [20, 13.96], [21, 13.7], [22, 13.45], [23.3, 13.05]];
const SLOPE = FLANK.map(([y, x], i) => {
  if (i === 0) return 0;
  if (i === FLANK.length - 1) return (x - FLANK[i - 1][1]) / (y - FLANK[i - 1][0]);
  const [y0, x0] = FLANK[i - 1], [y1, x1] = FLANK[i + 1];
  const a = (x - x0) / (y - y0), b = (x1 - x) / (y1 - y);
  return 2 * a * b / (a + b);        // monotone cubic: no ripple between the points
});

/** Outer edge of the case and lugs seen from above, without the crown guards, as a positive x at y (|y| to lugTipYOut). */
export function flankX(y) {
  const v = clamp(Math.abs(y), 0, D.lugTipYOut);
  let i = 0;
  while (i < FLANK.length - 2 && v > FLANK[i + 1][0]) i++;
  const [y0, x0] = FLANK[i], [y1, x1] = FLANK[i + 1], h = y1 - y0, t = (v - y0) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * x0 + (t3 - 2 * t2 + t) * h * SLOPE[i] + (3 * t2 - 2 * t3) * x1 + (t3 - t2) * h * SLOPE[i + 1];
}

/** Height of the insert's face at a radius r (a shallow cone). */
export function insertZ(r) {
  return D.insertZ1 + (D.insertZ0 - D.insertZ1) * (D.insertR1 - r) / (D.insertR1 - D.insertR0);
}

/** Radius of the sphere through a dome's edge and its middle, and its height at r. */
const domeR = (r, h) => (r * r + h * h) / (2 * h);
/** Height of the crystal's outer face at a radius r, inside the upright edge. */
export function glassZ(r) {
  const R = domeR(D.glassR - 0.25, D.glassTop - D.glassEdgeZ);
  return D.glassTop - (R - Math.sqrt(R * R - r * r));
}
/** Height of the crystal's inner face at a radius r. */
export function glassUnderZ(r) {
  const R = domeR(D.glassR - 0.25, D.glassUnder - D.glassUnderEdge);
  return D.glassUnder - (R - Math.sqrt(R * R - r * r));
}

/** Checks of the height stack and the seams between parts. Returns a list of failures, empty when all hold. */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  const thick = D.glassTop - D.backZ;
  need(Math.abs(thick - 13.48) < 0.01, `thickness is ${thick.toFixed(2)}, not 13.48`);
  need(Math.abs(2 * D.bezelR - 42) < 0.01, `the bezel is ${(2 * D.bezelR).toFixed(2)} across, not 42`);
  need(Math.abs(2 * D.lugTipY - 49.6) < 0.01, `${(2 * D.lugTipY).toFixed(1)} lug to lug, not 49.6`);
  need(D.lugGap === 20, 'the lugs are not 20 apart');
  need(D.bezelR - D.caseR >= 0.1 && D.bezelR - D.caseR <= 0.5, 'the bezel does not overhang the flank slightly');
  need(D.bezelZ0 - D.caseTop >= 0.08 && D.bezelZ0 - D.caseTop <= 0.2, 'the gap under the bezel is not 0.08 to 0.2');
  need(D.crownZ + D.crownR < D.bezelZ0 + 0.3 && D.crownX0 > D.bezelR, 'the crown runs into the bezel');
  need(D.valveD0 - D.caseR < 0 && D.valveD1 > D.bezelR && D.valveD2 > D.valveD1, 'the valve is out of order');
  need(D.crownX0 < D.crownX1 && D.crownX1 < D.crownX2 && D.crownX2 < D.crownX3 && D.crownCapR < D.crownR, 'the crown is out of order');
  need(D.guardY0 > D.crownR + 0.1 && D.guardX < D.crownX1, 'the crown guards touch the crown or hide it');
  need(D.guardX > flankX(D.guardY0) + 1 && D.guardX1 > flankX(D.guardY1) + 1, 'the crown guards do not stand out of the flank');
  need(D.bezelR > D.insertR1 && D.insertR1 > D.insertR0 && D.insertR0 > D.glassR, 'the bezel radii are out of order');
  need(D.bezelZ0 < D.bezelHollowZ && D.bezelHollowZ < D.bezelPeakZ && D.bezelPeakZ < D.insertZ1 + 0.1, 'the bezel heights are out of order');
  need(D.glassEdgeZ - D.insertZ0 >= 0.3, 'the crystal does not stand proud of the bezel');
  need(glassZ(D.glassR - 0.25) - D.glassEdgeZ < 0.01, 'the crystal\'s dome misses its edge');
  need(D.dialZ > D.caseTop + 0.2 && D.dialR < D.rehautR && D.rehautR < D.glassR, 'the dial sits inside the mid-case or its wall passes the crystal');
  need(D.rehautZ < D.glassUnderEdge, 'the wall round the dial reaches into the crystal');
  need(DIAL.track.r1 < D.dialR && DIAL.bar.r + DIAL.bar.long / 2 + DIAL.frame < DIAL.track.five0 + 0.1, 'a marker or tick leaves its place');
  need(D.lumeTop < D.markerTop && D.hourZ[0] - D.markerTop >= 0.1, 'the hour hand does not clear the markers');
  need(D.minuteZ[0] - D.hourZ[1] >= 0.1 && D.secondsZ[0] - D.minuteZ[1] >= 0.1, 'two hands are closer than 0.1 mm');
  need(D.glassUnder - D.capZ >= 0.2 && D.capZ > D.secondsZ[1], 'under 0.2 mm between the hands and the crystal');
  need(glassUnderZ(D.secondsLen) - D.secondsZ[1] >= 0.2, 'the seconds hand touches the crystal at its tip');
  need(Math.max(D.minuteLen, D.secondsLen) < D.dialR, 'a hand reaches the wall');
  need(SCALE.triangle.base < D.insertR1 && SCALE.dots.r - SCALE.dots.R > D.insertR0, 'the scale leaves the insert');
  need(D.backR > D.backGroundR && D.backGroundR > D.backWaveR1 && D.backWaveR1 > D.backWaveR0 && D.backWaveR0 > D.backRingR0 && D.backRingR0 > D.backDiscR, 'the back radii are out of order');
  need(D.backR < D.caseEndR && D.backZ < D.backGroundZ && D.backGroundZ < 0, 'the back is wider than the case or not below it');
  for (const y of [0, 4, 8]) need(Math.hypot(flankX(y), y) > D.backR + 0.5, `the back shows past the flank at y ${y}`);
  need(flankX(D.lugTipYOut) > D.lugGap / 2 + 2, 'the lug is too narrow at its tip');
  const w = WEAVE, y = 2 * w.along;                                  // two coils of the same phase, two pitches apart
  need(w.wire * 2 < w.turn / 2 && y > 2 * w.wire, 'the wires of the mesh run through each other');
  need(w.thick + w.wire > w.half + 0.1, 'the mesh is not ground flat');
  need(CLASP.armIn > 8.55 && CLASP.width / 2 - CLASP.armIn > 1.2, 'the clasp\'s arms do not clear the mesh');
  return bad;
}
