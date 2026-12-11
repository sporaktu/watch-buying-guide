// The Oyster bracelet as numbers: its written figures, the three rows, which rows each segment carries, and the solved
// loop. Pure maths (no three.js, no canvas), so it loads in node and the loop is checked before a link is modelled.
// bracelet.js (links and end links) and clasp.js (the clasp across the seam) both build from solveBand().
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { D, lugSlope, underLugTop } from './dims.js';

/** Written figures, mm. Which are measured on pictures and which estimated: the research file. */
export const BAND = {
  pitch: 5.1,          // pin to pin; a visible link is two pitches long (10.2)
  segments: 9,         // articulated segments per half, pin 0 to pin 9
  head: 17.0,          // rigid half of the clasp, from pin 9 to the seam: the clasp is 34 long, pin to pin
  pin0: [22.421, -0.304],  // (y, z) of the end link's pin; solveBand() derives it from the lug top, this is its value
  heading0: -40 * DEG, // the first segment leaves the end link pointing down by this much
  widthLug: 20,
  widthClasp: 17,
  taperLength: 45.9,   // the taper runs the whole chain, pin 0 to pin 9
  taperOffset: 0,      // so the width at pin 0 is exactly widthLug
  taperLinear: 1,      // a straight taper
  thicknessUp: 1.65,   // crown of a link above the pin line
  thicknessDown: 1.55, // inside face below the pin line
  centreShare: 0.48,   // the polished centre row's share of the width; the two brushed outer rows take 0.26 each
  rowGap: 0.07,        // clearance between neighbouring rows
  endGap: 0.14,        // clearance between consecutive links in a row
  topGap: 0.15,        // the end link's top sits this far below the lug tops
  pinBaseY: 23.5,      // where along the lug-top curve the first pin is hung, just inside the lug tips
  endLinkY: 24.9,      // how far the end link's centre tongue reaches, RHO past pin 0: 49.8 across the two
};

/** The same figures under the name tools/watch3d-loopcheck.mjs reads. */
export const BRACELET = BAND;

/** How far a link overhangs each of its two pins: half a pitch, less half the gap to the next link in its row. */
export const RHO = BAND.pitch / 2 - BAND.endGap / 2;

/** Finish of the three rows, left to right. */
export const ROW_FINISH = ['brushed', 'polished', 'brushed'];

/**
 * The three rows across the bracelet at width w: [{ index, outer, x0, x1 }], left to right, each already inset by
 * half the row gap. All three narrow together with the taper.
 */
export function rowsAt(w, o = BAND) {
  const centre = w * o.centreShare, outer = (w - centre) / 2;
  const rows = [];
  let x = -w / 2;
  for (let i = 0; i < 3; i++) {
    const isOuter = i !== 1;
    const rw = isOuter ? outer : centre;
    rows.push({ index: i, outer: isOuter, x0: x + o.rowGap / 2, x1: x + rw - o.rowGap / 2 });
    x += rw;
  }
  return rows;
}

/**
 * Which rows segment k (pin k to pin k + 1) carries. Even segments carry the two outer rows (indices 0, 2); odd
 * segments carry the centre row (index 1). Every link is two pitches long: it is centred on its segment and overhangs
 * each of its pins by RHO, so in each row the links lie end to end. The end link holds pin 0 with a centre tongue
 * between the first pair of outer links, and the clasp holds pin 9 the same way (segment 8 is an outer pair).
 */
export function rowsOf(k) {
  return k % 2 === 0 ? [0, 2] : [1];
}

/** Bracelet width at a distance s along the chain from pin 0. */
export function bandWidth(s, o = BAND) {
  return widthAt(s, o);
}

/** The first pin, hung under the lug-top curve so the end link's top follows the lugs. Returns [y, z]. */
export function firstPin(o = BAND) {
  return underLugTop(o.pinBaseY, o.topGap + o.thicknessUp);
}

/**
 * Solve the loop and check it. Returns { L, failures, summary }: L is kit/loop.js's solution (pins, heading, seam,
 * headHeading, turns, s), failures the list of checks that do not hold, summary plain figures for the report.
 */
export function solveBand(o = BAND) {
  const p0 = firstPin(o);
  const L = solveLoop(o, { pin0: p0 });
  const failures = checkLoop(L);
  // The written pin0 must be the one the build uses, so a check of the written figures is a check of this loop.
  if (Math.hypot(p0[0] - o.pin0[0], p0[1] - o.pin0[1]) > 0.002) failures.push(`the written pin0 ${o.pin0} is not the pin hung from the lug top, [${p0.map(v => v.toFixed(3))}]`);
  // The end link fits between the lugs.
  const rows = rowsAt(widthAt(0, o), o);
  if (rows[0].x0 < -D.lugGap / 2 || rows[2].x1 > D.lugGap / 2) failures.push('the end link is wider than the gap between the lugs');
  // The first segment leaves no steeper than the lug top allows, and no pin sits inside the head.
  const slope = Math.atan(lugSlope(o.pinBaseY));
  if (o.heading0 > slope + 1e-9) failures.push('the first segment leaves above the line of the lug top');
  const half = o.thicknessUp;
  L.pins.forEach((p, k) => {
    if (p[1] > D.backZ - half && Math.abs(p[0]) < D.backR + half) failures.push(`pin ${k} sits inside the case back`);
    if (k > 0 && p[1] > -half && Math.abs(p[0]) < D.lugTipY) failures.push(`pin ${k} sits inside the lugs`);
  });
  const N = o.segments;
  if (Math.abs(p0[0] + RHO - o.endLinkY) > 0.05) failures.push(`the end link reaches ${(p0[0] + RHO).toFixed(2)}, not ${o.endLinkY}`);
  if (N % 2 !== 1) failures.push('an even number of segments: the clasp would not meet an outer pair of links');
  if (Math.abs(widthAt(L.s[N], o) - o.widthClasp) > 0.01) failures.push('the taper is not spent at the clasp');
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
