// The Heure H's raised hour numerals: wide, squarish figures of one even stroke, drawn here as center lines and built as low bars with
// broken edges. Pure numbers up to bars(), so node can lay the lines over a picture. Places are read off the front of W403486WW00 (the
// Small) in mm and follow the dial opening in the other sizes.
import * as THREE from '../../vendor/three.module.js';

const W = 1.9, R = 0.27;                         // [R] a figure is about 1.9 times as wide as it is tall
const six = [[W - 0.05, 0.76], [W - 0.05, 1, 0.22], [0, 1, R], [0, 0, R], [W, 0, R], [W, 0.58, R], [0.04, 0.58]];
/** Center lines in a box 1 tall: [x, y, corner radius?]; c closes the line. */
const FIGURES = {
  0: { w: 1.6, lines: [{ c: true, p: [[0, 0, R], [1.6, 0, R], [1.6, 1, R], [0, 1, R]] }] },
  1: { w: 0, lines: [{ p: [[0, 0], [0, 1]] }] },
  2: { w: W, lines: [{ p: [[0, 0.76], [0, 1, 0.22], [W, 1, R], [W, 0.52, 0.22], [0, 0.46, 0.22], [0, 0], [W, 0]] }] },
  3: { w: W, lines: [{ p: [[0, 0.76], [0, 1, 0.22], [W, 1, R], [W, 0.52, 0.2], [0.55, 0.52]] }, { p: [[W - 0.3, 0.52], [W, 0.52, 0.2], [W, 0, R], [0, 0, 0.22], [0, 0.24]] }] },
  4: { w: W, lines: [{ p: [[W - 0.42, 0], [W - 0.42, 1], [0, 0.28], [W, 0.28]] }] },
  5: { w: W, lines: [{ p: [[W - 0.08, 1], [0.12, 1], [0.04, 0.6], [W, 0.6, R], [W, 0, R], [0, 0, 0.22], [0, 0.24]] }] },
  6: { w: W, lines: [{ p: six }] },
  7: { w: W, lines: [{ p: [[0, 1], [W, 1], [0.42, 0]] }] },
  8: { w: W, lines: [{ c: true, p: [[0.05, 0.54, 0.2], [W - 0.05, 0.54, 0.2], [W - 0.05, 1, 0.2], [0.05, 1, 0.2]] }, { c: true, p: [[0, 0, R], [W, 0, R], [W, 0.54, R], [0, 0.54, R]] }] },
  9: { w: W, lines: [{ p: six.map(([x, y, r]) => [W - x, 1 - y, r]) }] },
};
const GAP = 0.68;                                // [R] between the two figures of 10, 11 and 12
/** [figures, x, y, quarter turns]: 10, 9, 8 stand with their tops to the left edge, 2, 3, 4 to the right, the rest upright [R]. */
const PLACES = [['12', 0.09, 6.12, 0], ['1', 3.91, 6.14, 0], ['2', 6.07, 4.0, -1], ['3', 6.07, 0.03, -1], ['4', 6.06, -3.98, -1], ['5', 3.91, -6.11, 0],
  ['6', 0.09, -6.11, 0], ['7', -3.87, -6.1, 0], ['8', -5.88, -3.87, 1], ['9', -5.88, 0.09, 1], ['10', -5.88, 3.96, 1], ['11', -3.7, 6.14, 0]];
const TALL = 0.99, ACROSS = 7.5;                 // [R] height of a center line; the opening these places belong to

/** A line with its corners rounded. */
function bend({ p, c }, steps = 7) {
  const n = p.length, out = [];
  p.forEach((q, i) => {
    if ((!c && (i === 0 || i === n - 1)) || !q[2]) { out.push([q[0], q[1]]); return; }
    const a = p[(i + n - 1) % n], b = p[(i + 1) % n], u = [a[0] - q[0], a[1] - q[1]], v = [b[0] - q[0], b[1] - q[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    const free = (j) => (!c && (j === 0 || j === n - 1) ? 0.95 : 0.49), d = Math.min(q[2], lu * free((i + n - 1) % n), lv * free((i + 1) % n)), s = [q[0] + (u[0] / lu) * d, q[1] + (u[1] / lu) * d], e = [q[0] + (v[0] / lv) * d, q[1] + (v[1] / lv) * d];
    for (let k = 0; k <= steps; k++) { const t = k / steps, m = 1 - t; out.push([m * m * s[0] + 2 * m * t * q[0] + t * t * e[0], m * m * s[1] + 2 * m * t * q[1] + t * t * e[1]]); }
  });
  const apart = (q, w) => Math.hypot(q[0] - w[0], q[1] - w[1]) > 1e-5;
  return out.filter((q, i) => (i ? apart(q, out[i - 1]) : !c || apart(q, out[out.length - 1])));
}

/** Every center line on the dial of a size, in mm: [{ hour, closed, line }, ...]. */
export function numeralLines(D) {
  const k = D.openX / ACROSS, out = [];
  for (const [text, x, y, turn] of PLACES) {
    const f = [...text].map((ch) => FIGURES[ch]), whole = f.reduce((s, g) => s + g.w, 0) + GAP * (f.length - 1);
    let from = -whole / 2;
    for (const g of f) {
      for (const l of g.lines) out.push({ hour: +text, closed: !!l.c, line: bend(l).map(([u, v]) => {
        const a = (u + from) * TALL, b = (v - 0.5) * TALL, c = Math.cos(turn * Math.PI / 2), s = Math.sin(turn * Math.PI / 2);
        return [(x + a * c - b * s) * k, (y + a * s + b * c) * k + (D.figureY || 0)];
      }) });
      from += g.w + GAP;
    }
  }
  return out;
}

/** A line as a bar standing on z0: upright walls, a sloped edge of `ease` and a flat top, every face lit on its own. */
export function bar({ line, closed }, width, z0, z1, ease) {
  const n = line.length, half = width / 2, P = [], rows = line.map((p, i) => {
    const a = closed || i ? line[(i + n - 1) % n] : null, b = closed || i < n - 1 ? line[(i + 1) % n] : null, dir = (s, e) => { const l = Math.hypot(e[0] - s[0], e[1] - s[1]); return [(e[0] - s[0]) / l, (e[1] - s[1]) / l]; };
    const d0 = a ? dir(a, p) : dir(p, b), d1 = b ? dir(p, b) : d0, m = [-(d0[1] + d1[1]), d0[0] + d1[0]], l = Math.hypot(...m) || 1, u = [m[0] / l, m[1] / l], miter = Math.min(2.2, 1 / Math.max(0.2, -u[0] * d1[1] + u[1] * d1[0]));
    const at = (o, z) => [p[0] + u[0] * o * miter, p[1] + u[1] * o * miter, z];
    return [at(-half, z0), at(-half, z1 - ease), at(ease - half, z1), at(half - ease, z1), at(half, z1 - ease), at(half, z0)];
  });
  const tri = (a, b, c) => P.push(...a, ...b, ...c), quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  for (let i = 0; i < (closed ? n : n - 1); i++) { const s = rows[i], e = rows[(i + 1) % n]; for (let j = 0; j < 5; j++) quad(s[j], e[j], e[j + 1], s[j + 1]); }
  if (!closed) for (const [r, back] of [[rows[0], true], [rows[n - 1], false]]) for (let j = 1; j < 5; j++) (back ? tri(r[0], r[j], r[j + 1]) : tri(r[0], r[j + 1], r[j]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 3 < 2), 2));
  g.computeVertexNormals();
  return g;
}
