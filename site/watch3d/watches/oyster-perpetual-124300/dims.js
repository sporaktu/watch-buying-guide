// Shared dimensions of the Rolex Oyster Perpetual 41 (ref. 124300-0005), mm.
// Sources and marks: research/watch3d/oyster-perpetual-124300.md.
// [M] maker, [P] press, [R] read off a named picture at a stated scale, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// Overall: 39.50 across mid-case belly (39.10 across bezel; nominal 41 mm), 11.70 thick (back to crystal top),
// 47.35 lug tip to lug tip, 21.0 between the lugs.
// No three.js here: node loads this file to run checkDims().

export const D = {
  // --- mid-case, lugs, crown (case.js) ---
  caseR: 19.75,         // [R] mid-case belly at 3 & 9 o'clock (gassan 39.26 mm; nominal 41 mm)
  caseTop: 5.45,        // [E] shoulder where bezel sits (proportioned from bucherer side PNG)
  lugGap: 21.0,         // [P] inner lug faces at x = +-10.5 (Fratello, Monochrome, Delugs)
  lugTipY: 23.675,      // [P] 47.35 mm lug tip to lug tip (Hodinkee caliper; gassan 47.49)
  lugRootY: 14.8,       // [E] lug top starts falling away from caseTop here
  lugDrop: 3.95,        // [E] lug top falls to z = 1.50 at the tip
  lugTipUnder: -1.9,    // [E] lug underside at tip (3.40 thick, just over a 3.2 mm link)
  crownZ: 2.75,         // [E] crown axis height along +X (centered on mid-case flank; no guards)
  crownR: 3.0,          // [R] 6.0 mm dia. Twinlock (bucherer side PNG: 196 px / 33.12 = 5.92 mm)
  crownX0: 19.85,       // [E] fluted body starts here (0.20 clear of bezelR 19.65; neck enters flank)
  crownX1: 22.45,       // [R] outer end face (gassan: ~2.64 mm protrusion past flank belly)
  crownFlutes: 24,      // [R] counted on crop_crown.png via crown_test_24.png

  // --- case back (back.js): everything below z = 0 inside backR ---
  backR: 16.4,          // [R] outer edge of case back meeting mid-case underside (bucherer side)
  backFluteR1: 14.5,    // [R] outer edge of fluted wrench ring (bucherer side: 14.6 mm)
  backFluteR0: 13.7,    // [E] inner edge of fluted wrench ring
  backFlatR: 11.4,      // [R] flat brushed center disc (bucherer side: 11.3 mm)
  backZ: -2.25,         // [E] lowest point of flat back center
  backFlutes: 144,      // [R] 142.7 estimated on back_flutes_ruler.png (range 138-148)

  // --- bezel, crystal and gasket (bezel.js): everything above caseTop ---
  bezelZ0: 5.49,        // [E] underside 0.04 above caseTop (skirt drops into case)
  bezelBaseR: 19.45,    // [E] foot of bezel at bezelZ0
  bezelR: 19.65,        // [P]/[R] 39.30 mm outer bezel (matches gassan outerD/dialD 1.274-1.289 visually fuller)
  bezelBandZ: 6.30,     // [E] low upright lip before fuller smooth convex dome sweeps up
  bezelCrestR: 16.45,   // [E] wider 3.20 mm smooth dome ring (matches bright white bezel width on gassan)
  bezelTop: 8.45,       // [E] height of smooth domed bezel (3.00 mm above caseTop)
  bezelInnerR: 16.15,   // [E] inner wall beside sapphire crystal
  glassR: 16.05,        // [R] flat sapphire radius
  glassTop: 9.45,       // [P] total thickness 9.45 - (-2.25) = 11.70 mm (Monochrome)
  glassUnder: 7.55,     // [E] 1.90 mm thick flat sapphire crystal (underside AR coating [P])
  glassChamfer: 0.35,   // [E] 45-degree polished chamfer at top edge of sapphire
  gasketZ: 7.50,        // [E] black gasket ring under crystal edge

  // --- dial, rehaut, applied markers (dial.js) ---
  dialZ: 6.00,          // [E] top of flat glossy green lacquer dial plate
  dialR: 15.25,         // [R] visible green dial radius (outerD/dialD = 39.30/30.50 = 1.289 vs gassan 1.274)
  rehautR: 15.90,       // [E] top of steep angled steel rehaut at rehautZ
  rehautZ: 7.45,        // [E] rehaut top edge (0.05 under gasket)
  trackR0: 14.21,       // [R] inner end of minute ticks (0.920 * dialR on bucherer dial PNG)
  trackR1: 14.97,       // [R] outer end of minute ticks (0.969 * dialR on bucherer dial PNG)
  markerR1: 13.53,      // [R] outer end of single & double batons (0.876 * dialR)
  markerTop: 6.42,      // [E] top of applied white-gold baton surrounds (0.42 proud of dial)

  // --- hands (hands.js): top face heights, stacked with >= 0.15 mm air ---
  hourZ: 6.62,          // [E] top of straight baton hour hand (0.20 above markerTop)
  minuteZ: 6.88,        // [E] top of straight baton minute hand
  secondsZ: 7.10,       // [E] top of unlumed tapered seconds hand
  capZ: 7.32,           // [E] top of polished centre cap (0.23 under crystal)
  hourLen: 9.20,        // [R] folded from hands.js (crop_pw_dial & gassan: 9.10-9.20, clear of single batons at 9.65)
  minuteLen: 14.30,     // [R] reaches into minute ticks (~0.925 * dialR)
  secondsLen: 14.75,    // [R] reaches near outer end of minute ticks (~0.955 * dialR)
};

