// Faces gathered by finish, for parts cut from flat and rolled faces: every vertex is given its own true normal, so flats stay flat,
// rounds stay round and every edge between two finishes is crisp. No canvas and no materials here: it loads in node.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE } from '../../kit/geo.js';

export const mix = (a, b, t) => a + (b - a) * t;
export const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
export const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

/** A vertex is { p: [x, y, z], n: [x, y, z], uv: [along the grain, across it] in mm, g: shade 0..1 (default 1) }. */
export class Sheets {
  constructor() { this.by = {}; }
  add(key, v) {
    const b = this.by[key] || (this.by[key] = { P: [], N: [], U: [], C: [], I: [] }), n = unit(v.n), g = v.g ?? 1, u = v.uv || [0, 0];
    b.P.push(...v.p); b.N.push(...n); b.U.push(u[0] / BRUSH_TILE, u[1] / BRUSH_TILE); b.C.push(g, g, g);
    return b.P.length / 3 - 1;
  }
  /** One triangle, turned to agree with its normals; slivers of no area are left out. */
  tri(key, i, j, k) {
    const { P, N, I } = this.by[key], d = (a, b, c) => P[a * 3 + c] - P[b * 3 + c], u = [0, 1, 2].map(c => d(j, i, c)), v = [0, 1, 2].map(c => d(k, i, c));
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (Math.hypot(...n) < 1e-8) return;
    let dot = 0; for (const a of [i, j, k]) for (let c = 0; c < 3; c++) dot += n[c] * N[a * 3 + c];
    if (dot >= 0) I.push(i, j, k); else I.push(i, k, j);
  }
  /** A sheet of ni by nj points; f(i, j) gives a vertex. */
  grid(key, ni, nj, f) {
    const at = []; for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) at.push(this.add(key, f(i, j)));
    for (let i = 0; i + 1 < ni; i++) for (let j = 0; j + 1 < nj; j++) { const a = at[i * nj + j], b = at[(i + 1) * nj + j], c = at[(i + 1) * nj + j + 1], d = at[i * nj + j + 1]; this.tri(key, a, b, c); this.tri(key, a, c, d); }
  }
  /** A flat face of any outline, with holes: contour and holes are lists of [a, b], f turns one into a vertex. */
  face(key, contour, holes, f) {
    const V = (l) => l.map(p => new THREE.Vector2(p[0], p[1])), at = [...contour, ...holes.flat()].map(p => this.add(key, f(p)));
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(V(contour), holes.map(V))) this.tri(key, at[i], at[j], at[k]);
  }
  /** One geometry a finish: position, normal, uv, and color (the shade; only the AO materials use it). */
  geometries() {
    return Object.fromEntries(Object.entries(this.by).map(([key, b]) => {
      const g = new THREE.BufferGeometry();
      for (const [name, list, n] of [['position', b.P, 3], ['normal', b.N, 3], ['uv', b.U, 2], ['color', b.C, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
      g.setIndex(b.I); return [key, g];
    }));
  }
}
