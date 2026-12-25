// HERMÈS in the maker's slab serifs, cut as fine grooves along the letters' outlines: on the bracelet's clasp link and on the strap's buckle.
import { surf } from './bracelet-shapes.js';

// ---- HERMÈS, letters 1 tall, traced by eye from the two back pictures; each: width, then closed outlines. A point with a third figure is on a curve.
const S = [[0.74, 0.66], [0.86, 0.66], [0.86, 1], [0.77, 1], [0.73, 0.945], [0.6, 0.99, 1], [0.43, 1.01, 1], [0.2, 0.95, 1], [0.07, 0.82, 1], [0.06, 0.68, 1], [0.15, 0.555, 1], [0.32, 0.475, 1], [0.5, 0.415, 1], [0.64, 0.345, 1], [0.69, 0.25, 1], [0.64, 0.16, 1], [0.5, 0.11, 1], [0.36, 0.12, 1], [0.22, 0.19, 1], [0.13, 0.34], [0, 0.34], [0, 0], [0.09, 0], [0.13, 0.055], [0.26, 0.01, 1], [0.44, -0.01, 1], [0.65, 0.02, 1], [0.8, 0.11, 1], [0.855, 0.25, 1], [0.82, 0.39, 1], [0.7, 0.495, 1], [0.5, 0.57, 1], [0.33, 0.625, 1], [0.235, 0.7, 1], [0.235, 0.79, 1], [0.31, 0.865, 1], [0.44, 0.895, 1], [0.58, 0.865, 1], [0.68, 0.79, 1]];
const E = [[0, 0], [0.9, 0], [0.9, 0.36], [0.78, 0.36], [0.78, 0.13], [0.32, 0.13], [0.32, 0.44], [0.6, 0.44], [0.6, 0.57], [0.32, 0.57], [0.32, 0.87], [0.76, 0.87], [0.76, 0.68], [0.88, 0.68], [0.88, 1], [0, 1], [0, 0.89], [0.15, 0.89], [0.15, 0.11], [0, 0.11]];
export const GLYPHS = [
  [1.12, [[0, 0], [0.44, 0], [0.44, 0.11], [0.3, 0.11], [0.3, 0.42], [0.82, 0.42], [0.82, 0.11], [0.68, 0.11], [0.68, 0], [1.12, 0], [1.12, 0.11], [0.98, 0.11], [0.98, 0.89], [1.12, 0.89], [1.12, 1], [0.68, 1], [0.68, 0.89], [0.82, 0.89], [0.82, 0.56], [0.3, 0.56], [0.3, 0.89], [0.44, 0.89], [0.44, 1], [0, 1], [0, 0.89], [0.14, 0.89], [0.14, 0.11], [0, 0.11]]],
  [0.9, E],
  [1.06, [[0, 0], [0.44, 0], [0.44, 0.11], [0.31, 0.11], [0.31, 0.44], [0.55, 0.44], [0.66, 0.41, 1], [0.72, 0.31, 1], [0.73, 0.2], [0.73, 0], [1.06, 0], [1.06, 0.11], [0.9, 0.11], [0.9, 0.31], [0.87, 0.42, 1], [0.76, 0.5], [0.89, 0.575, 1], [0.965, 0.72, 1], [0.93, 0.87, 1], [0.82, 0.97, 1], [0.66, 1], [0, 1], [0, 0.89], [0.15, 0.89], [0.15, 0.11], [0, 0.11]], [[0.31, 0.57], [0.6, 0.57], [0.74, 0.61, 1], [0.8, 0.72, 1], [0.75, 0.83, 1], [0.62, 0.88], [0.31, 0.88]]],
  [1.38, [[0, 0], [0.42, 0], [0.42, 0.11], [0.29, 0.11], [0.29, 0.79], [0.61, 0.14], [0.75, 0.14], [1.08, 0.79], [1.08, 0.11], [0.95, 0.11], [0.95, 0], [1.38, 0], [1.38, 0.11], [1.25, 0.11], [1.25, 0.89], [1.38, 0.89], [1.38, 1], [1.04, 1], [0.69, 0.35], [0.34, 1], [0, 1], [0, 0.89], [0.13, 0.89], [0.13, 0.11], [0, 0.11]]],
  [0.9, E, [[0.3, 1.2], [0.38, 1.09], [0.66, 1.09], [0.63, 1.16]]],
  [0.86, S],
];
/** Curved stretches drawn finer: a point marked 1 is smoothed through its neighbours. */
function fine(P) {
  const n = P.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = P[(i + n - 1) % n], p = P[i], q = P[(i + 1) % n], b = P[(i + 2) % n];
    out.push([p[0], p[1]]);
    if (!p[2] && !q[2]) continue;
    const m0 = p[2] ? [(q[0] - a[0]) / 2, (q[1] - a[1]) / 2] : [q[0] - p[0], q[1] - p[1]], m1 = q[2] ? [(b[0] - p[0]) / 2, (b[1] - p[1]) / 2] : [q[0] - p[0], q[1] - p[1]];
    for (const t of [0.25, 0.5, 0.75]) { const u = t * t, v = u * t; out.push([0, 1].map((k) => (2 * v - 3 * u + 1) * p[k] + (v - 2 * u + t) * m0[k] + (3 * u - 2 * v) * q[k] + (v - u) * m1[k])); }
  }
  return out;
}
/** Lay the word on a surface. put(a, b, h) -> [x, y, z] for a mm to the right of its middle, b mm up from its middle and h above the steel.
 *  wide, tall: its size; line: a groove's width; narrow: the letters' own width against the clasp link's; tone: the grays across a groove. */
export function engraveWord(K, { wide, tall, line, narrow = 1, put, mat = 'satin', tone = [0.85, 0.3, 0.07, 0.3, 0.85] }) {
  const sum = GLYPHS.reduce((s, g) => s + g[0] * narrow, 0), air = (wide / tall - sum) / (GLYPHS.length - 1), w = line / 2, sub = (p, q) => p.map((v, k) => v - q[k]);
  let at = -wide / tall / 2;
  for (const [own, ...lines] of GLYPHS) {
    for (const L of lines) {
      const P = fine(L).map(([x, y]) => [(at + x * narrow) * tall, (y - 0.5) * tall]), n = P.length;
      const side = P.map((p, i) => {
        const a = P[(i + n - 1) % n], b = P[(i + 1) % n], u = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, v = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
        const n0 = [(p[1] - a[1]) / u, -(p[0] - a[0]) / u], n1 = [(b[1] - p[1]) / v, -(b[0] - p[0]) / v], k = 1 / Math.max(0.35, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
        return [(n0[0] + n1[0]) * k, (n0[1] + n1[1]) * k];
      });
      // five lines across: the lips level with the steel, the walls leaning in, a dark bottom; laid 0.02 on the surface, since it cannot be cut
      K.add(mat, surf(n + 1, 5, (i, j) => {
        const p = P[i % n], d = side[i % n], f = [-1, -0.8, 0, 0.8, 1][j], a = p[0] + d[0] * w * f, b = p[1] + d[1] * w * f, lean = [0, -0.8, 0, 0.8, 0][j] * -1;
        const o = put(a, b, j % 4 ? 0.022 : 0.012), A = sub(put(a + 0.01, b, 0), put(a, b, 0)), B = sub(put(a, b + 0.01, 0), put(a, b, 0)), H = sub(put(a, b, 0.01), put(a, b, 0));
        return [...o, ...[0, 1, 2].map((k) => H[k] + lean * (d[0] * A[k] + d[1] * B[k])), a, b, tone[j]];
      }));
    }
    at += own * narrow + air;
  }
}
