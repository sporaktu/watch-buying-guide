// The Ranger's three-row bracelet as numbers: its written figures, the three rows, where each piece of a link sits
// along the chain, and the solved loop. Pure maths (no three.js, no canvas), so it loads in node and the loop is checked
// before a link is modelled. bracelet.js (links and end links) and clasp.js (the clasp across the seam) both build from
// solveBand(). Where each figure comes from is in research/watch3d/ranger-79950.md.
//
// How the chain bends: a link is one rigid piece of three bars, two outer bars side by side and a centre bar set
// further along, and links are joined by slotted screws. Their heads sit in round sunk holes on the 9 o'clock flank
// (x negative) of the outer bars, at the end nearer the case, on the removable links near the clasp only (SCREWED). The
// chain turns only at the screws, once per link. Pin k of the loop is the screw at s = k * pitch. Link k (segment k, pin
// k to pin k + 1) carries, r being half the link's thickness (kit/knuckle.js):
//   outer bars   from s = k * pitch - r         to   (k + 1) * pitch - r - gap
//   centre bar   from s = k * pitch + r + gap   to   (k + 1) * pitch + r
// Both ends of every bar are rounded on this bracelet (the pills on Tudor's side picture), so bracelet.js uses the
// `both` profile for all three bars. At the case a short separate centre piece takes the place of a centre bar and holds
// screw 0; at the clasp the clasp's own end pieces take the place of outer bars and hold screw N.
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { knuckleBars } from '../../kit/knuckle.js';
import { D, lugTop } from './dims.js';

/** Written figures, mm. */
export const BAND = {
  pitch: 10.3,         // [R] screw to screw: flat lay 10.27 to 10.43, side picture 10.3 to 10.8
  segments: 5,         // [E] links per half as worn. The unsized press watch shows six to seven a half; five close a
                       // 17.5 cm wrist, the size the site's other bracelets are worn at
  head: 18.2,          // [R] rigid half of the clasp, from pin 5 to the seam: the cover is 36.9 long
  pin0: [24.3, -1.0],  // [R] (y, z) of the first screw, just past the lug tip on the side picture (24.8, -1.2)
  heading0: -44 * DEG, // [R/E] the first link leaves the end link this far down (38 on the side picture, where the
                       // bracelet hangs open; closed on a wrist it goes down a little steeper)
  maxTurn: 36 * DEG,   // [E] the kit's default is 24 deg, set for small links; five long links carry the whole turn
  widthLug: 19.9,      // [R] between lugs 20 apart
  widthClasp: 16.0,    // [R] 15.6 to 16.5 near the clasp
  taperLength: 31,     // [R] the taper is spent over three links, then the band runs parallel
  taperOffset: 0,      // so the width at pin 0 is exactly widthLug
  thicknessUp: 1.55,   // [R] links are 3.0 to 3.2 thick
  thicknessDown: 1.55,
  rowCentre: 10.0,     // [R] the centre row is as wide at the clasp as at the lugs...
  centreTaper: 0,      // ...the outer rows take all of the taper: 4.95 wide at the lugs, 3.0 at the clasp
  rowGap: 0.08,        // [E] clearance between neighbouring rows
  endGap: 0.2,         // [R] slot between one bar's end and the next, at its narrowest
  topGap: 0.12,        // [E] the end link's top sits at least this far below the lug tops
  // wrist shape for kit/loop.js, found by a search in node over heading0, peak, spread and base: at this heading the
  // loop closes with all five joints open by almost the same amount (27.1 to 27.4 deg), the smoothest band there is
  peak: 0.2, spread: 0.15, second: 0, base: 0.1,
};

/**
 * The closed clasp, mm, as it lies along y under the wrist (clasp.js). All read off Tudor's closed-clasp picture unless
 * marked. The catch is at the 6 o'clock end: the plate engraved TUDOR lifts there, and the tops of its letters point to
 * the 6 o'clock links. y runs from the 6 o'clock end (negative) to the 12 o'clock end.
 */
