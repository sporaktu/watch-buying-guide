// Shared dimensions of the Tudor Pelagos 39, ref. 25407N, mm. Sources: research/watch3d/pelagos-39.md.
// [M] maker, [P] press, [R] read off a picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Overall: 39 mm named size, 39.74 over the bezel's teeth, 11.8 thick, 46.8 lug tip to lug tip, 21 between the lugs.
// No three.js here: node loads this file to run checkDims(). Every part file reads its sizes from here, so that parts
// built separately meet; each group names the file that owns it.

export const D = {
  // --- mid-case, lugs, crown (case.js) ---
  caseR: 19.5,          // [M] 39 across the mid-case at 9 o'clock; the plan outline is flankX() below
  caseTop: 6.1,         // [R] top of the flank, under the bezel
  bevel: 0.6,           // [R] width of the narrow satin bevel along the flank's and lugs' top edge
  caseEndR: 18.6,       // [E] the case wall between the lugs (hidden under the bezel); the end link starts just outside it
  lugGap: 21,           // [P] between the lugs' inner faces, x = +-10.5
  lugTipY: 23.4,        // [R] 46.8 tip to tip (published 46.5 and 47)
  lugRootY: 12,         // [R] the top edge starts to fall here
  lugTipZ: -1.7,        // [R] the sharp lower tip of the nose, where top and underside meet
  guardX: 21.1,         // [R] outermost reach of the crown guards...
  guardY0: 3.6,         // [R] ...whose inner faces stand this far from the crown's axis (the crown is 3.4 in radius)
  guardY1: 5.0,         // [R] outermost point ends here, then the guard slopes back
  guardY2: 6.6,         // [R] and is back on the flank here
  crownZ: 2.5,          // [R] crown axis height; it points along +X
  crownR: 3.4,          // [R] 6.8 across the flutes
  crownX0: 19.9,        // [R] fluted body from here...
  crownX1: 22.3,        // [R] ...to here
  crownX2: 23.09,       // [R] the thinner end cap's face, with the shield in relief inside a raised ring
  crownCapR: 3.0,       // [R] end cap, about 0.4 smaller in radius
  crownFlutes: 40,      // [R] pointed coin flutes; case.js counts them again on the picture
  // --- case back (back.js): everything below z = 0 inside backR ---
  backR: 17.4,          // [R] plain satin outer ring
  backRingZ: -0.45,     // [E] its underside
  backCoinR: 14.46,     // [R] coin-edged screw-down ring: outside of its teeth
  backCoinR0: 13.3,     // [R] inner edge of the coin ring's flat
  backTextR1: 13.2,     // [R] outer line of the engraved ring
  backTextR0: 11.2,     // [R] inner line; the plain straight-grained disc lies inside it
  backZ: -1.7,          // [R] the lowest face
  // --- bezel, insert, crystal, gasket (bezel.js): everything above the case top ---
  bezelZ0: 6.22,        // [R] underside; a dark gap shows between it and the flank
  bezelR: 19.87,        // [R] over the teeth: it overhangs the flank (the maker says so)
  bezelRootR: 19.2,     // [R] floor of the notches
  bezelTeeth: 128,      // [R] counted by the period of the notches on Tudor's square-on picture
  bezelSkirt: 0.5,      // [R] plain band below the teeth
  bezelTop: 8.92,       // [R] titanium rim, r insertR1 to bezelRootR
  insertR1: 18.77,      // [R] ceramic insert, outer edge...
  insertZ1: 8.86,       // [E] ...a hair below the rim
  insertR0: 14.95,      // [R] inner edge...
  insertZ0: 9.5,        // [R] ...which stands higher: the insert rises gently towards the crystal
  glassR: 14.75,        // [R] crystal's edge
  glassTop: 10.1,       // [R] flat top, 0.6 above the insert's inner edge
  glassUnder: 8.4,      // [E]
  glassChamfer: 0.35,   // [R] bright bevelled edge
  gasketZ: 8.25,        // [E] dark ring under the crystal's edge, r flangeR to glassR
  // --- dial and flange (dial.js) ---
  dialZ: 6.6,           // [E] raised about 0.5 over the real depth, which the real crystal's refraction does for the eye
  dialR: 12.95,         // [R] where the sunray disc ends and the 45 degree flange starts
  flangeR: 14.2,        // [R] top of the flange
  flangeZ: 7.85,        // [M] a 45 degree cone: it rises as much as it widens
  markerTop: 6.95,      // [E] the ceramic lume blocks stand 0.35 off the dial
  // --- hands (hands.js): [underside, top face] of each, in the order they are stacked ---
  hourZ: [7.12, 7.36],
  minuteZ: [7.49, 7.72],
  secondsZ: [7.84, 7.97],
  capZ: 8.1,            // top of the ringed centre pin
  hourLen: 8.45,        // [R]
  minuteLen: 13.0,      // [R]
  secondsLen: 13.0,     // [R]
};

