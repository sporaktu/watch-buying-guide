// The dial's lettering and the date numerals, drawn as this watch's own outlines and turned into thin raised paint.
// Three kinds of thing live here:
//   raise()   a flat outline (with holes) lifted off the dial with a rounded edge: bars, blocks, the wordmark
//   ribbon()  a pen stroke along a path, the same way: the small rounded capitals, and flat for the date numerals
//   the glyphs themselves: ORIS as outlines, the small capitals and the numerals as strokes
// Everything returned is a non-indexed geometry with position, normal and uv, so pieces can be merged.
import * as THREE from '../../vendor/three.module.js';
import { insetPoly, polyArea, polyNormals } from '../../kit/geo.js';

/** Collects triangles with a normal at each corner. */
export function pile() {
  const P = [], N = [];
  const tri = (a, b, c) => { for (const [p, n] of [a, b, c]) { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); } };
  return {
    tri,
    quad(a, b, c, d) { tri(a, b, c); tri(a, c, d); },
    done() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
      return g;
    },
  };
}

// How a painted edge climbs: [share of the bevel moved inward, share of the height, outward part of the normal, upward part]
const EDGE = [[0, 0, 1, 0], [0, 0.5, 0.95, 0.31], [0.35, 0.86, 0.62, 0.78], [1, 1, 0, 1]];

/** Lift outlines ([outer, hole, hole...], each a closed list of [x, y]) from z0 by h, the edge rounded over `bevel`. */
export function raise(contours, z0, h, bevel) {
  const G = pile(), tops = [];
  contours.forEach((c, ci) => {
    let p = c.map(q => [q[0], q[1]]);
    if ((polyArea(p) > 0) !== (ci === 0)) p.reverse();        // outer anticlockwise, holes clockwise: paint is on the left
    const n = polyNormals(p), rings = EDGE.map(e => (e[0] ? insetPoly(p, bevel * e[0]) : p));
    for (let k = 0; k < EDGE.length - 1; k++) for (let i = 0; i < p.length; i++) {
      const j = (i + 1) % p.length;
      const v = (r, q) => [[rings[r][q][0], rings[r][q][1], z0 + h * EDGE[r][1]], [n[q][0] * EDGE[r][2], n[q][1] * EDGE[r][2], EDGE[r][3]]];
      G.quad(v(k, i), v(k, j), v(k + 1, j), v(k + 1, i));
    }
    tops.push(rings[EDGE.length - 1]);
  });
  const V = tops.map(t => t.map(q => new THREE.Vector2(q[0], q[1]))), all = tops.flat(), up = [0, 0, 1];
  for (const f of THREE.ShapeUtils.triangulateShape(V[0], V.slice(1))) {
    const [a, b, c] = f.map(i => all[i]);
    const ccw = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0;
    const q = (ccw ? [a, b, c] : [a, c, b]).map(p => [[p[0], p[1], z0 + h], up]);
    G.tri(...q);
  }
  return G.done();
}

/** A pen stroke `w` wide along `path` ([x, y] points). Raised by h with rounded edges, or flat when h is 0.
 *  cap: 'round', or 'square' for a stroke that runs on by half its width and ends straight. */