export const CLASP = {
  y0: -19.75,          // 6 o'clock end: level with the round ends of the clasp's own hinge pieces (screw N at -18.2)
  y1: 17.15,           // 12 o'clock end of the cover: 36.9 long over all
  width: 18.8,         // over the side walls, against 16.0 for the links
  wall: 0.9,           // side walls: at the 6 o'clock end they stand free beside the hinge pieces, y0 to plateY0
  plateY0: -14.95,     // catch plate: its two side parts start here...
  tongueY0: -16.75,    // ...and in the middle a separate raised lip, rolled at both ends, runs from here...
  tongueY1: -13.8,     // ...to here, where the engraved middle of the plate starts
  plateY1: -9.65,      // seam between the catch plate and the cover, a black line 0.3 wide, straight across
  coverY0: -9.35,      // long cover from here to y1
  grooveX: 5.0,        // two dark lengthwise grooves at x = +-5.0, 0.3 wide, through plate and cover, in line with the
  grooveW: 0.3,        //   seams between the bracelet's rows
  moonW: 8.8,          // half-moon opening in the cover under the seam: 8.8 wide at the seam...
  moonDepth: 2.15,     // ...this deep, a black crescent about 0.45 wide round a satin tongue of the catch plate
  textW: 7.6,          // TUDOR engraved in the slab capitals: 7.6 wide...
  textCap: 1.25,       // ...1.25 high, its middle at...
  textY: -11.95,
  tfitTravel: 8,       // [M] "along an adjustment window of 8mm"
};

/** Links whose 9 o'clock outer bar shows a screw head at its pin k (the clasp's own end piece shows one at pin N). */
export const SCREWED = [2, 3, 4];

/** Finish of the three rows, left to right: all satin along the bracelet, flanks included. */
export const ROW_FINISH = ['brushed', 'brushed', 'brushed'];

/** The three rows across the bracelet at width w: [{ index, outer, x0, x1 }], left to right, inset by half the row gap. */
export function rowsAt(w, o = BAND) {
  const centre = o.rowCentre - (o.widthLug - w) * o.centreTaper;
  const outer = (w - centre) / 2;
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

/** Where the bars of link k lie along the chain, as distances from pin 0: { outer: [s0, s1], centre: [s0, s1] }. */
export function barsOf(k, o = BAND) {
  return knuckleBars(k, { pitch: o.pitch, r: o.thicknessUp, gap: o.endGap });
}

/** Bracelet width at a distance s along the chain from pin 0 (negative s, between the lugs, is the lug width). */
export function bandWidth(s, o = BAND) {
  return widthAt(Math.max(0, s), o);
}

/**
 * Solve the loop and check it. Returns { L, failures, summary }: L is kit/loop.js's solution (pins, heading, seam,
 * headHeading, turns, s), failures the list of checks that do not hold, summary plain figures for the report.
 */
export function solveBand(o = BAND) {
  const L = solveLoop(o, { pin0: o.pin0 });
  const failures = checkLoop(L);
  const N = o.segments, r = o.thicknessUp;
  // The end link fits between the lugs, and its top over screw 0 stays under the line of the lug tops.
  const rows = rowsAt(widthAt(0, o), o);
  if (rows[0].x0 < -D.lugGap / 2 || rows[2].x1 > D.lugGap / 2) failures.push('the end link is wider than the gap between the lugs');
  const top0 = [o.pin0[0] - r * Math.sin(o.heading0), o.pin0[1] + r * Math.cos(o.heading0)];
  if (top0[1] > lugTop(Math.min(top0[0], D.lugTipY)) - o.topGap) failures.push('the first screw sits too high: the band stands above the lug tops');
  if (o.pin0[0] - r < D.lugTipY - 1.5 && o.pin0[1] + r > D.lugTipTop) failures.push('the first screw is inside the lugs');
  // No part of a link sits inside the head. Each link is checked at its pins and at the ends of its bars.
  L.pins.forEach((p, k) => {
    const pts = [[p, `pin ${k}`]];
    if (k < N) {
      const c = Math.cos(L.heading[k]), s = Math.sin(L.heading[k]);
      if (k > 0) pts.push([[p[0] - r * c, p[1] - r * s], `the near end of link ${k}'s outer bars`]);
      pts.push([[p[0] + (o.pitch + r) * c, p[1] + (o.pitch + r) * s], `the far end of link ${k}'s centre bar`]);
    }
    for (const [[y, z], what] of pts) {
      if (z + r > D.backZ && Math.abs(y) < D.backR) failures.push(`${what} sits inside the case back`);
      if (k > 0 && z + r > D.lugTipUnder && Math.abs(y) < D.lugTipY) failures.push(`${what} sits inside the lugs`);
    }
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
