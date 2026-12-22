// The ProPilot X's titanium bracelet as numbers: its written figures, the three rows, where each piece of a link sits
// along the chain, and the solved loop. Pure maths (no three.js, no canvas), so it loads in node and the loop is checked
// before a link is modelled. bracelet.js (links and end links) and clasp.js both build from solveBand().
//
// The chain (kit/knuckle.js): pin k of the loop is the pin at s = k * pitch, link k runs from pin k to pin k + 1.
//   outer bars   from s = k * pitch - r         to   (k + 1) * pitch - r - gap
//   middle bar   from s = k * pitch + r + gap   to   (k + 1) * pitch + r
// r is half a link's thickness. On the maker's pictures the middle row stands 3.3 to 3.7 further along than the outer row,
// which is r + r + gap, so the real bracelet is made this way too.
// Link 0 is different: its two outer bars are joined by a bridge beside the end link, a U that holds the middle bar.
// The clasp holds pin N at each end: the blade's two arms at the 6 half, the hinged cross piece behind the LIFT cover at the
// 12 half (on the maker's picture of the back the balance, which sits at 6, is on the blade's side).
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { knuckleBars, knuckleLink, linkBends, checkBand, placeLink } from '../../kit/knuckle.js';
import { D } from './dims.js';

/** Written figures, mm. [R3] found in space from three pictures at once, [R] read off one picture, [E] estimate. */
export const BAND = {
  pitch: 7.5,           // [R3] middle row 7.51, outer row 7.15 and 7.48
  segments: 9,          // [R] outer pairs on each half, the U counted, on the maker's picture of the whole bracelet
  head: 17.2,           // [R] rigid half of the clasp, pin N to the seam: 16.5 to 17.6 on two pictures
  pin0: [27.28, -3.15], // [R3] (y, z): the U begins at the end link's lower edge, r above this pin
  heading0: -64 * DEG,  // [R3] the end link's lower facet falls at 66 degrees, the first link hangs at 62
  maxTurn: 21 * DEG,    // [E]
  widthLug: 21.4,       // [R3] over the outer bars' side faces
  widthClasp: 17.8,     // [R] 1.6 to 1.75 times the middle row
  taperLength: 52, taperOffset: 0, taperLinear: 0.9,   // [R]
  thicknessUp: 1.5, thicknessDown: 1.5,                // [R] half of the 3.0, from the rows' stagger
  middle: 0.62, middleClasp: 0.59,     // [R3], [R] the middle row's share of the width at the lugs and at the clasp
  rowGap: 0.12,         // [R] dark line between the rows
  endGap: 0.35,         // [R3] between one bar's end and the next one's round: middle bars 6.6 to 6.7 long with their bevels
  fall: 1.0,            // [R3] an outer bar's top slopes down this far from the middle row to its outer edge, 17 degrees
  bevel: 0.45,          // [R] the bevel along each end of a middle bar, bright on every picture
  peak: 0.2, spread: 0.2, second: 1, peak2: 0.85, spread2: 0.5, base: 0.3,   // [E] the drape, searched for the evenest turns
};

/** The three rows across at width w: [{ outer, x0, x1 }], left to right. */
export function rowsAt(w, o = BAND) {
  const t = (o.widthLug - w) / (o.widthLug - o.widthClasp), c = w * (o.middle + (o.middleClasp - o.middle) * t) / 2, g = o.rowGap / 2;
  return [{ outer: true, x0: -w / 2, x1: -c - g }, { outer: false, x0: -c + g, x1: c - g }, { outer: true, x0: c + g, x1: w / 2 }];
}
/** Where the bars of link k lie along the chain from pin 0: { outer: [s0, s1], centre: [s0, s1] }. */
export const barsOf = (k, o = BAND) => knuckleBars(k, { pitch: o.pitch, r: o.thicknessUp, gap: o.endGap });
/** Bracelet width at a distance s along the chain from pin 0. */
export const bandWidth = (s, o = BAND) => widthAt(Math.max(0, s), o);

/** Side profiles of link k in its own frame: kit/knuckle.js's { outer, centre, both, between, top, under, sF, sT }. */
export function linkSides(L, k, o = BAND) {
  const b = linkBends(L)[k];
  return knuckleLink({ pitch: o.pitch, r: o.thicknessUp, gap: o.endGap, ...b, lipTop: 0.25, lipUnder: 0.4 });
}

/** Solve the loop and check it. Returns { L, failures, summary }; L is kit/loop.js's solution. */
export function solveBand(o = BAND) {
  const L = solveLoop(o, { pin0: o.pin0 }), N = o.segments, r = o.thicknessUp, failures = checkLoop(L);
  if (o.widthLug > 2 * D.endHalf) failures.push('the first link is wider than the end link');
  if (bandWidth(L.s[N], o) > o.widthClasp + 0.01) failures.push('the taper is not spent before the clasp');
  // the U starts at the end link's lower edge, with its outer face in line with the end link's lower facet
  const n = [-Math.sin(o.heading0), Math.cos(o.heading0)], d = [Math.cos(o.heading0), Math.sin(o.heading0)];
  const e = [D.endLow[1] - o.pin0[0], D.endLow[2] - o.pin0[1]], out = e[0] * n[0] + e[1] * n[1] - r, back = -(e[0] * d[0] + e[1] * d[1]) - r;
  if (Math.abs(out) > 0.2) failures.push(`the first link's face stands ${out.toFixed(2)} off the end link's`);
  if (back < -0.02 || back > 0.45) failures.push(`the gap between end link and first link is ${back.toFixed(2)}`);
  L.pins.forEach((p, k) => { if (p[1] + r > D.backZ && Math.abs(p[0]) < D.bezelR) failures.push(`pin ${k} sits under the case`); });
  const sides = Array.from({ length: N }, (_, k) => linkSides(L, k, o));
  const band = checkBand(L, { outer: sides.map((v, k) => placeLink(L, k, v.outer)), centre: sides.map((v, k) => placeLink(L, k, v.centre)), thickness: 2 * r });
  failures.push(...band.failures);
  const summary = {
    failures, pin0: o.pin0, seam: L.seam.map(v => +v.toFixed(4)), pins: 2 * (N + 1), links: 2 * N, length: +(2 * L.length).toFixed(1),
    turnsDeg: L.turns.map(t => +(-t / DEG).toFixed(1)), widthAtLug: +bandWidth(0, o).toFixed(2), widthAtClasp: +bandWidth(L.s[N], o).toFixed(2),
    lastPin: L.pins[N].map(v => +v.toFixed(3)), widest: +(2 * Math.max(...L.pins.map(p => p[0]))).toFixed(1),
    band: { ripple: band.ripple, step: band.step, mismatch: band.mismatch },
  };
  return { L, failures, summary };
}
