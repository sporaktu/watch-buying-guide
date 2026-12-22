// Shared dimensions of the Tissot PRX 40 mm quartz (T137.410.11.041.00), mm. Sources and how each was read:
// research/watch3d/tissot-prx-40-quartz.md. [M] maker, [P] press, [R] read off a named picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case in its middle.
// No three.js here: node loads this file to run checkDims().
//
// Pictures: FRONT = front-T137.410.11.041.00.png, 38.2 px/mm, centre pixel (1495.5, 1499), all but free of perspective.
// PROFILE = profile-....png, seen from 3 o'clock at about 120 mm, its heights scaled to meet the 10.40 stated.
// BACK = back-...-closed-caseback.png, 32.54 px/mm, centre pixel (1497, 1499.5).

export const D = {
  // --- mid-case (case.js): one slab, its outline EDGE below; brushed 12 to 6 on top, brushed along its upright flanks ---
  caseW: 40.0,          // [M] across the flanks at 9 and 3
  caseTop: 3.94,        // [R] PROFILE: the level brushed top
  chamferIn: 0.5,       // [R] FRONT: the polished chamfer round the top's edge, 0.45 to 0.53 wide seen from the front...
  chamferDown: 0.6,     // [R] PROFILE: ...and this far down the flank
  bendY: 19.3,          // [R] FRONT, PROFILE: from here the top slopes down to the lug's end, a brushed face with a crisp fold
  lugTipY: 21.85,       // [R] the foot of that slope: 43.7 lug to lug (press: 44.25 and 44.6)
  lugTipZ: 1.70,        // [R] PROFILE
  lugEndZ: 0.4,         // [R] the end face is upright from the tip to here...
  lugFootY: 20.8,       // [R] ...then leans in to its lowest corner
  lugFootZ: -1.64,      // [R]
  slotX: 6.0,           // [M] 12.00 "lug width": half the slot in each end, for the end link's tongue
  slotY: 19.8,          // [R] FRONT: the slot's floor
  slotR: 0.35,          // [R] FRONT: radius of the slot's corners in plan
  // --- the round polished step under the case, and the case back (back.js) ---
  ringR: 19.4,          // [R] BACK: the polished ring round the back, outer edge...
  ringR1: 18.5,         // [R] BACK: ...and inner edge
  ringZ0: -0.3,         // [R] PROFILE: its top, at the outer edge
  ringZ1: -0.93,        // [R] PROFILE: its lower edge
  backR: 18.05,         // [R] BACK 17.95, PROFILE 18.4: the closed back's brushed band
  backBandZ0: -1.37,    // [R] PROFILE: the band's top, over a dark gap...
  backBandZ1: -2.58,    // [R] ...and its lower edge
  backPlateR: 16.0,     // [R] BACK: the engraved plate; a brushed slope runs from the band up to it
  backSlopeZ: -2.96,    // [R] PROFILE: the slope's inner end, a small step under the plate
  backZ: -3.25,         // the lowest point: the plate's face
  backTextR0: 13.76,    // [R] BACK: the ring of lettering, inner edge of the capitals...
  backTextR1: 14.54,    // [R] ...and outer
  // --- bezel (bezel.js): round, polished ---
  bezelGapZ: 4.2,       // [R] PROFILE: foot of the bezel's upright wall; a dark gap between it and caseTop
  bezelGapR: 18.15,     // [E] the gap's floor
  bezelR: 18.5,         // [R] FRONT: outer edge
  bezelEdgeZ: 5.12,     // [R] PROFILE: top of the upright wall, foot of the bevel
  bezelBevelR: 17.3,    // [R] FRONT: the bevel's inner edge
  bezelBevelZ: 6.41,    // [R] PROFILE
  bezelTop: 6.83,       // [R] PROFILE: a small upright step, then the flat ring round the crystal
  bezelFlatR1: 17.22,   // [R] FRONT: that ring's outer edge
  bezelFlatR0: 16.78,   // [R] FRONT: and its inner
  // --- crystal and rehaut (bezel.js) ---
  glassR: 16.72,        // [R] FRONT
  glassTop: 7.15,       // 10.40 over all from backZ
  glassUnder: 5.92,     // [E] a flat sapphire, 1.23 thick
  glassBevel: 0.22,     // [R] FRONT: the bright line round the crystal's edge
  rehautR0: 15.6,       // [R] FRONT: foot of the steel wall between the dial and the crystal...
  rehautR1: 16.42,      // [R] ...and its top
  // --- crown (case.js) on the +X axis ---
  crownZ: 1.4,          // [R] PROFILE: axis height, lower than the middle of the flank
  crownR: 2.47,         // [R] FRONT: over the teeth, 4.94 across
  crownX0: 19.85,       // [R] FRONT: start of the teeth
  crownX1: 21.85,       // [R] end of the teeth, start of the domed satin face
  crownX2: 22.75,       // [R] the dome's crest
  crownT: 0.15,         // [R] the raised polished T stands this far off the dome: 22.9 over all
  // --- dial (dial.js) ---
  dialZ: 4.0,           // [E]
  dialR: 15.6,          // [R] FRONT: visible edge
  ringDialR: 14.25,     // [R] FRONT: outside this the sunray stops and a plain, darker ring carries the minutes
  minuteR0: 14.3,       // [R] FRONT
  minuteR1: 14.95,      // [R]
  minuteW: 0.13,        // [R]
  markR0: 11.03,        // [R] FRONT: the applied markers' inner end (12.2 at 3 o'clock, beside the date)
  markR3: 12.2,         // [R]
  markR1: 15.09,        // [R] and outer end
  markW: 0.65,          // [R] width of a marker; the double one at 12 is 1.31 over all
  markW12: 1.31,        // [R]
  markTop: 4.42,        // [E] their top
  markLume: 12.1,       // [R] the lume strip runs from here to the outer end (13.0 at 3 o'clock)
  dateX0: 8.52, dateX1: 11.86, dateY: 1.29,       // [R] FRONT: the window's outer edge; its walls slope in, blue...
  dateIn: 0.28,         // [R] ...by this much, to a corner radius of 0.17
  dateZ: 3.62,          // [E] face of the date disc
  // --- hands (hands.js): tops ---
  hourZ: 4.88, hourT: 0.22,      // [E]
  minuteZ: 5.22, minuteT: 0.22,  // [E]
  secondsZ: 5.46, secondsT: 0.12,// [E]
  capZ: 5.66,                    // [E] top of the seconds hand's hub
  hourLen: 9.55, hourTail: 2.2,      // [R] FRONT, pivot to tip
  minuteLen: 14.03, minuteTail: 2.18,// [R]
  secondsLen: 15.09, secondsTail: 3.07,  // [R]
  hourW: 1.5, minuteW2: 1.4, secondsW: 0.18,   // [R] widths
  hourLume: [4.93, 8.8], minuteLume: [4.89, 13.5],   // [R] the lume slots, from and to, 0.62 wide
};

