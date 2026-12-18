// Shared dimensions of the Rolex GMT-Master II "Sprite", ref. 126720VTNR (m126720vtnr-0001), mm.
// Sources and methods: research/watch3d/gmt-master-ii-126720vtnr.md.
// [M] maker, [P] press, [R] read off a picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X, 9 o'clock (crown & date!) is -X; z = 0 is the
// underside of the mid-case.
// No three.js here: node loads this file directly to run checkDims().

export const D = {
  // --- mid-case, lugs, crown guards & crown at 9 o'clock (-X) (case.js) ---
  caseR: 19.65,         // [R] mid-case polished flank belly at 3 and 9 (39.3 across; 40.0 bezel overhangs 0.35 mm)
  caseTop: 6.3,         // [E] top of mid-case shoulder where the rotating bezel sits
  lugGap: 20.0,         // [P] between inner faces of the lugs (x = +-10.0)
  lugTipY: 24.0,        // [P] lug tip at +-24.0 -> 48.0 mm lug-to-lug
  lugRootY: 14.2,       // [E] where the brushed lug top begins curving down from caseTop
  lugDrop: 4.0,         // [E] lug top drops 4.0 mm to z = 2.3 at the tip
  lugTipUnder: -1.3,    // [E] lug underside at tip -> 3.6 mm thick at the tip
  crownSide: -1,        // [M] left-handed ("destro"): crown and guards sit at 9 o'clock (-X)
  crownZ: 2.85,         // [E] crown axis height, centred in mid-case under bezel skirt
  crownR: 3.45,         // [R] 6.9–7.0 mm Triplock crown diameter (clears bezelZ0 = 6.35)
  crownX0: 19.85,       // [R] inner face of fluted crown body (at -crownX0 on -X side)
  crownX1: 23.80,       // [R] outer end face carrying coronet + 3 equal Triplock dots (at -crownX1)
  crownFlutes: 24,      // [R] 24 flutes (12 visible across facing half of crown.jpg)
  guardX1: 22.10,       // [R] outer reach of integral crown guards on -X side (crown projects 1.7 mm past guards)
  guardInnerY: 3.85,    // [R] inner clearance of crown guards from crown axis (0.4 mm air around crownR)
  guardOuterY: 7.40,    // [R] outer shoulder of crown guards before blending into case flank

  // --- solid screw-down fluted case back (back.js): everything below z = 0 inside backR ---
  backR: 16.0,          // [R] outer edge of case back meeting mid-case underside
  backFluteR1: 13.2,    // [R] outer radius of fluted wrench ring
  backFluteR0: 12.1,    // [R] inner radius of fluted wrench ring
  backFlatR: 9.6,       // [R] flat brushed centre disc radius
  backZ: -2.0,          // [E] lowest point of flat back centre (glassTop - backZ = 12.00 mm)

  // --- bidirectional 24-click bezel, Cerachrom insert, crystal, Cyclops & gasket (bezel.js) ---
  bezelZ0: 6.35,        // [E] underside of rotating bezel skirt, 0.05 mm above caseTop
  bezelBaseR: 19.45,    // [E] base radius of bezel skirt
  bezelR: 20.0,         // [M] outer radius across bezel rim (40.0 mm official diameter)
  bezelNotchR: 19.55,   // [R] valley radius of the 60 scalloped notches
  bezelNotches: 60,     // [R] 60 outer steel notches (5 per 30 deg on front.png & crown.jpg)
  bezelClicks: 24,      // [P] 24 bidirectional detent clicks (15 deg per click)
  bezelInsertR1: 18.60, // [R] outer radius of black/green Cerachrom ceramic insert
  bezelInsertR0: 15.00, // [R] inner radius of Cerachrom insert
  bezelOuterZ: 8.85,    // [E] outer edge height of ceramic insert (top of notched steel skirt)
  bezelTop: 9.45,       // [E] inner crest height of sloped Cerachrom insert & steel retaining lip
  bezelInnerR: 14.95,   // [R] inner steel retaining lip beside sapphire crystal
  glassR: 14.90,        // [R] flat sapphire crystal radius
  glassTop: 10.0,       // [M] flat sapphire top (0.55 proud of bezelTop; total thickness 12.00 mm)
  glassUnder: 8.65,     // [E] sapphire underside (1.35 mm crystal thickness)
  glassChamfer: 0.25,   // [R] bright chamfer around crystal rim
  gasketZ: 8.55,        // [E] black gasket ring between rehaut and crystal
  cyclopsX: -9.65,      // [R] Cyclops lens centre at 9 o'clock (-X)
  cyclopsW: 7.0,        // [R] Cyclops width along X (radial)
  cyclopsH: 5.6,        // [R] Cyclops height along Y
  cyclopsRise: 0.65,    // [E] Cyclops dome height above glassTop (apex z = 10.65)

  // --- dial, 9 o'clock date aperture, applied markers & engraved rehaut (dial.js) ---
  dialZ: 6.50,          // [E] gloss black lacquer dial plate height
  dialR: 13.95,         // [R] visible dial radius where black meets rehaut
  rehautR: 14.65,       // [R] top radius of sloped engraved rehaut
  rehautZ: 8.50,        // [E] top height of rehaut (2.0 mm vertical rise)
  trackR0: 13.05,       // [R] inner radius of printed minute ticks
  trackR1: 13.75,       // [R] outer radius of printed minute ticks
  markerR1: 12.75,      // [R] outer reach of 12 triangle and 3 & 6 batons
  dotR: 11.45,          // [R] centre radius of the 8 round hour dots
  dotDiam: 2.70,        // [R] outer metal diameter of each round hour dot
  markerTop: 6.95,      // [E] top height of applied 18k white-gold marker surrounds (0.45 above dial)
  dateX: -9.65,         // [R] 9 o'clock date window centre (aligned under Cyclops)
  dateW: 4.60,          // [R] magnified visual date window width (stated trick: enlarged for Cyclops)
  dateH: 3.55,          // [R] magnified visual date window height

  // --- 4-hand stack (hands.js): top face height of each hand, bottom to top ---
  gmtZ: 7.25,           // [E] lowest hand: green 24-hour GMT hand (verified lowest on front.png pinion)
  hourZ: 7.55,          // [E] Mercedes local hour hand
  minuteZ: 7.85,        // [E] sword/baton minute hand
  secondsZ: 8.15,       // [E] lollipop seconds hand
  capZ: 8.38,           // [E] central polished cap top (0.27 mm under crystal underside)
  gmtLen: 13.45,        // [R] tip of GMT triangle (reaches into minute track)
  hourLen: 8.55,        // [R] tip of Mercedes hour hand
  minuteLen: 13.20,     // [R] tip of minute hand
  secondsLen: 13.65,    // [R] tip of seconds hand
};

