// Brew's coffee bean: an oval parted by an S. Drawn from looking at the one on the case back (retro-05 made square, a
// millimetre grid laid over it); the crown, the clasp's cover and the dial carry the same bean at other sizes. No three.js.
// In the units of the case back's bean, 5.94 high and 4.2 wide.
const A = 2.10, B = 2.97;
// the two sides of the S-shaped gap, from the top down: y, the left half's edge, the right half's edge
const GAP = [[2.92, 0.43, 1.1], [2.5, 0.08, 0.78], [2, -0.15, 0.42], [1.5, -0.3, 0.22], [1, -0.36, 0.17], [0.5, -0.33, 0.2], [0, -0.2, 0.37], [-0.5, -0.05, 0.47],
  [-1, 0, 0.52], [-1.5, -0.02, 0.52], [-2, -0.15, 0.42], [-2.5, -0.42, 0.22], [-2.95, -0.75, -0.05]];
/** A smooth line through a column of GAP at y. */
function edge(col, y) {
  let i = 1; while (i < GAP.length - 1 && GAP[i][0] > y) i++;
  const [p0, p1, p2, p3] = [i - 2, i - 1, i, i + 1].map(k => GAP[Math.max(0, Math.min(GAP.length - 1, k))]);
  const t = Math.min(1.1, Math.max(-0.1, (p1[0] - y) / (p1[0] - p2[0]))), [a, b, c, d] = [p0, p1, p2, p3].map(p => p[col]);
  return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
}
/**
 * The bean's two halves, `h` high, about its own middle: [left, right], each a closed outline of [x, y], anticlockwise.
 * n: steps along each side. mirror: true draws it the other way round (its S turned into a Z).
 */
export function beanHalves(h, { n = 40, mirror = false } = {}) {
  const k = h / (2 * B), oval = (y) => A * Math.sqrt(Math.max(0, 1 - (y / B) ** 2));
  const half = (col, s) => {
    // where the gap's side leaves the oval, at the top and at the bottom
    const meet = (from, to) => { let a = from, b = to; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (s * (oval(m) * s - edge(col, m)) > 0) a = m; else b = m; } return (a + b) / 2; };
    const top = meet(0, B), low = meet(0, -B), line = [], rim = [];
    for (let i = 0; i <= n; i++) { const y = top + (low - top) * i / n; line.push([edge(col, y), y]); }
    // along the oval by angle, so its ends stay round
    const at = (y) => Math.asin(y / B), a0 = at(low), a1 = at(top);
    for (let i = 1; i < n; i++) { const a = a0 + (a1 - a0) * i / n; rim.push([s * A * Math.cos(a), B * Math.sin(a)]); }
    const poly = [...line, ...rim];           // down the gap, up the oval: anticlockwise for the right half
    return s > 0 ? poly : poly.reverse();
  };
  const out = [half(1, -1), half(2, 1)].map(p => p.map(([x, y]) => [x * k, y * k]));
  return mirror ? out.map(p => p.map(([x, y]) => [-x, y]).reverse()).reverse() : out;
}
/** The whole bean's oval, half width and half height for a bean `h` high. */
export const beanOval = (h) => [A * h / (2 * B), h / 2];
