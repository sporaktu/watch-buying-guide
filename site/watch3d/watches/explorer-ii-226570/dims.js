// Every shared size of the Explorer II 226570 (white dial), in mm. Pure numbers: no three.js, loads in node.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X, z = 0 is the underside of the mid-case.
// Sources are in research/watch3d/explorer-ii-226570.md. [M] stated by the maker, [P] stated or measured by the press,
// [R] read off a named picture, [E] estimate. Plan sizes (x, y, r) are read off the maker's front picture at 45.4 px/mm.
// No true profile of this watch was found, so every height is an estimate tied to the 12.5 total and to two tilted pictures.

export const D = {
  // ---- case.js ----------------------------------------------------------------------------------------------------
  caseR: 20.75,          // [R] half width at 3 and 9 o'clock, hidden under the bezel from the front
  caseTop: 5.85,         // [E] the lug tops' height where they meet the bezel
  lugGap: 22.0,          // [R] 0.53 of the bezel on a real watch's front picture; not on the maker's page
  wallY: 19.3,           // [E] the flat wall between the lugs that carries the reference engraving
  lugTipY: 24.97,        // [R] 49.9 lug to lug (press: 50 to 50.5)
  lugTipOuterY: 24.64,   // [R] the tip is cut a little slanted: its outer corner is 0.33 shorter
  lugRootY: 8.0,         // [R] where the lug tops start to fall (the curve is almost level to y 17)
  lugDrop: 5.2,          // [R] how far they have fallen at the tip
  lugFall: 0.6,          // [R] and how much lower the flank's edge lies than the edge beside the end link (0.5 to 1 read)
  lugTipUnder: -2.4,     // [R] underside of the lug tip
  crownZ: 2.75,          // [E]
  crownR: 3.55,          // [R] over the ridges of the flutes
  crownX0: 21.15,        // [R] inner end of the fluted part
  crownX1: 23.2,         // [R] outer end of the fluted part
  crownCapX: 24.0,       // [R] top of the polished cap; the raised coronet stands 0.2 above it
  crownFlutes: 24,       // [R] 0.93 apart on swe-3-4-left
  crownFluteDepth: 0.34, // [R]
  guardX: 22.98,         // [R] flat outer face of the crown guards
  guardY0: 4.05,         // [R] inner corner of that face, each side of the crown's axis
  guardY1: 6.45,         // [R] outer corner of that face
  guardShoulderX: 20.5,  // [R] where the guard's hollow outer slope has come down to, at guardShoulderY
  guardShoulderY: 7.9,   // [R]
  guardFootY: 11.6,      // [R] the guard has run out into the lug's own flank
  // ---- back.js ----------------------------------------------------------------------------------------------------
  backRingR: 18.9,       // [R] wide circular-brushed ring
  backR: 16.6,           // [E] the opening in the mid-case that the back closes
  backFluteR1: 14.7,     // [R] outer edge of the narrow ring of fine rounded flutes
  backFluteR0: 13.7,     // [R] its inner edge
  backFlatR: 13.0,       // [R] flat centre, brushed in straight lines, no engraving
  backFlutePitch: 0.58,  // [R] from flute to flute
  backZ: -2.8,           // [E] lowest point of the watch head
  // ---- bezel.js: fixed ring, sapphire, Cyclops ----------------------------------------------------------------------
  bezelZ0: 5.9,          // [E] foot of the bezel, 0.05 above the case top: a fine dark seam
  bezelR: 21.0,          // [M] 42 mm
  bezelStepZ: 6.38,      // [R] a polished step at the foot (0.48 high), then the wall
  bezelEdgeZ: 6.85,      // [R] top of the polished wall at bezelR
  bezelFaceR1: 20.62,    // [R] outer edge of the brushed face
  bezelFaceZ1: 7.23,     // [R]
  bezelFaceR0: 17.18,    // [R] inner edge of the brushed face: it falls outward by 0.485 a mm, about 26 degrees
  bezelFaceZ0: 8.9,      // [R]
  bezelPeakR: 16.66,     // [R] ridge of the polished inner chamfer
  bezelPeakZ: 9.05,      // [R]
  bezelInnerR: 16.2,     // [R] inner edge, beside the sapphire
  bezelInnerZ: 8.87,     // [R]
  numeralR0: 17.82,      // [R] the 24-hour figures stand between these radii, read at 3 and 9 o'clock, where the maker's
  numeralR1: 19.94,      // [R] picture, tilted 6.7 degrees, does not change a radius
  numeralH: 2.12,        // [R] figure height
  numeralStroke: 0.55,   // [R]
  triangleR0: 17.56,     // [R] point of the odd-hour triangles, toward the centre
  triangleR1: 18.27,     // [R] their base
  triangleW: 1.33,       // [R]
  engraveDepth: 0.14,    // [E] figures are sunk and filled matte black
  glassR: 16.12,         // [R]
  glassTop: 9.7,         // [E]
  glassUnder: 8.1,       // [E] flat underside
  glassChamfer: 0.3,     // [E]
  lensX: 10.25,          // [R] middle of the Cyclops
  lensHalfX: 3.65,       // [R]
  lensHalfY: 2.9,        // [R] flat top and bottom, curved sides; centred on 3 o'clock
  lensRise: 0.85,        // [E]
  // ---- dial.js ------------------------------------------------------------------------------------------------------
  // The kit's sapphire does not bend light, so the dial and hands stand where they APPEAR to stand through the real one,
  // about 0.8 higher than they are. A stated trick.
  dialZ: 6.44,           // [R] apparent
  dialR: 15.04,          // [R]
  rehautR: 15.63,        // [R] top of the engraved inner ring
  rehautZ: 8.1,          // [E]
  ledgeR: 16.2,          // [R] steel or gasket ledge out to the bezel
  trackR0: 14.18,        // [R] minute ticks
  trackR1: 14.99,        // [R]
  markerR: 12.5,         // [R] centres of the round markers
  markerRound: 1.36,     // [R] their outer radius
  markerFrame: 0.26,     // [R] width of the matte black frames of the triangle and the batons
  markerFrameRound: 0.32, // [R] and of the round markers
  markerTop: 6.79,       // [R] apparent
  batonR0: 9.22,         // [R] the 6 and 9 batons, and
  batonR1: 13.87,        // [R]
  batonW: 1.83,          // [R]
  triHalfW: 2.05,        // [R] the 12 triangle: its base at batonR1
  triPointY: 9.27,       // [R] and its point
  dateX: 10.2,           // [R] middle of the date window as seen through the lens
  // ---- hands.js -----------------------------------------------------------------------------------------------------
  hourZ: 7.0,            // each hand is 0.1 thick, measured from its underside at these heights
  gmtZ: 7.2,             // [R] order from the dial up: hour, 24-hour, minute, seconds
  minuteZ: 7.4,
  secondsZ: 7.6,
  capZ: 7.85,            // top of the seconds hand's boss
  handThick: 0.1,       // [E]
  hourTip: 8.89,         // [R]
  hourRingR: 5.195,       // [R] middle of the Mercedes ring
  hourRing: 1.9,         // [R] its outer radius
  minuteTip: 13.76,      // [R]
  minuteW: 2.066,         // [R]
  minuteLumeR0: 2.189,    // [R]
  minuteLumeR1: 10.802,    // [R]
  minuteLumeW: 1.093,     // [R]
  secondsTip: 14.28,      // [R]
  secondsDiscR: 8.034,     // [R] middle of the lumed disc
  secondsDisc: 1.13,     // [R] its radius
  secondsTailR: 5.09,     // [R] middle of the counterweight
  secondsTail: 0.65,     // [R] its radius
  gmtTip: 14.16,         // [R]
  gmtArrowR0: 7.83,      // [R] base of the arrow
  gmtArrowW: 3.286,        // [R]
  gmtArrowR1: 11.83,     // [R] the arrow has closed to a thin stem that runs on to the tip
  gmtStemW: 0.92,         // [R] at the hub, 0.58 at the arrow
};

