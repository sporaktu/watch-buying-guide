// A size of the Yacht-Master, as the part files of this folder take it: its measurements (D, from the dims.js of its watch), the
// curves of the case that follow from them, and the parts made from them.
//
// What is one for all sizes is written in the part files: how a part is made, its finish, and every piece Rolex uses in more
// than one size. What differs is in D, or in a table of the size's own named after the part file (case, band, clasp ...), which
// own() looks up. A part file's default export is a function of the size; part() calls it once for each size, so two sizes can
// stand side by side.

export function sizeOf({ D, over, ...tables }) {
  /**
   * A measured figure or table of a part file: the size's own where its watch gives one (tables[part][name]), else the 40's, which
   * stands in the part file beside the note of where it was read. A table given in part keeps the rest of the 40's.
   */
  function own(part, name, value) {
    const given = tables[part]?.[name];
    if (given === undefined) return value;
    return typeof value === 'object' && !Array.isArray(value) ? { ...value, ...given } : given;
  }

  const clamp0 = (v) => Math.max(0, v);
  const LUG_DROP = own('case', 'LUG_DROP', 4.0);   // the lug top falls this far from the case top to the tip: 1.1 at the tip

  const LUG_POWER = own('case', 'LUG_POWER', 1.7);
  const UNDER = own('case', 'UNDER', { from: 15, drop: 1.5 });              // the underside of a lug, see lugUnder()
  const FLANK = own('case', 'FLANK', { soft: 3, fall: 0.1566, power: 1.22 });   // the case's outer edge from above, see flankX()

  /** Height of the edges of a lug top, and of the case top it continues, at a distance |y| from the centre. */
  function lugTop(y) {
    const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
    return D.caseTop - LUG_DROP * Math.pow(t, LUG_POWER);
  }

  /** Slope dz/d|y| of the lug top. */
  function lugSlope(y) {
    const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
    return -(LUG_DROP * LUG_POWER / (D.lugTipY - D.lugRootY)) * Math.pow(t, LUG_POWER - 1);
  }

  /** A point `depth` below the lug-top curve at y (y > 0), measured square to the curve. Returns [y, z]. */
  function underLugTop(y, depth) {
    const s = lugSlope(y), l = Math.hypot(1, s);
    return [y + (s / l) * depth, lugTop(y) - (1 / l) * depth];
  }

  /**
   * Underside of a lug: level with the case's underside to |y| 15, then down to -1.5 at the tip, so the lug is 2.6 thick
   * there and the bracelet's end link does not hang below it.
   */
  function lugUnder(y) {
    const u = clamp0((Math.abs(y) - UNDER.from) / (D.lugTipY - UNDER.from));
    return -UNDER.drop * Math.pow(u, 1.5);
  }

  /**
   * Outer edge of the case seen from above, without the crown guards, as a positive x at y: 19.6 at 3 and 9 o'clock,
   * 16.8 at |y| 13.3, 15.1 at 19 and 13.3 at the tip, before the tip's corner is rounded. Smooth everywhere.
   */
  function flankX(y) {
    const s = Math.hypot(y, FLANK.soft) - FLANK.soft;
    return D.caseR - FLANK.fall * Math.pow(s, FLANK.power);
  }

  /** Height of the bezel's sand-blasted ground at radius r (a cone between its two edges). */
  function groundZ(r) {
    const t = (r - D.groundR0) / (D.groundR1 - D.groundR0);
    return D.groundZ0 + (D.groundZ1 - D.groundZ0) * t;
  }

  /** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
  function checkDims() {
    const bad = [];
    const need = (ok, text) => { if (!ok) bad.push(text); };
    need(Math.abs((D.glassTop - D.backZ) - over.thick) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not ${over.thick}`);
    need(Math.abs(2 * D.lugTipY - over.lugToLug) < 0.05, `lug to lug is not ${over.lugToLug}`);
    need(Math.abs(2 * D.gripR - over.across) < 0.01, `the bezel is not ${over.across} across`);
    need(D.bezelZ0 > D.caseTop + 0.02, 'the bezel does not clear the case top');
    need(D.caseR < D.gripR, 'the case flank stands outside the bezel');
    need(D.crownZ + D.crownR < D.bezelZ0 || D.crownX0 >= D.gripR + 0.2, 'the crown reaches the bezel');
    need(D.guardInnerY - D.crownR >= 0.15, 'under 0.15 mm of air between the crown and its guards');
    need(D.gripValleyR < D.gripR && D.rimR1 < D.gripValleyR + 1e-9, 'the scallops cut into the rim');
    need(D.lipR0 < D.groundR0 && D.groundR0 < D.groundR1 && D.groundR1 === D.rimR0 && D.rimR0 < D.rimR1, 'the bezel\'s rings are out of order');
    need(D.rimZ > D.groundZ1 && D.lipZ > D.groundZ0, 'a rim is not above the ground beside it');
    need(D.scaleR0 > D.groundR0 + 0.1 && D.scaleR1 < D.groundR1 - 0.1, 'the scale does not fit on the ground');
    need(D.lipR0 === D.bezelInnerR, 'the lip does not start at the bezel\'s inner wall');
    need(D.glassR < D.bezelInnerR + 1e-9, 'the crystal is wider than the bezel opening');
    need(D.glassTop - D.lipZ >= 0.5, 'the crystal does not stand proud of the bezel');
    need(D.rehautZ < D.gasketZ && D.gasketZ < D.seatZ && D.seatZ < D.glassUnder, 'rehaut, gasket, seat and crystal are out of order');
    need(D.rehautR <= D.seatR0 && D.seatR0 < D.glassR, 'rehaut, seat and crystal radii are out of order');
    need(D.markerTop <= D.hourZ - 0.15, 'the hour hand does not clear the markers');
    const z = [D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
    for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.15, 'two hands are closer than 0.15 mm');
    need(D.glassUnder - D.capZ >= 0.2, 'under 0.2 mm between the hands and the crystal');
    need(D.minuteLen < D.trackR1 && D.secondsLen < D.dialR, 'a hand is longer than the dial');
    need(D.plotR + D.plotD / 2 <= D.trackR0 && D.barR1 <= D.trackR0 && D.triR1 <= D.trackR0, 'an hour marker overlaps the minute track');
    need(lugTop(D.lugTipY) - lugUnder(D.lugTipY) >= 1.5, 'the lug tip is thinner than 1.5 mm');
    need(Math.abs(flankX(0) - D.caseR) < 1e-9 && flankX(D.lugTipY) > D.lugGap / 2 + 2.2, 'the lug is too narrow at its tip');
    need(D.backPlateauR < D.backFluteR0 && D.backFluteR0 < D.backFluteR1 && D.backFluteR1 < D.backR, 'the case back\'s rings are out of order');
    return bad;
  }

  const made = new Map();
  /** The part file made for this size: make is its default export. */
  const part = (make) => { if (!made.has(make)) made.set(make, make(size)); return made.get(make); };
  const size = { D, over, own, lugTop, lugSlope, underLugTop, lugUnder, flankX, groundZ, checkDims, part };
  return size;
}
