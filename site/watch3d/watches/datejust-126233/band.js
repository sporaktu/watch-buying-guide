// The Jubilee bracelet as numbers: five rows, where each row's bar lies along the chain, and the solved loop.
// Pure maths (no three.js, no canvas), so it loads in node and the loop is checked before a link is modelled.
// bracelet.js (links and end links) and clasp.js (the clasp across the seam) both build from solveBand().
//
// A Jubilee link is five separate bars, one per row, each joined to its neighbours by a pin at the ends. Row k's
// bar runs from pin k to pin k + 1 (a quarter link short at each end for the joint), so the chain turns at every
// pin. The outer two rows are Oystersteel, the inner three are yellow gold (two-tone Jubilee).
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { D, underLugTop } from './dims.js';

/** Written figures, mm. Estimates are marked in the research file. */
export const BAND = {
  pitch: 4.5,          // [E] screw to screw: one link; a Jubilee link is short, about 4 to 5 mm
  segments: 18,        // [E] links per half, pin 0 to pin 18: 36 links round the bracelet
  head: 16.0,          // [E] rigid half of the clasp, from pin 9 to the seam: the clasp is 32 long, pin to pin
  pin0: [0, 0],        // filled in below from firstPin(); solveBand() checks the written value against it
  heading0: -30 * DEG, // [E] the first link leaves the end link pointing down by this much
  maxTurn: 32 * DEG,   // [E] small links carry the turn in many small joints
  widthLug: 20,        // [P] between the lugs
  widthClasp: 16.0,    // [E] at the clasp
  taperLength: 40,     // [E] the taper is spent over this length from pin 0
  taperOffset: 0,
  thicknessUp: 1.5,    // [E] top of a link above the pin line
  thicknessDown: 1.5,  // [E] inside face below the pin line
  rowGap: 0.07,        // clearance between neighbouring rows
  endGap: 0.35,        // clearance between consecutive bars in a row, at the top face
  topGap: 0.12,        // the end link's top sits this far below the lug tops
  pinBaseY: 22.3,      // where along the lug-top curve the first screw is hung
  peak: 0.45, spread: 0.5, second: 0, base: 0.15,
};

/** Row fractions of the bracelet width, left to right: outer steel rows, then three gold rows. */
export const ROW_FRAC = [0.27, 0.15, 0.16, 0.15, 0.27]; // two wide steel outer rows, three narrow gold rows
/** Finish of each row: outer rows steel, inner three yellow gold. */
export const ROW_FINISH = ['steel', 'gold', 'gold', 'gold', 'steel'];

/** The five rows across the bracelet at width w: [{ index, x0, x1, finish }], each inset by half the row gap. */
export function rowsAt(w, o = BAND) {
  const rows = [];
  let x = -w / 2;
  for (let i = 0; i < 5; i++) {
    const rw = w * ROW_FRAC[i];
    rows.push({ index: i, x0: x + o.rowGap / 2, x1: x + rw - o.rowGap / 2, finish: ROW_FINISH[i] });
    x += rw;
  }
  return rows;
}

/** Where row `row`'s bar of link k lies along the chain, as distances from pin 0. */
export function barsOf(k, o = BAND) {
  const p = o.pitch;
  return { bar: [k * p - 1.0, (k + 1) * p + 1.0] }; // bars overlap 1.0 past each pin, so joints stay connected as the chain bends
}

/** Bracelet width at a distance s along the chain from pin 0. */
export function bandWidth(s, o = BAND) {
  return widthAt(Math.max(0, s), o);
}

/** The first screw, hung under the lug-top curve so the end link's top follows the lugs. Returns [y, z]. */
export function firstPin(o = BAND) {
  return underLugTop(o.pinBaseY, o.topGap + o.thicknessUp);
}

BAND.pin0 = firstPin().map(v => +v.toFixed(3));

/** Solve the loop and check it. Returns { L, failures, summary }. */
export function solveBand(o = BAND) {
  const p0 = firstPin(o);
  const L = solveLoop(o, { pin0: p0 });
  const failures = checkLoop(L);
  if (Math.hypot(p0[0] - o.pin0[0], p0[1] - o.pin0[1]) > 0.002) failures.push(`the written pin0 ${o.pin0} is not the pin hung from the lug top, [${p0.map(v => v.toFixed(3))}]`);
  const rows = rowsAt(widthAt(0, o), o);
  if (rows[0].x0 < -D.lugGap / 2 || rows[4].x1 > D.lugGap / 2) failures.push('the end link is wider than the gap between the lugs');
  L.pins.forEach((p, k) => {
    if (k < o.segments) {
      const c = Math.cos(L.heading[k]), s = Math.sin(L.heading[k]);
      const far = [p[0] + (o.pitch - o.pitch * 0.06) * c, p[1] + (o.pitch - o.pitch * 0.06) * s];
      if (far[1] + o.thicknessUp > D.backZ && Math.abs(far[0]) < D.backR) failures.push(`the far end of link ${k} sits inside the case back`);
      if (k > 0 && far[1] + o.thicknessUp > D.lugTipUnder && Math.abs(far[0]) < D.lugTipY) failures.push(`the far end of link ${k} sits inside the lugs`);
    }
  });
  if (widthAt(L.s[o.segments], o) > o.widthClasp + 0.01) failures.push('the taper is not spent before the clasp');
  const summary = {
    failures,
    pin0: p0.map(v => +v.toFixed(3)),
    seam: L.seam.map(v => +v.toFixed(4)),
    pins: (o.segments + 1) * 2,
    links: o.segments * 2,
    length: +(2 * L.length).toFixed(1),
    maxTurnDeg: +(Math.max(...L.turns.map(Math.abs)) / DEG).toFixed(1),
    widthAtLug: +widthAt(0, o).toFixed(2),
    widthAtClasp: +widthAt(L.s[o.segments], o).toFixed(2),
    lastPin: L.pins[o.segments].map(v => +v.toFixed(3)),
    widest: +Math.max(...L.pins.map(p => p[0])).toFixed(2),
  };
  return { L, failures, summary };
}