const clamp0 = (v) => Math.max(0, v);
const LUG_POWER = 1.65;

/** Height of the top of a lug (and case top it continues) at distance |y| from the centre. 2.3 mm at tip. */
export function lugTop(y) {
  const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return D.caseTop - D.lugDrop * Math.pow(t, LUG_POWER);
}

/** Slope dz/d|y| of the lug top curve. */
export function lugSlope(y) {
  const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return -(D.lugDrop * LUG_POWER / (D.lugTipY - D.lugRootY)) * Math.pow(t, LUG_POWER - 1);
}

/** Point `depth` below lugTop at y (y > 0), measured perpendicular to the curve. Returns [y, z]. */
export function underLugTop(y, depth) {
  const s = lugSlope(y), l = Math.hypot(1, s);
  return [y + (s / l) * depth, lugTop(y) - (1 / l) * depth];
}

/** Underside of a lug: level at z = 0 out to |y| = 15, then dropping smoothly to lugTipUnder at lugTipY. */
export function lugUnder(y) {
  const u = clamp0((Math.abs(y) - 15.0) / (D.lugTipY - 15.0));
  return D.lugTipUnder * Math.pow(u, 1.5);
}

/**
 * Outer plan outline of the mid-case and lugs, positive x as a function of y:
 * 19.65 at 3 & 9 o'clock, tapering smoothly to 13.05 at the 24.0 mm lug tip (~3.05 mm lug tip width,
 * matching front.png across y = 12, 16, 20 and 21.5 mm).
 */
