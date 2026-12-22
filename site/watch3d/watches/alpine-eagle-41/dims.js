// Shared dimensions of the Chopard Alpine Eagle 41 (298600-3001), mm. Sources and how each was read:
// research/watch3d/alpine-eagle-41.md. [M] maker, [P] press, [R] read off a named picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// No three.js here: node loads this file to run checkDims().
//
// Where 41 mm is measured: across the two flank blocks at 9 and 3 (the crown's guards and their twin), not the bezel.
// With that scale Chopard's front picture also gives the 7 mm crown and the 47 mm lug to lug the press states; the
// round bezel is then 39.7. Heights: Chopard's side picture gives 10.5 over all at that scale, 8% more than the
// 9.70 Chopard states. The stated figure is built: every height below is the picture's, times 0.924.

export const D = {
  // --- mid-case (case.js): a barrel, brushed 12 to 6 on top and round the flanks, polished chamfers ---
  caseW: 41.0,          // [M] across the flank blocks at 9 and 3
  caseTop: 6.0,         // [R] top of the round polished step the bezel stands on (side picture, 5.36 to 6.05)
  stepR: 20.0,          // [R] that step's radius
  lugZ: 5.36,           // [R] the lugs' level brushed top, under the step
  caseUnder: 0.85,      // [R] the barrel's own underside (side picture): level out to underY, then it sweeps down to the lug's end
  flankTop: 5.35,       // [R] the brushed flank's upper edge at its lowest; case.js has the chamfer's width and drop along the case
  underChamfer: 0.2,    // [R] the thin bevel round the underside's edge: the flank runs down to caseUnderAt(y) + this
  shoulderY: 20.4,      // [R] the top is level to here, then falls straight to the lug's end
  endTopY: 23.5,        // [P] 47.0 lug to lug (2 x 23.5), the upper corner of the end face
  endTopZ: 1.95,        // [R] its height
  endUnderY: 21.6,      // [R] the end face's lower corner
  endUnderZ: -0.1,      // [R]
  underY: 19.4,         // [R]
  endX: 12.0,           // [R] half the case's width at its end: the first link is as wide
  caseChamfer: 0.75,    // [R] the polished chamfer's width seen from the front
  notchX: 3.05,         // [R] half the slot in each end that the case's own centre cap sits in
  // --- flank blocks at 3 and 9 (case.js): polished; the crown sits in the gap of the one at 3 ---
  blockY0: 3.0,         // [R] each block runs from this |y|...
  blockY1: 8.1,         // [R] ...to this at its full height, then slopes back to the flank at blockY2
  blockY2: 10.8,        // [R]
  // --- bezel (bezel.js): round, brushed 12 to 6 on top, a polished bevel, a brushed upright flank, eight screws ---
  bezelR: 19.85,        // [R] outer edge
  bezelFlatR: 19.0,     // [R] where the brushed top ends and the polished bevel starts
  bezelInnerR: 15.5,    // [R] inner edge of the brushed top; a polished step runs in to the crystal
  bezelUnder: 6.4,      // [R] foot of the upright flank; a dark gasket line shows between it and caseTop
  bezelEdgeZ: 7.6,      // [R] top of the upright flank, foot of the bevel
  bezelTop: 8.15,       // [R]
  screwR: 17.25,        // [R] the eight screws' circle
  screwDeg: 12.4,       // [R] each stands this far either side of 12, 3, 6 and 9
  screwHeadR: 1.0,      // [R] slotted heads, polished, flush; every slot lies along the bezel's tangent
  screwHoleR: 1.09,     // [R] the fine dark ring round each head
  // --- crystal and rehaut (bezel.js) ---
  glassR: 14.95,        // [R]
  glassTop: 8.5,        // 9.70 over all from backZ
  glassUnder: 7.35,     // [E] thick sapphire
  rehautR0: 14.4,       // [R] the polished wall between the dial's edge and the crystal: foot...
  rehautR1: 14.75,      // [R] ...and top
  // --- crown (case.js): screw-down, on the +X axis ---
  crownZ: 3.35,         // [R] axis height, the middle of the flank
  crownR: 3.5,          // [P] 7 mm across
  crownX0: 20.3,        // [R] start of the fluted body
  crownX1: 23.6,        // [R] its end face, with the compass rose in relief
  crownFlutes: 9,       // [R] the side picture unwrapped round the crown: valleys at 2, 43, 83 ... 323 degrees
  // --- dial (dial.js) ---
  dialZ: 5.5,           // [E] the stamped face
  dialR: 14.45,         // [R] visible edge, under the foot of the rehaut
  ringR0: 13.43,        // [R] the plain, darker minute ring starts here; the stamped field ends
  ringZ: 5.62,          // [P] a "rising lip": the ring stands a little over the field
  hourSquareR: 13.97,   // [R] centre of the twelve lume squares on the ring
  markR0: 8.95,         // [R] the numerals' and batons' inner end (the builder measures each)
  markR1: 12.75,        // [R] and outer end
  appliedTop: 6.0,      // [E] top of the applied numerals and batons
  dateR: 12.0,          // [R] middle of the date window
  dateDeg: 135,         // [R] its direction: half past four, upright to that radius
  dateZ: 4.95,          // [E] face of the date disc
  // --- hands (hands.js): tops ---
  hourZ: 6.45, hourT: 0.22,      // [E] top of the hour hand and its thickness
  minuteZ: 6.8, minuteT: 0.22,   // [E]
  secondsZ: 7.08, secondsT: 0.16,// [E]
  capZ: 7.13,                    // [E] top of the seconds hand's hub
  hourLen: 8.6,         // [R] pivot to tip
  minuteLen: 12.55,     // [R]
  secondsLen: 14.1,     // [R] onto the ring
  hourTail: 2.66,       // [R]
  minuteTail: 2.7,      // [R]
  secondsTail: 5.1,     // [R] the feather's end
  // --- case back (back.js): everything below z = 0 but the movement ---
  rimR: 19.45,          // [R] a polished round rim under the barrel, from its underside down to z = 0 (between the flank blocks)
  backR: 19.1,          // [R] the back ring over its polished edge...
  backFlatR: 18.55,     // [R] ...a slope falling to the brushed face's outer edge
  backRimZ: -0.95,      // [R] the brushed ring's face
  backGlassR: 15.1,     // [R] the brushed face's inner edge, where the satin collar round the glass starts
  backZ: -1.2,          // lowest point: the raised collar round the glass
  backGlassZ: -1.1,     // [E] outer face of the sapphire
  backGlassThick: 0.6,  // [E]
  backScrewR: 16.75,    // [R] eight screws, in four pairs
  backScrewDeg: 12.5,   // [R]
  backScrewHeadR: 1.05, // [R]
  // --- movement (movement.js): Calibre 01.01-C, behind the glass, seen from -Z ---
  movementR: 14.4,      // [M] 28.8 across
  movementZ: 0.55,      // [E] the bridges' faces; the movement goes up from here towards the dial (4.95 thick, [M])
  rotorZ: -0.3,         // [E] the rotor's face nearest the glass: nothing of the movement is lower
};

