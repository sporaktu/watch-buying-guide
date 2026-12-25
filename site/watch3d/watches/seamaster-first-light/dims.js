// Shared dimensions of the Omega Seamaster Diver 300M Chronograph "007 First Light", ref. 210.32.44.51.01.002, mm.
// Sources: research/watch3d/seamaster-first-light.md. [M] maker, [P] press, [R] read off a picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// No three.js here: node loads this file to run checkDims().
//
// HOW THE HEAD IS SIZED. The case and bezel are the Diver 300M's, as this site's 42 mm 007 Edition measured them
// (case.js and bezel.js began as copies of that watch's, and still read the figures below in its 42 mm units). The
// head is drawn in those units and index.js scales it by PLAN = 44 / 42 [M] as a whole, so the bezel comes out 44 across.
// The chronograph's case is deeper than the three-hand watch's: the mid-case is stretched upward by LIFT about its
// underside (crown, pushers and valve keep their round section), and everything above it (bezel, crystal, dial, hands)
// is raised by RAISE = (LIFT - 1) x caseTop. Figures of this watch's own (dial, hands, back, strap) were read in real
// millimetres off Omega's pictures and are given here divided by PLAN, so they sit in the same units. The strap is built
// outside the head, in real millimetres: STRAP below.

export const PLAN = 44 / 42;      // [M] 44 mm across the bezel; the 42 mm pattern's figures are its own [R]
export const LIFT = 1.25;         // [E] the mid-case 1.25 times as deep as the three-hand case, to reach Omega's 17.20
const real = (mm) => mm / PLAN;   // a figure read in real millimetres, in the head's units

export const D = {
  // --- mid-case, lugs, crown, helium valve (case.js), the 42 mm pattern's ---
  caseR: 20.7,          // [R] mid-case at 9 o'clock, 0.3 inside the bezel; the plan outline is flankX() below
  caseTop: 5.65,        // [R] top edge of the flank, under the bezel, before LIFT
  caseEndR: 19.4,       // [R] the round case wall between the lugs
  lugGap: 20,           // [R] between the lugs' inner faces: 20.95 real; Omega gives 21 [M]
  lugTipY: real(26.4),  // [M] 52.80 real tip to tip
  lugDrawnY: 24.8,      // [R] the tip as the 42 mm pattern draws it; case.js draws the lugs out from lugStretchY to lugTipY
  lugStretchY: 14.5,    // [E] clear of the bezel, the case wall and the crown's shoulders
  lugTipYOut: 23.3,     // [R] the tip is cut aslant: 24.8 at the inner face, this at the outer corner
  lugRootY: 9.0,        // [R]
  lugFallY: 14.5,       // [R]
  lugTipZ: -2.1,        // [R] lowest point of the lugs, before LIFT
  lugTipTop: 0.9,       // [R]
  springBarY: 22.1,     // [R] axis of the spring bars
  springBarZ: 0.8,      // [E] before LIFT
  guardX: 22.55,        // [R] the crown's shoulders: outermost corner, at |y| guardY0...
  guardY0: 3.45,        // [R]
  guardX1: 22.05,       // [R]
  guardY1: 5.75,        // [R]
  guardY2: 9.7,         // [R]
  crownZ: 2.85,         // [E] crown axis height, before LIFT (the crown itself is not stretched)
  crownR: 3.15,         // [R] 6.6 real across the flutes
  crownX0: 21.1,        // [R]
  crownX1: 24.1,        // [R]
  crownX2: 24.95,       // [R]
  crownX3: 25.25,       // [R] the end face: 26.45 real from the centre
  crownCapR: 2.2,       // [R]
  crownFlutes: 24,      // [R]
  valveDeg: 29,         // [R] the helium valve at 10 o'clock: degrees above 9 o'clock
  valveZ: 2.85,         // [E]
  valveD0: 20.6,        // [R]
  valveD1: 24.0,        // [R]
  valveD2: 24.4,        // [R]
  valveR0: 3.0,         // [R]
  valveR1: 2.35,        // [R]
  valveFlutes: 24,      // [R]
  // --- pushers (case.js): this watch's own, on the 3 o'clock side ---
  pusherDeg: 30,        // [R] their axes 30 degrees above and below 3 o'clock (2 and 4 o'clock), radial, front picture
  pusherR0: real(21.6), // [R] the fluted collar leaves the flank...
  pusherR1: real(23.55),// [R] ...ends here...
  pusherR2: real(25.4), // [R] ...and the black ceramic cap's dome ends here (front picture, 24.35 px/mm)
  pusherCollarR: real(2.55), // [R] 5.1 across the collar's flutes (crown-side macro)
  pusherCapR: real(2.05),    // [R] the cap, 4.1 across
  pusherFlutes: 20,     // [R] counted on the crown-side macro: 10 in view
  pusherTravel: 0.6,    // [E] how far the cap goes in
  // --- case back (back.js): this watch's own: a display back ---
  backR: 18.9,          // [R] edge of the screwed back ring
  backWaveR1: 18.6,     // [R] the wave-edged ring's points...
  backWaveR0: 17.52,    // [R] ...and its hollows, as on the closed back
  backGlassR: real(14.3),   // [R] the sapphire's visible edge, back picture
  backRingZ: -1.9,      // [E] the ring's face
  backGlassZ: -3.0,     // [E] the sapphire's edge
  backZ: -3.7255,       // [M] with glassTop: 17.20 real over all (checkDims)
  movementZ: -1.55,     // [E] the movement's back face (bridges, under the rotor)
  movementR: real(15.0),// [E] the calibre 9900 is 32.5 across [P]; what shows of it inside the glass
  // --- bezel, insert, crystal, gasket (bezel.js), the pattern's, before RAISE ---
  bezelZ0: 5.77,
  bezelR: 21.0,         // [M] with PLAN: 44 across
  bezelScallops: 12,
  bezelPeakZ: 7.95,
  bezelHollowZ: 6.7,
  insertR1: 19.95,      // [R] the ceramic ring, outer edge (20.85 real on the front picture: 20.9 here)
  insertZ1: 8.1,
  insertR0: 16.05,
  insertZ0: 9.15,
  glassR: 15.95,
  glassEdgeZ: 9.75,
  glassTop: 11.28,
  glassUnderEdge: 8.95,
  glassUnder: 10.05,
  // --- dial and its wall (dial.js), before RAISE ---
  dialZ: 7.0,           // [E]
  dialR: 15.4,          // [R] 16.1 real on the front picture
  rehautR: 15.85,
  rehautZ: 8.8,
  markerTop: 7.42,      // [E] top of the applied markers' frames
  lumeTop: 7.4,         // [E]
  subZ: 6.64,           // [E] the floor of the two sunk subdials; their scales curve up from it to the dial, as a bowl's side does
  // --- hands (hands.js): [underside, top face] of each, in the order they are stacked, before RAISE ---
  subHandZ: [6.92, 7.06],   // [E] the small seconds and the counter's hour hand
  subHandZ2: [7.12, 7.26],  // [E] the counter's minute hand over it; both under the hour hand
  hourZ: [7.6, 7.82],
  minuteZ: [7.95, 8.17],
  chronoZ: [8.3, 8.42],     // the central chronograph seconds hand
  capZ: 8.62,
  hourLen: real(9.3),       // [R] pivot to tip, front picture
  minuteLen: real(14.65),   // [R]
  chronoLen: real(15.9),    // [R]
};
D.RAISE = (LIFT - 1) * D.caseTop;

