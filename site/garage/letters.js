// Raised lettering, drawn here stroke by stroke (no font file). A word becomes solid letters that lie on any surface.
import * as THREE from '../watch3d/vendor/three.module.js';

const arc = (cx, cy, rx, ry, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
// Each letter: [width, strokes...]; the height of a capital is 1, a small letter's body 0.72. Strokes run through the middle of the line.
const G = {
  A: [0.86, [[0, 0], [0.36, 1], [0.5, 1], [0.86, 0]], [[0.16, 0.32], [0.70, 0.32]]],
  B: [0.74, [[0, 0], [0, 1], [0.46, 1], ...arc(0.46, 0.765, 0.24, 0.235, 90, -90, 8), [0, 0.53]], [[0.44, 0.53], ...arc(0.48, 0.265, 0.26, 0.265, 90, -90, 8), [0, 0]]],
  C: [0.80, [...arc(0.42, 0.5, 0.42, 0.5, 48, 312, 18)]],
  D: [0.80, [[0, 0], [0, 1], [0.34, 1], ...arc(0.34, 0.5, 0.46, 0.5, 90, -90, 12), [0, 0]]],
  E: [0.66, [[0.66, 1], [0, 1], [0, 0], [0.66, 0]], [[0, 0.51], [0.58, 0.51]]],
  F: [0.64, [[0.64, 1], [0, 1], [0, 0]], [[0, 0.50], [0.56, 0.50]]],
  G: [0.84, [...arc(0.42, 0.5, 0.42, 0.5, 46, 330, 18), [0.82, 0.46], [0.48, 0.46]]],
  H: [0.76, [[0, 0], [0, 1]], [[0.76, 0], [0.76, 1]], [[0, 0.51], [0.76, 0.51]]],
  I: [0, [[0, 0], [0, 1]]],
  J: [0.5, [[0.5, 1], [0.5, 0.26], ...arc(0.25, 0.25, 0.25, 0.25, 0, -180, 8)]],
  K: [0.74, [[0, 0], [0, 1]], [[0.72, 1], [0.05, 0.42]], [[0.26, 0.58], [0.76, 0]]],
  L: [0.60, [[0, 1], [0, 0], [0.60, 0]]],
  M: [0.94, [[0, 0], [0, 1], [0.12, 1], [0.47, 0.22], [0.82, 1], [0.94, 1], [0.94, 0]]],
  N: [0.78, [[0, 0], [0, 1], [0.10, 1], [0.68, 0], [0.78, 0], [0.78, 1]]],
  O: [0.88, [...arc(0.44, 0.5, 0.44, 0.5, 0, 360, 24)]],
  P: [0.72, [[0, 0], [0, 1], [0.44, 1], ...arc(0.44, 0.72, 0.28, 0.28, 90, -90, 8), [0, 0.44]]],
  R: [0.76, [[0, 0], [0, 1], [0.44, 1], ...arc(0.44, 0.73, 0.28, 0.27, 90, -90, 8), [0, 0.46]], [[0.40, 0.46], [0.76, 0]]],
  S: [0.70, [...arc(0.36, 0.745, 0.34, 0.255, 40, 270, 12), ...arc(0.35, 0.245, 0.35, 0.245, 90, -140, 12)]],
  T: [0.76, [[0, 1], [0.76, 1]], [[0.38, 1], [0.38, 0]]],
  U: [0.78, [[0, 1], [0, 0.36], ...arc(0.39, 0.36, 0.39, 0.36, 180, 360, 12), [0.78, 1]]],
  W: [1.1, [[0, 1], [0.26, 0], [0.34, 0], [0.55, 0.8], [0.76, 0], [0.84, 0], [1.1, 1]]],
  X: [0.80, [[0, 0], [0.80, 1]], [[0, 1], [0.80, 0]]],
  Y: [0.80, [[0, 1], [0.40, 0.46], [0.80, 1]], [[0.40, 0.46], [0.40, 0]]],
  a: [0.62, [...arc(0.31, 0.36, 0.31, 0.36, 0, 360, 18)], [[0.62, 0.72], [0.62, 0]]],
  c: [0.58, [...arc(0.32, 0.36, 0.32, 0.36, 50, 310, 14)]],
  d: [0.62, [...arc(0.31, 0.36, 0.31, 0.36, 0, 360, 18)], [[0.62, 1.04], [0.62, 0]]],
  e: [0.64, [[0.02, 0.36], [0.63, 0.36], ...arc(0.32, 0.36, 0.32, 0.36, 0, 318, 16)]],
  h: [0.58, [[0, 1.04], [0, 0]], [[0, 0.44], ...arc(0.29, 0.44, 0.29, 0.28, 180, 0, 10), [0.58, 0]]],
  i: [0, [[0, 0], [0, 0.72]], [[0, 0.90], [0, 1.06]]],
  j: [0.12, [[0.12, 0.72], [0.12, -0.12], [-0.08, -0.28]], [[0.12, 0.90], [0.12, 1.06]]],
  l: [0, [[0, 0], [0, 1.04]]],
  m: [0.92, [[0, 0.72], [0, 0]], [[0, 0.46], ...arc(0.23, 0.46, 0.23, 0.26, 180, 0, 8), [0.46, 0]], [[0.46, 0.46], ...arc(0.69, 0.46, 0.23, 0.26, 180, 0, 8), [0.92, 0]]],
  n: [0.56, [[0, 0.72], [0, 0]], [[0, 0.44], ...arc(0.28, 0.44, 0.28, 0.28, 180, 0, 10), [0.56, 0]]],
  o: [0.66, [...arc(0.33, 0.36, 0.33, 0.36, 0, 360, 20)]],
  p: [0.62, [...arc(0.31, 0.36, 0.31, 0.36, 0, 360, 18)], [[0, 0.72], [0, -0.3]]],
  r: [0.36, [[0, 0.72], [0, 0]], [[0, 0.42], ...arc(0.30, 0.42, 0.30, 0.30, 180, 78, 7)]],
  t: [0.36, [[0.10, 0.98], [0.10, 0.18], ...arc(0.28, 0.18, 0.18, 0.18, 180, 280, 6)], [[-0.06, 0.72], [0.36, 0.72]]],
  '0': [0.70, [...arc(0.35, 0.5, 0.35, 0.5, 0, 360, 22)]], '1': [0.2, [[0, 0.80], [0.2, 1], [0.2, 0]]],
  '2': [0.66, [...arc(0.33, 0.70, 0.32, 0.30, 165, -35, 12), [0.02, 0], [0.68, 0]]], '3': [0.66, [...arc(0.32, 0.745, 0.30, 0.255, 140, -90, 10)], [...arc(0.32, 0.26, 0.34, 0.26, 90, -140, 12)]],
  '5': [0.66, [[0.60, 1], [0.10, 1], [0.04, 0.54], ...arc(0.32, 0.32, 0.34, 0.32, 125, -145, 14)]], '4': [0.72, [[0.52, 0], [0.52, 1], [0, 0.30], [0.72, 0.30]]], '6': [0.68, [[0.52, 1], ...arc(0.34, 0.33, 0.34, 0.33, 158, 518, 18)]], '7': [0.64, [[0, 1], [0.64, 1], [0.22, 0]]],
  '8': [0.68, [...arc(0.34, 0.745, 0.29, 0.255, 0, 360, 18)], [...arc(0.34, 0.26, 0.34, 0.26, 0, 360, 18)]], '9': [0.68, [[0.16, 0], ...arc(0.34, 0.67, 0.34, 0.33, -22, 338, 18)]],
  V: [0.80, [[0, 1], [0.40, 0], [0.80, 1]]],
  Q: [0.88, [...arc(0.44, 0.5, 0.44, 0.5, 0, 360, 24)], [[0.56, 0.24], [0.90, -0.06]]],
  Z: [0.72, [[0, 1], [0.72, 1], [0, 0], [0.72, 0]]],
  '(': [0.2, [[0.2, 1.08], [0.04, 0.78], [0, 0.5], [0.04, 0.22], [0.2, -0.08]]], ')': [0.2, [[0, 1.08], [0.16, 0.78], [0.2, 0.5], [0.16, 0.22], [0, -0.08]]], '+': [0.5, [[0, 0.5], [0.5, 0.5]], [[0.25, 0.25], [0.25, 0.75]]], ',': [0.05, [[0.05, 0.02], [0, -0.16]]],
  '/': [0.44, [[0, 0], [0.44, 1]]], '-': [0.34, [[0, 0.44], [0.34, 0.44]]], '.': [0.04, [[0, 0], [0.04, 0]]],
};
/** A line of text as strokes: [[x, y], ...] in units of the capital's height. gap: between letters; wide: stretch; lean: slope. Returns { strokes, width }. */
export function strokes(text, { gap = 0.34, wide = 1, lean = 0, space = 0.5 } = {}) {
  let x = 0; const out = [];
  for (const c of text) { if (c === ' ') { x += space * wide; continue; } const g = G[c]; if (!g) throw new Error('no letter ' + c); for (const s of g.slice(1)) out.push(s.map(([a, b]) => [x + a * wide + b * lean, b])); x += g[0] * wide + gap; }
  return { strokes: out, width: x - gap };
}
/** Solid lines: each stroke `weight` wide and `rise` high. place(x, y, h, out) puts a point of the drawing on the surface, h above it. */
export function solid(list, { weight = 0.18, rise = 1, sink = 0.6, place, soft = 0.82 }) {
  const pos = [], q = [0, 0, 0], at = (x, y, h) => { place(x, y, h, q); return [q[0], q[1], q[2]]; }, quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (const S of list) {
    const P = S.filter((p, i) => !i || Math.hypot(p[0] - S[i - 1][0], p[1] - S[i - 1][1]) > 1e-4), n = P.length, loop = n > 3 && Math.hypot(P[0][0] - P[n - 1][0], P[0][1] - P[n - 1][1]) < 1e-3, dir = (i) => { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const rows = [], h = weight / 2;
    for (let i = 0; i < n; i++) {
      let a = i ? dir(i - 1) : loop ? dir(n - 2) : dir(0), b = i < n - 1 ? dir(i) : loop ? dir(0) : dir(n - 2); const N = [-(a[1] + b[1]), a[0] + b[0]], l = Math.hypot(...N) || 1, m = [N[0] / l, N[1] / l], k = Math.min(2.2, 1 / Math.max(0.3, m[0] * -b[1] + m[1] * b[0]));
      let [x, y] = P[i]; if (!loop && i === 0) { x -= b[0] * h; y -= b[1] * h; } if (!loop && i === n - 1) { x += a[0] * h; y += a[1] * h; }
      const f = (s, w) => [x + m[0] * h * k * s * w, y + m[1] * h * k * s * w]; const L1 = f(1, 1), R1 = f(-1, 1), L2 = f(1, soft), R2 = f(-1, soft);
      rows.push([at(...L1, -sink), at(...L1, rise * 0.7), at(...L2, rise), at(...R2, rise), at(...R1, rise * 0.7), at(...R1, -sink)]);
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < 5; j++) quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]);
    if (!loop) { const c = (r, s) => { const [a, b, c2, d, e, f] = r; if (s) { quad(a, f, e, b); quad(b, e, d, c2); } else { quad(a, b, e, f); quad(b, c2, d, e); } }; c(rows[0], true); c(rows[n - 1], false); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); return g;
}
/** A word on a flat place: o its lower left corner, x and y its directions (unit), size the capital's height; n = x cross y points out. */
export function word(text, { o, x, y, size, rise = 1.5, sink = 1, mid = false, ...more }) {
  const { strokes: S, width } = strokes(text, more), n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], w = more.weight ?? 0.18, d = mid ? -width / 2 : 0;
  return solid(S, { weight: w, rise, sink, place: (a, b, h, q) => { for (let k = 0; k < 3; k++) q[k] = o[k] + x[k] * (a + d) * size + y[k] * b * size + n[k] * h; } });
}
/** A word round a circle in the xy plane that reads from outside, its middle at angle `mid` (degrees); r the foot of the letters; z(r) the surface. */
export function ringWord(text, { r, mid, size, z, rise = 1.4, sink = 1.5, ...more }) {
  const { strokes: S, width } = strokes(text, more), k = size / (r + size * 0.4);
  return solid(S, { weight: more.weight ?? 0.18, rise, sink, place: (a, b, h, q) => { const t = mid * Math.PI / 180 - (a - width / 2) * k, R = r + b * size; q[0] = R * Math.cos(t); q[1] = R * Math.sin(t); q[2] = z(R) + h; } });
}