const clamp0 = (v) => Math.max(0, v);
const LUG_POWER = 1.7;

/** Height of the top of a lug (and case top continuation) at |y|. 1.50 at tip. */
export function lugTop(y) {
  const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return D.caseTop - D.lugDrop * Math.pow(t, LUG_POWER);
}

/** Slope dz/d|y| of the lug top. */
export function lugSlope(y) {
  const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return -(D.lugDrop * LUG_POWER / (D.lugTipY - D.lugRootY)) * Math.pow(t, LUG_POWER - 1);
}

/** Point `depth` below the lug-top curve at y (y > 0), measured square to the curve. Returns [y, z]. */
export function underLugTop(y, depth) {
  const s = lugSlope(y), l = Math.hypot(1, s);
  return [y + (s / l) * depth, lugTop(y) - (1 / l) * depth];
}

/** Underside of a lug: level at z = 0 out to |y| = 15.4, then curves down to lugTipUnder at tip. */
export function lugUnder(y) {
  const u = clamp0((Math.abs(y) - 15.4) / (D.lugTipY - 15.4));
  return D.lugTipUnder * Math.pow(u, 1.5);
}

/**
 * Outer plan outline of the mid-case (positive x at y): 19.75 at 3/9 o'clock, tapering smoothly past the bezel
 * to 12.35 at the lug tip (1.85 wide outside the 10.5 inner face). Keeps bezelR (19.55) fully inside everywhere.
 */
export function flankX(y) {
  const s = Math.hypot(y, 4.4) - 4.4;
  return D.caseR - 0.295 * Math.pow(s, 1.07);
}

/** Checks of the height stack, totals, and seams between parts. Empty array means all hold. */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs((D.glassTop - D.backZ) - 11.7) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 11.70`);
  need(Math.abs(2 * D.lugTipY - 47.35) < 0.05, `lug-to-lug is ${(2 * D.lugTipY).toFixed(2)}, not 47.35`);
  need(Math.abs(D.lugGap - 21.0) < 0.05, `lugGap is ${D.lugGap}, not 21.0`);
  need(D.bezelZ0 > D.caseTop + 0.02, 'the bezel does not clear the case top');
  need(D.crownX0 >= D.bezelR + 0.2 || D.crownZ + D.crownR < D.bezelZ0, 'the crown reaches the bezel');
  for (let y = 0; y <= D.lugRootY; y += 0.2) {
    if (Math.hypot(flankX(y), y) < D.bezelR - 0.05 && Math.abs(y) < D.bezelR) {
      bad.push(`the bezel overhangs the flank at y ${y.toFixed(1)}`);
      break;
    }
  }
  need(D.bezelBaseR <= D.bezelR && D.bezelCrestR < D.bezelR && D.bezelInnerR < D.bezelCrestR, 'the bezel radii are out of order');
  need(D.bezelZ0 < D.bezelBandZ && D.bezelBandZ < D.bezelTop, 'the bezel heights are out of order');
  need(D.glassR < D.bezelInnerR, 'the crystal is wider than the bezel opening');
  need(D.glassTop - D.bezelTop >= 0.5, 'the crystal does not stand proud of the bezel');
  need(D.rehautZ < D.gasketZ && D.gasketZ < D.glassUnder, 'rehaut, gasket and crystal are out of order');
  need(D.dialR < D.rehautR && D.rehautR < D.glassR, 'dial, rehaut and crystal radii are out of order');
  need(D.trackR1 < D.dialR && D.markerR1 < D.trackR0 + 1e-9, 'the minute track and the markers overlap or leave the dial');
  need(D.markerTop <= D.hourZ - 0.15, 'the hour hand does not clear the markers');
  const z = [D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
  for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.15, 'two hands are closer than 0.15 mm');
  need(D.glassUnder - D.capZ >= 0.2, 'under 0.2 mm between the hands and the crystal');
  need(D.minuteLen < D.trackR1 + 0.05 && D.secondsLen < D.dialR, 'a hand is longer than the dial');
  need(lugTop(D.lugTipY) - lugUnder(D.lugTipY) >= 1.5, 'the lug tip is thinner than 1.5 mm');
  need(Math.abs(flankX(0) - D.caseR) < 1e-9 && flankX(D.lugTipY) > D.lugGap / 2 + 1.5, 'the lug is too narrow at its tip');
  need(D.backR < flankX(D.backR * 0.7) && D.backFluteR0 < D.backFluteR1 && D.backFluteR1 < D.backR && D.backFlatR < D.backFluteR0, 'the case back radii are out of order');
  return bad;
}
