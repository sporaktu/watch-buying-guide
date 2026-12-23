// Tudor's shield as numbers, for every part that carries it (dial print, crown, clasp, case back): read off the maker's
// dial and clasp pictures. Its top is not flat: three points with two scallops between them; two square windows and a
// shield-shaped one below. Pure maths; polygons run anticlockwise, +Y up. Height h, centre (cx, cy).

const ARC = (ox, oy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => {
  const a = a0 + (a1 - a0) * i / n;
  return [ox + r * Math.cos(a), oy + r * Math.sin(a)];
});

/** Half-width of the shield for its height 1: 0.38 on the dial [R], 0.405 on the clasp [R]. */
export const DIAL_HALF = 0.38, CLASP_HALF = 0.405;

/** Outline in a unit box: straight sides to y 0.03, then two arcs to the point, and two scallops 0.075 deep on top. */
function unit(hw, n) {
  const y0 = 0.03, dip = 0.075, d = y0 + 0.5;
  const rho = (hw * hw + d * d) / (2 * hw);           // arc tangent to the side at y0, through (0, -0.5)
  const end = Math.asin(d / rho);
  const right = ARC(hw - rho, y0, rho, -end, 0, n);   // point up to the side
  const left = ARC(rho - hw, y0, rho, Math.PI, Math.PI + end, n);
  const half = hw / 2, rs = (half * half + dip * dip) / (2 * dip), a = Math.asin(half / rs);
  const scallop = (cx) => ARC(cx, 0.5 - dip + rs, rs, -Math.PI / 2 + a, -Math.PI / 2 - a, n); // right to left, hollow
  return [...right, ...scallop(half), ...scallop(-half).slice(1), ...left.slice(0, -1)];
}

const place = (pts, h, cx, cy) => pts.map(([x, y]) => [cx + x * h, cy + y * h]);

/** The outline. */
export function shield(h, cx = 0, cy = 0, { half = DIAL_HALF, n = 12 } = {}) { return place(unit(half, n), h, cx, cy); }

/** The three windows: [left square, right square, field]. On the dial they show the dial; on metal they are cut in. */
export function windows(h, cx = 0, cy = 0, { half = DIAL_HALF, n = 12 } = {}) {
  const k = half / DIAL_HALF, x0 = 0.06 * k, x1 = 0.275 * k, y0 = 0.16, y1 = 0.32;
  const sq = (a, b) => [[a, y0], [b, y0], [b, y1], [a, y1]];
  const fx = 0.27 * k, ft = 0.055, fb = -0.35, fy = -0.02, d = fy - fb, rho = (fx * fx + d * d) / (2 * fx), end = Math.asin(d / rho);
  const field = [...ARC(fx - rho, fy, rho, -end, 0, n), [fx, ft], [-fx, ft], ...ARC(rho - fx, fy, rho, Math.PI, Math.PI + end, n).slice(0, -1)];
  return [place(sq(-x1, -x0), h, cx, cy), place(sq(x0, x1), h, cx, cy), place(field, h, cx, cy)];
}

/** Paint it on a 2D canvas whose +Y points up (kit/type.js mmCanvas): solid, with the windows left open. */
export function drawShield(x, cx, cy, h, opts) {
  x.beginPath();
  for (const p of [shield(h, cx, cy, opts), ...windows(h, cx, cy, opts)]) p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))), x.closePath();
  x.fill('evenodd');
}