const clamp0 = (v) => Math.max(0, v);
const LUG_POWER = 5.8;

/**
 * Height of the lug tops beside the end link at a distance y from the middle. Read off the seam between lug and end link
 * on the tilted dealer picture, whose camera was solved from the bezel, and fitted within 0.05 from y 18 to 24.
 */
export function lugTop(y) {
  const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return D.caseTop - D.lugDrop * t ** LUG_POWER;
}

/** Its slope dz/d|y| (negative: falling toward the tip). */
export function lugSlope(y) {
  const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return -(D.lugDrop * LUG_POWER / (D.lugTipY - D.lugRootY)) * t ** (LUG_POWER - 1);
}

/** The point `depth` under the lug-top curve at y, square to it: [y, z]. The curve runs on past the tip. */
export function underLugTop(y, depth) {
  const s = lugSlope(y), l = Math.hypot(1, s);
  return [y + (s / l) * depth, lugTop(y) - (1 / l) * depth];
}

/** Underside of the lugs: flat under the case, bending down over 7 mm from y 12, then straight to the tip. */
export function lugUnder(y) {
  const bend = (t) => (t < 7 ? t * t / 14 : t - 3.5);
  return D.lugTipUnder * bend(clamp0(Math.abs(y) - 12)) / bend(D.lugTipY - 12);
}

/** Half width of the case at y without the crown guards: one curve fitted to the maker's outline within 0.04. */
export function flankX(y) {
  return 23.0528 - 0.404 * Math.hypot(y, 5.7);
}

/** Height of the bezel's sloping brushed face at radius r. */
export function bezelFaceZ(r) {
  const t = (r - D.bezelFaceR0) / (D.bezelFaceR1 - D.bezelFaceR0);
  return D.bezelFaceZ0 + (D.bezelFaceZ1 - D.bezelFaceZ0) * t;
}

