// The Pelagos 39's titanium bracelet as numbers: its written figures, the three rows, where each piece of a link sits
// along the chain, and the solved loop. Pure maths (no three.js, no canvas), so it loads in node and the loop is checked
// before a link is modelled. bracelet.js (links and end links) and clasp.js both build from solveBand().
//
// The chain: a link is one rigid piece of three bars, two outer bars side by side and a centre bar half a pitch further
// along. Pin k of the loop is the pin at s = k * pitch, and link k runs from pin k to pin k + 1 (kit/knuckle.js, r being
// half a link's thickness):
//   outer bars   from s = k * pitch - r         to   (k + 1) * pitch - r - gap
//   centre bar   from s = k * pitch + r + gap   to   (k + 1) * pitch + r
// Here r is half the thickness plus `reach`, the length by which a bar passes its pin.
// The end link's centre nose takes the place of a centre bar and holds pin 0; the clasp holds pin N at each end.
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { knuckleBars, checkBand } from '../../kit/knuckle.js';
import { D, CLASP } from './dims.js';

/** Written figures, mm. [R] read off Tudor's square-on picture (27.93 px/mm) unless marked. */
export const BAND = {
  pitch: 9.13,         // [R] over six links
  segments: 6,         // [R] links on each half, as sold: six outer rows each side of the head
  head: 22.4,          // [R] rigid half of the clasp, pin N to the seam: 44.8 pin to pin with the T-fit at its shortest, as
                       // in the closed photograph. The flat press picture has it drawn out by two 2 mm steps: 49.6
  pin0: [24.1, -2.9],  // [R] (y, z) of the first pin, from four joints in the side views and the flat picture
  heading0: -55 * DEG, // [E] the first link's heading; photographs show 44 to 85 degrees below level
  maxTurn: 43 * DEG,   // the clasp is curved to the wrist (radius 64), so its ends already point 21 degrees down from the
                       // line between its pins: a 40 degree last joint is a 19 degree bend to the eye, like the others
  widthLug: 20.9,      // [R]
  widthClasp: 15.9,    // [R]
  taperLength: 27.4, taperOffset: 1.9, taperLinear: 0.9,   // [R] nearly straight, all spent on the first three links
  thicknessUp: 1.63,   // [R] 3.26 thick: 0.37 of a bar's length, traced on four links in two side views
  thicknessDown: 1.63,
  reach: 0.477,        // [R] each bar runs this far past its pin before its round end. It sets the rows half a pitch apart
                       // (127.5 of 255 px on Tudor's flat picture) and the screws 2.1 from a link's end (side views)
  rowCentre: 10.02,    // [R] the centre row keeps this width all the way
  rowGap: 0.1,         // [E]
  endGap: 0.35,        // [R] between one bar's end and the next link's round
  peak: 0.1, spread: 0.2, second: 0.3, peak2: 1, spread2: 0.12, base: 0.2,   // [E] the drape; see the loop check for its turns
};

/** Finish of the three rows, left to right: all satin, grain along the bracelet; the flanks satin too. */
export const ROW_FINISH = ['brushed', 'brushed', 'brushed'];

/** The three rows across at width w: [{ index, outer, x0, x1 }], left to right, inset by half the row gap. */
export function rowsAt(w, o = BAND) {
  const c = o.rowCentre / 2, g = o.rowGap / 2;
  return [
    { index: 0, outer: true, x0: -w / 2, x1: -c - g },
    { index: 1, outer: false, x0: -c + g, x1: c - g },
    { index: 2, outer: true, x0: c + g, x1: w / 2 },
  ];
}

/** Where the bars of link k lie along the chain from pin 0: { outer: [s0, s1], centre: [s0, s1] }. */
export function barsOf(k, o = BAND) {
  return knuckleBars(k, { pitch: o.pitch, r: o.thicknessUp + o.reach, gap: o.endGap });
}

/** Bracelet width at a distance s along the chain from pin 0. */
export function bandWidth(s, o = BAND) {
  return widthAt(s, o);     // before pin 0, between the lugs, it is widthLug
}

/** Solve the loop and check it. Returns { L, failures, summary }; L is kit/loop.js's solution. */
export function solveBand(o = BAND) {
  const L = solveLoop(o, { pin0: o.pin0 });
  const failures = checkLoop(L);
  const N = o.segments, r = o.thicknessUp;
  if (o.widthLug > D.lugGap - 0.05) failures.push('the first link is wider than the gap between the lugs');
  if (o.widthClasp > CLASP.width) failures.push('the last link is wider than the clasp');
  // The first link's round starts right under the lug's lower tip: neither hanging away from it nor pushed into the case.
  const drop = D.lugTipZ - (o.pin0[1] + r);
  if (drop > 0.4 || drop < -1.2) failures.push(`the first link hangs ${drop.toFixed(2)} from the lug's tip`);
  L.pins.forEach((p, k) => {
    if (p[1] + r > D.backZ && Math.abs(p[0]) - r < D.caseEndR) failures.push(`pin ${k} sits inside the case`);
  });
  if (widthAt(L.s[N], o) > o.widthClasp + 0.01) failures.push('the taper is not spent before the clasp');
  const summary = {
    failures,
    pin0: o.pin0,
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

export { checkBand };
