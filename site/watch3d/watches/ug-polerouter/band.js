// The four-row "brick" bracelet as numbers: its figures, its rows, and the solved loop. Pure maths, so node can check it
// before a link is drawn. bracelet.js and clasp.js both build from solveBand().
//
// How this bracelet is made: every link is one row of four bricks between two side bars, hinged on the next link at one pin a
// row. Pin k lies at s = k * pitch under the seam between two rows. The bricks' tops are stepped on purpose: each has a bevel
// at its end toward the case. The side bars are what must run smooth from link to link.
//
// Ratios, measured on named pictures (research file): brick length over width 0.80 at the lugs and 1.0 at the clasp;
// thickness over pitch 0.6 [E]; end bevel 0.12 of the pitch; slit between rows 0.08 of a brick's width.
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { D, lugSlope, underLugTop } from './dims.js';

export const BAND = {
  pitch: 4.0,           // [R] within 0.3
  segments: 15,         // hinged rows a half. The real 6 o'clock half has 20 rows; it is sized here to the site's wrist loop
  head: 8.0,            // the last two rows of a half lie flat on the folded clasp, from pin 15 to the seam
  pin0: [22.217, -0.469],  // (y, z) of the first pin; solveBand() derives it from the lug top, this is its value
  heading0: -42 * DEG,
  maxTurn: 24 * DEG,
  widthLug: 20 - 0.2,   // [P] 20 between the lugs, less 0.1 of air a side
  widthClasp: 16,       // [R] 16.0 to 16.3
  taperLength: 40,      // [R] the flat-lay picture: 17.2 at the 7th row, 16.0 at the 11th
  taperOffset: 0,
  thicknessUp: 1.2,     // [E] top of a brick above the pin line
  thicknessDown: 1.2,   // [E]
  rows: 4,
  sideW: 0.75,          // [R] width of the bar down each side
  slit: 0.35,           // [R] between two bricks of a row
  seam: 0.12,           // [E] between two rows
  bevel: 0.48,          // [R] the polished bevel at each brick's end toward the case
  topGap: 0.12,         // the end link's top sits this far below the lug tops
  pinBaseY: 22.9,       // where along the lug-top curve the first pin is hung
};

/** The four bricks across at width w: [{ index, x0, x1 }], and the two side bars: [{ side, x0, x1 }]. */
export function rowsAt(w, o = BAND) {
  const inner = w / 2 - o.sideW, b = (2 * inner - (o.rows - 1) * o.slit) / o.rows;
  const bricks = Array.from({ length: o.rows }, (_, i) => { const x0 = -inner + i * (b + o.slit); return { index: i, x0, x1: x0 + b }; });
  return { bricks, sides: [{ side: -1, x0: -w / 2, x1: -inner }, { side: 1, x0: inner, x1: w / 2 }] };
}

/** Bracelet width at a distance s along the chain from pin 0. */
export const bandWidth = (s, o = BAND) => widthAt(Math.max(0, s), o);

/** The first pin, hung under the lug-top curve so that the end link's top follows the lugs. */
export const firstPin = (o = BAND) => underLugTop(o.pinBaseY, o.topGap + o.thicknessUp);

/** Solves the loop and checks it. Returns { L, failures, summary }. */
export function solveBand(o = BAND) {
  const p0 = firstPin(o), L = solveLoop(o, { pin0: p0 }), failures = checkLoop(L), N = o.segments;
  if (Math.hypot(p0[0] - o.pin0[0], p0[1] - o.pin0[1]) > 0.002) failures.push(`the written pin0 ${o.pin0} is not the pin hung from the lug top, [${p0.map(v => v.toFixed(3))}]`);
  if (widthAt(0, o) > D.lugGap) failures.push('the end link is wider than the gap between the lugs');
  if (o.heading0 > Math.atan(lugSlope(o.pinBaseY)) + 1e-9) failures.push('the first link leaves above the line of the lug top');
  if (widthAt(L.s[N], o) > o.widthClasp + 0.01) failures.push('the taper is not spent before the clasp');
  const r = rowsAt(o.widthClasp, o).bricks[0];
  if (r.x1 - r.x0 < 2.5) failures.push('the bricks are too narrow at the clasp');
  L.pins.forEach(([y, z], k) => {
    if (k > 0 && z + o.thicknessUp > D.backZ && Math.abs(y) < D.backRingR) failures.push(`pin ${k} sits inside the case back`);
    if (k > 1 && z + o.thicknessUp > D.lugTipUnder && Math.abs(y) < D.lugTipY) failures.push(`pin ${k} sits inside the lugs`);
  });
  const summary = {
    failures, pins: L.pins.map(p => p.map(v => +v.toFixed(3))), pin0: p0.map(v => +v.toFixed(3)), seam: L.seam.map(v => +v.toFixed(3)), links: N * 2, length: +(2 * L.length).toFixed(1),
    maxTurnDeg: +(Math.max(...L.turns.map(Math.abs)) / DEG).toFixed(1), widest: +Math.max(...L.pins.map(p => p[0])).toFixed(2),
    widthAtLug: +widthAt(0, o).toFixed(2), widthAtClasp: +widthAt(L.s[N], o).toFixed(2),
  };
  return { L, failures, summary };
}
