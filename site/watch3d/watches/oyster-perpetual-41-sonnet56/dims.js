// Shared dimensions of the Oyster Perpetual 41, ref. 124300-0005, in millimetres. 1 unit = 1 mm.
// +x = 3 o'clock, +y = 12 o'clock, +z = out of the dial towards the viewer. Every part reads these.
// Sources and marks ([P] published, [M] measured on the pictures, [E] estimate) are in
// research/watch3d/oyster-perpetual-41-sonnet56.md. Heights are split so back to crystal is 11.7 [P].

export const D = {
  // mid-case
  caseR: 20.5,          // half the case diameter at 3-9 [P]
  caseTop: 5.5,         // top of the mid-case under the bezel seat
  caseBottom: -0.2,     // lower edge of the mid-case flank
  lugGap: 21.0,         // lug width [P]
  lugTipY: 24.4,        // half of lug to lug, 48.8 [M]: the dealer front gives 48.7 on a 41 mm case
  lugRootY: 13.0,       // where the lug tops start to drop
  lugDrop: 4.8,         // how far the lug tip top sits below caseTop [E]
  lugTipUnder: -0.9,    // under side of the lug tip [M]

  // crown
  crownZ: 2.8,          // axis height [M]
  crownR: 3.0,          // outer radius, over the teeth [M]
  crownX0: 20.6,        // inner end of the crown
  crownX1: 22.9,        // outer end (the face with the coronet) [M]
  crownTeeth: 22,       // [M side view]

  // case back
  backR: 18.0,          // outer edge of the back plate [M]
  backFluteR1: 15.0,    // fluted ring, outer [M]
  backFluteR0: 14.2,    // fluted ring, inner
  backFlatR: 11.2,      // flat middle of the back [E]
  backZ: -2.8,          // bottom of the back

  // bezel: smooth, domed, polished
  seatR: 19.0,          // the case's step the bezel sits on, seen as a dark shadow gap [M side view]
  bezelZ0: 5.75,        // underside of the bezel ring [M side view: the dome stands about 2 mm tall over a thin dark gap]
  bezelR: 20.22,        // outer radius: 40.44 diameter [M]
  bezelCrestR: 17.85,   // highest point of the dome
  bezelTop: 7.8,        // height of the crest [M side view]
  bezelInnerR: 17.45,   // inner edge of the dome [M]

  // crystal and gasket
  glassR: 17.2,         // crystal outer radius [M]
  glassTop: 8.9,        // crystal stands proud of the bezel by 1.2 [M]
  glassUnder: 7.35,
  glassChamfer: 0.35,
  gasketZ: 7.1,

  // dial, rehaut, track
  dialZ: 4.9,
  dialR: 15.9,          // visible dial radius [M]
  rehautR: 16.5,        // top edge of the engraved rehaut [M]
  rehautZ: 6.9,
  trackR0: 14.65,       // minute ticks, inner [M]
  trackR1: 15.5,        // minute ticks, outer [M]
  markerR1: 14.1,       // outer end of the hour batons [M]
  markerTop: 5.45,      // highest point of an applied marker

  // hands: heights of their undersides, and lengths [M front photo]
  hourZ: 5.7,
  minuteZ: 5.95,
  secondsZ: 6.2,
  capZ: 6.5,
  hourLen: 9.6,
  minuteLen: 14.6,
  secondsLen: 14.9,
  hourTail: 2.7,
  minuteTail: 2.8,
  secondsTail: 4.0,
  hourW: 1.37,
  minuteW: 1.25,
  secondsW: 0.28,
  capR: 0.95,
};

const clamp01 = (t) => Math.min(1, Math.max(0, t));
const LUG_POWER = 3.6;