export function ribbon(path, w, z0, h, { closed = false, cap = 'round' } = {}) {
  const G = pile(), r = w / 2, b = r * 0.75;
  // across the stroke from its right edge to its left: [offset, z, outward part of the normal, upward part]
  const half = h > 0 ? EDGE.map(e => [r - b * e[0], z0 + h * e[1], e[2], e[3]]) : [[r, z0, 0, 1]];
  const across = [...half.map(e => [-e[0], e[1], -e[2], e[3]]), ...half.slice().reverse()];   // left (-) to right (+)
  let p = path.filter((q, i) => !i || Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1]) > 1e-6);
  if (closed && Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < 1e-6) p = p.slice(0, -1);
  const n = p.length, dir = (a, c) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; };
  const row = p.map((q, i) => {
    const before = i || closed ? dir(p[(i + n - 1) % n], q) : null, after = i < n - 1 || closed ? dir(q, p[(i + 1) % n]) : null;
    const u = before || after, v = after || before, m = [u[1] + v[1], -u[0] - v[0]], l = Math.hypot(...m) || 1;
    m[0] /= l; m[1] /= l;                                    // to the right of travel, halving the corner
    const k = 1 / Math.max(0.4, m[0] * u[1] - m[1] * u[0]);
    let c = q;
    if (cap === 'square' && !closed) { if (!before) c = [q[0] - v[0] * r, q[1] - v[1] * r]; else if (!after) c = [q[0] + u[0] * r, q[1] + u[1] * r]; }
    return across.map(([o, z, on, un]) => [[c[0] + m[0] * o * k, c[1] + m[1] * o * k, z], [m[0] * on, m[1] * on, un]]);
  });
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const A = row[i], B = row[(i + 1) % n];
    for (let j = 0; j < across.length - 1; j++) G.quad(A[j], A[j + 1], B[j + 1], B[j]);
  }
  if (!closed && cap === 'round') for (const end of [0, 1]) {
    const c = p[end ? n - 1 : 0], d = end ? dir(p[n - 2], c) : dir(p[1], c), a0 = Math.atan2(d[1], d[0]) - Math.PI / 2, S = 8;
    const at = (s, e) => { const a = a0 + Math.PI * s / S; return [[c[0] + Math.cos(a) * e[0], c[1] + Math.sin(a) * e[0], e[1]], [Math.cos(a) * e[2], Math.sin(a) * e[2], e[3]]]; };
    const mid = [[c[0], c[1], half[half.length - 1][1]], [0, 0, 1]];
    for (let s = 0; s < S; s++) {
      for (let j = 0; j < half.length - 1; j++) G.quad(at(s, half[j]), at(s + 1, half[j]), at(s + 1, half[j + 1]), at(s, half[j + 1]));
      G.tri(at(s, half[half.length - 1]), at(s + 1, half[half.length - 1]), mid);
    }
  }
  return G.done();
}

/** A path in the usual pen language: numbers [x, y] are corners, [x1, y1, x2, y2, x, y] a cubic curve to x, y. */
export function trace(steps, n = 9) {
  const out = [];
  for (const s of steps) {
    if (s.length === 2) { out.push(s); continue; }
    const [x0, y0] = out[out.length - 1];
    for (let i = 1; i <= n; i++) {
      const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
      out.push([a * x0 + b * s[0] + c * s[2] + d * s[4], a * y0 + b * s[1] + c * s[3] + d * s[5]]);
    }
  }
  return out;
}

// --- ORIS -----------------------------------------------------------------------------------------------------------
// Drawn on a grid of 294.5 units to the millimetre, y downward, the dial's centre at (864.5, 2053): each letter's edges
// were read off the maker's straight-on picture and the curves drawn between them.
const U = 294.5, unit = p => p.map(([x, y]) => [(x - 864.5) / U, (2053 - y) / U]);
const oval = (cx, cy, rx, ry, e = 2.12, n = 64) => Array.from({ length: n }, (_, i) => {
  const a = 2 * Math.PI * i / n, c = Math.cos(a), s = Math.sin(a), f = v => Math.sign(v) * Math.abs(v) ** (2 / e);
  return [cx + rx * f(c), cy + ry * f(s)];
});
export function oris() {
  return [
    [oval(340, 340, 233, 212), oval(338, 340, 138, 148)],
    [trace([[630, 138], [880, 138], [955, 138, 1003, 178, 1003, 244], [1003, 300, 985, 328, 952, 345], [984, 362, 990, 400, 993, 440],
      [996, 490, 1000, 517, 1008, 542], [922, 542], [908, 512, 908, 480, 900, 440], [893, 390, 885, 372, 845, 372], [722, 372], [722, 542], [630, 542]]),
    trace([[722, 206], [850, 206], [890, 206, 908, 222, 908, 254], [908, 292, 890, 308, 850, 308], [722, 308]])],
    [[[1082, 138], [1180, 138], [1180, 542], [1082, 542]]],
    [trace([[1608, 265], [1606, 175, 1540, 128, 1430, 128], [1325, 128, 1255, 172, 1255, 250], [1255, 325, 1310, 350, 1400, 366], [1490, 382, 1525, 390, 1525, 430],
      [1525, 470, 1490, 488, 1435, 488], [1375, 488, 1340, 465, 1338, 400], [1248, 400], [1248, 500, 1320, 552, 1437, 552], [1550, 552, 1617, 505, 1617, 425],
      [1617, 345, 1560, 315, 1475, 298], [1385, 280, 1348, 275, 1348, 240], [1348, 205, 1380, 190, 1430, 190], [1485, 190, 1515, 212, 1520, 265]])],
  ].map(letter => letter.map(unit));
}