/** The dial's markers and print, mm from the dial's centre, [R] all. */
export const DIAL = {
  corner: 0.12,
  square: { r: 11.75, side: 1.72 },                         // 1, 2, 4, 5, 7, 8, 10, 11
  bar: { r0: 9.01, r1: 12.67, width: 1.86 },                // 3, 6, 9
  triangle: { base: 12.62, width: 3.25, apex: 8.88 },       // 12, point inwards
  ticks: { r0: 13.33, r1: 13.9, five: 0.38, one: 0.22 },    // white, on the flange (radii in plan)
  shield: { width: 1.33, y0: 6.60, y1: 8.28 },
  // text, width, cap height, baseline y
  lines: [
    ['TUDOR', 5.91, 1.06, 5.27], ['GENEVE', 4.03, 0.72, 4.37],
    ['PELAGOS', 4.63, 0.74, -5.09],                          // [M] raised, glossy cherry red
    ['200m-660ft', 4.62, 0.65, -6.09],                       // m and ft in italics
    ['CHRONOMETER', 6.42, 0.56, -7.07], ['OFFICIALLY CERTIFIED', 8.99, 0.57, -8.10],
  ],
  swissMade: { r: 12.3, cap: 0.6 },                          // SWISS and MADE, curved, either side of the 6 bar
};

/** The bezel insert's scale, mm from the centre in plan, [R] all. Everything here is white lume. */
export const SCALE = {
  bars: { at: [5, 10, 15, 25, 35, 45, 55], r0: 15.54, r1: 18.57, width: 0.90 },
  hashes: { at: [1, 2, 3, 4, 6, 7, 8, 9, 11, 12, 13, 14], r0: 15.5, r1: 17.4, r1First: 16.95, width: 0.40 },
  triangle: { base: 18.44, width: 4.38, apex: 15.78 },       // at 0, point inwards
  ring: { r: 17.36, R: 0.76, line: 0.16 },                   // the thin dark ring inside the triangle
  numerals: { at: [20, 30, 40, 50], r0: 15.52, r1: 18.56, stroke: 0.38, digit: 1.45, pair: 3.4 },  // tops outwards
};

/** The hands' outlines, mm from the centre, [R] all. The black hub base ends where the light part begins (r0). */
export const HANDS = {
  hour: { r0: 1.8, width: 1.38, wide0: 4.4, wideR: 5.9, half: 2.2, wide1: 7.4, tip: 8.45, frame: 0.3 },
  minute: { r0: 1.75, width: 1.18, point: 12.25, tip: 13.0, frame: 0.25 },
  seconds: { r0: 1.75, width: 0.36, diamond: 7.85, along: 0.95, across: 1.06, tip: 13.0, tail: 4.2, tailWidth: 0.9 },
  hub: 1.5,
};

