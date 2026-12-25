// The relief inside the rubber strap, which the H1837's rotor and bridges wear too: raised H's with a pair of raised blocks between them,
// each row half a step on from the last, so that the low ground between them reads as H's as well. Numbers only.
// [R] 049628WW00_back_105 squared up (work/hbrick.png): bar : notch : channel : block = 45 : 80 : 40 : 88 across, block : crossbar = 1 : 0.8 along.
export const UNIT = { bar: 0.89, notch: 1.58, channel: 0.8, block: 1.74, row: 4.6, cross: 1.25, air: 0.1 };   // mm on the strap: a step of 7.0, [R] 220 of 600 px over its 19.5

/** The raised figures over |x| <= w, s0 <= s <= s1, as rectangles joined in lists: [{ kind: 'H' | 'block', rects: [[x0, s0, x1, s1], ...] }]. k scales the pattern. */
export function bricks(w, s0, s1, k = 1, shift = 0) {
  const U = Object.fromEntries(Object.entries(UNIT).map(([n, v]) => [n, v * k])), H = 2 * U.bar + U.notch, P = H + 2 * U.channel + U.block, out = [];
  const add = (kind, rects) => { const l = rects.map(([a, b, c, d]) => [Math.max(a, -w), b, Math.min(c, w), d]).filter(([a, b, c, d]) => c - a > 0.12 * k && d - b > 0.12 * k); if (l.length) out.push({ kind, rects: l }); };
  for (let r = 0; s0 + (r + 1) * U.row <= s1 + 1e-6; r++) {
    const a = s0 + r * U.row + U.air / 2, b = a + U.row - U.air, m0 = (a + b - U.cross) / 2, m1 = (a + b + U.cross) / 2;
    for (let i = -Math.ceil(w / P) - 1; i <= Math.ceil(w / P) + 1; i++) {
      const x = i * P + (r % 2 ? P / 2 : 0) - H / 2 + shift;
      add('H', [[x, a, x + U.bar, b], [x + U.bar, m0, x + U.bar + U.notch, m1], [x + U.bar + U.notch, a, x + H, b]]);
      for (const [p, q] of [[a, m0], [m1, b]]) add('block', [[x + H + U.channel, p, x + H + U.channel + U.block, q]]);
    }
  }
  return out;
}