// --- strokes --------------------------------------------------------------------------------------------------------
// Each glyph is a list of strokes on a box 1 wide and 1 tall, measured along the middle of the pen. A stroke that ends
// with true is closed.
const ring = (cx, cy, rx, ry) => [[cx, cy + ry], [cx + rx * 0.58, cy + ry, cx + rx, cy + ry * 0.58, cx + rx, cy], [cx + rx, cy - ry * 0.58, cx + rx * 0.58, cy - ry, cx, cy - ry],
  [cx - rx * 0.58, cy - ry, cx - rx, cy - ry * 0.58, cx - rx, cy], [cx - rx, cy + ry * 0.58, cx - rx * 0.58, cy + ry, cx, cy + ry], true];
const S_CURVE = [[0.97, 0.76], [0.93, 0.92, 0.75, 1, 0.5, 1], [0.22, 1, 0.03, 0.9, 0.03, 0.74], [0.03, 0.55, 0.25, 0.55, 0.5, 0.505],
  [0.78, 0.455, 1, 0.44, 1, 0.25], [1, 0.08, 0.78, 0, 0.5, 0], [0.22, 0, 0.02, 0.08, 0, 0.27]];
const CAPS = {
  A: [[[0, 0], [0.5, 1]], [[0.5, 1], [1, 0]], [[0.17, 0.33], [0.83, 0.33]]],
  D: [[[0, 0], [0, 1]], [[0, 1], [0.42, 1], [0.8, 1, 1, 0.82, 1, 0.5], [1, 0.18, 0.8, 0, 0.42, 0], [0, 0]]],
  E: [[[0, 0], [0, 1]], [[0, 1], [0.97, 1]], [[0, 0.52], [0.9, 0.52]], [[0, 0], [1, 0]]],
  I: [[[0.5, 0], [0.5, 1]]],
  L: [[[0, 1], [0, 0]], [[0, 0], [1, 0]]],
  M: [[[0, 0], [0, 1]], [[0, 1], [0.5, 0]], [[0.5, 0], [1, 1]], [[1, 1], [1, 0]]],
  O: [ring(0.5, 0.5, 0.5, 0.52)],
  P: [[[0, 0], [0, 1]], [[0, 1], [0.6, 1], [0.87, 1, 1, 0.9, 1, 0.73], [1, 0.56, 0.87, 0.45, 0.6, 0.45], [0, 0.45]]],
  R: [[[0, 0], [0, 1]], [[0, 1], [0.62, 1], [0.86, 1, 0.98, 0.9, 0.98, 0.74], [0.98, 0.58, 0.86, 0.49, 0.62, 0.49], [0, 0.49]],
    [[0.6, 0.49], [0.88, 0.49, 0.93, 0.4, 0.94, 0.25], [0.95, 0.12, 0.96, 0.05, 1, 0]]],
  S: [S_CURVE],
  T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]],
  W: [[[0, 1], [0.27, 0]], [[0.27, 0], [0.5, 1]], [[0.5, 1], [0.73, 0]], [[0.73, 0], [1, 1]]],
  X: [[[0, 0], [1, 1]], [[0, 1], [1, 0]]],
  Y: [[[0, 1], [0.5, 0.45]], [[1, 1], [0.5, 0.45]], [[0.5, 0.45], [0.5, 0]]],
  5: [[[0.93, 1], [0.18, 1]], [[0.18, 1], [0.05, 0.46]], [[0.05, 0.46], [0.2, 0.61, 0.38, 0.64, 0.52, 0.64], [0.82, 0.64, 1, 0.53, 1, 0.33], [1, 0.12, 0.8, 0, 0.5, 0], [0.22, 0, 0.03, 0.1, 0, 0.24]]],
};
const SIX = [[1, 0.81], [1, 0.94, 0.8, 1, 0.5, 1], [0.2, 1, 0, 0.9, 0, 0.7], [0, 0.27], [0, 0.08, 0.2, 0, 0.5, 0], [0.8, 0, 1, 0.08, 1, 0.27], [1, 0.35], [1, 0.52, 0.8, 0.6, 0.5, 0.6], [0.2, 0.6, 0, 0.52, 0, 0.36]];
const NUMERALS = {
  0: [[[0.5, 1], [0.86, 1, 1, 0.85, 1, 0.62], [1, 0.38], [1, 0.15, 0.86, 0, 0.5, 0], [0.14, 0, 0, 0.15, 0, 0.38], [0, 0.62], [0, 0.85, 0.14, 1, 0.5, 1], true]],
  1: [[[0.5, 0], [0.5, 1]]],
  2: [[[0, 0.8], [0, 0.94, 0.2, 1, 0.5, 1], [0.8, 1, 1, 0.94, 1, 0.79], [1, 0.58, 0, 0.32, 0, 0], [1, 0]]],
  3: [[[0, 0.82], [0, 0.94, 0.2, 1, 0.5, 1], [0.82, 1, 1, 0.93, 1, 0.77], [1, 0.62, 0.85, 0.53, 0.45, 0.53]],
    [[0.45, 0.53], [0.85, 0.53, 1, 0.43, 1, 0.25], [1, 0.07, 0.82, 0, 0.5, 0], [0.2, 0, 0, 0.06, 0, 0.19]]],
  4: [[[0.78, 0], [0.78, 1]], [[0.7, 0.98], [0, 0.29], [1.08, 0.29]]],
  5: [[[0.95, 1], [0.1, 1], [0.03, 0.53]], [[0.03, 0.53], [0.15, 0.6, 0.3, 0.63, 0.5, 0.63], [0.82, 0.63, 1, 0.54, 1, 0.36], [1, 0.26], [1, 0.08, 0.82, 0, 0.5, 0], [0.2, 0, 0, 0.06, 0, 0.18]]],
  6: [SIX],
  7: [[[0, 1], [1, 1], [0.3, 0]]],
  8: [ring(0.5, 0.765, 0.45, 0.235), ring(0.5, 0.265, 0.5, 0.265)],
  9: [SIX.map(s => s.map(v => 1 - v))],
};