/** Half the case's width at |y|, read off FRONT every 1.5 mm or so: straight tapers and a round belly at 3 and 9. */
export const EDGE = [[0, 20.0], [1.47, 19.93], [3.04, 19.74], [4.6, 19.37], [6.18, 18.93], [10.9, 17.37], [15.6, 15.8], [19.3, 14.56], [21.85, 13.6]];
export function caseEdgeX(y) {
  const a = Math.min(Math.abs(y), D.lugTipY);
  if (a <= 6.18) {                                   // the belly: a smooth curve through its five readings, meeting the straight at its slope
    const t = a / 6.18, s = -0.331 * 6.18, c = 18.93 - 20.0;
    return 20.0 + (3 * c - s) * t * t + (s - 2 * c) * t * t * t;
  }
  for (let i = 5; i < EDGE.length; i++) if (a <= EDGE[i][0]) { const [y0, x0] = EDGE[i - 1], [y1, x1] = EDGE[i]; return x0 + (x1 - x0) * (a - y0) / (y1 - y0); }
  return EDGE[EDGE.length - 1][1];
}
/** The top of the case, and beyond its fold the slope the lugs and the end link share, at |y|. */
export const SLOPE = (D.lugTipZ - D.caseTop) / (D.lugTipY - D.bendY);   // -0.878: 41.3 degrees down
export const caseTopAt = (y) => (Math.abs(y) <= D.bendY ? D.caseTop : D.caseTop + SLOPE * (Math.abs(y) - D.bendY));
/** The arched underside of the flank at |y|, read off PROFILE. */
const UNDER = [[0, 0], [9, 0], [11.2, -0.05], [13.5, -0.16], [15.1, -0.4], [16.7, -0.7], [18.6, -1.1], [19.9, -1.47], [20.8, -1.64]];
export function caseUnderAt(y) {
  const a = Math.min(Math.abs(y), D.lugFootY);
  for (let i = 1; i < UNDER.length; i++) if (a <= UNDER[i][0]) { const [y0, z0] = UNDER[i - 1], [y1, z1] = UNDER[i]; return z0 + (z1 - z0) * (a - y0) / (y1 - y0); }
  return D.lugFootZ;
}

