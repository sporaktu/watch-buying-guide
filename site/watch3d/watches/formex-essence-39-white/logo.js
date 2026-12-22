// Formex's mark and its name as outlines, for the dial, the crown, the back, the rotor and the clasp. Plain data and
// maths, no three.js. x to the right, y up.
// The mark: traced off the applied one on this dial, flattened to square-on (173 px/mm). The name's letters are the ones
// traced for the Formex Aria next door (formex-aria/logo.js), checked against this dial's print.

const both = (half) => [...half, ...half.map(([x, y, r]) => [-x, -y, r])];   // the mark is the same upside down
/** The mark's outline about its centre, mm at its size on the dial: 2.61 wide, 2.32 high. [x, y, corner radius]: give it
 *  to the kit's roundPoly(points, 0, 4). One closed loop, anticlockwise. */
export const MARK = both([
  [-0.6, 1.16, 0.09], [-1.305, 0, 0.09], [-0.61, -1.16, 0.09], [-0.385, -1.14, 0.03], [-0.49, -0.9, 0.05],
  [-0.255, -0.41, 0.04], [-0.38, -0.19, 0.04], [-0.685, -0.6, 0.03], [-1.02, 0.01, 0.03], [-0.575, 0.74, 0.03]]);
export const MARK_W = 2.61, MARK_H = 2.32;

const arc = (cx, cy, r, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const h = 0.074;   // half a stroke, in cap heights: every letter is a line 0.148 wide with round ends
/** Letters as the middle lines of their strokes: [advance width, [stroke, ...]], in cap heights, feet at y = 0. */
export const LETTERS = {
  F: [0.94, [[[h, h], ...arc(h + 0.19, 0.926 - 0.19, 0.19, 180, 90), [0.86, 0.926]], [[h, 0.5], [0.87, 0.5]]]],
  O: [1.02, [arc(0.51, 0.5, 0.43, 0, 360, 40)]],
  R: [0.93, [[[h, h], [h, 0.926], ...arc(0.62, 0.714, 0.212, 90, -90, 12), [0.42, 0.502], [0.42, 0.43], [0.84, h]]]],
  M: [1.05, [[[h, h], [h, 0.91], [0.525, 0.24], [0.976, 0.91], [0.976, h]]]],
  E: [0.94, [[[0.87, 0.926], ...arc(h + 0.19, 0.736, 0.19, 90, 180), ...arc(h + 0.19, h + 0.19, 0.19, 180, 270), [0.87, h]], [[h, 0.5], [0.87, 0.5]]]],
  X: [0.94, [[[h, 0.926], [0.87, h]], [[0.87, 0.926], [h, h]]]],
};
export const STROKE = 2 * h;
const GAPS = [0.19, 0.2, 0.26, 0.25, 0.23];   // the air between F-O-R-M-E-X, closer here than on the Aria
/** FORMEX as strokes centred on (0, 0), `cap` high, with its width: { strokes: [[x, y], ...][], width, stroke }. */
export function wordmark(cap) {
  const out = []; let x = 0;
  [...'FORMEX'].forEach((ch, i) => { const [w, list] = LETTERS[ch]; for (const s of list) out.push(s.map(p => [x + p[0], p[1]])); x += w + (GAPS[i] || 0); });
  return { strokes: out.map(s => s.map(p => [(p[0] - x / 2) * cap, (p[1] - 0.5) * cap])), width: x * cap, stroke: STROKE * cap };
}
