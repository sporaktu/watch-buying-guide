// The steel bracelet as numbers: five rows of polished bricks, their pins, the loop they hang in and how the band narrows. Pure maths
// (no three.js, no canvas); bracelet.js and clasp.js build from one solveBracelet().
//
// Read off the maker's crown-side pictures (Q2608142 at 59.5 px a mm, Q2618141 at 48.9) and its straight fronts (89.9 px a mm):
//   - rows 1, 3 and 5 lie side by side and rows 2 and 4 half a link further on, like bricks, so every pin ties all five
//   - seen from the side a link is a slim capsule, 7.4 long and 2.55 thick, bent a little to the wrist, its flat side polished, with a fine
//     bevel round it; its pins sit a quarter of its length from either end
//   - the end link shows its rows 1, 3 and 5 as short blocks; its rows 2 and 4 reach on over the first pin. The first hung links are
//     rows 1, 3 and 5
//   - no picture shows the clasp or the whole length: the maker's page lists neither. The count of links and the clasp are estimates
// Axes and s: as kit/loop.js. The watch's own axes (dims.js); the half at 6 is the other turned half a turn about Z.
import { DEG, solveLoop, checkLoop, widthAt } from '../../kit/loop.js';
import { D } from './dims.js';

export const BRACELET = {
  pitch: 3.75,              // [R] side: pin to pin, half a visible link (links 7.26 to 7.55 apart along a row)
  segments: 17, head: 9.375,    // [E] rigid pieces a half, and half the clasp: two and a half pitches, so the bricks run on across the seam unbroken
  pin0: [18.9, -2.0],       // [R] side: the screw in the first outer link, just off the lug's tip
  heading0: -35 * DEG,      // [R] side
  peak: 0.24, spread: 0.2, second: 0.25, base: 0.35, maxTurn: 24 * DEG,
  thicknessUp: 1.3, thicknessDown: 1.25,   // [R] side: 2.55, the pins in the middle
  bowLeast: 0.1, bowMost: 0.42,            // [E] how far a link's middle line is bent over its length: as the band is where it hangs, within these
  endGap: 0.12,             // [R] side, front: between two links of one row
  rowGap: 0.06,             // [R] front: between the rows
  widthLug: 15.05, widthClasp: 12.6, taperLength: 62,    // [R] front: 15.0 in the lugs, 13.8 after 21 mm; the rest [E]
  rows: [3.2, 2.85, 2.9, 2.85, 3.2],       // [R] front: at the lugs, gaps apart; they narrow together
};

/** The five rows at bracelet width w, left (9 o'clock) to right: [{ x0, x1 }]. */
export function rowsAt(w, B = BRACELET) {
  const sum = B.rows.reduce((a, b) => a + b, 0), k = (w - 4 * B.rowGap) / sum, out = [];
  let x = -w / 2;
  for (const r of B.rows) { out.push({ x0: x, x1: x + r * k }); x += r * k + B.rowGap; }
  return out;
}
/** Which rows the rigid piece between pin k and pin k + 1 carries. */
export const rowsOf = (k) => (k % 2 === 0 ? [0, 2, 4] : [1, 3]);

export function solveBracelet(spec = {}) {
  const o = { ...BRACELET, ...spec }, L = solveLoop(o), failures = checkLoop(L).slice(), N = o.segments, half = N * o.pitch + o.head;
  const need = (ok, text) => { if (!ok) failures.push(text); };
  need(o.pin0[0] > D.lugTip + 0.4, 'the first pin is inside the lug');
  need(rowsAt(o.widthLug, o)[4].x1 <= D.slotX - 0.03, 'the end link does not fit the slot');
  L.pins.forEach(([y, z], k) => { if (y < D.lugTip && z > D.under - o.thicknessUp - 0.3) failures.push(`pin ${k} is inside the carriage`); });
  return { o, L, half, failures, widthOf: (s) => widthAt(s, o), summary: { half, bottomZ: +L.pins[N][1].toFixed(2), widest: +Math.max(...L.pins.map((p) => p[0])).toFixed(1), turnMost: +(Math.max(...L.turns.map(Math.abs)) / DEG).toFixed(1) } };
}