export function flankX(y) {
  const s = Math.hypot(y, 5.2) - 5.2;
  return D.caseR - 0.345 * s;
}

/** Checks of totals, clearances and ordering between parts. Returns an array of failures (empty when all hold). */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };

  need(Math.abs(2 * D.bezelR - 40.0) < 0.05, `bezel diameter is ${(2 * D.bezelR).toFixed(2)}, not 40.0`);
  need(Math.abs((D.glassTop - D.backZ) - 12.0) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 12.0`);
  need(Math.abs(2 * D.lugTipY - 48.0) < 0.05, `lug-to-lug is ${(2 * D.lugTipY).toFixed(2)}, not 48.0`);
  need(Math.abs(D.lugGap - 20.0) < 0.05, `lug width is ${D.lugGap.toFixed(2)}, not 20.0`);
  need(D.crownSide === -1, 'crown must be on the left (-1, 9 o\'clock) for ref. 126720VTNR');
  need(D.dateX < -5 && Math.abs(D.dateX - D.cyclopsX) < 0.05, 'date and Cyclops must align at 9 o\'clock (-X)');

  need(D.bezelZ0 > D.caseTop + 0.02, 'bezel does not clear case top');
  need(D.crownZ + D.crownR < D.bezelZ0, 'crown reaches bezel underside');
  need(D.crownX0 > D.caseR && D.crownX1 > D.guardX1 + 1.0, 'crown does not project past guards and flank');
  need(D.guardInnerY > D.crownR + 0.25, 'crown guards intersect crown');

  need(D.bezelInnerR < D.bezelInsertR0 + 0.01 && D.bezelInsertR0 < D.bezelInsertR1 && D.bezelInsertR1 < D.bezelNotchR && D.bezelNotchR < D.bezelR, 'bezel radii are out of order');
  need(D.bezelZ0 < D.bezelOuterZ && D.bezelOuterZ < D.bezelTop, 'bezel heights are out of order');
  need(D.glassR < D.bezelInnerR, 'crystal is wider than bezel inner opening');
  need(D.glassTop - D.bezelTop >= 0.4, 'crystal does not stand proud of bezel');

  need(D.rehautZ < D.gasketZ && D.gasketZ < D.glassUnder, 'rehaut, gasket and crystal underside are out of order');
  need(D.dialR < D.rehautR && D.rehautR < D.glassR, 'dial, rehaut and crystal radii are out of order');
  need(D.trackR1 < D.dialR && D.markerR1 < D.trackR0, 'minute track and markers overlap or leave dial');
  need(D.dotR + D.dotDiam / 2 < D.trackR0, 'round hour dots reach minute track');

  need(D.markerTop <= D.gmtZ - 0.15, 'GMT hand does not clear applied markers');
  const z = [D.gmtZ, D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
  for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.20, `hand stack gap ${i} is under 0.20 mm`);
  need(D.glassUnder - D.capZ >= 0.20, 'under 0.20 mm between centre cap and crystal underside');
  need(D.gmtLen < D.trackR1 && D.minuteLen < D.trackR1 && D.secondsLen < D.dialR, 'a hand is longer than the dial');

  need(lugTop(D.lugTipY) - lugUnder(D.lugTipY) >= 2.0, 'lug tip is thinner than 2.0 mm');
  need(Math.abs(flankX(0) - D.caseR) < 1e-9 && flankX(D.lugTipY) > D.lugGap / 2 + 1.8, 'lug is too narrow at its tip');
  need(D.backR < flankX(D.backR * 0.7) && D.backFluteR0 < D.backFluteR1 && D.backFluteR1 < D.backR && D.backFlatR < D.backFluteR0, 'case back radii are out of order');

  return bad;
}
