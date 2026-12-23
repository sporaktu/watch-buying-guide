// A size of the Ranger, as the part files of this folder take it: its measurements (D, from the dims.js of its watch), the
// curves of the case that follow from them, and the parts made from them.
//
// What is one for all sizes is written in the part files. What differs is in D, or in a table of the size's own named after the
// part file (case ...), which size.own() looks up. A part file's default export is a function of the size; size.part() calls it
// once for each size, so two sizes can stand side by side.
import band from './band.js';

export function sizeOf({ D, over, ...tables }) {
  const clamp0 = (v) => Math.max(0, v);
  const LUG_POWER = own('case', 'LUG_POWER', 4.5), LUG_FALL = own('case', 'LUG_FALL', 5.38), LUG_SOFT = own('case', 'LUG_SOFT', 0.25);
  const UNDER_POWER = own('case', 'UNDER_POWER', 1.65);
  const FLANK_IN = own('case', 'FLANK_IN', 0.385), FLANK_Y = own('case', 'FLANK_Y', 4.3);

  /**
   * Height of the top of a lug, and of the case top it continues, at a distance |y| from the centre: 5.4 at |y| 19.5,
   * 4.0 at 21.4, 2.1 at 22.75, then it eases onto the tip's top corner, lugTipTop. Within 0.12 of nine points read off
   * Tudor's side picture.
   */
  function lugTop(y) {
    const t = clamp0((Math.abs(y) - D.lugRootY) / (D.lugTipY - D.lugRootY));
    const fall = D.caseTop - LUG_FALL * Math.pow(t, LUG_POWER), d = fall - D.lugTipTop;
    return D.lugTipTop + (d + Math.sqrt(d * d + LUG_SOFT * LUG_SOFT)) / 2;
  }

  /** Slope dz/d|y| of the lug top. */
  function lugSlope(y) {
    const a = Math.abs(y);
    return (lugTop(a + 1e-3) - lugTop(Math.max(0, a - 1e-3))) / (a + 1e-3 - Math.max(0, a - 1e-3));
  }

  /** Underside of a lug: level with the case's underside to |y| lugUnderY, then down to lugTipUnder at the tip. */
  function lugUnder(y) {
    const u = clamp0((Math.abs(y) - D.lugUnderY) / (D.lugTipY - D.lugUnderY));
    return D.lugTipUnder * Math.pow(u, UNDER_POWER);
  }

  /**
   * Outer edge of the case seen from above, as a positive x at y: 19.5 at 3 and 9 o'clock, 15.3 at |y| 14.6, 13.9 at
   * 18.3 and 12.3 at 21.9 (all measured on Tudor's front picture, both lugs averaged), 11.96 at the tip before the tip's
   * corner is rounded. Smooth everywhere. The bezel (r 19.2) stays inside it all the way round.
   */
  function flankX(y) {
    return D.caseR - FLANK_IN * (Math.hypot(y, FLANK_Y) - FLANK_Y);
  }

  /** Height of the domed dial's surface at radius r. */
  function dialAt(r) {
    return D.dialZ - D.dialSag * (r / D.dialR) ** 2;
  }

  /** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
  function checkDims() {
    const bad = [];
    const need = (ok, text) => { if (!ok) bad.push(text); };
    need(Math.abs((D.glassTop - D.lugTipUnder) - over.thick) < 0.15, `thickness is ${(D.glassTop - D.lugTipUnder).toFixed(2)}, not ${over.thick}`);
    need(2 * D.lugTipY === over.lugToLug, `lug to lug is not ${over.lugToLug}`);
    need(2 * D.caseR === over.across && D.lugGap === over.lugGap, `the case is not ${over.across} across with ${over.lugGap} between the lugs`);
    need(D.bezelZ0 > D.caseTop + 0.02, 'the bezel does not clear the case top');
    need(D.crownX0 >= D.bezelR + 0.2 || D.crownZ + D.crownR < D.bezelZ0, 'the crown reaches the bezel');
    need(D.crownX0 < D.crownFluteX0 && D.crownFluteX0 < D.crownFluteX1 && D.crownFluteX1 < D.crownX1 && D.crownX1 < D.crownRimX && D.crownRimX < D.crownFieldX && D.crownFieldX < D.crownDiscX && D.crownRoseR < D.crownFieldR && D.crownFieldR < D.crownStepR && D.crownStepR < D.crownDiscR && D.crownDiscR < D.crownChamferR && D.crownChamferR < D.crownR, 'the crown is out of order');
    need(D.crownZ - D.crownR > D.backZ, 'the crown hangs below the case back');
    for (let y = 0; y <= D.bezelR; y += 0.2) {
      if (Math.hypot(flankX(y), y) < D.bezelR + 0.05) { bad.push(`the bezel overhangs the flank at y ${y.toFixed(1)}`); break; }
    }
    need(D.bezelNeckR < D.bezelR && D.bezelEdgeR < D.bezelR && D.bezelCrestR < D.bezelEdgeR && D.bezelInnerR < D.bezelCrestR, 'the bezel radii are out of order');
    need(D.bezelZ0 < D.bezelNeckZ && D.bezelNeckZ < D.bezelBandZ && D.bezelBandZ < D.bezelEdgeZ && D.bezelEdgeZ < D.bezelTop, 'the bezel heights are out of order');
    need(D.glassR < D.bezelInnerR && D.glassShoulderR < D.glassR, 'the crystal is wider than the bezel opening');
    need(D.glassTop - D.bezelTop >= 0.5 && D.glassShoulderZ > D.bezelTop, 'the crystal does not stand proud of the bezel');
    need(D.rehautZ < D.glassUnderEdge && D.glassUnderEdge < D.gasketZ && D.gasketZ < D.bezelTop, 'rehaut, crystal foot and gasket are out of order');
    need(D.dialR < D.rehautR && D.rehautR < D.glassR, 'dial, rehaut and crystal radii are out of order');
    need(D.trackR1 < D.dialR && D.batonR1 < D.trackR0 && D.batonR1 < D.dotR - D.dotD / 2, 'the minute track, dots and batons overlap or leave the dial');
    need(D.dialZ + D.markerH <= D.hourZ - 0.25, 'the hour hand does not clear the markers');
    const z = [D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
    for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.15, 'two hands are closer than 0.15 mm');
    need(D.glassUnder - D.capZ >= 0.2, 'under 0.2 mm between the hands and the crystal');
    need(D.minuteLen < D.dialR && D.secondsLen < D.dialR && D.hourLen < D.batonR0, 'a hand is longer than it should be');
    need(lugTop(D.lugTipY) - lugUnder(D.lugTipY) >= 1.5, 'the lug tip is thinner than 1.5 mm');
    need(Math.abs(flankX(0) - D.caseR) < 1e-9 && flankX(D.lugTipY) > D.lugGap / 2 + 1.5, 'the lug is too narrow at its tip');
    need(D.backLineR < D.backTextR0 && D.backTextR0 < D.backTextR1 && D.backTextR1 < D.backEdgeR && D.backEdgeR < D.backR && D.backR < D.caseUnderR, 'the case back radii are out of order');
    need(D.lugTipUnder < D.backZ, 'the lugs do not reach below the case back');
    return bad;
  }

  /** A figure of this size: the size's own where its tables give one (an object lays its keys over the written one). */
  function own(part, name, value) {
    const given = tables[part]?.[name];
    if (given === undefined) return value;
    return typeof value === 'object' && !Array.isArray(value) ? { ...value, ...given } : given;
  }

  const made = new Map();
  /** What a part file's default export makes for this size, made once. */
  const part = (make) => {
    if (!made.has(make)) made.set(make, make(size));
    return made.get(make);
  };
  /** How deep and how wide the bracelet leaves the wrist, inside its links: what a strap for the same wrist is held to. */
  const wrist = () => {
    const { BAND, solveBand } = part(band), { seam, widest } = solveBand().summary;
    return { inside: seam[1] + BAND.thicknessDown, widest: widest - BAND.thicknessDown };
  };
  const size = { D, over, own, lugTop, lugSlope, lugUnder, flankX, dialAt, checkDims, part, wrist };
  return size;
}