/** The clasp seen flat, mm, [R] all. The catch is at the 6 o'clock end; the cover belongs to the 12 o'clock half. */
export const CLASP = {
  width: 17.2, cover: 35.6, catchLen: 9.4, prongLen: 7.6,
  panel: 4.75,                       // half width of the raised centre panel
  bevel: 0.6,                        // the side bands' outer bevel
  prongX0: 4.7, prongX1: 7.6,        // the two prongs of the T-fit link, each side
  radius: 64,                        // the clasp is curved to the wrist: this radius in side view
  shieldW: 3.6, shieldH: 4.7,
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const TALL = D.caseTop - D.lugTipZ, REACH = D.lugTipY - D.lugRootY;

/** Height of the flank's and lugs' top edge at a distance |y| from the centre: level, then a tall round nose that falls
 *  upright to the tip. The slope runs away to infinity at the tip, so sample the nose with lugPoint(), not by even y. */
export function lugTop(y) {
  const t = clamp((Math.abs(y) - D.lugRootY) / REACH, 0, 1);
  return D.lugTipZ + TALL * Math.pow(1 - Math.pow(t, 2.5), 0.625);
}

/** The same curve by a parameter u, 0 at the lug's root to 1 at its tip. Returns [y, z], y > 0. */
export function lugPoint(u) {
  const a = clamp(u, 0, 1) * Math.PI / 2;
  return [D.lugRootY + REACH * Math.pow(Math.sin(a), 0.8), D.lugTipZ + TALL * Math.pow(Math.max(0, Math.cos(a)), 1.25)];
}

/** Underside of a lug: level with the case's underside to |y| 12, then hollowed down to the tip. */
export function lugUnder(y) {
  return D.lugTipZ * Math.pow(clamp((Math.abs(y) - D.lugRootY) / REACH, 0, 1), 1.6);
}

// Outer edge of the case in plan, [|y|, x], read off Tudor's square-on picture (27.93 px/mm).
const FLANK = [[0, 19.5], [3, 19.35], [6, 18.65], [8, 18.0], [10, 17.15], [12, 16.35], [14, 15.65], [16, 14.97], [18, 14.25], [20, 13.5], [21, 13.05], [22, 12.45], [22.7, 11.95], [23.4, 11.4]];
const SLOPE = FLANK.map(([y, x], i) => {
  if (i === 0) return 0;
  if (i === FLANK.length - 1) return (x - FLANK[i - 1][1]) / (y - FLANK[i - 1][0]);
  const [y0, x0] = FLANK[i - 1], [y1, x1] = FLANK[i + 1];
  const a = (x - x0) / (y - y0), b = (x1 - x) / (y1 - y);
  return 2 * a * b / (a + b);        // monotone cubic: no ripple between the points
});

/** Outer edge of the case and lugs seen from above, without the crown guards, as a positive x at y. */
export function flankX(y) {
  const v = clamp(Math.abs(y), 0, D.lugTipY);
  let i = 0;
  while (i < FLANK.length - 2 && v > FLANK[i + 1][0]) i++;
  const [y0, x0] = FLANK[i], [y1, x1] = FLANK[i + 1], h = y1 - y0, t = (v - y0) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * x0 + (t3 - 2 * t2 + t) * h * SLOPE[i] + (3 * t2 - 2 * t3) * x1 + (t3 - t2) * h * SLOPE[i + 1];
}

/** Height of the insert's face at a radius r (a shallow cone). */
export function insertZ(r) {
  return D.insertZ1 + (D.insertZ0 - D.insertZ1) * (D.insertR1 - r) / (D.insertR1 - D.insertR0);
}

/** Checks of the height stack and the seams between parts. Returns a list of failures, empty when all hold. */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  const thick = D.glassTop - D.backZ;
  need(Math.abs(thick - 11.8) < 0.05, `thickness is ${thick.toFixed(2)}, not 11.8`);
  need(Math.abs(2 * D.caseR - 39) < 0.05, `the case is ${(2 * D.caseR).toFixed(2)} across, not 39`);
  need(2 * D.lugTipY > 46.45 && 2 * D.lugTipY < 47.05, `${(2 * D.lugTipY).toFixed(1)} lug to lug, not 46.5 to 47`);
  need(D.bezelR - D.caseR >= 0.2 && D.bezelR - D.caseR <= 0.6, 'the bezel does not overhang the flank slightly');
  need(D.bezelZ0 - D.caseTop >= 0.08 && D.bezelZ0 - D.caseTop <= 0.25, 'the gap under the bezel is not 0.08 to 0.25');
  need(D.crownZ + D.crownR < D.bezelZ0 - 0.1, 'the crown reaches the bezel');
  need(D.crownX0 > D.caseR + 0.1 && D.crownX0 < D.crownX1 && D.crownX1 < D.crownX2 && D.crownCapR < D.crownR, 'the crown is out of order');
  need(D.guardY0 > D.crownR + 0.1 && D.guardX < D.crownX2, 'the crown guards touch the crown or hide it');
  need(D.bezelR > D.bezelRootR && D.bezelRootR > D.insertR1 && D.insertR1 > D.insertR0 && D.insertR0 > D.glassR, 'the bezel radii are out of order');
  need(D.bezelZ0 + D.bezelSkirt < D.insertZ1 && D.insertZ1 < D.bezelTop && D.bezelTop < D.insertZ0, 'the bezel heights are out of order');
  need(D.glassTop - D.insertZ0 >= 0.4, 'the crystal does not stand proud of the bezel');
  need(D.flangeZ < D.gasketZ && D.gasketZ < D.glassUnder, 'flange, gasket and crystal are out of order');
  need(Math.abs((D.flangeZ - D.dialZ) - (D.flangeR - D.dialR)) < 0.02, 'the flange is not at 45 degrees');
  need(D.dialZ > D.caseTop + 0.2 && D.flangeR < D.glassR, 'the dial sits inside the mid-case or the flange passes the crystal');
  need(DIAL.bar.r1 < D.dialR && DIAL.triangle.base < D.dialR && DIAL.ticks.r0 > D.dialR && DIAL.ticks.r1 < D.flangeR, 'a marker or a tick leaves its surface');
  need(D.hourZ[0] - D.markerTop >= 0.1, 'the hour hand does not clear the markers');
  need(D.minuteZ[0] - D.hourZ[1] >= 0.1 && D.secondsZ[0] - D.minuteZ[1] >= 0.1, 'two hands are closer than 0.1 mm');
  need(D.glassUnder - D.capZ >= 0.2 && D.capZ > D.secondsZ[1], 'under 0.2 mm between the hands and the crystal');
  const reach = Math.max(D.minuteLen, D.secondsLen), free = D.dialR + (D.minuteZ[0] - D.dialZ);
  need(reach < free, `a hand reaches r ${reach}, into the flange at r ${free.toFixed(2)}`);
  need(SCALE.triangle.base < D.insertR1 && SCALE.bars.r1 < D.insertR1 && SCALE.hashes.r0 > D.insertR0, 'the scale leaves the insert');
  need(D.backR > D.backCoinR && D.backCoinR > D.backCoinR0 && D.backCoinR0 >= D.backTextR1 && D.backTextR1 > D.backTextR0, 'the back radii are out of order');
  need(D.backR < D.caseEndR && D.backZ < D.backRingZ && D.backRingZ < 0, 'the back is wider than the case or not below it');
  for (const y of [0, 4, 8, 12, 16]) need(Math.hypot(flankX(y), y) > D.backR + 0.5, `the back shows past the flank at y ${y}`);
  need(flankX(D.lugTipY) > D.lugGap / 2 + 0.8, 'the lug is too narrow at its tip');
  need(Math.abs(lugTop(D.lugRootY) - D.caseTop) < 1e-9 && Math.abs(lugTop(D.lugTipY) - lugUnder(D.lugTipY)) < 1e-9, 'the lug nose does not close');
  return bad;
}
