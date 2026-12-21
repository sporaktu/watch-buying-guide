// The Jubilee bracelet as numbers: its written figures, the five rows, which rows each segment carries, and the solved
// loop. Pure maths (no three.js, no canvas), so it loads in node and the loop is checked before a link is modelled.
// bracelet.js (links and end links) and clasp.js (the clasp across the seam) both build from solveBand().
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { D, lugSlope, underLugTop } from './dims.js';

/** Written figures, mm. Marks as in dims.js: [M] maker, [P] press, [R] read off a named picture, [E] estimate. */
export const BAND = {
  pitch: 2.8,          // [R] pin to pin; a visible link is two pitches long (5.6 with its gap)
  segments: 19,        // [E] articulated segments per half, pin 0 to pin 19: with the drape below, the best fit to the maker's front
  head: 16.2,          // [R] rigid half of the clasp, from the last pin to the seam: the clasp is 32.4 long, pin to pin
  pin0: [21.56, -0.807], // (y, z) of the end link's pin; solveBand() derives it from the lug top, this is its value
  heading0: -44 * DEG, // [E] the first segment leaves the end link pointing down by this much, in line with the lug's top
  // [R] the drape: nearly straight for six links, then round the side of the wrist. Fitted to the ten joints that show on
  // _front.png: 1.9 mm off on average, where the kit's own drape was 4.0.
  peak: 0.5, spread: 0.24, peak2: 0.8, spread2: 0.14, second: 0.8, base: 0.15,
  widthLug: 20,        // [P]
  widthClasp: 15.6,    // [R] the maker's picture has it at 16 where the band turns out of sight, still narrowing
  taperLength: 34,     // [R] the taper is spent over this length from pin 0, then the band runs parallel
  taperOffset: 0,      // so the width at pin 0 is exactly widthLug
  taperLinear: 0.6,    // [R] most of it in a straight line
  thicknessUp: 1.65,   // crown of a link above the pin line
  thicknessDown: 1.05, // its flat wrist side below the pin line: 2.7 thick [R], 1 to 2.03 of the link's length
  rowCentre: 2.95,     // [R] rows 2, 3 and 4 (gold); they keep this width to the clasp
  rowOuter: 5.575,     // [R] rows 1 and 5 (steel) at the lugs; 2 * 5.575 + 3 * 2.95 = 20. They take all of the taper
  rowGap: 0.07,        // [E] clearance between neighbouring rows
  endGap: 0.2,         // [E] clearance between consecutive links in a row (JUBILEE.gap)
  topGap: 0.15,        // [E] the end link's top sits this far below the lug tops
  pinBaseY: 22.8,      // [R] where along the lug-top curve the first pin is hung (the curve runs on past the tip)
};

/** The clasp's cover (clasp.js), mm. */
export const CLASP = {
  width: 17.0,         // [R] across the cover: 0.7 wider than the band on each side
  gold: 8.85,          // [R] the polished gold strip down its middle, as wide as the three gold rows
  shortLen: 7.5,       // [R] the short part of the cover, the rest is the long part; split by an arc-shaped seam
  coronetH: 4.0,       // [R] the raised gold coronet on the long part, next to the seam
};

/** From a pin to the end of the piece beyond it. */
export const RHO = BAND.pitch / 2 - BAND.endGap / 2;

/** Finish of the five rows, left to right. */
export const ROW_FINISH = ['brushed steel', 'polished gold', 'polished gold', 'polished gold', 'brushed steel'];

/**
 * The five rows across the bracelet at width w: [{ index, outer, x0, x1 }], left to right, each already inset by half
 * the row gap. The three centre rows keep their width; the two outer rows take the taper.
 */
export function rowsAt(w, o = BAND) {
  const outer = (w - 3 * o.rowCentre) / 2;
  const rows = [];
  let x = -w / 2;
  for (let i = 0; i < 5; i++) {
    const isOuter = i === 0 || i === 4;
    const rw = isOuter ? outer : o.rowCentre;
    rows.push({ index: i, outer: isOuter, x0: x + o.rowGap / 2, x1: x + rw - o.rowGap / 2 });
    x += rw;
  }
  return rows;
}

/**
 * Which rows segment k (pin k to pin k + 1) carries. Rows are laid like bricks: rows 1, 3 and 5 are in step, rows 2 and
 * 4 one pitch off. Even segments carry rows 2 and 4 (indices 1, 3); odd segments carry rows 1, 3 and 5 (indices 0, 2, 4).
 * So the end link holds pin 0 with knuckles in rows 1, 3 and 5, and the clasp holds pin 17 the same way.
 */
export function rowsOf(k) {
  return k % 2 === 0 ? [1, 3] : [0, 2, 4];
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
  if (rows[0].x0 < -D.lugGap / 2 || rows[4].x1 > D.lugGap / 2) failures.push('the end link is wider than the gap between the lugs');
  // The first segment leaves no steeper than the lug top allows, and no pin sits inside the head.
  const slope = Math.atan(lugSlope(o.pinBaseY));
  if (o.heading0 > slope + 1e-9) failures.push('the first segment leaves above the line of the lug top');
  L.pins.forEach((p, k) => {
    if (p[1] > D.backZ - RHO && Math.abs(p[0]) < D.backR + RHO) failures.push(`pin ${k} sits inside the case back`);
    if (k > 0 && p[1] > -RHO && Math.abs(p[0]) < D.lugTipY) failures.push(`pin ${k} sits inside the lugs`);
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