const put = (strokes, x0, y0, sx, sy, turn, n) => strokes.map(s => {
  const closed = s[s.length - 1] === true;
  const p = trace((closed ? s.slice(0, -1) : s), n).map(([x, y]) => turn([x0 + x * sx, y0 + y * sy]));
  return { p, closed };
});

/** One small capital: outer width `wide` and height `cap` in mm, pen `w`, centred on (0, 0) before `turn` places it. */
export function capital(ch, wide, cap, w, z0, h, turn) {
  return put(CAPS[ch], -(wide - w) / 2, -(cap - w) / 2, wide - w, cap - w, turn, 7).map(s => ribbon(s.p, w, z0, h, { closed: s.closed }));
}

/** A date: tall narrow numerals centred on (0, 0) before `turn` places them, flat on the disc at z. */
export function dateNumber(day, z, turn, { tall = 2.57, wide = 0.81, pen = 0.2 } = {}) {
  const str = String(day), widths = [...str].map(c => (c === '1' ? pen : wide)), gap = str.includes('1') ? 0.45 : 0.27;
  let x = -(widths.reduce((a, b) => a + b, 0) + gap * (str.length - 1)) / 2;
  const out = [];
  [...str].forEach((c, i) => {
    const one = c === '1', sx = one ? 0 : wide - pen;
    for (const s of put(NUMERALS[c], x + pen / 2, -(tall - pen) / 2, sx, tall - pen, turn, 10)) out.push(ribbon(s.p, pen, z, 0, { closed: s.closed, cap: 'square' }));
    x += widths[i] + gap;
  });
  return out;
}
