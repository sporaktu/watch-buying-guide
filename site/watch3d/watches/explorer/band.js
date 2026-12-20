// The Oyster bracelet as numbers: its written figures, the three rows, where each piece of a link sits along the chain,
// and the solved loop. Pure maths (no three.js, no canvas), so it loads in node and the loop is checked before a link is
// modelled. bracelet.js (links and end links) and clasp.js (the clasp across the seam) both build from solveBand().
//
// How an Oyster link is made, and so how this chain bends: a link is one rigid piece of three bars, two outer bars side
// by side and a centre bar set further along, held together by a fixed pin. Links are joined to each other by a
// screw, and the chain turns only at the screws, once per link. Pin k of the loop is the screw at s = k * pitch.
// Link k (segment k, pin k to pin k + 1) carries (kit/knuckle.js, r being half the link's thickness):
//   outer bars   from s = k * pitch - r         to   (k + 1) * pitch - r - gap   (a round about screw k, then a crisp end)
//   centre bar   from s = k * pitch + r + gap   to   (k + 1) * pitch + r         (a crisp end, then a round about screw k + 1)
// so screw k passes through the rounds of link k's outer bars and of link k - 1's centre bar, and the rows' seams are a
// thickness plus a gap apart (0.3 of the pitch). At the case the end link's centre tab takes the place of a centre bar
// and holds screw 0; at the clasp the clasp's outer knuckles take the place of outer bars and hold screw N.
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { knuckleBars } from '../../kit/knuckle.js';
import { D, lugSlope, underLugTop } from './dims.js';

/** Written figures, mm. Estimates are marked in the research file. */
export const BAND = {
  pitch: 10.2,         // screw to screw: one link
  segments: 5,         // links per half, pin 0 to pin 5
  head: 18.0,          // rigid half of the clasp, from pin 5 to the seam: the clasp is 36 long, pin to pin
  pin0: [21.185, -0.470],  // (y, z) of the first screw; solveBand() derives it from the lug top, this is its value
  heading0: -42 * DEG, // the first link leaves the end link pointing down by this much
  maxTurn: 40 * DEG,   // the kit's default is 24 deg, set for small links; an Oyster link is 10.2 long and five of them
                       // carry the whole turn round the wrist, so its joints open far wider (see the research file)
  widthLug: 19,
  widthClasp: 14.6,
  taperLength: 30,     // the taper is spent over this length from pin 0, then the band runs parallel
  taperOffset: 0,      // so the width at pin 0 is exactly widthLug
  thicknessUp: 1.6,    // top of a link above the pin line
  thicknessDown: 1.6,  // inside face below the pin line
  rowCentre: 8.0,      // centre row at the lugs; it loses centreTaper of the band's taper
  centreTaper: 0.07,   // share of the taper the centre row takes: 8.0 at the lugs, 7.7 at the clasp
  rowGap: 0.08,        // clearance between neighbouring rows
  endGap: 0.16,        // between a bar's crisp end and the next link's round (kit/link.js, OYSTER.gap: 0.016 of the pitch)
  topGap: 0.12,        // the end link's top sits this far below the lug tops
  pinBaseY: 22.3,      // where along the lug-top curve the first screw is hung (the curve runs on past the tip)
  // wrist shape for kit/loop.js: where along the half the turn is tightest, and how flat the rest is. These are the
  // figures, of those that close the loop with no joint over 35 deg, that bring the last link to the clasp flattest
  // (22 deg; a search in node over peak, spread and base). The turns come out 19.5, 29.6, 35.0, 31.7 and 22.2 deg
  peak: 0.526, spread: 0.533, second: 0, base: 0.11,
};

/** Finish of the three rows, left to right: the top faces are all brushed along the bracelet, the flanks polished. */
export const ROW_FINISH = ['brushed', 'brushed', 'brushed'];

/**
 * The three rows across the bracelet at width w: [{ index, outer, x0, x1 }], left to right, each already inset by half
 * the row gap. The outer rows take nearly all of the taper.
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

/**
 * Where the bars of link k lie along the chain, as distances from pin 0: { outer: [s0, s1], centre: [s0, s1] }. The
 * outer bars start half a thickness behind pin k (the back of their round) and the centre bar ends half a thickness
 * past pin k + 1 (the front of its round).
 */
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
      if (k > 0) pts.push([[p[0] - r * c, p[1] - r * s], `the near end of link ${k}'s outer bars`]);
      pts.push([[p[0] + (o.pitch + r) * c, p[1] + (o.pitch + r) * s], `the far end of link ${k}'s centre bar`]);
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