/** Returns a list of failures, empty when every check holds. */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  const near = (a, b, tol = 0.011) => Math.abs(a - b) <= tol;
  need(near(D.glassTop - D.backZ, 10.4), `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 10.40`);
  need(near(D.caseW, 40) && near(2 * caseEdgeX(0), 40), `the case is ${(2 * caseEdgeX(0)).toFixed(2)} across, not 40`);
  need(near(2 * D.slotX, 12), 'the slot is not 12 wide');
  need(2 * D.lugTipY > 43.3 && 2 * D.lugTipY < 44.7, `lug to lug is ${2 * D.lugTipY}, not 43.4 to 44.6`);
  for (let y = 0; y < D.lugTipY; y += 0.25) need(caseEdgeX(y + 0.25) <= caseEdgeX(y) + 1e-9, `the outline widens at y ${y}`);
  for (const [y, x] of EDGE) need(near(caseEdgeX(y), x, 0.06), `the outline misses its reading at y ${y} by ${(caseEdgeX(y) - x).toFixed(3)}`);
  const stack = [
    ['backZ', D.backZ], ['backSlopeZ', D.backSlopeZ], ['backBandZ1', D.backBandZ1], ['backBandZ0', D.backBandZ0], ['ringZ1', D.ringZ1], ['ringZ0', D.ringZ0], ['dateZ', D.dateZ],
    ['caseTop', D.caseTop], ['dialZ', D.dialZ], ['markTop', D.markTop], ['the hour hand, underside', D.hourZ - D.hourT], ['hourZ', D.hourZ],
    ['the minute hand, underside', D.minuteZ - D.minuteT], ['minuteZ', D.minuteZ], ['the seconds hand, underside', D.secondsZ - D.secondsT], ['secondsZ', D.secondsZ],
    ['capZ', D.capZ], ['glassUnder', D.glassUnder], ['bezelTop', D.bezelTop], ['glassTop', D.glassTop],
  ];
  for (let i = 1; i < stack.length; i++) need(stack[i][1] > stack[i - 1][1], `${stack[i][0]} is not above ${stack[i - 1][0]}`);
  need(D.hourZ - D.hourT - D.markTop >= 0.2 - 1e-9, 'the hour hand is less than 0.2 over the applied markers');
  need(D.minuteZ - D.minuteT - D.hourZ >= 0.1 - 1e-9, 'the minute hand is less than 0.1 over the hour hand');
  need(D.secondsZ - D.secondsT - D.minuteZ >= 0.1 - 1e-9, 'the seconds hand is less than 0.1 over the minute hand');
  need(D.glassUnder - D.capZ >= 0.2 - 1e-9, 'the hands are less than 0.2 under the crystal');
  const rings = [D.rehautR0, D.rehautR1, D.glassR, D.bezelFlatR0, D.bezelFlatR1, D.bezelBevelR, D.bezelR];
  for (let i = 1; i < rings.length; i++) need(rings[i] > rings[i - 1], `ring ${i} of the bezel is out of order`);
  need(D.caseTop < D.bezelGapZ && D.bezelGapZ < D.bezelEdgeZ && D.bezelEdgeZ < D.bezelBevelZ && D.bezelBevelZ < D.bezelTop, 'the bezel heights are out of order');
  need(D.bezelR < D.bendY && D.bezelR < caseEdgeX(0) - D.chamferIn && D.bezelR < D.slotY, 'the bezel overhangs the case');
  need(D.backPlateR < D.backR && D.backR < D.ringR1 && D.ringR1 < D.ringR && D.ringR < caseEdgeX(0) && D.ringR < D.slotY, 'the rings of the back are out of order');
  need(D.markR1 < D.dialR && D.minuteR1 < D.dialR && D.ringDialR < D.minuteR0 && D.secondsLen < D.dialR && D.minuteLen < D.minuteR0 && D.hourLen < D.markR0, 'a hand or a marker overshoots');
  need(D.dateX1 < D.markR3 && D.dateX0 > D.minuteTail, 'the date window meets the marker');
  need(D.crownX0 < 20 && D.crownX2 > 22 && D.crownZ - D.crownR > D.backBandZ0 && D.crownZ + D.crownR < D.caseTop, 'the crown is not on the flank');
  return bad;
}
