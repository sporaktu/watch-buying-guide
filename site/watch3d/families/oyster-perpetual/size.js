// A size of the Oyster Perpetual, as the part files of this folder take it: its measurements (D, from the dims.js of its watch),
// the curves of the case that follow from them, and the parts made from them.
//
// What is one for all sizes is written in the part files: how a part is made, its finish, and every piece that Rolex itself uses
// in more than one size. What differs is in D, or in a table of the size's own named after the part file (case, dial, band ...),
// which size.own() looks up. A part file's default export is a function of the size; size.part() calls it once for each size, so
// two sizes can stand side by side.

/**
 * D: the measurements. over: what they must add up to { thick, lugToLug, across, ring, dome }, read apart from them: ring and
 * dome are the bezel's two widths over the dial's diameter. tables: each part file's own figures that differ from the 41's.
 */
export function sizeOf({ D, over, ...tables }) {
  const clamp0 = (v) => Math.max(0, v);
  const LUG_POWER = D.lugPower ?? 1.7;
  const smooth = (v) => { const u = Math.min(1, clamp0(v)); return u * u * (3 - 2 * u); };

  /** Height of the top of a lug, and of the case top it continues, at a distance |y| from the centre. */
  function lugTop(y) {
    const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
    return D.caseTop - D.lugDrop * Math.pow(t, LUG_POWER);
  }

  /** Slope dz/d|y| of the lug top. */
  function lugSlope(y) {
    const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
    return -(D.lugDrop * LUG_POWER / (D.lugTipY - D.lugRootY)) * Math.pow(t, LUG_POWER - 1);
  }

  /** A point `depth` below the lug-top curve at y (y > 0), measured square to the curve. Returns [y, z]. */
  function underLugTop(y, depth) {
    const s = lugSlope(y), l = Math.hypot(1, s);
    return [y + (s / l) * depth, lugTop(y) - (1 / l) * depth];
  }

  /** The flank's lower edge: flankLow above the case's underside to |y| lugUnderY, then down to lugTipUnder at the tip. */
  function lugUnder(y) {
    const u = clamp0((Math.abs(y) - D.lugUnderY) / (D.lugTipY - D.lugUnderY)), low = D.flankLow ?? 0;
    return low + (D.lugTipUnder - low) * Math.pow(u, D.lugUnderPower ?? 1.5);
  }

  /** Height of the case's or a lug's top at (x, y), x > 0: from lugTop() at the lug's inner face it leans outward, by lugLean at the flank. The lean dies away under the bezel. */
  function topAt(x, y) {
    if (!D.lugLean) return lugTop(y);
    const u = Math.min(1, clamp0((Math.abs(x) - D.lugGap / 2) / (flankX(y) - D.lugGap / 2)));
    return lugTop(y) - D.lugLean * smooth((Math.abs(y) - D.lugTipY + 12) / 9) * Math.pow(u, 1.35);
  }

  /** Height of the underside there: the lug's, and over the middle a shallow cone from the flank's lower edge in to z = 0 at the back's ring. */
  function underAt(x, y) {
    if (!D.flankLow) return lugUnder(y);
    // the cone meets the lugs' underside in a soft crease, about 1.4 wide
    const t = clamp0((Math.hypot(x, y) - D.backRingR) / (D.caseR - D.backRingR)), h = 0.35;
    return lugUnder(y) - D.flankLow * (1 - (t < 1 - h ? t : t > 1 + h ? 1 : t - (t - 1 + h) ** 2 / (4 * h)));
  }

  /** Outer edge of the case seen from above, as a positive x at y. */
  function flankX(y) {
    return D.caseR - D.flankBend * Math.pow(Math.hypot(y, D.flankFrom) - D.flankFrom, 0.99);
  }

  /** The bezel's two width ratios to the dial's diameter: the polished dome alone, and everything steel from the dial's edge out. */
  const bezelRatios = () => ({ dome: (D.bezelR - D.bezelInnerR) / (2 * D.dialR), ring: (D.bezelR - D.dialR) / (2 * D.dialR) });

  /** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
  function checkDims() {
    const bad = [];
    const need = (ok, text) => { if (!ok) bad.push(text); };
    need(Math.abs((D.glassTop - D.backZ) - over.thick) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not ${over.thick}`);
    need(Math.abs(2 * D.lugTipY - over.lugToLug) < 0.05, `lug to lug is ${(2 * D.lugTipY).toFixed(2)}, not ${over.lugToLug}`);
    need(Math.abs(2 * D.caseR - over.across) < 0.05, `the case is ${(2 * D.caseR).toFixed(2)} across, not ${over.across}`);
    const q = bezelRatios();
    need(Math.abs(q.ring - over.ring) < 0.004, `the steel ring is ${q.ring.toFixed(4)} of the dial's diameter, not ${over.ring}`);
    need(Math.abs(q.dome - over.dome) < 0.004, `the bezel's dome is ${q.dome.toFixed(4)} of the dial's diameter, not ${over.dome}`);
    need(D.bezelZ0 >= D.caseTop + 0.02, 'the bezel does not clear the case top');
    need(D.crownX0 >= D.bezelR + 0.2, 'the crown reaches the bezel');
    need(D.crownZ - D.crownR > -0.2 && D.crownZ + D.crownR < Math.max(D.bezelEdgeZ, D.bezelZ0 + 0.21) + 0.5, 'the crown is not centred on the mid-case');
    for (let y = 0; y <= D.lugRootY; y += 0.2) {
      if (Math.hypot(flankX(y), y) < D.bezelR - 0.05) { bad.push(`the bezel overhangs the flank at y ${y.toFixed(1)}`); break; }
    }
    need(Math.hypot(D.lugGap / 2, D.wallY) < D.bezelR - 0.2, 'the wall between the lugs shows outside the bezel');
    need(D.bezelBaseR <= D.bezelR && D.bezelCrestR < D.bezelR && D.bezelInnerR < D.bezelCrestR, 'the bezel radii are out of order');
    need(D.bezelZ0 < D.bezelEdgeZ && D.bezelEdgeZ < D.bezelTop, 'the bezel heights are out of order');
    need(D.glassR < D.bezelInnerR, 'the crystal is wider than the bezel opening');
    need(D.glassTop - D.bezelTop >= 0.5, 'the crystal does not stand proud of the bezel');
    need(D.dialZ < D.rehautZ && D.rehautZ < D.ledgeZ && D.ledgeZ <= D.glassUnder - 0.05, 'dial, rehaut, ledge and crystal are out of order');
    need(D.dialR < D.rehautR && D.rehautR < D.ledgeR && D.ledgeR < D.bezelInnerR, 'dial, rehaut, ledge and bezel radii are out of order');
    need(D.trackR1 < D.dialR && D.doubleR1 < D.trackR0 && D.batonR1 < D.trackR0, 'the minute track and the markers overlap or leave the dial');
    need(D.markerTop <= D.hourZ - 0.2, 'the hour hand does not clear the markers');
    const z = [D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
    for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.15, 'two hands are closer than 0.15 mm');
    need(D.glassUnder - D.capZ >= 0.2, 'under 0.2 mm between the hands and the crystal');
    need(D.minuteLen < D.trackR1 && D.secondsLen < D.dialR, 'a hand is longer than the dial');
    need(lugTop(D.lugTipY) - lugUnder(D.lugTipY) >= over.link, 'the lug tip is thinner than a link');
    need(Math.abs(flankX(0) - D.caseR) < 1e-9 && flankX(D.lugTipY) > D.lugGap / 2 + 1.5, 'the lug is too narrow at its tip');
    for (let y = 0; y < D.backRingR; y += 0.5) need(Math.sqrt(D.backRingR ** 2 - y * y) < flankX(y) - 0.6, `the back's ring is wider than the case at y ${y}`);
    need(D.backR < D.backRingR - 1 && D.backR < flankX(D.backR * 0.7) && D.backR < D.wallY && D.backFluteR0 < D.backFluteR1 && D.backFluteR1 < D.backRingR - 0.5 && D.backFlatR < D.backFluteR0, 'the case back radii are out of order');
    return bad;
  }

  /**
   * A measured figure or table of a part file: the size's own where its watch gives one (tables[part][name]), else the 41's, which
   * stands in the part file beside the note of where it was read. A table given in part keeps the rest of the 41's.
   */
  function own(part, name, value) {
    const given = tables[part]?.[name];
    if (given === undefined) return value;
    return typeof value === 'object' && !Array.isArray(value) ? { ...value, ...given } : given;
  }

  const made = new Map();
  /** The part file made for this size: make is its default export. */
  const part = (make) => { if (!made.has(make)) made.set(make, make(size)); return made.get(make); };
  const size = { D, over, own, lugTop, lugSlope, underLugTop, lugUnder, topAt, underAt, flankX, bezelRatios, checkDims, part };
  return size;
}
