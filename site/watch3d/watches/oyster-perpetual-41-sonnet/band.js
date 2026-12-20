// The Oyster bracelet of the Oyster Perpetual 41 as numbers: written figures, the three rows, where each bar of a link lies
// along the chain, and the solved loop. Pure maths (no three.js, no canvas), so it loads in node and the loop is checked
// before a single link is modelled. bracelet.js (links, end links) and clasp.js (the clasp across the seam) both build from
// solveBand().
//
// How an Oyster link is made, and so how this chain bends: one rigid piece of three bars, two outer bars side by side and
// a centre bar set half a link further along. Links are joined by screws; the chain turns only at the screws, once per
// link. Pin k of the loop is the screw at s = k * pitch from pin 0. Link k (pin k to pin k + 1) is straight and carries:
//   outer bars   from s = k * pitch - pitch / 4   to   k * pitch + 3 * pitch / 4      (screw k passes through them)
//   centre bar   from s = k * pitch + pitch / 4   to   k * pitch + 5 * pitch / 4      (screw k + 1 passes through it)
// At the case the end link's centre tab takes the place of a centre bar and holds screw 0; at the clasp the clasp's outer
// knuckles take the place of outer bars and hold screw N.
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { D, lugSlope, underLugTop } from './dims.js';

/** Written figures, mm. Which are measured and which estimated: research/watch3d/oyster-perpetual-41-sonnet.md. */
export const BAND = {
  pitch: 10.4,         // screw to screw: one link [E]
  segments: 5,         // links per half, pin 0 to pin 5
  head: 19.0,          // rigid half of the clasp, from pin 5 to the seam: the clasp is 38 long, pin to pin [E]
  pin0: [23.282, -0.345],  // (y, z) of the first screw; solveBand() derives it from the lug top, this is its value
  heading0: -42 * DEG, // the first link leaves the end link pointing down by this much
  maxTurn: 40 * DEG,   // an Oyster link is 10.4 long and five of them carry the whole turn round the wrist
  widthLug: 21,        // the bracelet is the lugs' width at the case [P]
  widthClasp: 16,      // [E]
  taperLength: 32,     // the taper is spent over this length from pin 0, then the band runs parallel
  taperOffset: 0,      // so the width at pin 0 is exactly widthLug
  thicknessUp: 1.7,    // top of a link above the pin line
  thicknessDown: 1.7,  // inside face below the pin line
  rowCentre: 8.9,      // centre row at the lugs [R]; it loses centreTaper of the band's taper
  centreTaper: 0.07,   // share of the taper the centre row takes
  rowGap: 0.08,        // clearance between neighbouring rows
  endGap: 0.5,         // clearance between consecutive bars in a row, at the top face
  topGap: 0.12,        // the end link's top sits this far below the lug tops
  pinBaseY: 24.45,     // where along the lug-top curve the first screw is hung (the curve runs on past the tip)
  // wrist shape for kit/loop.js: where along the half the turn is tightest, and how flat the rest is
  peak: 0.526, spread: 0.533, second: 0, base: 0.11,
};

/** Finish of the three rows, left to right: the tops are brushed along the bracelet; the flanks and the joints are polished. */
export const ROW_FINISH = ['brushed', 'brushed', 'brushed'];

/**
 * The three rows across the bracelet at width w: [{ index, outer, x0, x1 }], left to right, each inset by half the row gap.
 * The outer rows take nearly all of the taper.
 */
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

/** Where the bars of link k lie along the chain, as distances from pin 0, before the end gaps are taken off. */
export function barsOf(k, o = BAND) {
  const p = o.pitch;
  return { outer: [k * p - p / 4, k * p + (3 * p) / 4], centre: [k * p + p / 4, k * p + (5 * p) / 4] };
}

/** Bracelet width at a distance s along the chain from pin 0 (negative s, between the lugs, is the lug width). */
export function bandWidth(s, o = BAND) {
  return widthAt(Math.max(0, s), o);
}

/** The first screw, hung under the lug-top curve so the end link's top follows the lugs. Returns [y, z]. */
export function firstPin(o = BAND) {
  return underLugTop(o.pinBaseY, o.topGap + o.thicknessUp);
}

/** Solve the loop and check it. Returns { L, failures, summary }. */
export function solveBand(o = BAND) {
  const p0 = firstPin(o);
  const L = solveLoop(o, { pin0: p0 });
  const failures = checkLoop(L);
  const N = o.segments, q = o.pitch / 4;
  // The written pin0 must be the one the build uses, so a check of the written figures is a check of this loop.
  if (Math.hypot(p0[0] - o.pin0[0], p0[1] - o.pin0[1]) > 0.002) failures.push(`the written pin0 ${o.pin0} is not the pin hung from the lug top, [${p0.map(v => v.toFixed(3))}]`);
  // The end link fits between the lugs.
  const rows = rowsAt(widthAt(0, o), o);
  if (rows[0].x0 < -D.lugGap / 2 || rows[2].x1 > D.lugGap / 2) failures.push('the end link is wider than the gap between the lugs');
  // The first link leaves no steeper than the lug top allows.
  const slope = Math.atan(lugSlope(o.pinBaseY));
  if (o.heading0 > slope + 1e-9) failures.push('the first link leaves above the line of the lug top');
  // No part of a link sits inside the head. Each link is checked at its pins and at the ends of its bars.
  L.pins.forEach((p, k) => {
    const pts = [[p, `pin ${k}`]];
    if (k < N) {
      const c = Math.cos(L.heading[k]), s = Math.sin(L.heading[k]);
      if (k > 0) pts.push([[p[0] - q * c, p[1] - q * s], `the near end of link ${k}'s outer bars`]);
      pts.push([[p[0] + 5 * q * c, p[1] + 5 * q * s], `the far end of link ${k}'s centre bar`]);
    }
    for (const [[y, z], what] of pts) {
      if (z + o.thicknessUp > D.backZ && Math.abs(y) < D.backR) failures.push(`${what} sits inside the case back`);
      if (k > 0 && z + o.thicknessUp > D.lugTipUnder && Math.abs(y) < D.lugTipY) failures.push(`${what} sits inside the lugs`);
    }
  });
  if (widthAt(L.s[N], o) > o.widthClasp + 0.01) failures.push('the taper is not spent before the clasp');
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
