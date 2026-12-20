// The OP 41 Oyster bracelet as numbers: 3-piece solid links, all-brushed tops, polished flanks, 12 full links
// (6 per half) tapering from 21.0 at the lugs to 16.2 at the folding Oysterclasp (33.0 mm pin-to-pin).
// Pure maths (no three.js, no canvas), so node can check the loop before any link mesh is drawn.
//
// Each link k is one rigid unit hinged like the real one (kit/knuckle.js): its two outer bars end in a round knuckle
// about its own screw k (s = k*pitch - r) and stop crisp a gap short of the next link's knuckle; its centre bar starts
// crisp a gap past the previous link's knuckle and ends in a round knuckle about screw k+1 (s = (k+1)*pitch + r).
// r is half the link's thickness, so the rows are staggered by thickness + gap (0.29 of the pitch), not half a pitch.
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { knuckleBars } from '../../kit/knuckle.js';
import { D, lugSlope, underLugTop } from './dims.js';

/** Written figures, mm. Sources/estimates: research/watch3d/oyster-perpetual-124300.md. */
export const BAND = {
  pitch: 10.2,           // [E] screw-to-screw length of one solid Oyster link
  segments: 6,           // [P] 6 links per half = 12 full links (excl. solid end links & clasp)
  head: 16.5,            // [E] rigid half of Oysterclasp pin-to-pin (33.0 mm total pin-to-pin)
  pin0: [23.343, -0.191],// computed from underLugTop(pinBaseY, topGap + thicknessUp)
  heading0: -42 * DEG,   // [E] first link leaves end link downward at 42 deg
  maxTurn: 35 * DEG,     // [E] 6 links of 10.2 mm comfortably bend <= 29.5 deg per joint
  widthLug: 21.0,        // [P] exact lug width
  widthClasp: 16.2,      // [E] entering links taper to 16.2 mm (clasp cover sits ~17.6 wide)
  taperLength: 36,       // [E] taper spent gently across the first ~3.5 links
  taperOffset: 0,        // width at pin 0 equals widthLug
  thicknessUp: 1.42,     // [R] slim sleek OP 41 link (2.84/10.2 = 0.278 vs bucherer side ~0.279)
  thicknessDown: 1.42,   // [R] symmetric underside below pin line (2.84 mm thick overall)
  rowCentre: 8.8,        // [E] centre row width at the lugs (scaled for 21 mm Oyster)
  centreTaper: 0.08,     // [E] outer rows carry nearly all taper (centre: 8.8 -> 8.42)
  rowGap: 0.08,          // [E] clearance between neighbouring rows
  endGap: 0.16,          // [R] hairline between a bar's crisp end and the next link's knuckle (0.016 of the pitch)
  topGap: 0.12,          // [E] end link top sits this far below lug tops
  pinBaseY: 24.3,        // [E] point along lug-top curve where screw 0 is hung
  // Symmetric wrist profile: turns come out [15.4, 23.5, 30.2, 30.2, 23.5, 15.4] deg, seam at [0, -44.44].
  peak: 0.5, spread: 0.4, second: 0, base: 0.08,
};

/** All three rows are brushed along the bracelet on top/underside; outer link flanks are polished. */
export const ROW_FINISH = ['brushed', 'brushed', 'brushed'];

/** The three rows across width w: [{ index, outer, x0, x1 }], inset by half rowGap. */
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

/** Distances along the chain from pin 0 for link k: { outer: [s0, s1], centre: [s0, s1] }. */
export function barsOf(k, o = BAND) {
  return knuckleBars(k, { pitch: o.pitch, r: o.thicknessUp, gap: o.endGap });
}

/** Bracelet width at distance s from pin 0 (negative s between the lugs stays at widthLug). */
export function bandWidth(s, o = BAND) {
  return widthAt(Math.max(0, s), o);
}

/** First screw [y, z], hung beneath the lug-top curve so the end link tracks the lug top. */
export function firstPin(o = BAND) {
  return underLugTop(o.pinBaseY, o.topGap + o.thicknessUp);
}

/** Solve and validate the bracelet loop. Returns { L, failures, summary }. */
export function solveBand(o = BAND) {
  const p0 = firstPin(o);
  const L = solveLoop(o, { pin0: p0 });
  const failures = checkLoop(L);
  const N = o.segments, r = o.thicknessUp;
  if (Math.hypot(p0[0] - o.pin0[0], p0[1] - o.pin0[1]) > 0.002) {
    failures.push(`the written pin0 ${o.pin0} is not the pin hung from the lug top, [${p0.map(v => v.toFixed(3))}]`);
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
      if (k > 0) pts.push([[p[0] - r * c, p[1] - r * s], `near end of link ${k} outer bars`]);
      pts.push([[p[0] + (o.pitch + r) * c, p[1] + (o.pitch + r) * s], `far end of link ${k} centre bar`]);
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