/** The dial, in the head's units, [R] all on Omega's 2000 px front picture (24.35 px/mm, centre at 998.3, 940.7). */
export const DIAL = {
  frame: 0.2,                                                       // [R] the white gold-coloured rim round each lume
  plot: { r: real(12.6), R: 1.03, frameR: 1.23, at: [1, 2, 4, 5, 7, 8, 10, 11] },
  pair: { r: real(12.0), long: real(4.0), wide: real(1.6), x: real(1.0) },      // 12: two broad bars, 0.4 apart
  stub: { r: real(13.85), long: real(1.0), wide: real(1.6) },      // 3 and 9: short bars, wider than they are long
  six: { r: real(13.95), long: real(1.05), wide: real(1.6) },      // 6: under the date
  swissR: real(14.95),                                              // SWISS MADE, either side of the tick at 6
  date: { y: real(-11.33), w: real(2.13), h: real(2.95), frame: real(0.26) },   // the window, and the bevel cut round it in the ceramic
  track: { r0: real(15.35), r1: real(15.95), five0: real(14.95), one: 0.09, five: 0.2 },
  sub: { x: real(8.0), R: real(5.12) },                            // both subdials: centres at x = +-, edge
  seconds: { inner: real(3.8) },                                   // 9 o'clock: the grooved floor's edge
  // both scales: the dots under the numerals, the short strokes, the bars at the odd fives, the numerals' middle
  scale: { dotR: real(4.0), dot: real(0.12), tick: [real(3.9), real(4.08)], bar: [real(3.92), real(4.87)], numeral: real(4.59) },
  counter: { inner: real(3.8), outer: real(5.26) },                // 3 o'clock: the bronze ring
  // the lines of print: how far each moves from where it lies on the 42 mm three-hand dial
  upper: real(0.42),        // [R] the Omega, OMEGA, Seamaster and PROFESSIONAL stand higher
  // CO-AXIAL, MASTER CHRONOMETER, 300m / 1000ft [R], portrait 1 (78.6 px/mm): the middle of each line, their size against
  // the 42 mm dial's in these units (MASTER CHRONOMETER is 8.31 real wide), and the stroke: 0.08 real in the picture, drawn
  // a little finer because the print also stands up off the dial
  lines: { y: [real(-5.0), real(-5.88), real(-6.82)], size: 0.947, w: 0.066 },
  zro2: { y: real(-3.05), cap: real(0.62) },                       // [R] [ZrO2], dim grey
};

