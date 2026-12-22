// The three-row steel bracelet as numbers: its written figures, the three rows, where each piece of a link sits along
// the chain, and the solved loop. Pure maths (no three.js, no canvas), so node can check the loop before a link is
// modelled. bracelet.js (links and end links) and clasp.js (the clasp across the seam) both build from solveBand().
//
// How the real bracelet is made [R, the dealer's side and back views]: a link is one rigid piece of two outer bars and a
// centre bar set further along; the chain turns once a link, at a pin that shows on the flank near the end of the outer
// bar that is nearer the watch. That end is round about the pin and the far end is cut square: the Oyster layout, so
// kit/knuckle.js describes it. Pin k is at s = k * pitch; link k runs from pin k to pin k + 1:
//   outer bars   from k * pitch - r         to   (k + 1) * pitch - r - gap
//   centre bar   from k * pitch + r + gap   to   (k + 1) * pitch + r
// The end link carries the short centre piece that holds pin 0; the clasp's ends hold pin 7 of each half.
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { knuckleBars } from '../../kit/knuckle.js';
import { D } from './dims.js';

/** Written figures, mm. [R]: read off the dealer's side view, 28.2 px a millimetre by the 46.0 lug to lug. */
export const BAND = {
  pitch: 9.1,            // [R] pin to pin: 9.05 to 9.15 over twelve links
  segments: 7,           // [R] links a half, counted on both halves
  head: 19.5,            // [R] half the clasp, from pin 7 to the seam: 39 from pin to pin
  pin0: [24.06, -2.5],   // [R] (y, z) of the first pin
  heading0: -31 * DEG,   // [R] the first link leaves the end link pointing down by this much
  maxTurn: 34 * DEG,     // the photographed joints open up to 25 degrees; the kit's default is 24
  widthLug: 21.9,        // [R] at the first link
  widthClasp: 18.0,      // [P]
  taperLength: 58,       // [R] the taper runs nearly the whole half
  taperOffset: 0,
  taperLinear: 0.6,
  thicknessUp: 1.55,     // [R] 3.1 thick, the pin in the middle
  thicknessDown: 1.55,
  rowCentre: 11.2,       // [R] the centre row keeps its width...
  centreTaper: 0.03,     // ...the outer rows take the taper
  rowGap: 0.08,
  endGap: 0.15,
  // The wrist shape that comes nearest the photographed pins (0.8 mm off on average; tools/band-fit in the pictures folder).
  peak: 0.35, spread: 0.15, second: 0.15, base: 0.6,
};

/** Finish of the three rows: brushed along the bracelet. The outer flanks are brushed too, with polished edges: the dealer's
 *  side view shows fine streaks along them [R]; one reviewer calls the sides polished. */
export const ROW_FINISH = ['brushed', 'brushed', 'brushed'];

/** The three rows across the bracelet at width w: [{ index, outer, x0, x1 }], left to right, each inset by half the row gap. */
export function rowsAt(w, o = BAND) {
  const centre = o.rowCentre - (o.widthLug - w) * o.centreTaper, outer = (w - centre) / 2, rows = [];
  let x = -w / 2;
  for (let i = 0; i < 3; i++) {
    const rw = i === 1 ? centre : outer;
    rows.push({ index: i, outer: i !== 1, x0: x + o.rowGap / 2, x1: x + rw - o.rowGap / 2 });
    x += rw;
  }
  return rows;
}

/** Where the bars of link k lie along the chain, as distances from pin 0: { outer: [s0, s1], centre: [s0, s1] }. */
export function barsOf(k, o = BAND) { return knuckleBars(k, { pitch: o.pitch, r: o.thicknessUp, gap: o.endGap }); }

/** Bracelet width at a distance s along the chain from pin 0. */
export function bandWidth(s, o = BAND) { return widthAt(Math.max(0, s), o); }

/** Solve the loop and check it: { L, failures, summary }. L is kit/loop.js's solution (pins, heading, seam, turns, s). */
export function solveBand(o = BAND) {
  const L = solveLoop(o), failures = checkLoop(L), N = o.segments, r = o.thicknessUp;
  const rows = rowsAt(widthAt(0, o), o);
  if (rows[0].x0 < -D.lugGap / 2 || rows[2].x1 > D.lugGap / 2) failures.push('the end link is wider than the gap between the lugs');
  // The first link's round end has to stand clear of the lug tips and of the spring bar.
  if (Math.hypot(o.pin0[0] - D.barY, o.pin0[1] - D.barZ) < r + 1.2) failures.push('the first pin is on top of the spring bar');
  if (o.pin0[0] - r < D.lugTipY - 0.6) failures.push('the first link starts inside the lugs');
  L.pins.forEach((p, k) => {
    const pts = [[p, `pin ${k}`]];
    if (k < N) {
      const c = Math.cos(L.heading[k]), s = Math.sin(L.heading[k]);
      if (k > 0) pts.push([[p[0] - r * c, p[1] - r * s], `the near end of link ${k}`]);
      pts.push([[p[0] + (o.pitch + r) * c, p[1] + (o.pitch + r) * s], `the far end of link ${k}`]);
    }
    for (const [[y, z], what] of pts) {
      if (z + r > D.backZ && Math.abs(y) < D.backR) failures.push(`${what} sits inside the case back`);
      if (k > 0 && z + r > D.underZ && Math.abs(y) < D.lugTipY) failures.push(`${what} sits inside the lugs`);
    }
  });
  if (widthAt(L.s[N], o) > o.widthClasp + 0.01) failures.push('the taper is not spent before the clasp');
  const summary = {
    failures,
    pin0: L.pins[0].map(v => +v.toFixed(3)), seam: L.seam.map(v => +v.toFixed(4)), pins: (N + 1) * 2, links: N * 2,
    length: +(2 * L.length).toFixed(1), maxTurnDeg: +(Math.max(...L.turns.map(Math.abs)) / DEG).toFixed(1),
    widthAtLug: +widthAt(0, o).toFixed(2), widthAtClasp: +widthAt(L.s[N], o).toFixed(2),
    lastPin: L.pins[N].map(v => +v.toFixed(3)), widest: +Math.max(...L.pins.map(p => p[0])).toFixed(2),
  };
  return { L, failures, summary };
}
