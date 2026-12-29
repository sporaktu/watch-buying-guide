// Rigid parts in plain numbers, no three.js, so that node, the bake and the page reckon alike: points [x, y, z], turns as 3 x 3 rows, and a
// part's move as { R, t }: where it stood at rest goes to R p + t.
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => mul(a, 1 / (len(a) || 1)), far = (a, b) => len(sub(a, b)), mix = (a, b, t) => add(mul(a, 1 - t), mul(b, t));
export const ONE = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
export const turn = (R, p) => [dot(R[0], p), dot(R[1], p), dot(R[2], p)];
export const times = (A, B) => A.map(r => [0, 1, 2].map(k => r[0] * B[0][k] + r[1] * B[1][k] + r[2] * B[2][k]));
export const back = (R) => [0, 1, 2].map(i => [0, 1, 2].map(j => R[j][i]));
/** A turn by `a` about the unit axis `u`. */
export const about = (u, a) => { const c = Math.cos(a), s = Math.sin(a), k = 1 - c, [x, y, z] = u; return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]]; };
/** The shortest turn that takes direction a to direction b. */
export const swing = (a, b) => { const u = unit(a), v = unit(b), w = cross(u, v), s = len(w); return s < 1e-9 ? ONE : about(mul(w, 1 / s), Math.atan2(s, dot(u, v))); };
export const STILL = { R: ONE, t: [0, 0, 0] };
export const go = (m, p) => add(turn(m.R, p), m.t);
/** First b, then a. */
export const after = (a, b) => ({ R: times(a.R, b.R), t: go(a, b.t) });
export const undo = (m) => { const R = back(m.R); return { R, t: mul(turn(R, m.t), -1) }; };
/** The turn R about the point p. */
export const round = (p, R) => ({ R, t: sub(p, turn(R, p)) });
/** A rod that ran from p0 to q0 and now starts at p and looks towards q: it keeps its length. */
export const aim = (p0, q0, p, q) => { const R = swing(sub(q0, p0), sub(q, p)); return { R, t: sub(p, turn(R, p0)) }; };
/** The same with its far end held at q. */
export const hang = (p0, q0, p, q) => { const R = swing(sub(q0, p0), sub(q, p)); return { R, t: sub(q, turn(R, q0)) }; };
/** On the truck's other side: z turned round. */
export const flip = (p) => [p[0], p[1], -p[2]];
export const flipped = (m) => ({ R: m.R.map((r, i) => r.map((v, j) => ((i === 2) !== (j === 2) ? -v : v))), t: flip(m.t) });
/** 16 numbers, column after column, as three.js holds them. */
export const matrix = ({ R, t }) => [R[0][0], R[1][0], R[2][0], 0, R[0][1], R[1][1], R[2][1], 0, R[0][2], R[1][2], R[2][2], 0, t[0], t[1], t[2], 1];
/** Newton's way to f(x) = 0 for a few unknowns, or as near as it comes when there are more equations than unknowns. */
export function solve(f, x0, step, { rounds = 30, near = 1e-6, damp = 1e-9 } = {}) {
  let x = [...x0], r = f(x), e = r.reduce((s, v) => s + v * v, 0), lam = damp; const n = x.length;
  for (let it = 0; it < rounds && e > near * near; it++) {
    const J = x.map((v, i) => { const y = [...x]; y[i] += step[i]; const q = f(y); return q.map((w, k) => (w - r[k]) / step[i]); });
    const A = J.map((a, i) => J.map((b, j) => a.reduce((s, v, k) => s + v * b[k], 0) * (i === j ? 1 + lam : 1))), g = J.map(a => -a.reduce((s, v, k) => s + v * r[k], 0)), d = gauss(A, g); if (!d) break;
    const y = x.map((v, i) => v + d[i]), q = f(y), h = q.reduce((s, v) => s + v * v, 0);
    if (h < e) { const small = e - h < 1e-14 * e; x = y; r = q; e = h; lam = Math.max(damp, lam * 0.2); if (small) break; } else { lam = Math.max(lam, 1e-6) * 8; if (lam > 1e8) break; }
  }
  return { x, off: Math.sqrt(e), n };
}
function gauss(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k; if (Math.abs(M[p][i]) < 1e-300) return null; [M[i], M[p]] = [M[p], M[i]]; for (let k = i + 1; k < n; k++) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; } }
  const x = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; } return x;
}
