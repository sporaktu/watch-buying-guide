// ORIS as it stands on the crown: raised, rounded strokes, drawn from the maker's pictures of the crown's end (NOTES.md).
// The dial's ORIS is a flat print with heavier letters: dial-shapes.js.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge } from '../../kit/geo.js';

const arc = (cx, cy, rx, ry, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
// letters 1 high, strokes as middle lines
const LETTERS = {
  O: { w: 1.24, s: [[...arc(0.62, 0.5, 0.62, 0.5, 0, 360, 40)]] },
  R: { w: 1.0, s: [[[0, 0], [0, 1]], [[0, 1], [0.62, 1], ...arc(0.62, 0.73, 0.3, 0.27, 90, -90, 12), [0, 0.46]], [[0.52, 0.46], [0.98, 0]]] },
  I: { w: 0, s: [[[0, 0], [0, 1]]] },
  S: { w: 1.0, s: [[...arc(0.5, 0.735, 0.44, 0.265, 25, 270, 20), ...arc(0.5, 0.235, 0.48, 0.235, 90, -155, 20).slice(1)]] },
};
const GAP = 0.4;

/** The name `width` wide, centred on (0, 0), ridges standing from z0 to z1. */
export function crownName(width, z0, z1, stroke = 0.2) {
  let x = 0; const runs = [];
  for (const c of 'ORIS') { for (const s of LETTERS[c].s) runs.push(s.map(p => [p[0] + x, p[1]])); x += LETTERS[c].w + GAP; }
  const total = x - GAP, k = (width - stroke) / total, parts = [], S = 7;
  for (const run of runs) {
    const p = run.map(q => [(q[0] - total / 2) * k, (q[1] - 0.5) * k * 0.98]), n = p.length;
    const closed = Math.hypot(p[0][0] - p[n - 1][0], p[0][1] - p[n - 1][1]) < 1e-6;
    const side = p.map((_, i) => { const a = p[i ? i - 1 : (closed ? n - 2 : 0)], b = p[i < n - 1 ? i + 1 : (closed ? 1 : n - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    parts.push(gridGeo(n, S, (i, j, o) => { const a = Math.PI * j / (S - 1), c = Math.cos(a) * stroke / 2; o[0] = p[i][0] - side[i][0] * c; o[1] = p[i][1] - side[i][1] * c; o[2] = z0 + (z1 - z0) * Math.sin(a) ** 0.6; }, (i, j, o) => { o[0] = i / 9; o[1] = j / 9; }));
    if (!closed) for (const [e, d] of [[0, -1], [n - 1, 1]]) {        // rounded ends
      const t = [side[e][1] * d, -side[e][0] * d];
      parts.push(gridGeo(5, S, (i, j, o) => { const a = Math.PI * j / (S - 1), b = Math.PI / 2 * i / 4, c = Math.cos(a) * stroke / 2, h = Math.sin(a); o[0] = p[e][0] - side[e][0] * c * d + t[0] * h * Math.sin(b) * stroke / 2; o[1] = p[e][1] - side[e][1] * c * d + t[1] * h * Math.sin(b) * stroke / 2; o[2] = z0 + (z1 - z0) * (h * Math.cos(b)) ** 0.6; }, (i, j, o) => { o[0] = o[1] = 0; }));
    }
  }
  return merge(parts);
}

/**
 * Marks written with single strokes. lines: polylines in the mark's own plane, mm; width: of the stroke. spot(a, b) puts a
 * point of that plane in the watch. Ends are nearly square, as a laser leaves them.
 */
export function strokes(lines, width, spot) {
  const pen = [], h = width / 2, c = h * 0.28;
  for (const line of lines) for (let j = 0; j + 1 < line.length; j++) {
    const a = line[j], b = line[j + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const at = (p, u, v) => spot(p[0] + d[0] * u - d[1] * v, p[1] + d[1] * u + d[0] * v);
    const q = [at(a, -h, -h + c), at(a, -h + c, -h), at(b, h - c, -h), at(b, h, -h + c), at(b, h, h - c), at(b, h - c, h), at(a, -h + c, h), at(a, -h, h - c)];
    for (let k = 1; k < 7; k++) for (const o of [0, k, k + 1]) pen.push(...q[o]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pen, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pen.length / 3 * 2), 2)); g.computeVertexNormals();
  return g;
}
