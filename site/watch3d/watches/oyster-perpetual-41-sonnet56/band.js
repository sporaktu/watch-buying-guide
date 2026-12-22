// The Oyster bracelet's plan and widths, in millimetres: numbers only, so node can load it for the loop check.
// bracelet.js and clasp.js build from this; nobody else may change it.

import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { knuckleBars } from '../../kit/knuckle.js';
import { D, lugSlope, underLugTop } from './dims.js';

export const BAND = {
  pitch: 9.8,            // one link, screw to screw [M side view]
  segments: 5,           // links in each half between the case and the clasp
  head: 16.0,            // half the Oysterclasp cover [E]
  pin0: [21.457, 1.905], // first screw, under the lug top (firstPin() below)
  heading0: -48 * DEG,
  maxTurn: 40 * DEG,

  widthLug: 21.0,        // [P]
  widthClasp: 16.0,      // [E from the green front picture]
  taperLength: 44.0,      // fully tapered where the last link meets the clasp
  taperOffset: -5.0,      // the maker's front shows no taper yet 26 mm from the centre

  thicknessUp: 1.4,      // links are 2.8 thick [M side view]
  thicknessDown: 1.4,
  rowCentre: 8.7,        // centre row width at the lugs: 0.415 of the width [M front photo]
  centreTaper: 0.415,    // the centre row narrows in the same ratio
  rowGap: 0.12,          // between the three rows
  endGap: 0.14,          // between one bar's crisp end and the next knuckle
  topGap: 0.12,          // between the lug top and the outer face of the end link
  pinBaseY: 22.5,

  peak: 0.4,             // where the loop turns most: broadly, so no joint stands out
  spread: 0.8,
  second: 0,
  base: 0.28,
};

/** Which finish each row has: the outer rows and the centre are brushed, the sides polished. */
export const ROW_FINISH = { outer: 'brushed', centre: 'brushed', side: 'polished' };

/** The three rows of a link w wide: [{ index, outer, x0, x1 }], outer row first. */
export function rowsAt(w, o = BAND) {
  const centre = o.rowCentre - (o.widthLug - w) * o.centreTaper;
  const g = o.rowGap / 2;
  return [
    { index: 0, outer: true, x0: -w / 2, x1: -centre / 2 - g },
    { index: 1, outer: false, x0: -centre / 2 + g, x1: centre / 2 - g },
    { index: 2, outer: true, x0: centre / 2 + g, x1: w / 2 },
  ];
}

/** The bars of link k (see kit/knuckle.js). */
export const barsOf = (k, o = BAND) => knuckleBars(k, { pitch: o.pitch, r: o.thicknessUp, gap: o.endGap });

/** Bracelet width at length s from the first screw (negative s is the end link). */
export const bandWidth = (s, o = BAND) => widthAt(Math.max(0, s), o);

/** The first screw: under the lug top, far enough down for the end link to sit topGap below it. */
export const firstPin = (o = BAND) => underLugTop(o.pinBaseY, o.topGap + o.thicknessUp);

/** Solve the loop and check it against the case. Returns { L, failures, summary }. */
export function solveBand(o = BAND) {
  const failures = [];
  const [py, pz] = firstPin(o);
  if (Math.abs(py - o.pin0[0]) > 0.002 || Math.abs(pz - o.pin0[1]) > 0.002) {
    failures.push(`pin0 written ${o.pin0} but the lug gives ${[py.toFixed(3), pz.toFixed(3)]}`);
  }
  const L = solveLoop(o, o);
  failures.push(...checkLoop(L));
  if (Math.max(o.widthLug, ...rowsAt(o.widthLug, o).map((r) => r.x1 - r.x0)) > D.lugGap + 1e-9 ||
      rowsAt(o.widthLug, o).some((r) => r.x0 < -D.lugGap / 2 - 1e-9 || r.x1 > D.lugGap / 2 + 1e-9)) {
    failures.push('rows are wider than the gap between the lugs');
  }
  if (o.heading0 > Math.atan(lugSlope(o.pinBaseY)) + 1e-9) failures.push('end link starts flatter than the lug');

  const t = o.thicknessUp;
  for (let k = 0; k < L.pins.length; k++) {
    const [y, z] = L.pins[k];
    const ends = [[y, z]];
    if (k < L.pins.length - 1) {
      const h = L.heading[k] ?? L.heading[L.heading.length - 1];
      const u = [Math.cos(h), Math.sin(h)];
      if (k > 0) ends.push([y - u[0] * t, z - u[1] * t]);          // round end of the outer bar behind the screw
      ends.push([y + u[0] * (o.pitch + t), z + u[1] * (o.pitch + t)]); // far end of the centre bar
    }
    for (const [ey, ez] of ends) {
      const yy = Math.abs(ey);
      if (ez + t > D.backZ && yy < D.backR) { failures.push(`link ${k} sits inside the case back`); break; }
      if (k > 0 && ez + t > D.lugTipUnder && yy < D.lugTipY) { failures.push(`link ${k} sits inside the lugs`); break; }
    }
  }
  if (widthAt(L.s[L.s.length - 1], o) > o.widthClasp + 0.01) failures.push('bracelet is still wider than the clasp where they meet');

  const summary = {
    failures,
    pin0: [py, pz].map((v) => +v.toFixed(3)),
    seam: L.seam,
    pins: L.pins.length * 2,
    links: (L.pins.length - 1) * 2,
    length: 2 * L.length,
    maxTurnDeg: Math.max(...L.turns.map(Math.abs)) / DEG,
    widthAtLug: widthAt(0, o),
    widthAtClasp: widthAt(L.s[L.s.length - 1], o),
    lastPin: L.pins[L.pins.length - 1].map((v) => +v.toFixed(2)),
    widest: o.widthLug,
  };
  return { L, failures, summary };
}
