// The Jubilee bracelet as numbers: its written figures, the five rows, which rows each segment carries, and the solved
// loop. Pure maths (no three.js, no canvas), so it loads in node and the loop is checked before a link is modelled.
// bracelet.js (links and end links, through kit/jubilee.js) and clasp.js (the clasp across the seam) both build from
// solveBand().
//
// A Jubilee link is five pieces. Rows 1, 3 and 5 are in step and rows 2 and 4 half a link off, like bricks, and a pin
// at every half link ties all five. The outer two rows are Oystersteel, the inner three yellow gold (Yellow Rolesor).
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { D, lugSlope, underLugTop } from './dims.js';

/** Written figures, mm. [P] published, [E] estimate. */
export const BAND = {
  pitch: 2.9,          // [E] pin to pin; a visible link is two pitches long, 5.6 end to end
  segments: 17,        // [E] articulated segments per half, pin 0 to pin 17 (odd, so the clasp holds rows 1, 3 and 5)
  head: 16.0,          // [E] rigid half of the clasp, from pin 17 to the seam: the clasp is 32 long, pin to pin
  pin0: [0, 0],        // filled in below from firstPin(); solveBand() checks the written value against it
  heading0: -40 * DEG, // [E] the first segment leaves the end link pointing down by this much
  widthLug: 20,        // [P] between the lugs
  widthClasp: 16.0,    // [E] at the clasp
  taperLength: 20,     // [E] the taper is spent over this length from pin 0, then the band runs parallel
  taperOffset: 0,
  thicknessUp: 1.55,   // [E] crown of a link above the pin line
  thicknessDown: 1.0,  // [E] its flat wrist side below the pin line: 2.55 thick for 5.6 long (kit/link.js, JUBILEE)
  rowCentre: 3.0,      // [E] rows 2, 3 and 4 (gold); they keep this width to the clasp
  rowOuter: 5.5,       // [E] rows 1 and 5 (steel) at the lugs; 2 * 5.5 + 3 * 3.0 = 20. They take all of the taper
  rowGap: 0.07,        // clearance between neighbouring rows
  endGap: 0.2,         // clearance between consecutive links in a row (JUBILEE.gap)
  topGap: 0.12,        // the end link's top sits this far below the lug tops
  pinBaseY: 22.3,      // where along the lug-top curve the first pin is hung
};

/** From a pin to the end of the piece beyond it. */
export const RHO = BAND.pitch / 2 - BAND.endGap / 2;

/** Metal of each row: outer rows steel (brushed), inner three yellow gold (polished). */
export const ROW_FINISH = ['steel', 'gold', 'gold', 'gold', 'steel'];

/**
 * The five rows across the bracelet at width w: [{ index, outer, x0, x1, finish }], left to right, each already inset
 * by half the row gap. The three centre rows keep their width; the two outer rows take the taper.
 */
export function rowsAt(w, o = BAND) {
  const outer = (w - 3 * o.rowCentre) / 2;
  const rows = [];
  let x = -w / 2;
  for (let i = 0; i < 5; i++) {
    const isOuter = i === 0 || i === 4;
    const rw = isOuter ? outer : o.rowCentre;
    rows.push({ index: i, outer: isOuter, x0: x + o.rowGap / 2, x1: x + rw - o.rowGap / 2, finish: ROW_FINISH[i] });
    x += rw;
  }
  return rows;
}

/** Which rows segment k (pin k to pin k + 1) carries: even segments rows 2 and 4, odd segments rows 1, 3 and 5. */
export function rowsOf(k) {
  return k % 2 === 0 ? [1, 3] : [0, 2, 4];
}

/** Bracelet width at a distance s along the chain from pin 0. */
export function bandWidth(s, o = BAND) {
  return widthAt(Math.max(0, s), o);
}

/** The first pin, hung under the lug-top curve so the end link's top follows the lugs. Returns [y, z]. */
export function firstPin(o = BAND) {
  return underLugTop(o.pinBaseY, o.topGap + o.thicknessUp);
}

BAND.pin0 = firstPin().map(v => +v.toFixed(3));

/** Solve the loop and check it. Returns { L, failures, summary }. */
export function solveBand(o = BAND) {
  const p0 = firstPin(o);
  const L = solveLoop(o, { pin0: p0 });
  const failures = checkLoop(L);
  if (Math.hypot(p0[0] - o.pin0[0], p0[1] - o.pin0[1]) > 0.002) failures.push(`the written pin0 ${o.pin0} is not the pin hung from the lug top, [${p0.map(v => v.toFixed(3))}]`);
  const rows = rowsAt(widthAt(0, o), o);
  if (rows[0].x0 < -D.lugGap / 2 || rows[4].x1 > D.lugGap / 2) failures.push('the end link is wider than the gap between the lugs');
  if (o.segments % 2 === 0) failures.push('an even number of segments: the clasp would have to hold rows 2 and 4');
  // The first segment leaves no steeper than the lug top allows, and no pin sits inside the head.
  const slope = Math.atan(lugSlope(o.pinBaseY));
  if (o.heading0 > slope + 1e-9) failures.push('the first segment leaves above the line of the lug top');
  L.pins.forEach((p, k) => {
    if (p[1] > D.backZ - o.thicknessDown && Math.abs(p[0]) < D.backR + RHO) failures.push(`pin ${k} sits inside the case back`);
    if (k > 0 && p[1] > D.lugTipUnder - o.thicknessDown && Math.abs(p[0]) < D.lugTipY - RHO) failures.push(`pin ${k} sits inside the lugs`);
  });
  if (widthAt(L.s[o.segments], o) > o.widthClasp + 0.01) failures.push('the taper is not spent before the clasp');
  const N = o.segments;
  const summary = {
    failures,
    pin0: p0.map(v => +v.toFixed(3)),
    seam: L.seam.map(v => +v.toFixed(4)),
    pins: (N + 1) * 2,
    links: N * 2,
    length: +(2 * L.length).toFixed(1),
    maxTurnDeg: +(Math.max(...L.turns.map(Math.abs)) / DEG).toFixed(1),
    widthAtLug: +widthAt(0, o).toFixed(2),
    widthAtClasp: +widthAt(L.s[N], o).toFixed(2),
    lastPin: L.pins[N].map(v => +v.toFixed(3)),
    widest: +Math.max(...L.pins.map(p => p[0])).toFixed(2),
  };
  return { L, failures, summary };
}
