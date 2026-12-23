// A size of the Rolex Explorer, for the part files. Rolex's side views show the Explorer 36 in the Datejust 36's case, crown and back,
// line for line, with narrower lugs, brushed lug tops and a cone for a bezel; so its head and its bracelet are made by the Datejust's
// part files (site/watch3d/families/datejust/), from the Explorer's own measurements. Its own are the dial, the hands and the
// Oysterlock clasp, beside this file. A size's figures stand in the dims.js of its watch.
import { sizeOf } from '../datejust/size.js';

/** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
function checks({ D, over, flankX, topAt, lugUnder }) {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs((D.glassTop - D.backZ) - over.thick) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not ${over.thick}`);
  need(Math.abs(2 * D.lugTipY - over.lugToLug) < 0.05, `lug to lug is ${(2 * D.lugTipY).toFixed(2)}, not ${over.lugToLug}`);
  need(Math.abs(2 * flankX(0) - over.across) < 0.02, `the case is ${(2 * flankX(0)).toFixed(2)} across, not ${over.across}`);
  need(D.seatZ < D.caseTop && D.bezelZ0 >= D.seatZ + 0.02, 'the bezel does not clear its seat');
  need(D.bezelBaseR < D.seatR && D.bezelR < D.caseR, 'the bezel is wider than the case');
  for (let y = 0; y <= D.lugRootY; y += 0.2) if (Math.hypot(flankX(y), y) < D.seatR + 0.1) { bad.push(`the case has no rim outside the bezel at y ${y.toFixed(1)}`); break; }
  need(D.crownX0 >= D.caseR + 0.1, 'the crown touches the flank');
  need(D.crownZ - D.crownR >= -0.2, 'the crown hangs below the case');
  need(Math.hypot(D.lugGap / 2, D.wallY) < D.bezelR - 0.2, 'the wall between the lugs shows outside the bezel');
  need(D.bezelInnerR < D.bezelCrestR && D.bezelCrestR < D.bezelTurnR && D.bezelTurnR < D.bezelR, 'the bezel radii are out of order');
  need(D.bezelZ0 < D.bezelEdgeZ && D.bezelEdgeZ < D.bezelTurnZ && D.bezelTurnZ < D.bezelTop, 'the bezel heights are out of order');
  need(D.glassR < D.bezelInnerR && D.glassFlatR < D.glassEdgeR && D.glassEdgeR < D.glassR, 'the crystal is wider than the bezel opening');
  need(D.glassTop - D.bezelTop >= 0.8, 'the crystal does not stand proud of the bezel');
  need(D.dialZ < D.rehautZ && D.rehautZ < D.ledgeZ && D.ledgeZ <= D.glassUnder - 0.05, 'dial, rehaut, ledge and crystal are out of order');
  need(D.dialR < D.rehautR && D.rehautR < D.ledgeR && D.ledgeR <= D.bezelInnerR, 'dial, rehaut, ledge and bezel radii are out of order');
  need(D.trackR0 < D.trackR1 && D.trackR1 < D.dialR && D.markerR1 < D.trackR0, 'the minute track, the markers and the dial\'s edge are out of order');
  need(D.markerTop <= D.hourZ - 0.25, 'the hour hand does not clear the markers');
  const z = [D.hourZ, D.minuteZ, D.secondsZ, D.capZ];
  for (let i = 1; i < z.length; i++) need(z[i] - z[i - 1] >= 0.2, 'two hands are closer than 0.2 mm');
  need(D.glassUnder - D.capZ >= 0.2, 'under 0.2 mm between the hands and the crystal');
  need(D.minuteLen < D.trackR1 && D.secondsLen < D.dialR, 'a hand is too long');
  need(topAt(flankX(D.lugTipOuterY), D.lugTipOuterY) - lugUnder(D.lugTipOuterY) >= 2, 'the lug tip is thinner than 2 mm');
  need(flankX(D.lugTipY) > D.lugGap / 2 + 1.4, 'the lug is too narrow at its tip');
  for (let y = 0; y < D.backRingR; y += 0.5) if (Math.sqrt(D.backRingR ** 2 - y * y) > flankX(y) - 0.3) { bad.push(`the back's ring is wider than the case at y ${y}`); break; }
  need(D.backFlatR < D.backFluteR0 && D.backFluteR0 < D.backFluteR1 && D.backFluteR1 < D.backRingR1 && D.backRingR1 < D.backR && D.backR < D.backRingR - 1, 'the case back radii are out of order');
  need(D.backZ < D.backFluteZ && D.backFluteZ < D.backRingZ && D.backRingZ < 0, 'the case back heights are out of order');
  return bad;
}

/** { D, over, and a table for each part file whose figures differ from the ones written in it } to a size (datejust/size.js). */
export const explorerSize = ({ D, over, case: head, ...own }) => sizeOf({ D, over, checks, case: { TOPS: 'brushed', ...head }, ...own });
