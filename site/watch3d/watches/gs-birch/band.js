// The 2026 Evolution 9 bracelet as numbers: its written figures, the three rows, where each bar of a link sits along the
// chain, and the solved loop. Pure maths (no three.js, no canvas), so node loads it and the loop is checked before a link is
// drawn. bracelet.js (links and end links) and clasp.js (the clasp across the seam) both build from solveBand().
//
// How this bracelet is made. A link is one rigid piece: two outer bars and a wide centre bar set further along, joined to the
// next link by one screw, so the chain turns once a link and the layout is kit/knuckle.js's (r is half the thickness):
//   outer bars   from s = k * pitch - r         to   (k + 1) * pitch - r - gap   (a round about pin k, then a crisp end)
//   centre bar   from s = k * pitch + r + gap   to   (k + 1) * pitch + r         (a crisp end, then a round about pin k + 1)
// Every link is the same length on this one (the earlier Evolution 9 had a short link by the clasp). Seven a side: counted
// on Time+Tide's picture of the 6 o'clock half, and 14 in all is what the maker's 197 mm round the inside leaves room for.
import { DEG, solveLoop, checkLoop, widthAt } from '../../kit/loop.js';
import { knuckleBars } from '../../kit/knuckle.js';
import { D } from './dims.js';

/** Written figures, mm. */
export const BAND = {
  pitch: 7.9,          // [R] pin to pin, from the first two links of the maker's three-quarter picture
  segments: 7,         // [R] whole links per half, pin 0 to pin 7
  head: 20.8,          // [R] pin 7 to the middle of the clasp's span: 41.6 from pin to pin under the wrist
  pin0: [23.06, -2.98],// [R] (y, z) of the first pin: it hangs from the end link, below and behind the lug tips
  heading0: -46 * DEG, // [E] the first link leaves pointing down by this much when the bracelet is closed
  turnEnd: -58 * DEG,  // [E] slope of the end link's top where it meets the first link
  maxTurn: 34 * DEG,   // [E]
  widthLug: 21.7,      // [R] the first link, in a 22 gap
  widthClasp: 18.0,    // [P] SJX: 22 tapering to 18
  taperLength: 55.3,   // [E] spent over the seven links
  taperOffset: 0,
  taperLinear: 1,      // [R] an even taper: each link is about half a millimetre narrower than the last
  thickness: 3.0,      // [R] the round about the first pin is 1.5
  rowCentre: 10.0,     // [R] the centre row keeps its width; the outer rows take the taper
  lineIn: 1.0,         // [R] a fine cut line this far in from each edge of the centre row
  edge: 0.4,           // [R] the bright polished bevel along the outer top edge; the flank under it is brushed
  rowGap: 0.08,        // [E] between neighbouring rows
  endGap: 0.13,        // [R] between a crisp end and the round it faces
  // the clasp, measured along the band from the middle of its span; + towards the 12 o'clock half
  cover12: 17.4,       // [R] the cover is hinged on the 12 o'clock half and reaches this near its last pin...
  cover6: 15.0,        // [R] ...and this far the other way, where the U-shaped end piece of the 6 o'clock half meets it
  coverWidth: 18.2,    // [R] a hair wider than the band
  coverHigh: 4.5,      // [R] its brushed side, on the side-on picture
  // where along the half the turn is tightest, and how flat the rest is (kit/loop.js)
  peak: 0.32, spread: 0.3, peak2: 0.85, spread2: 0.16, second: 0.25, base: 0.18,
};

/** Rows left to right at width w: [{ index, outer, x0, x1 }], each already inset by half the row gap. */
export function rowsAt(w, o = BAND) {
  const c = o.rowCentre / 2, g = o.rowGap / 2;
  return [{ index: 0, outer: true, x0: -w / 2, x1: -c - g }, { index: 1, outer: false, x0: -c + g, x1: c - g }, { index: 2, outer: true, x0: c + g, x1: w / 2 }];
}
/** Distances along the chain from pin 0 of link k's bars: { outer: [s0, s1], centre: [s0, s1] }. */
export const barsOf = (k, o = BAND) => knuckleBars(k, { pitch: o.pitch, r: o.thickness / 2, gap: o.endGap });
/** Bracelet width at a distance s from pin 0. */
export const bandWidth = (s, o = BAND) => widthAt(s, o);

/** Solve and check. Returns { L, failures, summary }; summary goes to report.bracelet for tools/watch3d-loopcheck.mjs. */
export function solveBand(o = BAND) {
  const L = solveLoop(o), r = o.thickness / 2, failures = [...checkLoop(L)];
  if (o.widthLug > D.lugGap - 0.2) failures.push('the first link is wider than the gap between the lugs');
  if (bandWidth(L.s[o.segments], o) > o.widthClasp + 0.01) failures.push('the taper is not spent before the clasp');
  // the inside of the closed band, with the watch's back as its lid: the maker gives 197
  const inside = 2 * (L.length + L.pins[0][0]) + 2 * r * (o.heading0 * 2 - 0) / 2;
  if (Math.abs(inside - 197) > 6) failures.push(`the bracelet is ${inside.toFixed(1)} round the inside, not 197`);
  L.pins.forEach((p, k) => { if (p[1] + r > D.backZ && Math.abs(p[0]) < 21.2) failures.push(`pin ${k} sits inside the head`); });
  const summary = {
    failures, pin0: L.pins[0].map(v => +v.toFixed(3)), seam: L.seam.map(v => +v.toFixed(4)), pins: (o.segments + 1) * 2, links: o.segments * 2,
    length: +(2 * L.length).toFixed(1), inside: +inside.toFixed(1), maxTurnDeg: +(Math.max(...L.turns.map(Math.abs)) / DEG).toFixed(1),
    widthAtLug: +bandWidth(0, o).toFixed(2), widthAtClasp: +bandWidth(L.s[o.segments], o).toFixed(2),
    lastPin: L.pins[o.segments].map(v => +v.toFixed(3)), widest: +Math.max(...L.pins.map(p => p[0])).toFixed(2),
  };
  return { L, failures, summary };
}
