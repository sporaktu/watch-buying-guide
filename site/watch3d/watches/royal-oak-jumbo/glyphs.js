// Flat lettering as geometry, from the outlines in ap-letters.js: sharp at any distance, where a drawn texture blurs.
import * as THREE from '../../vendor/three.module.js';
import { merge } from '../../kit/geo.js';

/**
 * A flat geometry at height 0, looking up, from shapes ([outline, hole ...], flat lists of x, y). place(x, y) -> [x, y]
 * puts each point where it belongs; it must not mirror. grow thickens the strokes, in the shapes' own unit.
 */
export function flatShapes(shapes, place = (x, y) => [x, y], grow = 0) {
  const P = [], I = [];
  for (const sh of shapes) {
    const rings = sh.map(c => {
      const pts = [];
      for (let i = 0; i < c.length; i += 2) pts.push([c[i], c[i + 1]]);
      if (!grow) return pts.map(p => new THREE.Vector2(...place(p[0], p[1])));
      const n = pts.length;                              // outlines run anticlockwise, holes clockwise: metal on the left
      return pts.map((p, i) => {
        const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
        let ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1];
        const lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1;
        ux /= lu; uy /= lu; vx /= lv; vy /= lv;
        const k = grow / Math.max(0.7, 1 + ux * vx + uy * vy);
        return new THREE.Vector2(...place(p[0] + (uy + vy) * k, p[1] - (ux + vx) * k));
      });
    });
    const base = P.length / 3, faces = THREE.ShapeUtils.triangulateShape(rings[0], rings.slice(1)), all = rings.flat();
    for (const p of all) P.push(p.x, p.y, 0);
    for (const [a, b, c] of faces) {
      const A = all[a], B = all[b], C = all[c], up = (B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y) > 0;
      I.push(base + a, base + (up ? b : c), base + (up ? c : b));
    }
  }
  const g = new THREE.BufferGeometry(), n = P.length / 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => i % 3 === 2 ? 1 : 0), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: n * 2 }, (_, i) => P[Math.floor(i / 2) * 3 + i % 2] / 9), 2));
  g.setIndex(I);
  return g;
}

/** A line of letters from a set (ap-letters.js, SERIF or SANS), `cap` tall and `width` wide over all, each letter
 *  drawn `narrow` of its own width. place(x, y): x from
 *  the middle of the line, y from the baseline, in mm. */
export function line(set, text, cap, width, place, grow = 0, narrow = 1) {
  const gl = [...text].map(ch => set[ch]);
  let lo = 0, hi = 0, x = 0;
  const span = (g) => { const xs = g.s.flatMap(s => s[0].filter((_, i) => i % 2 === 0)); return [Math.min(...xs), Math.max(...xs)]; };
  const adv = gl.map(g => g.w * cap * narrow), first = span(gl[0]), last = span(gl[gl.length - 1]);
  lo = first[0] * cap * narrow; hi = adv.slice(0, -1).reduce((a, b) => a + b, 0) + last[1] * cap * narrow;
  const gap = (width - (hi - lo)) / (gl.length - 1), parts = [];
  for (const [i, g] of gl.entries()) {
    const at = x - lo - width / 2;
    parts.push(flatShapes(g.s, (u, v) => place(at + u * cap * narrow, v * cap), grow));
    x += adv[i] + gap;
  }
  return merge(parts);
}
