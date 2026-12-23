// A size of the Tudor Royal, as the part files of this folder take it: its measurements (D, from the dims.js of its watch), the
// curves of the case that follow from them, and the parts made from them.
//
// What is one for all sizes is written in the part files: how a part is made, its finish, and every piece Tudor itself uses in more
// than one size. What differs is in D, or in a table of the size's own named after the part file (case, bezel, band, dial ...), which
// size.own() looks up. A part file's default export is a function of the size; size.part() calls it once for each size, so two sizes
// can stand side by side. No three.js here: node loads this.

/** over: what the maker publishes and checkDims() holds the measures to: { across, thick, lugToLug, band }. */
export function sizeOf({ D, over, ...tables }) {
  /** Outer edge of the case seen from above, as a positive x at y: a circle, then a straight line tangent to it. */
  function flankX(y) {
    const a = Math.abs(y);
    if (a <= D.flankY) return Math.sqrt(D.caseR * D.caseR - a * a);
    const x0 = Math.sqrt(D.caseR * D.caseR - D.flankY * D.flankY);
    return x0 - (D.flankY / x0) * (a - D.flankY);
  }

  /** Top of the case at (x, y): the cone round the bezel, cut by the end facet. */
  function coneZ(x, y) { return D.caseTop - D.coneSlope * Math.max(0, Math.hypot(x, y) - D.bezelR); }
  function facetZ(y) { return D.facetZ - D.facetSlope * (Math.abs(y) - D.facetY); }
  function topZ(x, y) { return Math.min(coneZ(x, y), facetZ(y)); }

  /** Underside of the case on the 12-6 line: flat, then down to the nose. */
  function underZ(y) {
    const u = Math.min(1, Math.max(0, (Math.abs(y) - D.underY) / (D.noseY - D.underY)));
    return D.noseZ * u * u * (3 - 2 * u);
  }

  /** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
  function checkDims() {
    const bad = [];
    const need = (ok, text) => { if (!ok) bad.push(text); };
    need(Math.abs(D.bezelR * 2 - over.across) < 0.01, `the bezel is ${(D.bezelR * 2).toFixed(2)} across, not ${over.across}`);
    need(Math.abs(D.glassTop - D.backZ - over.thick) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not ${over.thick}`);
    need(Math.abs(D.endY * 2 - over.lugToLug) < 0.3, `lug to lug is ${(D.endY * 2).toFixed(1)}, not ${over.lugToLug}`);
    need(D.bezelZ0 > D.caseTop + 0.02, 'the bezel does not clear the case top');
    need(D.bezelZ0 < D.bezelBandZ && D.bezelBandZ < D.bezelFaceZ1 && D.bezelFaceZ1 < D.bezelTop, 'the bezel heights are out of order');
    need(D.bezelBevelR < D.bezelFaceR0 && D.bezelFaceR0 < D.bezelFaceR1 && D.bezelFaceR1 < D.bezelR, 'the bezel radii are out of order');
    need(D.bezelFlats * (D.bezelRibs * D.bezelRibPitch) < 360, 'the ribbed sections leave no room for the flats');
    need(D.glassR < D.bezelBevelR && D.ringR1 < D.glassR + 0.01 && D.ringR0 < D.ringR1, 'crystal, ring and bezel radii are out of order');
    need(D.glassTop > D.bezelTop && D.glassEdgeZ > D.bezelTop, 'the crystal is below the bezel');
    need(D.dialR < D.rehautR && D.rehautR < D.ringR0 && D.dialZ < D.rehautZ && D.rehautZ < D.ringZ && D.ringZ < D.glassUnder, 'dial, rehaut, ring and crystal are out of order');
    for (let y = 0; y <= D.endY; y += 0.2) if (Math.hypot(flankX(y), y) < D.bezelR) { bad.push(`the bezel overhangs the flank at y ${y.toFixed(1)}`); break; }
    need(Math.abs(facetZ(D.facetY) - coneZ(0, D.facetY)) < 0.03, 'the facet does not start on the cone at the 12-6 line');
    need(facetZ(D.endY) <= D.endZ + 0.1 && D.endZ > D.noseZ + 1, 'the facet does not reach the nose');
    need(flankX(D.endY) > over.band / 2, 'the case is narrower at its end than the bracelet');
    need(D.slotX + D.slotW / 2 < flankX(D.endY) && D.slotY > D.facetY, 'the slots leave the facet');
    need(D.crownX0 > D.caseR + 0.1 && D.crownX0 > D.bezelR && D.crownX1 > D.crownX0, 'the crown runs into the case or the bezel');
    need(D.backR < D.caseR - 1 && D.underY > D.backR - 0.3 && D.backCoinR < D.backR && D.backCoinR0 < D.backCoinR && D.backTextR < D.backCoinR0, 'the case back radii are out of order');
    // a window or a short marker at 3 that a size does not have is left out of its D, and its checks with it
    const date = D.dateX0 !== undefined, day = D.dayR0 !== undefined, short3 = D.marker3R0 !== undefined;
    need(D.trackR1 < D.dialR && D.markerR1 <= D.trackR0 + 1e-9 && (!short3 || D.markerR0 < D.marker3R0), 'the minute track and the markers overlap or leave the dial');
    if (date) need((!short3 || D.dateFrameX1 < D.marker3R0) && D.dateFrameX0 < D.dateX0 && D.dateX1 < D.dateFrameX1, 'the date window runs into the marker at 3');
    if (day) need(D.dayFrameR1 < D.trackR0 && D.dayR1 < D.dayFrameR1 && D.dayFrameR0 < D.dayR0, 'the day window runs into the minute track');
    if (date || day) need(D.discZ < D.dialZ - 0.1, 'the day and date discs are not sunk');
    need(D.markerTop <= D.hourZ - 0.25, 'the hour hand does not clear the markers');
    const z = [D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
    for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.2, 'two hands are closer than 0.2 mm');
    need(D.glassUnder - D.capZ >= 0.2, 'under 0.2 mm between the hands and the crystal');
    need(D.hourLen < D.markerR0 && D.minuteLen < D.dialR && D.secondsLen < D.dialR, 'a hand is longer than it may be');
    return bad;
  }

  /**
   * A measured figure or table of a part file: the size's own where its watch gives one (tables[part][name]), else the 40's, which
   * stands in the part file beside the note of where it was read. A table given in part keeps the rest of the 40's.
   */
  function own(part, name, value) {
    const given = tables[part]?.[name];
    if (given === undefined) return value;
    return typeof value === 'object' && !Array.isArray(value) ? { ...value, ...given } : given;
  }

  const made = new Map();
  /** The part file made for this size: make is its default export. */
  const part = (make) => { if (!made.has(make)) made.set(make, make(size)); return made.get(make); };
  const size = { D, over, own, flankX, coneZ, facetZ, topZ, underZ, checkDims, part };
  return size;
}
