// The ORIS name as outlines, drawn for this model from measurements of the maker's picture of the dial (points read to
// about 0.01 mm on a flattened view). It stands on the dial, the crown and the clasp, so it lives here once.
// Units: cap height 1, baseline y = 0, the name's middle at x = 0, y up. No three.js, no canvas made here.
const U = 1.47, X0 = 0.005, Y0 = 5.73;    // the readings below are in mm on the dial
const ring = (cx, cy, rx, ry, n = 72, e = 2.12) => Array.from({ length: n }, (_, i) => {
  const a = 2 * Math.PI * i / n, c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.abs(c) ** e + Math.abs(s) ** e, -1 / e);
  return [cx + rx * c * k, cy + ry * s * k];
});
// M, L and C as in a path; curves are cut into n pieces
function trace(cmd, n = 14) {
  const P = [];
  for (const c of cmd) {
    if (c.length === 2) { P.push(c); continue; }
    const [x1, y1, x2, y2, x3, y3] = c, [x0, y0] = P[P.length - 1];
    for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; P.push([u ** 3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3, u ** 3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3]); }
  }
  return P;
}
const RAW = [
  { outer: ring(-1.86, 6.465, 0.84, 0.775), holes: [ring(-1.86, 6.46, 0.48, 0.515).reverse()] },
  { outer: trace([[-0.85, 5.73], [-0.47, 5.73], [-0.47, 6.33], [-0.03, 6.33], [0.06, 6.33, 0.1, 6.27, 0.12, 6.13], [0.13, 6.0, 0.14, 5.86, 0.19, 5.73], [0.56, 5.73],
    [0.51, 5.86, 0.51, 6.0, 0.5, 6.14], [0.48, 6.3, 0.44, 6.4, 0.35, 6.46], [0.46, 6.53, 0.52, 6.65, 0.52, 6.8], [0.52, 7.05, 0.34, 7.2, 0.05, 7.2], [-0.85, 7.2]]),
    holes: [trace([[-0.47, 6.93], [-0.03, 6.93], [0.08, 6.93, 0.13, 6.87, 0.13, 6.77], [0.13, 6.66, 0.08, 6.6, -0.03, 6.6], [-0.47, 6.6]])] },
  { outer: [[0.77, 5.73], [1.15, 5.73], [1.15, 7.2], [0.77, 7.2]], holes: [] },
  { outer: trace([[2.67, 6.73], [2.7, 7.03, 2.48, 7.24, 2.04, 7.24], [1.62, 7.24, 1.37, 7.05, 1.37, 6.79], [1.37, 6.55, 1.5, 6.4, 1.8, 6.345], [2.12, 6.29, 2.32, 6.25, 2.32, 6.11],
    [2.32, 6.0, 2.2, 5.94, 2.03, 5.94], [1.84, 5.94, 1.73, 6.03, 1.71, 6.26], [1.35, 6.26], [1.33, 5.9, 1.6, 5.69, 2.03, 5.69], [2.46, 5.69, 2.71, 5.88, 2.71, 6.17],
    [2.71, 6.45, 2.52, 6.58, 2.2, 6.64], [1.9, 6.695, 1.75, 6.72, 1.75, 6.83], [1.75, 6.93, 1.86, 6.98, 2.03, 6.98], [2.2, 6.98, 2.3, 6.9, 2.33, 6.73]]), holes: [] },
];
const unit = (P) => P.map(([x, y]) => [(x - X0) / U, (y - Y0) / U]);
/** The four letters: [{ outer, holes }], points [x, y] in cap heights, outer lines anticlockwise. */
export const ORIS = RAW.map(({ outer, holes }) => {
  let o = unit(outer), area = 0;
  o.forEach(([x, y], i) => { const [a, b] = o[(i + 1) % o.length]; area += x * b - a * y; });
  if (area < 0) o = o.reverse();
  return { outer: o, holes: holes.map(unit) };
});
/** Width of the whole name in cap heights. */
export const ORIS_WIDTH = 5.41 / U;
/** The letters scaled to a cap height and moved: middle of the name at (cx, cy). */
export const orisAt = (cap, cx = 0, cy = 0) => { const f = ([x, y]) => [cx + x * cap, cy + (y - 0.5) * cap]; return ORIS.map(({ outer, holes }) => ({ outer: outer.map(f), holes: holes.map(h => h.map(f)) })); };
/** Trace the name on a canvas whose y runs up (as kit/type.js's mmCanvas), ready for ctx.fill('evenodd'). */
export function orisPath(ctx, cap, cx = 0, cy = 0) {
  ctx.beginPath();
  for (const { outer, holes } of orisAt(cap, cx, cy)) for (const P of [outer, ...holes]) { P.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); }
}