// The back is seen from behind with 12 o'clock up: the crown is then on the LEFT, as on Chopard's picture
// (b-chopard-04.jpg). back.js and movement.js are built facing +Z in a group turned half a turn about Y, so a point the
// picture shows at (right, up) of the centre is built at x = right, y = up inside that group.

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** Height of the case's top at |y|: level, then a straight fall to the end. */
export function caseTopAt(y) {
  const t = clamp01((Math.abs(y) - D.shoulderY) / (D.endTopY - D.shoulderY));
  return D.lugZ + (D.endTopZ - D.lugZ) * t;
}
/** Height of the case's underside at |y|. */
export function caseUnderAt(y) {
  const t = clamp01((Math.abs(y) - D.underY) / (D.endUnderY - D.underY));
  return D.caseUnder + (D.endUnderZ - D.caseUnder) * t;
}
// The barrel's outline seen from above, half-widths read every 0.75 mm on the front picture (mean of the four corners).
const EDGE = [[0, 19.6], [8, 18.4], [10.8, 17.1], [11.75, 16.48], [13.25, 15.77], [14.75, 15.11], [16.25, 14.48], [17.75, 13.88], [19.25, 13.34], [20.75, 12.8], [22.25, 12.3], [23.5, 12.0]];
/** Outer edge of the barrel (without the flank blocks) as a positive x at |y|. */
export function caseEdgeX(y) {
  const a = Math.min(Math.abs(y), EDGE[EDGE.length - 1][0]);
  for (let i = 1; i < EDGE.length; i++) if (a <= EDGE[i][0]) { const [y0, x0] = EDGE[i - 1], [y1, x1] = EDGE[i]; return x0 + (x1 - x0) * (a - y0) / (y1 - y0); }
  return D.endX;
}