/** The bezel's scale, mm in plan, the 42 mm pattern's: the same scale in white enamel on black ceramic. */
export const SCALE = {
  dots: { r: 16.65, R: 0.31 },
  bars: { at: [5, 15, 25, 35, 45, 55], r0: 16.27, r1: 19.5, width: 0.55 },
  stubs: { at: [10, 20, 30, 40, 50], r0: 16.27, r1: 17.0, width: 0.5 },
  numerals: { at: [10, 20, 30, 40, 50], r0: 17.15, r1: 19.4 },
  triangle: { base: 19.75, width: 5.6, apex: 16.3, line: 0.42 },
  pip: { r: 18.3, R: 0.53, ringR: 0.8 },
};

/** The NATO strap, in real millimetres, outside the head (strap.js). */
export const STRAP = {
  width: 20.6,          // [R] 20.6 to 21.1 on the front picture, where the strap leans towards the lens; 21 mm lugs [M]
  // the stripes across, from the 9 o'clock edge: [width, colour name], [R] on the front picture
  stripes: [[4.4, 'black'], [1.4, 'dark'], [3.3, 'grey'], [2.4, 'beige'], [3.3, 'grey'], [1.4, 'dark'], [4.4, 'black']],
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Outer edge of the case and lugs in plan, [|y|, x], the 42 mm pattern's.
const FLANK = [[0, 20.7], [4, 20.35], [7, 19.6], [9, 18.85], [11, 17.95], [13, 16.8], [14, 16.2], [15, 15.72], [16, 15.28],
  [17, 14.9], [18, 14.54], [19, 14.24], [20, 13.96], [21, 13.7], [22, 13.45], [23.3, 13.05]];
const SLOPE = FLANK.map(([y, x], i) => {
  if (i === 0) return 0;
  if (i === FLANK.length - 1) return (x - FLANK[i - 1][1]) / (y - FLANK[i - 1][0]);
  const [y0, x0] = FLANK[i - 1], [y1, x1] = FLANK[i + 1];
  const a = (x - x0) / (y - y0), b = (x1 - x) / (y1 - y);
  return 2 * a * b / (a + b);
});

/** Outer edge of the case and lugs seen from above, without the crown's shoulders, as a positive x at y. */
export function flankX(y) {
  const v = clamp(Math.abs(y), 0, D.lugTipYOut);
  let i = 0;
  while (i < FLANK.length - 2 && v > FLANK[i + 1][0]) i++;
  const [y0, x0] = FLANK[i], [y1, x1] = FLANK[i + 1], h = y1 - y0, t = (v - y0) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * x0 + (t3 - 2 * t2 + t) * h * SLOPE[i] + (3 * t2 - 2 * t3) * x1 + (t3 - t2) * h * SLOPE[i + 1];
}

/** Height of the insert's face at a radius r (a shallow cone), before RAISE. */
export function insertZ(r) {
  return D.insertZ1 + (D.insertZ0 - D.insertZ1) * (D.insertR1 - r) / (D.insertR1 - D.insertR0);
}
const domeR = (r, h) => (r * r + h * h) / (2 * h);
/** Height of the crystal's outer face at a radius r, before RAISE. */
export function glassZ(r) {
  const R = domeR(D.glassR - 0.25, D.glassTop - D.glassEdgeZ);
  return D.glassTop - (R - Math.sqrt(R * R - r * r));
}
/** Height of the crystal's inner face at a radius r, before RAISE. */
export function glassUnderZ(r) {
  const R = domeR(D.glassR - 0.25, D.glassUnder - D.glassUnderEdge);
  return D.glassUnder - (R - Math.sqrt(R * R - r * r));
}

/** What the reader sees, in real millimetres: Omega's figures, from the head's units. */
export const REAL = {
  across: () => 2 * D.bezelR * PLAN,
  thick: () => (D.glassTop + D.RAISE - D.backZ) * PLAN,
  lugToLug: () => 2 * D.lugTipY * PLAN,
  between: () => D.lugGap * PLAN,
  springBar: () => [D.springBarY * PLAN, D.springBarZ * LIFT * PLAN],
  lugUnder: () => D.lugTipZ * LIFT * PLAN,
  back: () => D.backZ * PLAN,
};

/** Checks of the height stack and the seams between parts. Returns a list of failures, empty when all hold. */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs(REAL.across() - 44) < 0.01, `the bezel is ${REAL.across().toFixed(2)} across, not 44`);
  need(Math.abs(REAL.thick() - 17.2) < 0.01, `thickness is ${REAL.thick().toFixed(2)}, not 17.20`);
  need(Math.abs(REAL.between() - 21) < 0.1, `${REAL.between().toFixed(2)} between the lugs, not 21`);
  need(Math.abs(REAL.lugToLug() - 52.8) < 0.01, `${REAL.lugToLug().toFixed(2)} lug to lug, not 52.80`);
  need(D.bezelR - D.caseR >= 0.1 && D.bezelR - D.caseR <= 0.5, 'the bezel does not overhang the flank slightly');
  need(D.bezelZ0 - D.caseTop >= 0.08 && D.bezelZ0 - D.caseTop <= 0.2, 'the gap under the bezel is not 0.08 to 0.2');
  need(D.crownX0 < D.crownX1 && D.crownX1 < D.crownX2 && D.crownX2 < D.crownX3 && D.crownCapR < D.crownR, 'the crown is out of order');
  need(D.crownZ * LIFT + D.crownR < D.caseTop * LIFT + 0.3, 'the crown stands above the case');
  need(D.pusherR0 < D.pusherR1 && D.pusherR1 < D.pusherR2 && D.pusherCapR < D.pusherCollarR, 'the pushers are out of order');
  const py = D.pusherR0 * Math.sin(D.pusherDeg * Math.PI / 180), px = D.pusherR0 * Math.cos(D.pusherDeg * Math.PI / 180);
  need(px < flankX(py) + 0.4, 'the pushers start outside the flank');
  need(D.pusherR0 * Math.sin(D.pusherDeg * Math.PI / 180) - D.pusherCollarR > D.crownR, 'a pusher touches the crown');
  need(D.bezelR > D.insertR1 && D.insertR1 > D.insertR0 && D.insertR0 > D.glassR, 'the bezel radii are out of order');
  need(D.glassEdgeZ - D.insertZ0 >= 0.3, 'the crystal does not stand proud of the bezel');
  need(D.dialZ > D.caseTop + 0.2 && D.dialR < D.rehautR && D.rehautR < D.glassR, 'the dial sits inside the mid-case or its wall passes the crystal');
  need(D.subZ < D.dialZ - 0.05 && D.subHandZ[0] > D.subZ + 0.15, 'the subdials or their hands are out of order');
  need(D.hourZ[0] - D.subHandZ[1] >= 0.1 && D.hourZ[0] - D.markerTop >= 0.1, 'the hour hand does not clear the markers or the subdials\' hands');
  need(D.minuteZ[0] - D.hourZ[1] >= 0.1 && D.chronoZ[0] - D.minuteZ[1] >= 0.1, 'two hands are closer than 0.1 mm');
  need(D.glassUnder - D.capZ >= 0.2 && D.capZ > D.chronoZ[1], 'under 0.2 mm between the hands and the crystal');
  need(glassUnderZ(D.chronoLen) - D.chronoZ[1] >= 0.2, 'the chronograph hand touches the crystal at its tip');
  need(D.chronoLen < D.dialR - 0.1 && D.minuteLen < DIAL.track.r1, 'a hand reaches the wall');
  need(DIAL.sub.x + DIAL.sub.R < DIAL.plot.r + 1.5 && DIAL.sub.x - DIAL.sub.R > 1.5, 'a subdial leaves its place');
  need(DIAL.track.r1 < D.dialR && DIAL.stub.r + DIAL.stub.long / 2 < DIAL.track.five0, 'a marker or tick leaves its place');
  need(Math.abs(DIAL.date.y) + DIAL.date.h / 2 < DIAL.six.r - DIAL.six.long / 2, 'the date window runs into the 6 o\'clock marker');
  need(SCALE.triangle.base < D.insertR1 && SCALE.dots.r - SCALE.dots.R > D.insertR0, 'the scale leaves the insert');
  need(D.backR < D.caseEndR && D.backGlassR < D.backWaveR0 && D.movementR < D.backGlassR + 1.2, 'the back radii are out of order');
  need(D.backZ < D.backGlassZ && D.backGlassZ < D.backRingZ && D.backRingZ < 0 && D.movementZ > D.backRingZ, 'the back heights are out of order');
  for (const y of [0, 4, 8]) need(Math.hypot(flankX(y), y) > D.backR + 0.5, `the back shows past the flank at y ${y}`);
  need(STRAP.width < REAL.between() - 0.3, 'the strap is as wide as the gap between the lugs');
  need(Math.abs(STRAP.stripes.reduce((s, [w]) => s + w, 0) - STRAP.width) < 0.01, 'the stripes do not add up to the strap\'s width');
  return bad;
}