/** Height of the top of a lug at distance |y| from the centre. */
export function lugTop(y) {
  const t = clamp01((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return D.caseTop - D.lugDrop * t ** LUG_POWER;
}

/** dz/d|y| of the lug top (negative: it falls towards the tip). */
export function lugSlope(y) {
  const t = clamp01((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
  return -D.lugDrop * LUG_POWER * t ** (LUG_POWER - 1) / (D.lugTipY - D.lugRootY);
}

/** [y, z] the given depth under the lug top, along its normal. */
export function underLugTop(y, depth) {
  const s = lugSlope(y), l = Math.hypot(1, s);
  return [y + (s / l) * depth, lugTop(y) - depth / l];
}

/** Height of the under side of a lug at |y|. */
export function lugUnder(y) {
  const t = clamp01((Math.abs(y) - 14) / (D.lugTipY - 14));
  return D.caseBottom + (D.lugTipUnder - D.caseBottom) * t ** 1.5;
}

/**
 * Half width of the case outline (crown side) at distance |y|: a fit to the straight-on photo. The narrowing towards
 * the lug tips splits the difference between the maker's upper and lower lugs (its lower tips sit about 0.7 mm low),
 * so the width across both pairs is within 3% of the maker's front.
 */
export function flankX(y) {
  return D.caseR - 0.422 * (Math.hypot(y, 8) - 8);
}

/** The list of dimension rules that do not hold. Empty means the numbers are consistent. */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };

  need(Math.abs(D.glassTop - D.backZ - 11.7) <= 0.06, `thickness ${(D.glassTop - D.backZ).toFixed(2)} is not 11.7`);
  need(Math.abs(D.caseR * 2 - 41) < 0.01, 'case diameter is not 41');
  need(D.bezelZ0 > D.caseTop + 0.02, 'bezel sits inside the mid-case');
  need(D.crownX0 >= D.bezelR + 0.2 || D.crownZ + D.crownR < D.bezelZ0, 'crown runs into the bezel');
  need(Math.abs((D.bezelR - D.dialR) / (2 * D.dialR) - 0.136) <= 0.004, 'bezel ring is not 0.136 of the dial diameter');
  for (let y = 0; y <= D.lugRootY + 1e-9; y += 1) {
    if (y < D.bezelR && Math.sqrt(D.bezelR ** 2 - y * y) > flankX(y) - 0.05) { bad.push(`bezel overhangs the flank at y=${y}`); break; }
  }
  need(D.seatR < D.bezelR && D.seatR > D.glassR, 'bezel seat radius out of order');
  need(D.glassR < D.bezelInnerR && D.bezelInnerR < D.bezelCrestR && D.bezelCrestR < D.bezelR, 'bezel/crystal radii out of order');
  need(D.glassTop - D.bezelTop >= 0.5 && D.glassTop - D.bezelTop <= 1.6, 'crystal is not proud of the bezel by 0.5 to 1.6');
  need(D.rehautZ < D.gasketZ && D.gasketZ < D.glassUnder, 'rehaut, gasket and crystal heights out of order');
  need(D.dialR < D.rehautR && D.rehautR < D.glassR, 'dial, rehaut and crystal radii out of order');
  need(D.trackR1 < D.dialR && D.markerR1 < D.trackR0 + 1e-9, 'track or markers out of the dial');
  need(D.markerTop <= D.hourZ - 0.15, 'hour hand would touch the markers');
  need(D.minuteZ - D.hourZ >= 0.15 && D.secondsZ - D.minuteZ >= 0.15 && D.capZ - D.secondsZ >= 0.15, 'hands collide');
  need(D.glassUnder - D.capZ >= 0.2, 'cap too close to the crystal');
  need(D.minuteLen < D.trackR1 && D.secondsLen < D.dialR && D.hourLen < D.minuteLen, 'hand lengths out of order');
  need(lugTop(D.lugTipY) - D.lugTipUnder >= 1.4, 'lug tip too thin');
  need(flankX(D.lugTipY) > D.lugGap / 2 + 1.5, 'no room for the lug beside the bracelet at the tip');
  for (let y = 0; y <= D.backR + 1e-9; y += 1) {
    if (Math.sqrt(D.backR ** 2 - y * y) > flankX(y)) { bad.push(`case back sticks out past the flank at y=${y}`); break; }
  }
  need(D.backFluteR0 < D.backFluteR1 && D.backFluteR1 < D.backR && D.backFlatR < D.backFluteR0, 'back radii out of order');
  need(D.backZ < D.caseBottom && D.lugTipUnder > D.backZ, 'back is not the lowest part');
  return bad;
}