/** Returns a list of failures, empty when every check holds. */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  const near = (a, b, tol = 0.011) => Math.abs(a - b) <= tol;
  need(near(D.glassTop - D.backZ, 9.7), `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 9.70`);
  need(near(D.caseW, 41), `the case is ${D.caseW} across, not 41`);
  need(near(2 * D.endTopY, 47, 0.051), `lug to lug is ${2 * D.endTopY}, not 47`);
  need(near(2 * D.crownR, 7), 'the crown is not 7 across');
  need(near(2 * D.movementR, 28.8), 'the movement is not 28.8 across');
  need(near(caseEdgeX(D.endTopY), D.endX), 'the outline does not end at endX');
  for (let y = 0; y < D.endTopY; y += 0.5) need(caseEdgeX(y + 0.5) <= caseEdgeX(y) + 1e-9, `the outline widens at y ${y}`);
  const stack = [
    ['backZ', D.backZ], ['backGlassZ', D.backGlassZ], ['the back glass, inside', D.backGlassZ + D.backGlassThick], ['rotorZ', D.rotorZ],
    ['movementZ', D.movementZ], ['dateZ', D.dateZ], ['dialZ', D.dialZ], ['ringZ', D.ringZ], ['appliedTop', D.appliedTop],
    ['the hour hand, underside', D.hourZ - D.hourT], ['hourZ', D.hourZ], ['the minute hand, underside', D.minuteZ - D.minuteT], ['minuteZ', D.minuteZ],
    ['the seconds hand, underside', D.secondsZ - D.secondsT], ['secondsZ', D.secondsZ], ['capZ', D.capZ], ['glassUnder', D.glassUnder], ['bezelTop', D.bezelTop], ['glassTop', D.glassTop],
  ];
  for (let i = 1; i < stack.length; i++) need(stack[i][1] > stack[i - 1][1], `${stack[i][0]} is not above ${stack[i - 1][0]}`);
  need(D.rotorZ - (D.backGlassZ + D.backGlassThick) >= 0.2 - 1e-9, 'the rotor is less than 0.2 from the back glass');
  need(D.hourZ - D.hourT - D.appliedTop >= 0.2 - 1e-9, 'the hour hand is less than 0.2 over the applied markers');
  need(D.minuteZ - D.minuteT - D.hourZ >= 0.1 - 1e-9, 'the minute hand is less than 0.1 over the hour hand');
  need(D.secondsZ - D.secondsT - D.minuteZ >= 0.1 - 1e-9, 'the seconds hand is less than 0.1 over the minute hand');
  need(D.glassUnder - D.capZ >= 0.2 - 1e-9, 'the hands are less than 0.2 under the crystal');
  need(D.caseTop < D.bezelUnder && D.bezelUnder < D.bezelEdgeZ && D.bezelEdgeZ < D.bezelTop, 'the bezel heights are out of order');
  need(D.glassR < D.bezelInnerR && D.bezelInnerR < D.screwR - D.screwHoleR && D.screwHeadR < D.screwHoleR && D.screwR + D.screwHoleR < D.bezelFlatR && D.bezelFlatR < D.bezelR, 'the bezel rings are out of order');
  need(D.ringR0 < D.dialR && D.rehautR0 <= D.dialR && D.rehautR0 < D.rehautR1 && D.rehautR1 <= D.glassR, 'the rehaut does not sit between the dial and the crystal');
  need(D.markR1 < D.ringR0 && D.hourLen < D.markR0 + 0.2 && D.minuteLen < D.ringR0 && D.secondsLen < D.rehautR0 - 0.2, 'a hand or a marker overshoots');
  need(D.crownX0 < D.caseW / 2 && D.crownX1 > D.caseW / 2 + 2.5, 'the crown does not stand out of its guards');
  need(D.crownZ - D.crownR > D.backRimZ && D.crownX0 > D.bezelR, 'the crown meets the back or the bezel');
  need(D.backGlassR < D.backScrewR - D.backScrewHeadR && D.backScrewR + D.backScrewHeadR < D.backFlatR && D.backFlatR < D.backR && D.backR < D.rimR && D.rimR < caseEdgeX(0), 'the case back rings are out of order');
  need(D.movementZ + 4.95 <= D.dialZ + 0.01, 'the movement does not fit under the dial');
  return bad;
}
