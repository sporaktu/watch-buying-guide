// A size of the Datejust, as the part files of this folder take it: its measurements (D, from the dims.js of its watch), the
// curves of the case that follow from them, and the parts made from them.
//
// What is one for all sizes is written in the part files: how a part is made, its finish, and every piece that Rolex itself uses
// in more than one size. What differs is in D, or in a table of the size's own named after the part file (case, fluted, dial ...),
// which size.own() looks up. A part file's default export is a function of the size; size.part() calls it once for each size, so two
// sizes can stand side by side.

export function sizeOf({ D, over, ...tables }) {
  const clamp0 = (v) => Math.max(0, v), smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  const LUG_POWER = 2.2;   // [R] S, within 0.1 mm at six points
  // Where along the lug its top starts to lean outward and has reached the full lean, and where the flank's lower edge starts to fall.
  const LEAN = own('case', 'TOP_LEAN', [9.5, 18.5]), UNDER = own('case', 'UNDER', 12);

  /**
   * Height of the lug's inner top edge (x = +-lugGap / 2), and of the case top it continues, at a distance |y| from the centre.
   * Past the tip the line runs on straight, 46 degrees down, as the end link and the first link do on S.
   */
  function lugTop(y) {
    const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
    return D.caseTop - D.lugDrop * (t <= 1 ? Math.pow(t, LUG_POWER) : 1 + LUG_POWER * (t - 1));
  }

  /** Slope dz/d|y| of that edge. */
  function lugSlope(y) {
    const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
    return -(D.lugDrop * LUG_POWER / (D.lugTipY - D.lugRootY)) * Math.pow(Math.min(1, t), LUG_POWER - 1);
  }

  /**
   * Height of the lug's polished top at any (x, y), x > 0: it leans outward, by lugLean at the flank, a little rounded. The
   * lean dies away under the bezel, so the case top is level at 3 and 9 o'clock.
   */
  function topAt(x, y) {
    const u = Math.min(1, clamp0((Math.abs(x) - D.lugGap / 2) / (flankX(y) - D.lugGap / 2)));
    return lugTop(y) - D.lugLean * smooth((Math.abs(y) - LEAN[0]) / (LEAN[1] - LEAN[0])) * Math.pow(u, 1.35);
  }

  /** A point `depth` below the lug-top curve at y (y > 0), measured square to the curve. Returns [y, z]. */
  function underLugTop(y, depth) {
    const s = lugSlope(y), l = Math.hypot(1, s);
    return [y + (s / l) * depth, lugTop(y) - (1 / l) * depth];
  }

  /** The flank's lower edge: flankLow to |y| UNDER, then down to lugTipUnder at the tip. Also the underside of a lug at any x. */
  function lugUnder(y) {
    const u = clamp0((Math.abs(y) - UNDER) / (D.lugTipY - UNDER));
    return D.flankLow + (D.lugTipUnder - D.flankLow) * Math.pow(u, 2.1);
  }

  // Where the outline straightens again toward the lug tips, [from this y, by this much a mm squared], for a size where it was read.
  const FLARE = own('case', 'FLARE', null);

  /** Outer edge of the case seen from above, as a positive x at y. */
  function flankX(y) {
    const x = D.caseR - D.flankBend * (Math.hypot(y, D.flankFrom) - D.flankFrom);
    return FLARE ? x + FLARE[1] * clamp0(Math.abs(y) - FLARE[0]) ** 2 : x;
  }

  /** How far below the lens plane the height z looks to be: the sapphire counts for its thickness over its index. */
  function lensDepth(z) {
    const d = D.glassTop - z, g = D.glassTop - D.glassUnder;
    return d < g ? d / D.glassIndex : d - g + g / D.glassIndex;
  }

  /** How many times as large the Cyclops makes what lies at the height z. */
  const lensPower = (z) => 1 / (1 - lensDepth(z) / D.lensF);

  /** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
  function checkDims() {
    const bad = [];
    const need = (ok, text) => { if (!ok) bad.push(text); };
    need(Math.abs((D.glassTop - D.backZ) - over.thick) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not ${over.thick}`);
    need(Math.abs(2 * D.lugTipY - over.lugToLug) < 0.05, `lug to lug is ${(2 * D.lugTipY).toFixed(2)}, not ${over.lugToLug}`);
    need(Math.abs(2 * flankX(0) - over.across) < 0.01, `the case is ${(2 * flankX(0)).toFixed(2)} across, not ${over.across}`);
    need(D.bezelZ0 >= D.seatZ + 0.02 && D.seatZ < D.caseTop, 'the bezel does not clear its seat');
    need(D.bezelR < D.seatR && D.bezelBaseR < D.bezelR, 'the bezel does not fit in its seat');
    for (let y = 0; y <= D.lugRootY; y += 0.2) {
      if (Math.hypot(flankX(y), y) < D.seatR + 0.1) { bad.push(`the case has no rim outside the bezel at y ${y.toFixed(1)}`); break; }
    }
    need(D.crownX0 >= D.caseR + 0.1, 'the crown touches the flank');
    need(D.crownZ - D.crownR >= -0.1 && D.crownZ + D.crownR < D.bezelEdgeZ, 'the crown is not between the back and the bezel');
    need(Math.hypot(D.lugGap / 2, D.wallY) < D.bezelR - 0.2, 'the wall between the lugs shows outside the bezel');
    need(D.bezelInnerR < D.bezelCrestR && D.bezelCrestR < D.bezelTurnR && D.bezelTurnR < D.bezelR, 'the bezel radii are out of order');
    need(D.bezelZ0 < D.bezelEdgeZ && D.bezelEdgeZ < D.bezelTurnZ && D.bezelTurnZ < D.bezelTop, 'the bezel heights are out of order');
    need(D.glassR < D.bezelInnerR && D.glassFlatR < D.glassEdgeR && D.glassEdgeR < D.glassR, 'the crystal is wider than the bezel opening');
    need(D.glassTop - D.bezelTop >= 0.8, 'the crystal does not stand proud of the bezel');
    need(D.dialZ < D.rehautZ && D.rehautZ < D.ledgeZ && D.ledgeZ <= D.glassUnder - 0.05, 'dial, rehaut, ledge and crystal are out of order');
    need(D.dialR < D.rehautR && D.rehautR < D.ledgeR && D.ledgeR <= D.bezelInnerR, 'dial, rehaut, ledge and bezel radii are out of order');
    need(D.lensX + D.lensHalfX < D.glassFlatR + own('limits', 'LENS_OVER', 0), 'the date lens runs over the crystal\'s edge');
    const p = lensPower(D.dialZ - D.dateDepth);
    need(Math.abs(p - over.date) < 0.05, `the date lens makes the window ${p.toFixed(2)} times as large, not ${over.date}`);
    need(D.dateX + D.dateHalfX < D.trackR0, 'the date window runs into the minute track');
    need(D.trackR0 < D.trackR1 && D.trackR1 < D.dialR && D.batonR1 < own('limits', 'MARKERS_TO', D.trackR0) && D.crestY1 < own('limits', 'MARKERS_TO', D.trackR0), 'the minute track, the markers and the dial\'s edge are out of order');
    need(D.batonR0 < D.lumeR0 && D.lumeR0 < D.lumeR1 && D.lumeR1 < D.batonR1 && D.lumeW < D.batonW, 'the lume does not lie inside its marker');
    need(D.markerTop <= D.hourZ - 0.25, 'the hour hand does not clear the markers');
    const z = [D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
    for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.2, 'two hands are closer than 0.2 mm, ridge to ridge');
    need(D.glassUnder - D.capZ >= 0.2, 'under 0.2 mm between the hands and the crystal');
    need(D.minuteLen < D.trackR1 && D.secondsLen < D.dialR && D.hourLen < D.batonR0, 'a hand is too long');
    need(D.hourLume1 < D.hourLen && D.minuteLume1 < D.minuteLen, 'the lume runs off a hand');
    need(topAt(flankX(D.lugTipOuterY), D.lugTipOuterY) - lugUnder(D.lugTipOuterY) >= 2, 'the lug tip is thinner than 2 mm');
    need(flankX(D.lugTipY) > D.lugGap / 2 + own('limits', 'TIP_WIDE', 1.4), 'the lug is too narrow at its tip');
    for (let y = 0; y < D.backRingR; y += 0.5) if (Math.sqrt(D.backRingR ** 2 - y * y) > flankX(y) - 0.3) { bad.push(`the back's ring is wider than the case at y ${y}`); break; }
    need(D.backFlatR < D.backFluteR0 && D.backFluteR0 < D.backFluteR1 && D.backFluteR1 < D.backRingR1 && D.backRingR1 < D.backR + own('limits', 'OPENING', 0) && D.backR < D.backRingR - 1, 'the case back radii are out of order');
    need(D.backZ < D.backFluteZ && D.backFluteZ < D.backRingZ && D.backRingZ < 0, 'the case back heights are out of order');
    return bad;
  }

  /**
   * A measured figure or table of a part file: the size's own where its watch gives one (tables[part][name]), else the 41's, which
   * stands in the part file beside the note of where it was read. A table given in part keeps the rest of the 41's.
   */
  function own(part, name, value) {
    const given = tables[part]?.[name];
    if (given === undefined) return value;
    return value && typeof value === 'object' && !Array.isArray(value) ? { ...value, ...given } : given;
  }

  const made = new Map();
  /** The part file made for this size: make is its default export. */
  const part = (make) => { if (!made.has(make)) made.set(make, make(size)); return made.get(make); };
  // Another family built from these parts (site/watch3d/families/explorer/) has other things to check: it gives its own checks(size).
  const size = { D, over, own, lugTop, lugSlope, topAt, underLugTop, lugUnder, flankX, lensDepth, lensPower, checkDims: tables.checks ? () => tables.checks(size) : checkDims, part };
  return size;
}
