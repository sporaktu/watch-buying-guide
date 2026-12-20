// The Oyster bracelet (m126720vtnr-0001) as pure numbers: three-piece solid links with polished centre links,
// brushed outer links, polished flanks, tapering from 20.0 mm at the lugs to 15.6 mm at the Oysterlock clasp.
// Pure maths (no three.js, no canvas) so node can run it directly via watch3d-loopcheck.mjs.
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { knuckleBars } from '../../kit/knuckle.js';
import { D, lugSlope, underLugTop } from './dims.js';

/** Written Oyster bracelet figures, mm. Sources/estimates in research/watch3d/gmt-master-ii-126720vtnr.md. */
export const BAND = {
  pitch: 9.0,               // [E] screw to screw: one sleek Oyster link (6 per half -> smooth continuous drape)
  segments: 6,              // [E] articulated links per half (pin 0 to pin 6)
  head: 18.2,               // [E] rigid half of Oysterlock clasp (36.4 mm pin to pin)
  pin0: [23.669, 0.173],    // derived from underLugTop(pinBaseY, topGap + thicknessUp); verified in solveBand()
  heading0: -45 * DEG,      // [E] initial downward departure angle leaving end link
  maxTurn: 34 * DEG,        // [E] 9.0 mm Oyster links bend gently (~28.9 deg max) with zero blocky gaps
  widthLug: 20.0,           // [P] lug width
  widthClasp: 15.6,         // [R] tapered width entering Oysterlock clasp
  taperLength: 32.0,        // [E] taper spent over ~3.5 links before entering clasp parallel
  taperOffset: 0,           // width at pin 0 is widthLug
  thicknessUp: 1.50,        // [E] link top above pin line (3.00 mm total link thickness, authentic slim Oyster)
  thicknessDown: 1.50,      // [E] link underside below pin line
  rowCentre: 8.2,           // [R] polished centre row width at lugs (front.png)
  centreTaper: 0.08,        // [E] share of total taper taken by centre row (8.2 -> 7.85 mm at clasp)
  rowGap: 0.07,             // [E] tight hairline clearance between adjacent rows
  endGap: 0.16,             // [E] between a bar's crisp end and the next link's round (kit/link.js, OYSTER.gap)
  topGap: 0.14,             // [E] end link top recessed below brushed lug tops
  pinBaseY: 24.7,           // [E] position along lug-top curve where screw 0 is hung
  // Smooth symmetric wrist drape closing seam at y = 0 with turns [15.4, 20.4, 26.6, 28.9, 25.0, 18.7] deg:
  peak: 0.56, spread: 0.36, second: 0, base: 0.28,
};

/** Finish of the three rows left to right: brushed outer rows, POLISHED centre row (GMT-Master II Oyster). */
export const ROW_FINISH = ['brushed', 'polished', 'brushed'];

/** Three rows across width w: [{ index, outer, finish, x0, x1 }], inset by half rowGap. */
export function rowsAt(w, o = BAND) {
  const centre = o.rowCentre - (o.widthLug - w) * o.centreTaper;
  const outer = (w - centre) / 2;
  const rows = [];
  let x = -w / 2;
  for (let i = 0; i < 3; i++) {
    const isOuter = i !== 1;
    const rw = isOuter ? outer : centre;
    rows.push({
      index: i,
      outer: isOuter,
      finish: ROW_FINISH[i],
      x0: x + o.rowGap / 2,
      x1: x + rw - o.rowGap / 2,
    });
    x += rw;
  }
  return rows;
}

/**
 * Bar intervals along the chain for link k: { outer: [s0, s1], centre: [s0, s1] } (kit/knuckle.js). The outer bars
 * start half a thickness behind pin k (the back of their round about screw k) and stop a hairline short of the next
 * link's round; the centre bar starts a hairline past the round before it and ends half a thickness past pin k + 1.
 */
export function barsOf(k, o = BAND) {
  return knuckleBars(k, { pitch: o.pitch, r: o.thicknessUp, gap: o.endGap });
}

/** Bracelet width at distance s along the chain from pin 0. */
export function bandWidth(s, o = BAND) {
  return widthAt(Math.max(0, s), o);
}

/** First screw (pin 0), hung perpendicular under the lug-top curve. Returns [y, z]. */
export function firstPin(o = BAND) {
  return underLugTop(o.pinBaseY, o.topGap + o.thicknessUp);
}

/** Solve the bracelet loop and run every geometric safety check. */
export function solveBand(o = BAND) {
  const p0 = firstPin(o);
  const L = solveLoop(o, { pin0: p0 });
  const failures = checkLoop(L);
  const N = o.segments, r = o.thicknessUp;

  if (Math.hypot(p0[0] - o.pin0[0], p0[1] - o.pin0[1]) > 0.002) {
    failures.push(`the written pin0 [${o.pin0}] is not the pin hung from the lug top [${p0.map(v => v.toFixed(3))}]`);
  }
  const rows = rowsAt(widthAt(0, o), o);
  if (rows[0].x0 < -D.lugGap / 2 || rows[2].x1 > D.lugGap / 2) {
    failures.push('the end link is wider than the gap between the lugs');
  }
  const slope = Math.atan(lugSlope(o.pinBaseY));
  if (o.heading0 > slope + 1e-9) {
    failures.push('the first link leaves above the line of the lug top');
  }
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
  if (widthAt(L.s[N], o) > o.widthClasp + 0.01) {
    failures.push('the taper is not spent before the clasp');
  }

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
