// The two marks this watch wears more than once, as outlines read off the maker's front picture (w1.png, 5x) [R]: TIMEX (dial,
// clasp, back) and the Q (dial, crown). Pure numbers, y up, no three.js and no canvas, so a part can print, engrave or raise them.
// Lengths are in units of the mark's own height; both start at x = 0 and stand on y = 0.

/** TIMEX: five letters, each a closed outline of [x, y] with sharp corners. Cap height 1. */
export const TIMEX_W = 5.49;       // [R] width over cap height: 5.5 on the dial, 5.49 on the clasp, 5.34 on the back
export const TIMEX = [
  [[0.38, 0], [0.57, 0], [0.57, 0.835], [0.955, 0.835], [0.955, 1], [0, 1], [0, 0.835], [0.38, 0.835]],
  [[1.265, 0], [1.455, 0], [1.455, 1], [1.265, 1]],
  [[1.862, 0], [2.05, 0], [2.15, 0.62], [2.375, 0], [2.53, 0], [2.755, 0.62], [2.855, 0], [3.044, 0], [2.885, 1], [2.67, 1], [2.452, 0.42], [2.235, 1], [2.02, 1]],
  [[3.415, 0], [4.245, 0], [4.245, 0.165], [3.605, 0.165], [3.605, 0.44], [4.15, 0.44], [4.15, 0.6], [3.605, 0.6], [3.605, 0.835], [4.24, 0.835], [4.24, 1], [3.415, 1]],
  [[4.516, 0], [4.75, 0], [5.0, 0.37], [5.255, 0], [5.49, 0], [5.125, 0.51], [5.475, 1], [5.245, 1], [5.005, 0.665], [4.765, 1], [4.535, 1], [4.88, 0.51]],
];

/** The Q: a rounded square ring and a bar across its lower right corner. Height of the ring 1. */
export const Q_W = 1.175, Q_STROKE = 0.13;   // [R] width of the ring over its height, and its stroke
const FULL = 3.1;                            // [R] how square the ring is: 2 is an ellipse
const loop = (inset, n = 72) => Array.from({ length: n }, (_, i) => {
  const t = 2 * Math.PI * i / n, c = Math.cos(t), s = Math.sin(t), e = 2 / FULL;
  return [Q_W / 2 + (Q_W / 2 - inset) * Math.sign(c) * Math.abs(c) ** e, 0.5 + (0.5 - inset) * Math.sign(s) * Math.abs(s) ** e];
});
/** { outer, inner, bar }: closed outlines, all anticlockwise. The bar lies over the ring: fill it apart. */
export const Q = {
  outer: loop(0), inner: loop(Q_STROKE),
  bar: [[0.795, 0.375], [1.23, 0.035], [1.31, 0.14], [0.875, 0.475]],
};

/** Adds TIMEX to a canvas path at (x, y) with the given cap height; the canvas's y may run up or down (flip = -1 for down). */
export function traceTimex(ctx, x, y, cap, flip = 1) {
  for (const l of TIMEX) { l.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](x + a * cap, y + flip * b * cap)); ctx.closePath(); }
}

/** Fills the Q on a canvas, ring then bar. */
export function fillQ(ctx, x, y, h, flip = 1) {
  const run = (p) => { p.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](x + a * h, y + flip * b * h)); ctx.closePath(); };
  ctx.beginPath(); run(Q.outer); run([...Q.inner].reverse()); ctx.fill('evenodd');
  ctx.beginPath(); run(Q.bar); ctx.fill();
}
