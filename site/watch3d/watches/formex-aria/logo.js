// Formex's logo and its name as outlines, traced off square-on pictures: the bold logo from the applied one on the dial
// (Worn & Wound 03, 40 px/mm), the fine one and the name from the clasp (Worn & Wound 02, 45 px/mm). Plain data and
// maths, no three.js. x to the right, y up.

const both = (half) => [...half, ...half.map(([x, y, r]) => [-x, -y, r])];   // the logo is the same upside down
/** The logo's outline about its centre, mm at the size it has on the dial (bold) and on the clasp (fine). One closed loop. */
export const LOGO = {
  bold: both([[-0.71, 1.5, 0.12], [-1.66, 0.04, 0.12], [-0.83, -1.49, 0.12], [-0.35, -1.48, 0.05], [-0.52, -1.11, 0.05], [-0.17, -0.37, 0.05], [-0.45, -0.13, 0.06], [-0.81, -0.64, 0.04], [-1.15, 0.03, 0.05], [-0.71, 0.79, 0.04]]),
  fine: both([[-0.81, 1.5, 0.12], [-1.74, 0, 0.12], [-0.88, -1.48, 0.12], [-0.54, -1.47, 0.04], [-0.66, -1.21, 0.05], [-0.34, -0.6, 0.05], [-0.52, -0.28, 0.05], [-0.9, -0.83, 0.05], [-1.41, 0, 0.05], [-0.81, 0.92, 0.04]]),
};   // [x, y, corner radius]: give it to the kit's roundPoly(points, 0, 4); anticlockwise as listed

const arc = (cx, cy, r, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const h = 0.074;   // half a stroke, in cap heights: every letter is a line 0.148 wide with round ends
/** Letters as the middle lines of their strokes: [advance width, [stroke, ...]], in cap heights, feet at y = 0. A stroke
 *  whose first and last point are the same is closed. */
export const LETTERS = {
  F: [0.94, [[[h, h], ...arc(h + 0.19, 0.926 - 0.19, 0.19, 180, 90), [0.86, 0.926]], [[h, 0.5], [0.87, 0.5]]]],
  O: [1.02, [arc(0.51, 0.5, 0.43, 0, 360, 40)]],
  R: [0.93, [[[h, h], [h, 0.926], ...arc(0.62, 0.714, 0.212, 90, -90, 12), [0.42, 0.502], [0.42, 0.43], [0.84, h]]]],
  M: [1.05, [[[h, h], [h, 0.91], [0.525, 0.24], [0.976, 0.91], [0.976, h]]]],
  E: [0.94, [[[0.87, 0.926], ...arc(h + 0.19, 0.736, 0.19, 90, 180), ...arc(h + 0.19, h + 0.19, 0.19, 180, 270), [0.87, h]], [[h, 0.5], [0.87, 0.5]]]],
  X: [0.94, [[[h, 0.926], [0.87, h]], [[0.87, 0.926], [h, h]]]],
};
export const STROKE = 2 * h;
const GAPS = [0.25, 0.28, 0.36, 0.34, 0.33];   // the air between F-O-R-M-E-X, traced
/** FORMEX as strokes centred on (0, 0), `cap` high, with its width: { strokes: [[x, y], ...][], width, stroke }. */
export function wordmark(cap) {
  const out = []; let x = 0;
  [...'FORMEX'].forEach((ch, i) => { const [w, list] = LETTERS[ch]; for (const s of list) out.push(s.map(p => [x + p[0], p[1]])); x += w + (GAPS[i] || 0); });
  return { strokes: out.map(s => s.map(p => [(p[0] - x / 2) * cap, (p[1] - 0.5) * cap])), width: x * cap, stroke: STROKE * cap };
}