/** Sizes that must hold for the parts to fit. Returns a list of failures, empty when all is well. */
export function checkDims() {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); };
  const between = (v, a, b, what) => need(v >= a && v <= b, `${what} is ${v.toFixed(3)}, not ${a} to ${b}`);
  between(D.glassTop - D.backZ, 12.4, 12.8, 'the thickness');
  between(2 * D.lugTipY, 49.7, 50.5, 'lug to lug');
  between(2 * D.bezelR, 41.99, 42.01, 'the bezel');
  between(D.lugGap / (2 * D.bezelR), 0.515, 0.535, 'the lug gap over the bezel');
  between(D.bezelFaceR0 / D.bezelR, 0.813, 0.823, 'the inner edge of the brushed face over the bezel');
  between(D.dialR / D.bezelR, 0.711, 0.721, 'the dial over the bezel');
  between(flankX(0), D.caseR - 0.03, D.caseR + 0.03, 'half the case at 3 o\'clock');
  need(D.caseR < D.bezelR, 'the case shows outside the bezel at 9 o\'clock');
  between(D.bezelZ0 - D.caseTop, 0.02, 0.1, 'the seam under the bezel');
  between((D.bezelFaceZ0 - D.bezelFaceZ1) / (D.bezelFaceR1 - D.bezelFaceR0), 0.42, 0.54, 'the slope of the brushed face');
  need(D.numeralR0 > D.bezelFaceR0 + 0.3 && D.numeralR1 < D.bezelFaceR1 - 0.3, 'the 24-hour figures leave the brushed face');
  need(D.triangleR0 > D.bezelFaceR0 + 0.2, 'the odd-hour triangles leave the brushed face');
  const rising = (list, what) => list.forEach((k, i) => { if (i) need(D[k] > D[list[i - 1]], `${what}: ${k} is not above ${list[i - 1]}`); });
  rising(['backZ', 'lugTipUnder', 'crownZ', 'caseTop', 'bezelZ0', 'bezelStepZ', 'bezelEdgeZ', 'bezelFaceZ1', 'bezelInnerZ', 'bezelFaceZ0', 'bezelPeakZ', 'glassTop'], 'heights');
  rising(['trackR0', 'trackR1', 'dialR', 'rehautR', 'glassR', 'bezelInnerR', 'bezelPeakR', 'bezelFaceR0', 'numeralR0', 'numeralR1', 'bezelFaceR1', 'bezelR'], 'radii');
  rising(['backFlatR', 'backFluteR0', 'backFluteR1', 'backR', 'backRingR', 'caseR'], 'back radii');
  between(D.glassTop - D.bezelPeakZ, 0.4, 0.9, 'the sapphire above the bezel');
  need(D.crownX0 > D.bezelR + 0.1, 'the crown runs into the bezel');
  need(D.crownZ + D.crownR < D.bezelStepZ + 0.05, 'the crown stands above the bezel\'s foot');
  need(D.guardY0 > D.crownR + 0.3, 'the crown guards touch the crown');
  need(D.guardX < D.crownX1, 'the crown guards reach past the crown\'s flutes');
  // the stack over the dial: 0.2 clear of the markers, a hand and 0.08 of air between hands, 0.2 under the sapphire
  need(D.markerTop - D.dialZ > 0.25, 'the markers do not stand off the dial');
  need(D.hourZ - D.markerTop >= 0.2, 'the hour hand scrapes the markers');
  ['hourZ', 'gmtZ', 'minuteZ', 'secondsZ'].forEach((k, i, a) => { if (i) between(D[k] - D[a[i - 1]] - D.handThick, 0.075, 0.2, `the air under ${k}`); });
  need(D.capZ > D.secondsZ + D.handThick, 'the seconds hand\'s boss is below the hand');
  need(D.glassUnder - D.capZ >= 0.2, 'the hands touch the sapphire');
  need(D.secondsTip < D.dialR - 0.3 && D.gmtTip < D.dialR - 0.3, 'a hand reaches the inner ring');
  need(D.hourTip < D.markerR && D.minuteTip < D.trackR0, 'the hour or minute hand is too long');
  need(D.rehautZ <= D.glassUnder, 'the inner ring stands above the underside of the sapphire');
  between(D.lugTipY - D.lugTipOuterY, 0.2, 0.5, 'the slant of the lug tips');
  need(lugTop(D.lugTipY) - lugUnder(D.lugTipY) >= 2.85, 'the lug tip is thinner than a link');
  need(D.wallY < D.lugTipY - 4 && D.wallY > D.backR, 'the wall between the lugs is misplaced');
  need(D.backRingR < D.wallY, 'the back\'s ring reaches past the wall between the lugs');
  need(D.lensX - D.lensHalfX > 5 && D.lensX + D.lensHalfX < D.glassR - D.glassChamfer - 0.5, 'the Cyclops leaves the sapphire');
  return bad;
}
