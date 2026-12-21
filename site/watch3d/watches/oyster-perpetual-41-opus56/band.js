// The Oyster bracelet as numbers: its written figures, the three rows, where each piece of a link sits along the chain,
// and the solved loop. Pure maths (no three.js, no canvas), so it loads in node and the loop is checked before a link is
// modelled. bracelet.js (links and end links) and clasp.js (the clasp across the seam) both build from solveBand().
//
// How an Oyster link is made, and so how this chain bends (site/watch3d/kit/knuckle.js): a link is one rigid piece of
// three bars, two outer bars side by side and a centre bar set further along. Links are joined by a screw or a pin, and
// the chain turns only there, once per link. Pin k of the loop is the screw at s = k * pitch, r is half the thickness:
//   outer bars   from s = k * pitch - r         to   (k + 1) * pitch - r - gap   (a round about screw k, then a crisp end)
//   centre bar   from s = k * pitch + r + gap   to   (k + 1) * pitch + r         (a crisp end, then a round about screw k + 1)
// At the case the end link's centre tab takes the place of a centre bar and holds screw 0; at the clasp the clasp's
// outer knuckles take the place of outer bars and hold screw N.
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { knuckleBars } from '../../kit/knuckle.js';
import { D, lugSlope, underLugTop } from './dims.js';

/** Written figures, mm. Estimates are marked in the research file. */
export const BAND = {
  pitch: 10.2,         // screw to screw: one link
  segments: 5,         // links per half, pin 0 to pin 5
  head: 16.5,          // rigid half of the clasp, from pin 5 to the seam: the clasp is 33 long, pin to pin
  pin0: [24.294, -0.778],  // (y, z) of the first screw; solveBand() derives it from the lug top, this is its value
  heading0: -42 * DEG, // the first link leaves the end link pointing down by this much
  maxTurn: 40 * DEG,   // the kit's default is 24 deg, set for small links; an Oyster link is 10.2 long and five of them
                       // carry the whole turn round the wrist, so its joints open far wider
  widthLug: 20.94,     // 0.03 clear of each lug
  widthClasp: 16.2,
  taperLength: 30,     // the taper is spent over this length from pin 0, then the band runs parallel
  taperOffset: 0,
  taperLinear: 0.6,
  thicknessUp: 1.425,  // top of a link above the pin line: 2.85 thick in all
  thicknessDown: 1.425,
  rowCentre: 8.8,      // centre row, the same all the way: the outer rows take the whole taper
  centreTaper: 0,
  rowGap: 0.08,        // clearance between neighbouring rows
  endGap: 0.16,        // between a bar's crisp end and the next link's round (0.016 of the pitch)
  topGap: 0.10,        // the end link's top sits this far below the lug tops
  pinBaseY: 25.3,      // where along the lug-top curve the first screw is hung (the curve runs on past the tip)
  // wrist shape for kit/loop.js, found by a search in node: of the shapes that close the loop with no joint over 33
  // deg, the one that brings the last link to the clasp flattest. The turns come out 28.0, 32.2, 31.7, 26.7 and 19.3 deg
  peak: 0.38, spread: 0.69, second: 0, base: 0.11,
};

/** Finish of the three rows, left to right: the top faces are all brushed along the bracelet, the flanks polished. */
export const ROW_FINISH = ['brushed', 'brushed', 'brushed'];

/** The three rows across the bracelet at width w: [{ index, outer, x0, x1 }], left to right, each inset by half the row gap. */
export function rowsAt(w, o = BAND) {
  const centre = o.rowCentre - (o.widthLug - w) * o.centreTaper;
  const outer = (w - centre) / 2;
  const rows = [];
  let x = -w / 2;
  for (let i = 0; i < 3; i++) {
    const isOuter = i !== 1, rw = isOuter ? outer : centre;
    rows.push({ index: i, outer: isOuter, x0: x + (i ? o.rowGap / 2 : 0), x1: x + rw - (i < 2 ? o.rowGap / 2 : 0) });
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

/** The first screw, hung under the lug-top curve so the end link's top follows the lugs. Returns [y, z]. */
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
  const N = o.segments, r = o.thicknessUp;
  if (Math.hypot(p0[0] - o.pin0[0], p0[1] - o.pin0[1]) > 0.002) failures.push(`the written pin0 ${o.pin0} is not the pin hung from the lug top, [${p0.map(v => v.toFixed(3))}]`);
  const rows = rowsAt(widthAt(0, o), o);
  if (rows[0].x0 < -D.lugGap / 2 || rows[2].x1 > D.lugGap / 2) failures.push('the end link is wider than the gap between the lugs');
  if (o.heading0 > Math.atan(lugSlope(o.pinBaseY)) + 1e-9) failures.push('the first link leaves above the line of the lug top');
  // The seam between the end link and the first link shows 0.4 to 1.2 inside the lug tip, as measured on the front picture.
  const inside = D.lugTipY - (p0[0] - r - o.endGap / 2);
  if (inside < 0.4 || inside > 1.2) failures.push(`the first seam is ${inside.toFixed(2)} inside the lug tip, not 0.4 to 1.2`);
  // No part of a link sits inside the head. Each link is checked at its pins and at the ends of its bars.
  L.pins.forEach((p, k) => {
    const pts = [[p, `pin ${k}`]];
    if (k < N) {
      const c = Math.cos(L.heading[k]), s = Math.sin(L.heading[k]);
      if (k > 0) pts.push([[p[0] - r * c, p[1] - r * s], `the near end of link ${k}'s outer bars`]);
      pts.push([[p[0] + (o.pitch + r) * c, p[1] + (o.pitch + r) * s], `the far end of link ${k}'s centre bar`]);
    }
    for (const [[y, z], what] of pts) {
      if (z + o.thicknessUp > D.backZ && Math.abs(y) < D.backR) failures.push(`${what} sits inside the case back`);
      if (k > 0 && z + o.thicknessUp > D.lugTipUnder && Math.abs(y) < D.lugTipY) failures.push(`${what} sits inside the lugs`);
    }
  });
  if (widthAt(L.s[N], o) > o.widthClasp + 0.01) failures.push('the taper is not spent before the clasp');
  const taper = widthAt(L.s[N], o) / D.lugGap;
  if (taper < 0.76 || taper > 0.86) failures.push(`the bracelet narrows to ${taper.toFixed(2)} of the lug width, not 0.77 to 0.85`);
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
